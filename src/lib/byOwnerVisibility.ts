import { ownerNameText } from '@/lib/ownerName';
import {
  hotpadsListingUrlLooksBuildingHub,
  isCorporateLandlordDisplayName,
  isQuasiPublicEntityDisplayName,
  rentalListingEmailIsPlatformPlaceholder,
  zillowFrboAddressImpliesManagedUnitToken,
  truliaDescriptionImpliesAgentOrMls,
  zillowFrboDescriptionImpliesManaged,
  zillowFrboPriceImpliesManaged,
} from '@/lib/realEstateOwnerFilter';

/**
 * BatchData returns parcel/title owners (e.g. CHICAGO TRANSIT AUTHOR). For by-owner table visibility,
 * prefer the original listing contact when that assessor name is quasi-public or FRBO-corporate.
 */
export function ownerNameForByOwnerTableFilter(listing: {
  owner_name?: unknown;
  scraped_listing_contact_name?: string | null;
  listing_contact_name?: string | null;
  skip_trace_assessor_name?: string | null;
  skip_trace_status?: string;
  source_platform?: string | null;
}): string {
  // Enriched owners (deed/entity/other person) never decide by-owner visibility: use the scraped listing contact.
  if (listing.skip_trace_status === 'success') {
    return (listing.scraped_listing_contact_name || listing.listing_contact_name || '').trim();
  }
  const assessor = (listing.skip_trace_assessor_name || '').trim();
  const strictFrbo = (listing.source_platform || '').toLowerCase() === 'zillow_frbo';
  if (
    listing.skip_trace_status === 'success' &&
    assessor &&
    (isQuasiPublicEntityDisplayName(assessor) ||
      (strictFrbo && isCorporateLandlordDisplayName(assessor, true)))
  ) {
    const kept = (listing.scraped_listing_contact_name || '').trim();
    if (kept) return kept;
  }
  return (ownerNameText(listing.owner_name) || '');
}

/**
 * By-owner table filter: hide PM/corporate display names.
 * Uses listing contact when skip trace stored a bad assessor name (e.g. CHICAGO TRANSIT AUTHOR) so the row does not disappear.
 */
function scrapedListingPassesByOwnerVisibility(listing: {
  owner_name?: unknown;
  listing_contact_name?: string | null;
  owner_email?: string | null;
  scraped_listing_contact_name?: string | null;
  skip_trace_assessor_name?: string | null;
  skip_trace_status?: string;
  source_platform?: string | null;
  description?: string | null;
  address?: string | null;
  price?: string | null;
  hp_strict_signal?: string | null;
  listing_url?: string | null;
  source_url?: string | null;
  trulia_strict_signal?: string | null;
  ac_strict_signal?: string | null;
}) {
  const nameForFilter = ownerNameForByOwnerTableFilter(listing);
  if (isQuasiPublicEntityDisplayName(nameForFilter)) return false;
  const sp = (listing.source_platform || '').toLowerCase();
  // Trulia FSBO: same strict table rules as rental by-owner scrapers (description / price / corporate names).
  const strictRentalByOwner =
    sp === 'zillow_frbo' || sp === 'hotpads' || sp === 'apartments' || sp === 'trulia';
  if (strictRentalByOwner && sp === 'trulia') {
    const serp = (listing as { scrape_serp_type?: string | null }).scrape_serp_type?.trim().toLowerCase();
    if (serp === 'fsbo') return true;
    const ts = (listing.trulia_strict_signal || '').trim().toLowerCase();
    if (ts === 'managed') return false;
    if (ts === 'owner') {
      if (isCorporateLandlordDisplayName(nameForFilter, true)) return false;
      if (truliaDescriptionImpliesAgentOrMls(listing.description)) return false;
      if (nameForFilter.includes(' | ')) {
        const right = nameForFilter.split('|').pop()!.trim();
        if (
          right.length > 2 &&
          /\b(llc|inc\.?|corp\.?|ltd\.?|realty|real\s+estate|properties|group|brokerage|realtors?|associates)\b/i.test(
            right,
          )
        ) {
          return false;
        }
      }
      return true;
    }
    // unknown / missing: "Name | Brokerage" from scraper merge
    if (nameForFilter.includes(' | ')) {
      const right = nameForFilter.split('|').pop()!.trim();
      if (
        right.length > 2 &&
        /\b(llc|inc\.?|corp\.?|ltd\.?|realty|real\s+estate|properties|group|brokerage|realtors?|associates)\b/i.test(
          right,
        )
      ) {
        return false;
      }
    }
    // fall through to description & corporate heuristics
  }
  if (strictRentalByOwner && sp === 'hotpads') {
    const serp = (listing as { scrape_serp_type?: string | null }).scrape_serp_type?.trim().toLowerCase();
    if (serp === 'full_city') return false;
    const hubUrl = listing.listing_url || listing.source_url;
    if (hotpadsListingUrlLooksBuildingHub(hubUrl)) return false;
    const hp = (listing.hp_strict_signal || '').trim().toLowerCase();
    if (hp === 'managed') return false;
    // By-owner SERP: trust Hotpads feed (same rules as pipeline save — not broad PM heuristics).
    return true;
  }
  if (strictRentalByOwner && sp === 'apartments') {
    const ac = (listing.ac_strict_signal || '').trim().toLowerCase();
    if (ac === 'managed') return false;
    if (ac === 'owner' && !isCorporateLandlordDisplayName(nameForFilter, true)) return true;
  }
  if (strictRentalByOwner && rentalListingEmailIsPlatformPlaceholder(listing.owner_email)) return false;
  if (strictRentalByOwner) {
    if (zillowFrboDescriptionImpliesManaged(listing.description)) return false;
    if (sp === 'trulia' && truliaDescriptionImpliesAgentOrMls(listing.description)) return false;
    if (zillowFrboPriceImpliesManaged(listing.price)) return false;
    if (zillowFrboAddressImpliesManagedUnitToken(listing.address)) return false;
  }
  return !isCorporateLandlordDisplayName(nameForFilter, strictRentalByOwner);
}

/**
 * By-owner visibility is decided only from the scraped listing. Enrichment (skip trace) never hides a row:
 * a row visible before enrichment stays visible, and enriched rows are judged on their original scraped contact/email.
 */
export function listingPassesByOwnerVisibility(listing: Parameters<typeof scrapedListingPassesByOwnerVisibility>[0] & {
  by_owner_visible_before_enrichment?: boolean;
  scraped_owner_email?: string | null;
}): boolean {
  if (listing.skip_trace_status !== 'success') return scrapedListingPassesByOwnerVisibility(listing);
  if (listing.by_owner_visible_before_enrichment === true) return true;
  return scrapedListingPassesByOwnerVisibility({
    ...listing,
    owner_name: listing.scraped_listing_contact_name || listing.listing_contact_name || '',
    owner_email: listing.scraped_owner_email ?? null,
    skip_trace_status: undefined,
  });
}

/** Core contact columns for saving any search row (enriched, unverified, entity or low confidence) to leads. */
export function scrapedLeadInsertFields(listing: any) {
  const emails = Array.isArray(listing.all_emails)
    ? listing.all_emails.map((e: any) => (typeof e === 'string' ? e : e?.address)).filter(Boolean)
    : listing.owner_email ? [listing.owner_email] : [];
  const phones = Array.isArray(listing.all_phones) ? listing.all_phones : listing.owner_phone ? [listing.owner_phone] : [];
  const raw = Number(listing.skip_trace_confidence ?? 0);
  return {
    full_name: ownerNameText(listing.owner_name) || listing.scraped_listing_contact_name || null,
    best_email: listing.owner_email || null,
    best_phone: listing.owner_phone || null,
    all_emails: emails,
    all_phones: phones,
    status: 'new' as const,
    confidence_score: Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0,
  };
}

/**
 * Owner search table: keep the tab and "best results" visibility a row had before an update (e.g. enrichment),
 * so enriching a row never moves it out of view.
 */
export function pinTableView<T extends object, C>(
  row: T,
  update: Partial<T>,
  category: (row: T) => C,
  visibleInBest: (row: T) => boolean,
): T & { table_category: C; table_visible_in_best: boolean } {
  const pinned = row as T & { table_category?: C; table_visible_in_best?: boolean };
  return {
    ...row,
    ...update,
    table_category: pinned.table_category ?? category(row),
    table_visible_in_best: pinned.table_visible_in_best ?? visibleInBest(row),
  };
}
