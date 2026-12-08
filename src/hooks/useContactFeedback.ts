import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type FeedbackReason = 'wrong_number' | 'wrong_person' | 'disconnected' | 'email_bounced' | 'correct';

export function useContactFeedback(leadId: string | undefined, field: 'owner' | 'phone' | 'email' | 'listing', value: string) {
  const [hidden, setHidden] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [wrongReports, setWrongReports] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setHidden(false);
    setCorrect(false);
    if (!value) return;
    (async () => {
      let ownQuery = supabase.from('lead_feedback').select('reason').eq('field', field).eq('value', value).order('created_at', { ascending: false }).limit(1);
      if (leadId) ownQuery = ownQuery.eq('lead_id', leadId);
      const [{ data: own }, { data: signals }] = await Promise.all([
        ownQuery,
        supabase.rpc('contact_feedback_signals', { p_values: [value] }),
      ]);
      if (cancelled) return;
      const reason = own?.[0]?.reason;
      setHidden(!!reason && reason !== 'correct');
      setCorrect(reason === 'correct');
      setWrongReports(signals?.[0]?.wrong_reports ?? 0);
      setLoaded(true);
    })().catch(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [leadId, field, value]);

  const report = useCallback(async (reason: FeedbackReason) => {
    if (!leadId || !value) return false;
    setBusy(true);
    const { error } = await supabase.from('lead_feedback').insert({ lead_id: leadId, field, value, reason });
    setBusy(false);
    if (error) return false;
    setHidden(reason !== 'correct');
    setCorrect(reason === 'correct');
    if (reason !== 'correct') setWrongReports(count => count + 1);
    window.dispatchEvent(new CustomEvent('brivano:owner-feedback', { detail: { leadId, reason } }));
    return true;
  }, [leadId, field, value]);

  return { hidden, correct, wrongReports, globallyDemoted: wrongReports >= 2, busy, loaded, report };
}
