import type { RentCastListing } from '@/lib/api/rentcastApi';
import type { OwnerEmailDetail, OwnerPhoneDetail } from '@/lib/ownerContactTypes';
import {
  hotpadsListingUrlLooksBuildingHub, isCorporateLandlordDisplayName, isQuasiPublicEntityDisplayName,
  rentalListingEmailIsPlatformPlaceholder, truliaDescriptionImpliesAgentOrMls,
  zillowFrboAddressImpliesManagedUnitToken, zillowFrboDescriptionImpliesManaged, zillowFrboPriceImpliesManaged,
} from './realEstateOwnerFilter';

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

export type ListingMatchRow = RentCastListing & {
  description?: string | null;
  scraped_listing_contact_phone?: string | null;
  scraped_owner_email?: string | null;
  /** Preserve original evidence during an in-place contact enrichment. */
  listing_match_before_lookup?: number;
};

function listingContact(row: ListingMatchRow) {
  const unchecked = row.skip_trace_confidence == null && !row.enriched_at && row.contact_accuracy_version !== 2;
  const name = row.scraped_listing_contact_name ?? row.listing_contact_name ?? (unchecked ? row.owner_name : null);
  const phone = row.scraped_listing_contact_phone ?? row.listing_contact_phone ?? (unchecked ? row.owner_phone : null);
  return {
    name: typeof name === 'string' ? name.trim().toLowerCase().replace(/\s+/g, ' ') : '',
    phone: typeof phone === 'string' ? phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '') : '',
    email: row.scraped_owner_email ?? (unchecked ? row.owner_email : null),
  };
}

function listingReasons(raw: ListingMatchRow['reason_codes']): string[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* Older rows also use comma-separated codes. */ }
  return raw.split(',').map(code => code.trim());
}

/** The listing's own "Listed by" block names an agent, broker or management company (or a company-like name). */
export function listingContactIsManaged(row: Pick<ListingMatchRow, 'listing_contact_role' | 'listing_contact_name' | 'listing_contact_checked_at'>): boolean {
  if (row.listing_contact_role === 'agent' || row.listing_contact_role === 'management') return true;
  const name = row.listing_contact_checked_at ? row.listing_contact_name : null;
  return !!name && (isCorporateLandlordDisplayName(name, true) || isQuasiPublicEntityDisplayName(name));
}

/** The owner's own number from the listing; an agent's or manager's number is never offered as the owner's. */
export function ownerListingPhone(row: { listing_contact_phone?: string | null; listing_contact_role?: string | null; listing_contact_checked_at?: string | null }): string | null {
  if (!row.listing_contact_checked_at || row.listing_contact_role === 'agent' || row.listing_contact_role === 'management') return null;
  return row.listing_contact_phone?.trim() || null;
}

export function listingContactRoleLabel(role?: string | null): string | null {
  return role === 'owner' ? 'Property owner' : role === 'agent' ? 'Agent' : role === 'management' ? 'Management company' : null;
}

/** Under 40, or the listing itself names an agent or manager. Rows are tagged, never hidden. */
export function listingLikelyManaged(row: ListingMatchRow, score: number): boolean {
  return score < 40 || listingContactIsManaged(row);
}

/** Listing evidence only; flat provider confidence_score is deliberately ignored. */
export function listingMatchScore(row: ListingMatchRow, searchRows: readonly ListingMatchRow[] = [row]): number {
  if (Number.isFinite(row.listing_match_before_lookup)) {
    const pinned = Math.max(0, Math.min(100, Math.round(row.listing_match_before_lookup!)));
    // The pin predates the listing's "Listed by" contact; an agent or manager there still lowers the score once.
    return listingContactIsManaged(row) ? Math.min(pinned, listingMatchScore({ ...row, listing_match_before_lookup: undefined }, searchRows)) : pinned;
  }
  const reasons = listingReasons(row.reason_codes);
  let score = reasons.includes('ZILLOW_BY_OWNER') || reasons.includes('ZILLOW_OWNER_POSTED') ? 70 : 50;
  const type = (row.property_type ?? '').toLowerCase().replace(/([a-z])[-_]([a-z])/g, '$1 $2').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(single family|townhouse|townhome|condo|condominium)$/.test(type) || /^multi ?family(?:\s*\(2\s*[–-]\s*4 units\))?$/.test(type)) score += 10;
  if (type === 'apartment' && /\b(?:apt|unit|ste)\b|#/i.test(row.address ?? row.address_line1 ?? '')) score -= 20;
  const contact = listingContact(row);
  const description = row.description ?? row.listing_text_signals?.snippet;
  const managed = Boolean(row.listing_agent_name?.trim()) || listingContactIsManaged(row) ||
    isCorporateLandlordDisplayName(contact.name, true) || isQuasiPublicEntityDisplayName(contact.name) ||
    rentalListingEmailIsPlatformPlaceholder(contact.email) || zillowFrboDescriptionImpliesManaged(description) ||
    truliaDescriptionImpliesAgentOrMls(description) || zillowFrboPriceImpliesManaged(row.price == null ? null : String(row.price)) ||
    zillowFrboAddressImpliesManagedUnitToken(row.address) || hotpadsListingUrlLooksBuildingHub(row.listing_url ?? row.source_url);
  if (managed) score -= 30;
  // Count listings, not duplicate occurrences of one listing or blank fields.
  const seen = new Set<string>();
  let names = 0, phones = 0;
  for (const candidate of searchRows) {
    const id = candidate.rentcast_id || candidate.zpid || candidate.address;
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    const other = listingContact(candidate);
    if (contact.name && other.name === contact.name) names++;
    if (contact.phone && other.phone === contact.phone) phones++;
  }
  if (names >= 3 || phones >= 3) score -= 25;
  if (row.days_on_market != null && Number.isFinite(Number(row.days_on_market)) && Number(row.days_on_market) >= 0 && Number(row.days_on_market) <= 7) score += 5;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function hasContactScore(row: ListingMatchRow): boolean {
  return row.skip_trace_confidence != null && Number.isFinite(Number(row.skip_trace_confidence));
}

export function listingResultScore(row: ListingMatchRow, searchRows: readonly ListingMatchRow[] = [row]): number {
  const listing = listingMatchScore(row, searchRows);
  if (!hasContactScore(row)) return listing;
  const contact = Math.max(0, Math.min(100, Number(row.skip_trace_confidence)));
  let score = Math.round(0.5 * listing + 0.5 * contact);
  if (row.owner_match_status === 'matched') score = Math.max(80, score);
  if (row.owner_match_status === 'entity' || row.owner_match_status === 'unverified') score = Math.min(60, score);
  return score;
}

export function listingResultCategory(row: ListingMatchRow, searchRows: readonly ListingMatchRow[] = [row]): 'sale-strong' | 'sale-possible' | 'rental-strong' | 'rental-possible' {
  return `${row.listing_kind === 'sale' ? 'sale' : 'rental'}-${listingResultScore(row, searchRows) >= 70 ? 'strong' : 'possible'}`;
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
  // Emails in another person's name stay available but always come last.
  return [...emails.values()].sort((a, b) => Number(!!a.differentName) - Number(!!b.differentName));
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
