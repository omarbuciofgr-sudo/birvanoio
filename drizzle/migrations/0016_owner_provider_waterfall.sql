CREATE TABLE public.owner_provider_settings (provider text PRIMARY KEY CHECK(provider IN ('tracerfy','trestle')), daily_cap integer NOT NULL DEFAULT 500 CHECK(daily_cap BETWEEN 0 AND 100000), standard_cost numeric NOT NULL DEFAULT 0 CHECK(standard_cost>=0), advanced_cost numeric NOT NULL DEFAULT 0 CHECK(advanced_cost>=0));
GRANT SELECT,UPDATE ON public.owner_provider_settings TO authenticated; GRANT ALL ON public.owner_provider_settings TO service_role;
ALTER TABLE public.owner_provider_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin provider settings" ON public.owner_provider_settings FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
INSERT INTO public.owner_provider_settings(provider,standard_cost,advanced_cost) VALUES ('tracerfy',0.10,0.30),('trestle',0.03,0.03);
CREATE TABLE public.owner_provider_cache (provider text NOT NULL, cache_key text NOT NULL, response jsonb, expires_at timestamptz NOT NULL, PRIMARY KEY(provider,cache_key));
GRANT ALL ON public.owner_provider_cache TO service_role;
ALTER TABLE public.owner_provider_cache ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.provider_usage (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider text NOT NULL, endpoint text NOT NULL, lead_id text, cost_estimate numeric NOT NULL DEFAULT 0, cached boolean NOT NULL DEFAULT false, status text NOT NULL DEFAULT 'reserved', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.provider_usage TO authenticated; GRANT ALL ON public.provider_usage TO service_role;
ALTER TABLE public.provider_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read provider usage" ON public.provider_usage FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE INDEX provider_usage_daily_idx ON public.provider_usage(provider,created_at);
CREATE INDEX provider_usage_lead_idx ON public.provider_usage(lead_id);
ALTER TABLE public.leads ADD COLUMN owner_source text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.scraped_leads ADD COLUMN owner_source text[] NOT NULL DEFAULT '{}';
CREATE FUNCTION public.reserve_owner_provider_call(p_provider text,p_endpoint text,p_lead_id text,p_cache_key text,p_advanced boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.owner_provider_cache; s public.owner_provider_settings; n integer; u uuid;
BEGIN
IF p_provider NOT IN ('tracerfy','trestle') OR length(p_cache_key)>1000 THEN RAISE EXCEPTION 'Invalid provider request'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('owner_provider:'||p_provider));
SELECT * INTO c FROM public.owner_provider_cache WHERE provider=p_provider AND cache_key=p_cache_key;
IF c.expires_at>now() THEN
 IF c.response IS NULL THEN RETURN jsonb_build_object('allowed',false,'reason','in_progress'); END IF;
 INSERT INTO public.provider_usage(provider,endpoint,lead_id,cached,status) VALUES(p_provider,p_endpoint,p_lead_id,true,'cached');
 RETURN jsonb_build_object('allowed',false,'cached',true,'response',c.response);
END IF;
SELECT * INTO s FROM public.owner_provider_settings WHERE provider=p_provider;
SELECT count(*) INTO n FROM public.provider_usage WHERE provider=p_provider AND NOT cached AND created_at >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
IF s.provider IS NULL OR n>=s.daily_cap THEN RETURN jsonb_build_object('allowed',false,'reason','daily_cap'); END IF;
INSERT INTO public.provider_usage(provider,endpoint,lead_id,cost_estimate) VALUES(p_provider,p_endpoint,p_lead_id,CASE WHEN p_advanced THEN s.advanced_cost ELSE s.standard_cost END) RETURNING id INTO u;
INSERT INTO public.owner_provider_cache(provider,cache_key,response,expires_at) VALUES(p_provider,p_cache_key,NULL,now()+interval '2 minutes') ON CONFLICT(provider,cache_key) DO UPDATE SET response=NULL,expires_at=EXCLUDED.expires_at;
RETURN jsonb_build_object('allowed',true,'id',u);
END; $$;
REVOKE ALL ON FUNCTION public.reserve_owner_provider_call(text,text,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_owner_provider_call(text,text,text,text,boolean) TO service_role;