ALTER TABLE public.conversation_logs ADD COLUMN IF NOT EXISTS dialed_phone text;

CREATE OR REPLACE FUNCTION public.stamp_call_phone_provenance()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE l record; e jsonb; target text; phones jsonb;
BEGIN
 NEW.phone_sources := NULL; NEW.phone_check := NULL;
 IF NEW.type IS DISTINCT FROM 'call' OR NEW.lead_id IS NULL THEN NEW.dialed_phone := NULL; RETURN NEW; END IF;
 SELECT phone, all_phones, owner_source INTO l FROM public.leads WHERE id = NEW.lead_id;
 IF NOT FOUND THEN NEW.dialed_phone := NULL; RETURN NEW; END IF;
 phones := CASE WHEN jsonb_typeof(l.all_phones)='array' THEN l.all_phones ELSE '[]'::jsonb END;
 target := NULLIF(public.normalize_phone(NEW.dialed_phone), '');
 -- Keep a dialed number only when it is one of this lead's own phones.
 IF target IS NOT NULL AND target IS DISTINCT FROM public.normalize_phone(l.phone) AND NOT EXISTS (
   SELECT 1 FROM jsonb_array_elements(phones) x
   WHERE public.normalize_phone(CASE WHEN jsonb_typeof(x)='object' THEN x->>'number' ELSE x#>>'{}' END) = target) THEN
  target := NULL;
 END IF;
 NEW.dialed_phone := target;
 target := coalesce(target, NULLIF(public.normalize_phone(l.phone), ''));
 IF target IS NOT NULL THEN
  SELECT x INTO e FROM jsonb_array_elements(phones) x WHERE jsonb_typeof(x)='object' AND public.normalize_phone(x->>'number') = target LIMIT 1;
 END IF;
 IF e IS NOT NULL AND jsonb_typeof(e->'sources')='array' THEN NEW.phone_sources := ARRAY(SELECT jsonb_array_elements_text(e->'sources'));
 ELSE NEW.phone_sources := coalesce(l.owner_source,'{}'); END IF;
 NEW.phone_check := CASE WHEN e->>'verifiedOwner'='true' THEN 'verified' WHEN jsonb_typeof(e->'trestle')='object' THEN 'checked' ELSE 'not_checked' END;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.keep_call_phone_provenance()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
 NEW.dialed_phone := OLD.dialed_phone; NEW.phone_sources := OLD.phone_sources; NEW.phone_check := OLD.phone_check;
 RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS conversation_logs_keep_phone ON public.conversation_logs;
CREATE TRIGGER conversation_logs_keep_phone BEFORE UPDATE ON public.conversation_logs FOR EACH ROW EXECUTE FUNCTION public.keep_call_phone_provenance();

DROP FUNCTION IF EXISTS public.log_tracked_call(uuid, text, date, text, text, date);
CREATE FUNCTION public.log_tracked_call(p_lead_id uuid, p_outcome text, p_call_date date DEFAULT NULL, p_note text DEFAULT NULL, p_next_step text DEFAULT NULL, p_follow_up_date date DEFAULT NULL, p_dialed_phone text DEFAULT NULL, p_duration_seconds integer DEFAULT NULL)
 RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); tz text; today date; record_id uuid; blocked boolean; saved_phone text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
  SELECT timezone INTO tz FROM public.profiles WHERE user_id = uid;
  today := (now() AT TIME ZONE COALESCE(NULLIF(tz, ''), 'America/Chicago'))::date;
  IF p_outcome NOT IN ('no_answer','voicemail','conversation','not_interested','appointment_set','do_not_call') OR p_outcome IS NULL THEN RAISE EXCEPTION 'Choose a call outcome.'; END IF;
  IF COALESCE(p_call_date, today) > today THEN RAISE EXCEPTION 'Call date cannot be in the future.'; END IF;
  SELECT do_not_contact INTO blocked FROM public.leads WHERE id = p_lead_id AND client_id = uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lead not available.'; END IF;
  IF p_follow_up_date IS NOT NULL AND p_follow_up_date < COALESCE(p_call_date, today) THEN RAISE EXCEPTION 'Follow-up cannot be before the call.'; END IF;
  INSERT INTO public.conversation_logs (client_id, lead_id, type, direction, outcome, content, call_date, next_step, follow_up_date, dialed_phone, duration_seconds)
  VALUES (uid, p_lead_id, 'call', 'outbound', p_outcome, NULLIF(left(trim(p_note),500),''), COALESCE(p_call_date,today), CASE WHEN p_outcome = 'do_not_call' THEN 'Do not contact' ELSE NULLIF(left(trim(p_next_step),1000),'') END, CASE WHEN p_outcome = 'do_not_call' OR blocked THEN NULL ELSE p_follow_up_date END,
    NULLIF(trim(p_dialed_phone),''), CASE WHEN p_duration_seconds BETWEEN 0 AND 86400 THEN p_duration_seconds END)
  RETURNING id, dialed_phone INTO record_id, saved_phone;
  IF NULLIF(trim(p_dialed_phone),'') IS NOT NULL AND saved_phone IS NULL THEN RAISE EXCEPTION 'That number is not on this lead.'; END IF;
  IF p_outcome = 'do_not_call' THEN
    UPDATE public.leads SET do_not_contact = true, do_not_contact_at = now(), do_not_contact_reason = 'Asked not to be called' WHERE id = p_lead_id AND client_id = uid;
  ELSIF p_outcome = 'appointment_set' THEN
    UPDATE public.leads SET status = 'appointment_set' WHERE id = p_lead_id AND client_id = uid;
  END IF;
  IF p_follow_up_date IS NOT NULL AND p_outcome <> 'do_not_call' AND NOT COALESCE(blocked,false) THEN
    INSERT INTO public.lead_follow_ups (user_id, lead_id, due_date, note, channel)
    VALUES (uid, p_lead_id, p_follow_up_date, COALESCE(NULLIF(left(trim(p_next_step),1000),''), NULLIF(left(trim(p_note),500),''), replace(p_outcome,'_',' ')), 'call');
  END IF;
  RETURN record_id;
END $function$;
REVOKE ALL ON FUNCTION public.log_tracked_call(uuid, text, date, text, text, date, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_tracked_call(uuid, text, date, text, text, date, text, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_recent_tracked_calls(p_from date)
 RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC), '[]'::jsonb) FROM (
 SELECT c.id, c.created_at, c.call_date, c.lead_id, l.business_name AS lead_name, l.contact_name AS owner_name,
  right(coalesce(c.dialed_phone, public.normalize_phone(l.phone)), 4) AS phone_last4, (c.dialed_phone IS NOT NULL) AS dialed,
  CASE WHEN c.phone_sources @> ARRAY['batchdata','tracerfy'] THEN 'both' WHEN 'tracerfy'=ANY(c.phone_sources) THEN 'tracerfy' WHEN 'batchdata'=ANY(c.phone_sources) THEN 'batchdata' ELSE 'other' END AS source_group,
  coalesce(c.phone_check,'not_recorded') AS check_group, c.outcome, public.call_outcome_answered(c.outcome) AS answered, c.duration_seconds
 FROM public.conversation_logs c LEFT JOIN public.leads l ON l.id = c.lead_id
 WHERE c.type='call' AND c.direction='outbound' AND c.outcome IS NOT NULL AND coalesce(c.call_date,(c.created_at AT TIME ZONE 'UTC')::date) >= p_from
 ORDER BY c.created_at DESC LIMIT 30) t
$function$;
REVOKE ALL ON FUNCTION public.owner_recent_tracked_calls(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owner_recent_tracked_calls(date) TO service_role;
REVOKE ALL ON FUNCTION public.keep_call_phone_provenance() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.owner_provider_dashboard(p_days integer DEFAULT 14)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
 || jsonb_build_object('answers', public.owner_phone_answer_stats((period_start AT TIME ZONE 'UTC')::date)
    || jsonb_build_object('recent', public.owner_recent_tracked_calls((period_start AT TIME ZONE 'UTC')::date)));
END; $function$;