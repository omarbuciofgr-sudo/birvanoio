CREATE OR REPLACE FUNCTION public.goal_day_counts(p_user_id uuid, p_tz text, p_days integer)
 RETURNS TABLE(day date, contacted integer, followups integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE tz text := COALESCE(NULLIF(p_tz, ''), 'America/Chicago');
BEGIN
  BEGIN PERFORM now() AT TIME ZONE tz; EXCEPTION WHEN others THEN tz := 'America/Chicago'; END;
  RETURN QUERY
  WITH days AS (
    SELECT generate_series((now() AT TIME ZONE tz)::date - (LEAST(GREATEST(p_days,1),120) - 1), (now() AT TIME ZONE tz)::date, interval '1 day')::date AS d
  ), c AS (
    SELECT COALESCE(cl.call_date, (cl.created_at AT TIME ZONE tz)::date) AS d, count(DISTINCT cl.lead_id)::int AS n
    FROM public.conversation_logs cl WHERE cl.client_id = p_user_id AND COALESCE(cl.direction,'outbound') = 'outbound' AND cl.type <> 'note'
    AND COALESCE(cl.call_date,(cl.created_at AT TIME ZONE tz)::date) >= (now() AT TIME ZONE tz)::date - LEAST(GREATEST(p_days,1),120)
    GROUP BY 1
  ), f AS (
    SELECT (fu.done_at AT TIME ZONE tz)::date AS d, count(*)::int AS n FROM public.lead_follow_ups fu
    WHERE fu.user_id = p_user_id AND fu.done_at IS NOT NULL AND fu.done_at >= now() - make_interval(days => LEAST(GREATEST(p_days,1),120) + 1) GROUP BY 1
  ) SELECT days.d, COALESCE(c.n,0), COALESCE(f.n,0) FROM days LEFT JOIN c ON c.d = days.d LEFT JOIN f ON f.d = days.d ORDER BY days.d;
END $function$

;
CREATE OR REPLACE FUNCTION public.mark_lead_contacted()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  -- A private note is not outreach: only calls and messages move New to Contacted.
  IF NEW.lead_id IS NOT NULL AND NEW.type IS DISTINCT FROM 'note' AND coalesce(NEW.direction, 'outbound') = 'outbound' THEN
    UPDATE public.leads SET status = 'contacted', updated_at = now()
    WHERE id = NEW.lead_id AND status = 'new';
  END IF;
  RETURN NEW;
END $function$;
