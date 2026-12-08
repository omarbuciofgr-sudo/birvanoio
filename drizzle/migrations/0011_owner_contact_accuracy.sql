ALTER TABLE public.scraped_leads
  ADD COLUMN IF NOT EXISTS owner_match_source text,
  ADD COLUMN IF NOT EXISTS owner_match_status text,
  ADD COLUMN IF NOT EXISTS listing_contact_name text,
  ADD COLUMN IF NOT EXISTS deed_owner_name text,
  ADD COLUMN IF NOT EXISTS owner_entity_name text,
  ADD COLUMN IF NOT EXISTS owner_confidence_breakdown jsonb,
  ADD COLUMN IF NOT EXISTS last_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS listing_status text;

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS owner_match_source text,
  ADD COLUMN IF NOT EXISTS owner_match_status text,
  ADD COLUMN IF NOT EXISTS owner_confidence_breakdown jsonb,
  ADD COLUMN IF NOT EXISTS last_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS listing_status text,
  ADD COLUMN IF NOT EXISTS all_phones jsonb,
  ADD COLUMN IF NOT EXISTS all_emails jsonb;

CREATE TABLE public.email_verification_cache (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  status text NOT NULL CHECK (status IN ('valid', 'catch-all', 'invalid', 'unknown')),
  sub_status text,
  source text NOT NULL DEFAULT 'zerobounce',
  checked_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.email_verification_cache TO service_role;
ALTER TABLE public.email_verification_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.lead_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  lead_id text NOT NULL CHECK (length(lead_id) BETWEEN 1 AND 500),
  field text NOT NULL CHECK (field IN ('owner', 'phone', 'email', 'listing')),
  value text NOT NULL CHECK (length(value) BETWEEN 1 AND 500),
  reason text NOT NULL CHECK (reason IN ('wrong_number', 'wrong_person', 'disconnected', 'email_bounced', 'correct')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.lead_feedback TO authenticated;
GRANT ALL ON public.lead_feedback TO service_role;
ALTER TABLE public.lead_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own contact feedback" ON public.lead_feedback
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users add own contact feedback" ON public.lead_feedback
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE INDEX lead_feedback_value_idx ON public.lead_feedback (value, reason);
CREATE INDEX lead_feedback_lead_idx ON public.lead_feedback (lead_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.contact_feedback_signals(p_values text[])
RETURNS TABLE(value text, wrong_reports integer, correct_reports integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT f.value,
    count(DISTINCT f.user_id) FILTER (WHERE f.reason <> 'correct')::integer AS wrong_reports,
    count(DISTINCT f.user_id) FILTER (WHERE f.reason = 'correct')::integer AS correct_reports
  FROM public.lead_feedback f
  WHERE f.value = ANY(p_values)
  GROUP BY f.value
$$;
REVOKE ALL ON FUNCTION public.contact_feedback_signals(text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.contact_feedback_signals(text[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_accuracy_analytics()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  WITH feedback AS MATERIALIZED (
    SELECT f.*,
      COALESCE(l.city, osr.listing_data->>'city', 'Unknown') AS city
    FROM public.lead_feedback f
    LEFT JOIN public.leads l
      ON f.lead_id ~ '^[0-9a-fA-F-]{36}$' AND l.id = f.lead_id::uuid
    LEFT JOIN public.owner_search_results osr
      ON osr.user_id = f.user_id AND osr.external_id = f.lead_id
  ), by_city AS (
    SELECT city,
      count(*) FILTER (WHERE reason = 'correct')::integer AS correct,
      count(DISTINCT user_id) FILTER (WHERE reason <> 'correct')::integer AS wrong
    FROM feedback GROUP BY city ORDER BY count(*) DESC LIMIT 50
  ), by_week AS (
    SELECT date_trunc('week', created_at)::date AS week,
      count(*) FILTER (WHERE reason = 'correct')::integer AS correct,
      count(DISTINCT user_id) FILTER (WHERE reason <> 'correct')::integer AS wrong
    FROM feedback GROUP BY 1 ORDER BY 1 DESC LIMIT 26
  ), bad_values AS (
    SELECT value, field,
      count(DISTINCT user_id)::integer AS reports,
      count(DISTINCT user_id) FILTER (WHERE reason = 'disconnected')::integer AS disconnected,
      count(DISTINCT user_id) FILTER (WHERE reason = 'email_bounced')::integer AS bounced
    FROM feedback
    WHERE reason <> 'correct'
    GROUP BY value, field HAVING count(DISTINCT user_id) >= 2
    ORDER BY count(DISTINCT user_id) DESC, value LIMIT 50
  )
  SELECT jsonb_build_object(
    'by_city', COALESCE((SELECT jsonb_agg(to_jsonb(c)) FROM by_city c), '[]'::jsonb),
    'by_week', COALESCE((SELECT jsonb_agg(to_jsonb(w)) FROM by_week w), '[]'::jsonb),
    'bad_values', COALESCE((SELECT jsonb_agg(to_jsonb(b)) FROM bad_values b), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.owner_accuracy_analytics() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_accuracy_analytics() TO authenticated, service_role;
