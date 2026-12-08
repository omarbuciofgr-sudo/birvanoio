CREATE OR REPLACE FUNCTION public.apply_owner_feedback_confidence()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  base_score integer;
  next_score integer;
  detail jsonb;
BEGIN
  IF NEW.reason <> 'correct' OR EXISTS (
    SELECT 1 FROM public.lead_feedback
    WHERE user_id = NEW.user_id AND lead_id = NEW.lead_id AND field = NEW.field AND value = NEW.value
      AND reason = 'correct' AND id <> NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  detail := jsonb_build_object('label', 'Confirmed correct by user feedback', 'points', 5, 'passed', true);

  UPDATE public.leads
  SET lead_score = least(100, COALESCE(lead_score, 0) + 5),
      owner_confidence_breakdown = COALESCE(owner_confidence_breakdown, '[]'::jsonb) || detail
  WHERE client_id = NEW.user_id AND id::text = NEW.lead_id;

  UPDATE public.scraped_leads s
  SET confidence_score = least(100, COALESCE(confidence_score, 0) + 5),
      owner_confidence_breakdown = COALESCE(owner_confidence_breakdown, '[]'::jsonb) || detail
  WHERE s.id::text = NEW.lead_id
    AND (
      public.has_role(NEW.user_id, 'admin')
      OR EXISTS (
        SELECT 1 FROM public.client_users cu
        WHERE cu.user_id = NEW.user_id AND cu.organization_id = s.assigned_to_org
      )
    );

  SELECT COALESCE((listing_data->>'skip_trace_confidence')::integer, (listing_data->>'confidence_score')::integer, 0)
  INTO base_score
  FROM public.owner_search_results
  WHERE user_id = NEW.user_id AND external_id = NEW.lead_id;

  IF FOUND THEN
    next_score := least(100, base_score + 5);
    UPDATE public.owner_search_results
    SET listing_data = listing_data
      || jsonb_build_object('skip_trace_confidence', next_score, 'confidence_score', next_score,
        'confidence_band', CASE WHEN next_score >= 70 THEN 'high' WHEN next_score >= 40 THEN 'medium' ELSE 'low' END,
        'confidence_breakdown', COALESCE(listing_data->'confidence_breakdown', '[]'::jsonb) || detail),
        updated_at = now()
    WHERE user_id = NEW.user_id AND external_id = NEW.lead_id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_owner_feedback_confidence() FROM public, anon;
