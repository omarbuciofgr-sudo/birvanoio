import { useState } from 'react';
import { AlertTriangle, ChevronDown, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { OwnerPhone } from '@/components/compliance/OwnerPhone';
import { OwnerEmail } from '@/components/owners/OwnerEmail';
import { OwnerConfidenceBadge } from '@/components/owners/OwnerConfidenceBadge';
import { ContactFeedbackMenu } from '@/components/owners/ContactFeedbackMenu';
import { useContactFeedback } from '@/hooks/useContactFeedback';
import { contactsRequireReview, ownerEmails, ownerLeadId, ownerMatchLabel, ownerPhones } from '@/lib/ownerAccuracy';
import type { RentCastListing } from '@/lib/api/rentcastApi';
import { ListingContactLine } from './ListingContactLine';

export function OwnerContactSuccess({ row, dnc = false }: { row: RentCastListing; dnc?: boolean }) {
  const [showUnverified, setShowUnverified] = useState(false);
  const leadId = ownerLeadId(row);
  const ownerName = typeof row.owner_name === 'string' ? row.owner_name : '';
  const ownerFeedback = useContactFeedback(leadId, 'owner', ownerName);
  const phones = ownerPhones(row);
  const primaryPhones = phones.filter(phone => !phone.lowConfidence && !phone.hiddenBad);
  const lowConfidencePhones = phones.filter(phone => phone.lowConfidence && !phone.hiddenBad);
  const hiddenPhones = phones.filter(phone => phone.hiddenBad && !phone.tcpa);
  const emails = ownerEmails(row);
  const review = contactsRequireReview(row);
  const hasContacts = phones.length > 0 || emails.length > 0;

  // Only the listing's own phone is known: the provider lookup found nothing and nothing was charged.
  if (row.contact_source === 'listing' && !hasContacts) return <div className="space-y-4" aria-live="polite">
    <p className="font-semibold text-primary">Phone number from the listing</p>
    <ListingContactLine row={row} leadId={leadId} actions large />
    <p className="text-sm text-muted-foreground">This is the contact shown on the listing itself. We found no other contact info for this owner, so no lookup or credits were charged.</p>
    {dnc && <p className="text-sm text-destructive">Do not contact. Call and Text are unavailable.</p>}
  </div>;

  return <div className="space-y-4" aria-live="polite">
    <ListingContactLine row={row} leadId={leadId} />
    <div className="flex flex-wrap items-center gap-2">
      <p className={`font-semibold ${review ? 'text-amber-700 dark:text-amber-400' : 'text-primary'}`}>{review ? 'Owner not verified' : row.owner_match_status === 'entity' ? 'Entity owner' : 'Owner contact found.'}</p>
      <Badge variant="outline">Owner match: {ownerMatchLabel(row.owner_match_status)}</Badge>
      <OwnerConfidenceBadge row={row} leadId={leadId} />
      {ownerFeedback.correct && <Badge variant="secondary"><UserCheck className="mr-1 h-3 w-3" />Reached owner</Badge>}
      {ownerName && <ContactFeedbackMenu field="owner" busy={ownerFeedback.busy} onReport={ownerFeedback.report} />}
    </div>
    {row.owner_entity_name && <p className="text-sm">Entity: <span className="font-medium">{row.owner_entity_name}</span>{row.entity_contact_name ? <> · Identified contact: <span className="font-medium">{row.entity_contact_name}</span></> : null}</p>}
    {review && hasContacts && !showUnverified ? <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3">
      <p className="text-sm">The returned contacts could not be matched to {ownerName || 'the listing owner'}. They are hidden to avoid contacting the wrong person.</p>
      <Button variant="outline" size="sm" className="mt-3 min-h-11" onClick={() => setShowUnverified(true)}>Show unverified contacts</Button>
    </div> : null}
    {(review && showUnverified) && <p className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4 shrink-0" />Low confidence: these contacts did not match the listing or deed owner. Verify the person independently before contacting them.</p>}
    {(!review || showUnverified) && <>
      {primaryPhones.length ? <div className="space-y-3">
        <p className="text-xs text-muted-foreground">Phone numbers</p>
        {primaryPhones.map(phone => <OwnerPhone key={phone.number} phone={phone.number} phoneDetails={phones} leadId={leadId} blocked={dnc} actions large />)}
      </div> : <p className="text-sm text-muted-foreground">Phone number not available.</p>}
      {lowConfidencePhones.length > 0 && <Collapsible>
        <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="min-h-11 gap-1 px-0 text-xs"><ChevronDown className="h-3 w-3" />Other numbers, low confidence ({lowConfidencePhones.length})</Button></CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 rounded-md border border-border p-3">{lowConfidencePhones.map(phone => <div key={phone.number}><OwnerPhone phone={phone.number} phoneDetails={phones.map(p => ({ ...p, lowConfidence: false }))} leadId={leadId} blocked={dnc} actions /></div>)}</CollapsibleContent>
      </Collapsible>}
      {hiddenPhones.length > 0 && <details><summary className="text-xs text-muted-foreground">Hidden, likely bad ({hiddenPhones.length})</summary>{hiddenPhones.map(phone => <OwnerPhone key={phone.number} phone={phone.number} phoneDetails={phones} leadId={leadId} blocked={dnc} />)}</details>}
      {emails.length ? <div className="space-y-3"><p className="text-xs text-muted-foreground">Verified and unverified emails</p>{emails.map(email => <OwnerEmail key={email.address} email={email} leadId={leadId} />)}</div> : <p className="text-sm text-muted-foreground">Email not available. Invalid addresses are hidden.</p>}
    </>}
    {dnc && <p className="text-sm text-destructive">Do not contact. Call and Text are unavailable.</p>}
  </div>;
}
