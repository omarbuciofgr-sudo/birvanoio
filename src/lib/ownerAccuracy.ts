import type { RentCastListing } from '@/lib/api/rentcastApi';
import type { OwnerEmailDetail, OwnerPhoneDetail } from '@/lib/ownerContactTypes';

export type OwnerMatchStatus = 'matched' | 'partial' | 'unverified' | 'entity';
export type OwnerConfidenceCheck = { label: string; points: number; passed: boolean };

export function ownerMatchLabel(status?: string | null): string {
  if (status === 'matched') return 'Matched';
  if (status === 'partial') return 'Partial';
  if (status === 'entity') return 'Entity';
  return 'Unverified';
}

export function ownerScore(row: { skip_trace_confidence?: number | null }): number {
  const score = Number(row.skip_trace_confidence ?? 0);
  return Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0;
}

export function ownerConfidenceBand(score: number): 'High' | 'Medium' | 'Low' {
  return score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';
}

export function ownerConfidenceChecks(row: { confidence_breakdown?: OwnerConfidenceCheck[] | null }): OwnerConfidenceCheck[] {
  return Array.isArray(row.confidence_breakdown) ? row.confidence_breakdown : [];
}

export function ownerPhones(row: { owner_phone?: string | null; all_phones?: Array<string | OwnerPhoneDetail> | null }): OwnerPhoneDetail[] {
  const values = [...(Array.isArray(row.all_phones) ? row.all_phones : []), ...(row.owner_phone ? [row.owner_phone] : [])];
  const phones = new Map<string, OwnerPhoneDetail>();
  for (const value of values) {
    const phone = typeof value === 'string' ? { number: value, type: 'unknown' } : value;
    if (!phone?.number) continue;
    const key = phone.number.replace(/\D/g, '') || phone.number;
    if (!phones.has(key)) phones.set(key, phone);
  }
  return [...phones.values()];
}

export function ownerEmails(row: { owner_email?: string | null; all_emails?: Array<string | OwnerEmailDetail> | null; email_validation_status?: string | null }): OwnerEmailDetail[] {
  if (row.email_validation_status === 'invalid') return [];
  const values = [...(Array.isArray(row.all_emails) ? row.all_emails : []), ...(row.owner_email ? [row.owner_email] : [])];
  const emails = new Map<string, OwnerEmailDetail>();
  for (const value of values) {
    const email = typeof value === 'string' ? { address: value } : value;
    if (!email?.address || email.status === 'invalid') continue;
    const key = email.address.toLowerCase();
    if (!emails.has(key)) emails.set(key, { ...email, address: key });
  }
  return [...emails.values()];
}

export function isNoLongerListed(row: { listing_status?: string | null; market_status?: string | null; status?: string | null }): boolean {
  return /no.longer|off.market|rented|sold|removed|inactive/i.test(`${row.listing_status ?? ''} ${row.market_status ?? ''} ${row.status ?? ''}`);
}

export function listingStatusLabel(row: { listing_status?: string | null; market_status?: string | null }): string {
  return isNoLongerListed(row) ? 'No longer listed' : row.listing_status === 'active' || row.market_status === 'on_market' ? 'Active' : 'Not checked';
}

export function ownerLeadId(row: RentCastListing): string {
  return row.imported_lead_id || row.rentcast_id || row.zpid || row.address || 'unknown';
}

export function contactsRequireReview(row: { owner_match_status?: string | null; contact_accuracy_version?: number | null }): boolean {
  return row.contact_accuracy_version !== 2 || row.owner_match_status === 'unverified';
}
