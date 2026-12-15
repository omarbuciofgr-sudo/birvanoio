ALTER TABLE public.conversation_logs ADD COLUMN phone_sources text[], ADD COLUMN phone_check text;

CREATE FUNCTION public.call_outcome_answered(p_outcome text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT p_outcome IN ('conversation','not_interested','appointment_set','do_not_call') $$;

CREATE FUNCTION public.stamp_call_phone_provenance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE l record; e jsonb;
BEGIN
 NEW.phone_sources := NULL; NEW.phone_check := NULL;
 IF NEW.type IS DISTINCT FROM 'call' OR NEW.lead_id IS NULL THEN RETURN NEW; END IF;
 SELECT phone, all_phones, owner_source INTO l FROM public.leads WHERE id = NEW.lead_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF jsonb_typeof(l.all_phones)='array' AND l.phone IS NOT NULL THEN
  SELECT x INTO e FROM jsonb_array_elements(l.all_phones) x WHERE jsonb_typeof(x)='object' AND public.normalize_phone(x->>'number') = public.normalize_phone(l.phone) LIMIT 1;
 END IF;
 IF e IS NOT NULL AND jsonb_typeof(e->'sources')='array' THEN NEW.phone_sources := ARRAY(SELECT jsonb_array_elements_text(e->'sources'));
 ELSE NEW.phone_sources := coalesce(l.owner_source,'{}'); END IF;
 NEW.phone_check := CASE WHEN e->>'verifiedOwner'='true' THEN 'verified' WHEN jsonb_typeof(e->'trestle')='object' THEN 'checked' ELSE 'not_checked' END;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.stamp_call_phone_provenance() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER conversation_logs_stamp_phone BEFORE INSERT ON public.conversation_logs FOR EACH ROW EXECUTE FUNCTION public.stamp_call_phone_provenance();

CREATE FUNCTION public.owner_phone_answer_stats(p_from date) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
WITH calls AS (
 SELECT lead_id, outcome, public.call_outcome_answered(outcome) AS answered,
  CASE WHEN phone_sources @> ARRAY['batchdata','tracerfy'] THEN 'both' WHEN 'tracerfy'=ANY(phone_sources) THEN 'tracerfy' WHEN 'batchdata'=ANY(phone_sources) THEN 'batchdata' ELSE 'other' END AS source_group,
  coalesce(phone_check,'not_recorded') AS check_group
 FROM public.conversation_logs
 WHERE type='call' AND direction='outbound' AND outcome IS NOT NULL AND coalesce(call_date,(created_at AT TIME ZONE 'UTC')::date) >= p_from)
SELECT jsonb_build_object(
 'total', (SELECT to_jsonb(t) FROM (SELECT count(*) AS calls, count(*) FILTER (WHERE answered) AS answered, count(*) FILTER (WHERE outcome='voicemail') AS voicemail, count(*) FILTER (WHERE outcome='no_answer') AS no_answer, count(DISTINCT lead_id) AS leads_called, count(DISTINCT lead_id) FILTER (WHERE answered) AS leads_reached FROM calls) t),
 'by_source', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.calls DESC, t."group"),'[]'::jsonb) FROM (SELECT source_group AS "group", count(*) AS calls, count(*) FILTER (WHERE answered) AS answered, count(*) FILTER (WHERE outcome='voicemail') AS voicemail, count(*) FILTER (WHERE outcome='no_answer') AS no_answer, count(DISTINCT lead_id) AS leads_called, count(DISTINCT lead_id) FILTER (WHERE answered) AS leads_reached FROM calls GROUP BY source_group) t),
 'by_check', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.calls DESC, t."group"),'[]'::jsonb) FROM (SELECT check_group AS "group", count(*) AS calls, count(*) FILTER (WHERE answered) AS answered, count(*) FILTER (WHERE outcome='voicemail') AS voicemail, count(*) FILTER (WHERE outcome='no_answer') AS no_answer, count(DISTINCT lead_id) AS leads_called, count(DISTINCT lead_id) FILTER (WHERE answered) AS leads_reached FROM calls GROUP BY check_group) t)); $$;
REVOKE ALL ON FUNCTION public.owner_phone_answer_stats(date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.owner_phone_answer_stats(date) TO service_role;

CREATE OR REPLACE FUNCTION public.owner_provider_dashboard(p_days integer DEFAULT 14) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE d integer := least(greatest(coalesce(p_days,14),1),90);
 today_start timestamptz := date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
 period_start timestamptz;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
period_start := today_start - make_interval(days => d-1);
RETURN jsonb_build_object(
 'generated_at', now(), 'days', d,
 'providers', (SELECT coalesce(jsonb_agg(jsonb_build_object('provider',s.provider,'daily_cap',s.daily_cap,'standard_cost',s.standard_cost,'advanced_cost',s.advanced_cost,
    'today',public.owner_provider_window_stats(s.provider,today_start),
    'period',public.owner_provider_window_stats(s.provider,period_start)) ORDER BY s.provider),'[]'::jsonb) FROM public.owner_provider_settings s),
 'daily', (SELECT coalesce(jsonb_agg(jsonb_build_object('day',x.day,'provider',x.provider,'live',x.live,'cached',x.cached,'errors',x.errors,'cost',x.cost) ORDER BY x.day,x.provider),'[]'::jsonb) FROM (
    SELECT g.day::date AS day, s.provider,
     count(u.id) FILTER (WHERE NOT u.cached AND u.status<>'capped') AS live,
     count(u.id) FILTER (WHERE u.cached) AS cached,
     count(u.id) FILTER (WHERE NOT u.cached AND u.status='error') AS errors,
     coalesce(sum(u.cost_estimate) FILTER (WHERE NOT u.cached AND u.status<>'error'),0) AS cost
    FROM generate_series(period_start AT TIME ZONE 'UTC', today_start AT TIME ZONE 'UTC', interval '1 day') g(day)
    CROSS JOIN public.owner_provider_settings s
    LEFT JOIN public.provider_usage u ON u.provider=s.provider AND u.created_at>=period_start AND (u.created_at AT TIME ZONE 'UTC')::date=g.day::date
    GROUP BY g.day, s.provider) x),
 'endpoints', (SELECT coalesce(jsonb_agg(jsonb_build_object('provider',x.provider,'endpoint',x.endpoint,'live',x.live,'success',x.success,'errors',x.errors,'found',x.found,'cost',x.cost,'avg_ms',x.avg_ms) ORDER BY x.provider,x.endpoint),'[]'::jsonb) FROM (
    SELECT provider, endpoint,
     count(*) FILTER (WHERE status<>'capped') AS live,
     count(*) FILTER (WHERE status='success') AS success,
     count(*) FILTER (WHERE status='error') AS errors,
     count(*) FILTER (WHERE outcome IN ('hit','name_match')) AS found,
     coalesce(sum(cost_estimate) FILTER (WHERE status<>'error'),0) AS cost,
     round(avg(duration_ms)) AS avg_ms
    FROM public.provider_usage WHERE NOT cached AND created_at>=period_start GROUP BY provider, endpoint) x),
 'errors', (SELECT coalesce(jsonb_agg(jsonb_build_object('provider',x.provider,'kind',x.kind,'count',x.n,'last_at',x.last_at) ORDER BY x.n DESC),'[]'::jsonb) FROM (
    SELECT provider, coalesce(error_kind,'not recorded') AS kind, count(*) AS n, max(created_at) AS last_at
    FROM public.provider_usage WHERE status='error' AND created_at>=period_start GROUP BY 1,2) x),
 'recent', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'created_at',x.created_at,'provider',x.provider,'endpoint',x.endpoint,'status',x.status,'cached',x.cached,'outcome',x.outcome,'cost',x.cost_estimate,'duration_ms',x.duration_ms,'error_kind',x.error_kind) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (
    SELECT * FROM public.provider_usage ORDER BY created_at DESC LIMIT 30) x))
 || jsonb_build_object('answers', public.owner_phone_answer_stats((period_start AT TIME ZONE 'UTC')::date));
END; $$;
REVOKE ALL ON FUNCTION public.owner_provider_dashboard(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.owner_provider_dashboard(integer) TO authenticated, service_role;