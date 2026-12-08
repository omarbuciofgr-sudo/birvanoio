REVOKE ALL ON TABLE public.email_verification_cache FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.email_verification_cache TO service_role;
