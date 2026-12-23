CREATE OR REPLACE FUNCTION public.record_owner_lookup_email_alert(
  p_kind text,
  p_message text,
  p_details jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_already_emailed boolean;
BEGIN
  IF p_kind NOT IN ('owner_lookup_fallback', 'owner_lookup_failed') THEN
    RAISE EXCEPTION 'Invalid owner lookup alert kind';
  END IF;

  INSERT INTO public.admin_alerts (kind, alert_date, message, details)
  VALUES (
    p_kind,
    (now() AT TIME ZONE 'utc')::date,
    p_message,
    jsonb_build_object('count', 1, 'latest', p_details, 'email_sent', false)
  )
  ON CONFLICT (kind, alert_date) DO UPDATE SET
    message = EXCLUDED.message,
    details = jsonb_build_object(
      'count', coalesce((public.admin_alerts.details->>'count')::integer, 0) + 1,
      'latest', EXCLUDED.details->'latest',
      'email_sent', coalesce((public.admin_alerts.details->>'email_sent')::boolean, false)
    )
  RETURNING (details->>'count')::integer,
    coalesce((details->>'email_sent')::boolean, false)
  INTO v_count, v_already_emailed;

  RETURN jsonb_build_object(
    'count', v_count,
    'should_email', NOT v_already_emailed,
    'alert_date', (now() AT TIME ZONE 'utc')::date
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_owner_lookup_email_alert(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_owner_lookup_email_alert(text, text, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.mark_owner_lookup_email_alert_sent(p_kind text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.admin_alerts
  SET details = jsonb_set(details, '{email_sent}', 'true'::jsonb, true)
  WHERE kind = p_kind
    AND alert_date = (now() AT TIME ZONE 'utc')::date
    AND p_kind IN ('owner_lookup_fallback', 'owner_lookup_failed');
$$;

REVOKE ALL ON FUNCTION public.mark_owner_lookup_email_alert_sent(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_owner_lookup_email_alert_sent(text) TO service_role;