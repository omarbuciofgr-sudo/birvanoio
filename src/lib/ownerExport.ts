import { verifySavedOwnerRows } from '@/lib/ownerVerification';
import { supabase } from '@/integrations/supabase/client';
import { fetchPhoneChecks, normalizeUsPhone, phoneExportColumns, type PhoneCheck } from '@/lib/phoneCompliance';
import { isNoLongerListed, listingContactRoleLabel, listingStatusLabel, ownerConfidenceBand, ownerEmails, ownerMatchLabel, ownerPhones, ownerScore } from '@/lib/ownerAccuracy';
import type { OwnerEmailDetail, OwnerPhoneDetail } from '@/lib/ownerContactTypes';

export type OwnerExportRow = {
  id?: string;
  rentcast_id?: string | null;
  external_id?: string | null;
  address?: string | null;
  business_name?: string | null;
  owner_name?: string | null;
  contact_name?: string | null;
  owner_match_status?: string | null;
  owner_match_source?: string | null;
  owner_phone?: string | null;
  phone?: string | null;
  all_phones?: Array<string | OwnerPhoneDetail> | null;
  owner_email?: string | null;
  email?: string | null;
  all_emails?: Array<string | OwnerEmailDetail> | null;
  skip_trace_confidence?: number | null;
  lead_score?: number | null;
  listing_status?: string | null;
  market_status?: string | null;
  last_verified_at?: string | null;
  listing_url?: string | null;
  source_url?: string | null;
  industry?: string | null;
  contact_accuracy_version?: number | null;
  source_type?: string | null;
  lead_type?: string | null;
  listing_contact_name?: string | null;
  listing_contact_phone?: string | null;
  listing_contact_role?: string | null;
  listing_contact_checked_at?: string | null;
};

function csvCell(value: unknown) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
function emailText(email: OwnerEmailDetail) { return `${email.address} (${email.status === 'valid' ? 'valid' : email.status === 'catch-all' ? 'catch-all / unverified' : 'unverified'}${email.differentName ? ', different name' : email.stale ? ', possibly stale' : ''})`; }

export async function buildOwnerAccuracyCsv(inputRows: OwnerExportRow[], excludeDnc = true): Promise<{ csv: string; count: number; excludedInactive: number }> {
  const rows = await verifySavedOwnerRows(inputRows.filter(row => !isNoLongerListed(row)));
  const excludedInactive = inputRows.length - rows.length;
  const phonesByRow = rows.map(row => ownerPhones({ owner_phone: row.owner_phone ?? row.phone, all_phones: row.all_phones }));
  const allPhones = phonesByRow.flat();
  const allEmails = rows.flatMap(row => ownerEmails({ owner_email: row.owner_email ?? row.email, all_emails: row.all_emails }));
  // The contact printed on the listing itself is exported in its own columns, under the same DNC rules.
  const listingPhones = rows.map(row => row.listing_contact_checked_at ? row.listing_contact_phone?.trim() || null : null);
  const checks = await fetchPhoneChecks([...allPhones.map(phone => phone.number), ...listingPhones.filter((p): p is string => !!p)]);
  const values = [...new Set([...allPhones.map(p => p.number), ...allEmails.map(e => e.address)])];
  const privateWrong = new Set<string>();
  const globalWrong = new Set<string>();
  for (let i = 0; i < values.length; i += 200) {
    const group = values.slice(i, i + 200);
    const [{ data: own }, { data: signals }] = await Promise.all([
      supabase.from('lead_feedback').select('value,reason').in('value', group).neq('reason', 'correct'),
      supabase.rpc('contact_feedback_signals', { p_values: group }),
    ]);
    for (const row of own ?? []) privateWrong.add(row.value);
    for (const row of signals ?? []) if (row.wrong_reports >= 2) globalWrong.add(row.value);
  }
  const availablePhone = (phone: OwnerPhoneDetail, check?: PhoneCheck) => {
    if (phone.hiddenBad || phone.tcpa || privateWrong.has(phone.number) || check?.suppressed || check?.tcpa_litigator) return null;
    return phoneExportColumns(phone.number, check, excludeDnc)[0] || null;
  };
  const header = ['Address', 'Owner name', 'Owner match', 'Owner match source', 'Best phone', 'Phone type', 'Phone score', 'Phone verified', 'Phone grade', 'Recently active', 'Other phones', 'Verified email(s)', 'Confidence', 'Score', 'Listing status', 'Verified on', 'DNC', 'DNC checked', 'Source URL', 'Listing contact', 'Listing phone', 'Listing contact role'];
  const output: unknown[][] = [header];
  rows.forEach((row, index) => {
    const generalBusinessLead = (row.industry && row.industry !== 'Real Estate') || (row.source_type && row.source_type !== 'real_estate_scraper') || (row.lead_type && !['person', 'fsbo', 'frbo', 'for_sale', 'for_rent', 'sale', 'rent'].includes(row.lead_type));
    const unverified = generalBusinessLead ? false : !['matched', 'partial', 'entity'].includes(row.owner_match_status ?? '');
    const phones = (unverified ? [] : phonesByRow[index]).sort((a, b) => Number(globalWrong.has(a.number)) - Number(globalWrong.has(b.number)));
    const best = phones.find(phone => !phone.lowConfidence && !phone.globalDemoted && !globalWrong.has(phone.number) && availablePhone(phone, checks[normalizeUsPhone(phone.number) ?? ''])) ?? null;
    const bestCheck = best ? checks[normalizeUsPhone(best.number) ?? ''] : undefined;
    const bestValue = best ? phoneExportColumns(best.number, bestCheck, excludeDnc) : ['', 'Not checked', ''];
    const others = best ? phones.filter(phone => phone.number !== best.number).map(phone => {
      const value = availablePhone(phone, checks[normalizeUsPhone(phone.number) ?? '']);
      return value ? `${value} (${phone.type || 'unknown'}${phone.score != null ? `, score ${phone.score}` : ''}${phone.lowConfidence ? ', low confidence' : ''}${phone.globalDemoted || globalWrong.has(phone.number) ? ', reported inaccurate' : ''})` : null;
    }).filter(Boolean).join('; ') : '';
    const emails = (unverified ? [] : ownerEmails({ owner_email: row.owner_email ?? row.email, all_emails: row.all_emails }).filter(email => !privateWrong.has(email.address) && !email.globalDemoted)).sort((a, b) => Number(globalWrong.has(a.address)) - Number(globalWrong.has(b.address)));
    const score = ownerScore({ skip_trace_confidence: row.skip_trace_confidence ?? row.lead_score });
    output.push([
      row.address ?? row.business_name ?? '', row.owner_name ?? row.contact_name ?? '', ownerMatchLabel(row.owner_match_status), row.owner_match_source ?? 'none',
      bestValue[0], best?.type ?? '', best?.score ?? '', best?.verifiedOwner ? 'Yes' : best?.trestle ? 'No' : 'Not checked', best?.trestle?.grade ?? '', best?.reachable === true ? 'Yes' : best ? 'No' : '', others,
      emails.map(emailText).join('; '), `${ownerConfidenceBand(score)} ${score}`, score,
      listingStatusLabel(row), row.last_verified_at ?? '', bestValue[1], bestValue[2], row.listing_url ?? row.source_url ?? '',
      row.listing_contact_checked_at ? row.listing_contact_name ?? '' : '', listingPhones[index] ? availablePhone({ number: listingPhones[index]! }, checks[normalizeUsPhone(listingPhones[index]) ?? '']) ?? '' : '', listingPhones[index] || row.listing_contact_checked_at && row.listing_contact_name ? listingContactRoleLabel(row.listing_contact_role) ?? '' : '',
    ]);
  });
  return { csv: output.map(row => row.map(csvCell).join(',')).join('\n'), count: rows.length, excludedInactive };
}

export function downloadOwnerCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}
