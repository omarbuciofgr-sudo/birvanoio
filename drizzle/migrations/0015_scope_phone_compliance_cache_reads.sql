CREATE TABLE public.phone_compliance_access (
  user_id uuid NOT NULL,
  phone text NOT NULL,
  PRIMARY KEY (user_id, phone)
);
GRANT SELECT ON public.phone_compliance_access TO authenticated;
GRANT ALL ON public.phone_compliance_access TO service_role;
ALTER TABLE public.phone_compliance_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own phone check access" ON public.phone_compliance_access
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY "Signed-in readers of phone compliance" ON public.phone_compliance_checks;
CREATE POLICY "Read previously requested phone checks" ON public.phone_compliance_checks
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.phone_compliance_access a
      WHERE a.user_id = (SELECT auth.uid()) AND a.phone = phone_compliance_checks.phone)
  );
REVOKE ALL ON public.phone_compliance_checks FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.phone_compliance_checks FROM authenticated;
GRANT SELECT ON public.phone_compliance_checks TO authenticated;
GRANT ALL ON public.phone_compliance_checks TO service_role;