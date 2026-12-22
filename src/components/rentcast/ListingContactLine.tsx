import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { OwnerPhone } from '@/components/compliance/OwnerPhone';
import { listingContactRoleLabel, type ListingMatchRow } from '@/lib/ownerAccuracy';

/** The contact printed on the listing itself, shown before any looked-up contact. */
export function ListingContactLine({ row, leadId, hideDnc, actions, large }: { row: ListingMatchRow; leadId?: string; hideDnc?: boolean; actions?: boolean; large?: boolean }) {
  const name = row.listing_contact_name?.trim();
  const phone = row.listing_contact_phone?.trim();
  if (!row.listing_contact_checked_at || (!name && !phone)) return null;
  const role = listingContactRoleLabel(row.listing_contact_role);
  const tags = <>
    <Badge variant="secondary" className="text-[10px] font-normal">From listing</Badge>
    {role && <Tooltip><TooltipTrigger asChild><Badge tabIndex={0} variant="outline" className="text-[10px] font-normal">{role}</Badge></TooltipTrigger><TooltipContent>{row.listing_contact_role_reason ?? 'No role evidence saved'}</TooltipContent></Tooltip>}
  </>;
  // With call buttons the phone gets its own line; in a table row everything stays on one wrapping line.
  if (actions) return <div className="space-y-2" data-testid="listing-contact">
    <div className="flex flex-wrap items-center gap-1.5 text-xs">{name && <span className="text-base font-semibold">{name}</span>}{tags}</div>
    {phone && <OwnerPhone phone={phone} leadId={leadId} hideDnc={hideDnc} actions large={large} />}
  </div>;
  return <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs" data-testid="listing-contact">
    {name && <span className="font-medium">{name}</span>}
    {name && phone && <span aria-hidden className="text-muted-foreground">·</span>}
    {phone && <OwnerPhone phone={phone} leadId={leadId} hideDnc={hideDnc} />}
    {tags}
  </div>;
}
