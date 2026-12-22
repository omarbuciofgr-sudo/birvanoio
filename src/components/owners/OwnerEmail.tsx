import { Copy, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useContactFeedback } from '@/hooks/useContactFeedback';
import { ContactFeedbackMenu } from './ContactFeedbackMenu';
import type { OwnerEmailDetail } from '@/lib/ownerContactTypes';

export function OwnerEmail({ email, leadId, actions = true }: { email: string | OwnerEmailDetail; leadId?: string; actions?: boolean }) {
  const detail = typeof email === 'string' ? { address: email } : email;
  const feedback = useContactFeedback(leadId, 'email', detail.address);
  if (detail.status === 'invalid' || feedback.hidden) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(detail.address); toast.success('Copied'); }
    catch { toast.error('Could not copy email'); }
  };
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-1.5">
      <a className="break-all text-sm font-medium text-primary hover:underline" href={`mailto:${detail.address}`}>{detail.address}</a>
      {(detail.status === 'catch-all' || detail.status === 'unknown' || detail.status === 'unverified' || !detail.status) && <Badge variant="outline">Unverified</Badge>}
      {detail.status === 'valid' && <Badge variant="secondary">Valid email</Badge>}
      {detail.sources?.includes('batchdata') && detail.sources.includes('tracerfy') && <Badge variant="outline">Confirmed by 2 sources</Badge>}
      {detail.differentName && <Badge variant="outline">Different name</Badge>}
      {detail.stale && !detail.differentName && <Badge variant="outline">Possibly stale</Badge>}
      {feedback.globallyDemoted && <Badge variant="outline">Reported inaccurate</Badge>}
      {feedback.correct && <Badge variant="secondary">Confirmed</Badge>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">
      <Button variant="outline" className="min-h-11" onClick={() => void copy()}><Copy className="mr-2 h-4 w-4" />Copy email</Button>
      <Button variant="outline" className="min-h-11" asChild><a href={`mailto:${detail.address}`}><Mail className="mr-2 h-4 w-4" />Email</a></Button>
    </div>}
    {leadId && !actions && <ContactFeedbackMenu field="email" busy={feedback.busy} onReport={feedback.report} />}
  </div>;
}
