ALTER TABLE public.provider_usage ADD COLUMN outcome text, ADD COLUMN duration_ms integer, ADD COLUMN error_kind text;
UPDATE public.provider_usage SET outcome = CASE WHEN cost_estimate > 0 THEN 'hit' ELSE 'miss' END WHERE provider = 'tracerfy' AND status = 'success' AND NOT cached;
CREATE INDEX provider_usage_created_idx ON public.provider_usage(created_at DESC);

CREATE OR REPLACE FUNCTION public.reserve_owner_provider_call(p_provider text,p_endpoint text,p_lead_id text,p_cache_key text,p_advanced boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.owner_provider_cache; s public.owner_provider_settings; n integer; u uuid; o text;
BEGIN
IF p_provider NOT IN ('tracerfy','trestle') OR length(p_cache_key)>1000 THEN RAISE EXCEPTION 'Invalid provider request'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('owner_provider:'||p_provider));
SELECT * INTO c FROM public.owner_provider_cache WHERE provider=p_provider AND cache_key=p_cache_key;
IF c.expires_at>now() THEN
 IF c.response IS NULL THEN RETURN jsonb_build_object('allowed',false,'reason','in_progress'); END IF;
 o := CASE WHEN p_provider='tracerfy' THEN CASE WHEN c.response->>'hit'='true' THEN 'hit' ELSE 'miss' END
           WHEN c.response->>'nameMatch'='true' THEN 'name_match'
           WHEN c.response->>'nameMatch'='false' THEN 'name_mismatch'
           ELSE 'no_answer' END;
 INSERT INTO public.provider_usage(provider,endpoint,lead_id,cached,status,outcome) VALUES(p_provider,p_endpoint,p_lead_id,true,'cached',o);
 RETURN jsonb_build_object('allowed',false,'cached',true,'response',c.response);
END IF;
SELECT * INTO s FROM public.owner_provider_settings WHERE provider=p_provider;
SELECT count(*) INTO n FROM public.provider_usage WHERE provider=p_provider AND NOT cached AND status<>'capped' AND created_at >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
IF s.provider IS NULL OR n>=s.daily_cap THEN
 IF s.provider IS NOT NULL THEN INSERT INTO public.provider_usage(provider,endpoint,lead_id,cost_estimate,status) VALUES(p_provider,p_endpoint,p_lead_id,0,'capped'); END IF;
 RETURN jsonb_build_object('allowed',false,'reason','daily_cap');
END IF;
INSERT INTO public.provider_usage(provider,endpoint,lead_id,cost_estimate) VALUES(p_provider,p_endpoint,p_lead_id,CASE WHEN p_advanced THEN s.advanced_cost ELSE s.standard_cost END) RETURNING id INTO u;
INSERT INTO public.owner_provider_cache(provider,cache_key,response,expires_at) VALUES(p_provider,p_cache_key,NULL,now()+interval '2 minutes') ON CONFLICT(provider,cache_key) DO UPDATE SET response=NULL,expires_at=EXCLUDED.expires_at;
RETURN jsonb_build_object('allowed',true,'id',u);
END; $$;
REVOKE ALL ON FUNCTION public.reserve_owner_provider_call(text,text,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_owner_provider_call(text,text,text,text,boolean) TO service_role;

CREATE FUNCTION public.owner_provider_window_stats(p_provider text, p_from timestamptz) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
SELECT jsonb_build_object(
 'live', count(*) FILTER (WHERE NOT cached AND status<>'capped'),
 'cached', count(*) FILTER (WHERE cached),
 'capped', count(*) FILTER (WHERE status='capped'),
 'success', count(*) FILTER (WHERE NOT cached AND status='success'),
 'error', count(*) FILTER (WHERE NOT cached AND status='error'),
 'pending', count(*) FILTER (WHERE NOT cached AND status='reserved'),
 'hits', count(*) FILTER (WHERE NOT cached AND outcome='hit'),
 'misses', count(*) FILTER (WHERE NOT cached AND outcome='miss'),
 'name_match', count(*) FILTER (WHERE NOT cached AND outcome='name_match'),
 'name_mismatch', count(*) FILTER (WHERE NOT cached AND outcome='name_mismatch'),
 'no_answer', count(*) FILTER (WHERE NOT cached AND outcome='no_answer'),
 'cost', coalesce(sum(cost_estimate) FILTER (WHERE NOT cached AND status<>'error'),0),
 'avg_ms', round(avg(duration_ms) FILTER (WHERE NOT cached AND duration_ms IS NOT NULL)))
FROM public.provider_usage WHERE provider=p_provider AND created_at>=p_from; $$;
REVOKE ALL ON FUNCTION public.owner_provider_window_stats(text,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.owner_provider_window_stats(text,timestamptz) TO service_role;

CREATE FUNCTION public.owner_provider_dashboard(p_days integer DEFAULT 14) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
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
    SELECT * FROM public.provider_usage ORDER BY created_at DESC LIMIT 30) x));
END; $$;
REVOKE ALL ON FUNCTION public.owner_provider_dashboard(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.owner_provider_dashboard(integer) TO authenticated, service_role;