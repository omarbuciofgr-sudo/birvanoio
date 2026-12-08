REVOKE ALL ON public.owner_provider_cache FROM anon,authenticated;
GRANT ALL ON public.owner_provider_cache TO service_role;
REVOKE ALL ON public.provider_usage FROM anon,authenticated;
GRANT SELECT ON public.provider_usage TO authenticated;
GRANT ALL ON public.provider_usage TO service_role;
REVOKE ALL ON public.owner_provider_settings FROM anon,authenticated;
GRANT SELECT,UPDATE ON public.owner_provider_settings TO authenticated;
GRANT ALL ON public.owner_provider_settings TO service_role;