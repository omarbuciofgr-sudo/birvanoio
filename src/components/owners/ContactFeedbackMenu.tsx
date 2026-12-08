import { Check, Flag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { FeedbackReason } from '@/hooks/useContactFeedback';

export function ContactFeedbackMenu({ field, busy, onReport }: { field: 'owner' | 'phone' | 'email'; busy: boolean; onReport: (reason: FeedbackReason) => Promise<boolean> }) {
  const report = async (reason: FeedbackReason, message: string) => {
    const ok = await onReport(reason);
    if (ok) toast.success(message);
    else toast.error('Could not save feedback. Please try again.');
  };
  return <Popover>
    <PopoverTrigger asChild><Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={event => event.stopPropagation()}><Flag className="h-3 w-3" />Report</Button></PopoverTrigger>
    <PopoverContent className="w-56 p-2" onClick={event => event.stopPropagation()}>
      <p className="mb-2 px-1 text-xs font-medium">How accurate is this {field === 'owner' ? 'owner' : field}?</p>
      <div className="grid gap-1">
        {field === 'phone' && <Button variant="ghost" size="sm" className="justify-start text-xs" disabled={busy} onClick={() => report('wrong_number', 'Wrong number reported and hidden for you')}>Wrong number</Button>}
        <Button variant="ghost" size="sm" className="justify-start text-xs" disabled={busy} onClick={() => report('wrong_person', 'Wrong person reported and hidden for you')}>Wrong person</Button>
        {field === 'phone' && <Button variant="ghost" size="sm" className="justify-start text-xs" disabled={busy} onClick={() => report('disconnected', 'Disconnected number reported and hidden for you')}>Disconnected</Button>}
        {field === 'email' && <Button variant="ghost" size="sm" className="justify-start text-xs" disabled={busy} onClick={() => report('email_bounced', 'Bounced email reported and hidden for you')}>Email bounced</Button>}
        <Button variant="ghost" size="sm" className="justify-start text-xs" disabled={busy} onClick={() => report('correct', 'Thanks — this confirmation boosts confidence')}>{busy ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}Correct / reached owner</Button>
      </div>
    </PopoverContent>
  </Popover>;
}
