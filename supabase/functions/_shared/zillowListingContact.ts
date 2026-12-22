// The "Listed by" contact Zillow shows on a listing's own page (name, phone, owner vs agent/manager).
// Fetched once per zpid and cached for 30 days; no skip-trace provider is called and nothing is charged.
import { isEntityOwner } from './ownerAccuracy.ts';

export type ListingContactRole = 'owner' | 'agent' | 'management' | 'unknown';
export interface ListingContact { name: string | null; phone: string | null; role: ListingContactRole; business: string | null; roleReason?: string; roleEvidence?: RoleEvidence }

const COMPANY = /\b(property|properties|management|mgmt|managers?|realty|realtors?|real estate|rentals?|leasing|homes|housing|group|associates|brokers?|brokerage|apartments?|residential|investments?|investors?|holdings|capital|partners|company|corp|inc|llc|llp|ltd|team|agency|services|solutions|enterprises|communities|living)\b/i;
const GENERIC = /^(the )?(property )?(owner|landlord|lister|seller|manager)s?$/i;

const clean = (value: unknown): string | null => typeof value === 'string' && value.replace(/\s+/g, ' ').trim() ? value.replace(/\s+/g, ' ').trim() : null;
export const tenDigits = (value: unknown): string => {
  const digits = typeof value === 'string' ? value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '') : '';
  return digits.length === 10 ? digits : '';
};
const formatPhone = (value: unknown): string | null => {
  const d = tenDigits(value);
  return d ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : null;
};

export function isCompanyContactName(name?: string | null): boolean {
  return !!name && (isEntityOwner(name) || COMPANY.test(name));
}
export const isManagedListingRole = (role?: unknown): boolean => role === 'agent' || role === 'management';
/** A listing shows only a first name ("Mai"): usable for a partial match, never as a full name. */
export const isFirstNameOnly = (name?: string | null): boolean => !!name && /^[A-Za-z'’-]{3,}$/.test(name.trim());

export interface RoleEvidence { agentBadgeType?: string | null; label?: string | null; licenseNumber?: string | null; byOwner?: boolean }
export function byOwnerListing(listing: Record<string, any>): boolean {
  const raw = listing.reason_codes;
  const codes = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw : [];
  return codes.includes('ZILLOW_BY_OWNER') || codes.includes('ZILLOW_OWNER_POSTED');
}

/** Profile URLs are not evidence: individual Rental Manager landlords have them too. */
export function listingContactDecision(input: { name?: string | null; business?: string | null; label?: string | null; agentBadge?: boolean; agentBadgeType?: string | null; licenseNumber?: string | null; byOwner?: boolean }): { role: ListingContactRole; roleReason: string } {
  const label = (input.label ?? '').toLowerCase().replace(/_/g, ' ');
  if (input.agentBadge || /\b(agent|broker|realtor)\b/i.test((input.agentBadgeType ?? '').replace(/_/g, ' '))) return { role: 'agent', roleReason: 'agent badge' };
  if (/\b(agent|broker|realtor)\b/.test(label)) return { role: 'agent', roleReason: 'listed-by label' };
  if (clean(input.licenseNumber)) return { role: 'agent', roleReason: 'license number' };
  if (clean(input.business)) return { role: /\b(realty|realtors?|brokerage|brokers?)\b/i.test(input.business!) ? 'agent' : 'management', roleReason: 'business name' };
  if (isCompanyContactName(input.name)) return { role: 'management', roleReason: 'company-like name' };
  if (/manage|company|builder|bank|lender/.test(label)) return { role: 'management', roleReason: 'listed-by label' };
  if (input.byOwner) return { role: 'owner', roleReason: 'by-owner filter' };
  if (/owner|landlord/.test(label)) return { role: 'owner', roleReason: 'listed-by label' };
  return input.name ? { role: 'owner', roleReason: 'individual contact, no agent evidence' } : { role: 'unknown', roleReason: 'no role evidence' };
}
export function listingContactRole(input: Parameters<typeof listingContactDecision>[0]): ListingContactRole {
  return listingContactDecision(input).role;
}

/** Re-decides even legacy cache entries, never trusting their old derived agent role. */
export function reclassifyListingContact(found: ListingContact, listing: Record<string, any> = {}): ListingContact {
  const roleEvidence = { ...found.roleEvidence, byOwner: byOwnerListing(listing) || found.roleEvidence?.byOwner === true };
  return { ...found, ...listingContactDecision({ name: found.name, business: found.business, ...roleEvidence }), roleEvidence };
}

function contact(nameValue: unknown, phoneValue: unknown, businessValue: unknown, label: string | null, agentBadgeType: string | null, assumeOwner: boolean, licenseNumber: string | null = null): ListingContact | null {
  let name = clean(nameValue);
  const business = clean(businessValue);
  const phone = formatPhone(phoneValue);
  if (!name && !phone && !business) return null;
  const generic = !!name && GENERIC.test(name);
  if (generic) name = null;
  const roleEvidence = { label: label ?? (generic || assumeOwner ? 'owner' : null), agentBadgeType, licenseNumber };
  const decision = listingContactDecision({ name, business, ...roleEvidence });
  return { name: name ?? (isManagedListingRole(decision.role) ? business : null), phone, ...decision, business, roleEvidence };
}

/** Parses a "Listed by: Name, (702) 555-0100" line as it reads on the listing page. */
export function parseListedByText(text: string): ListingContact | null {
  const match = /listed by\s*([^:\n]*?)\s*:\s*([^\n]+)/i.exec(text);
  if (!match) return null;
  const phone = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.exec(match[2])?.[0] ?? null;
  const name = match[2].replace(phone ?? '', '').replace(/[,·|]+\s*$/, '').replace(/^[\s,·|]+/, '');
  return contact(name, phone, null, clean(match[1]), null, false);
}

/** Zillow's contact-form data for a listing: an unbadged individual is what the page labels "property owner". */
// deno-lint-ignore no-explicit-any
export function parseZillowContactResponse(body: any, listing: Record<string, any> = {}): ListingContact | null {
  const info = body?.propertyInfo?.agentInfo;
  if (!info || typeof info !== 'object') return null;
  const found = contact(info.displayName, info.phoneNumber, info.businessName, clean(info.listedByLabel), clean(info.agentBadgeType), true, clean(info.licenseNumber ?? info.agentLicenseNumber));
  return found ? reclassifyListingContact(found, listing) : null;
}

/** Fallback: the listing page's embedded data (escaped JSON inside the HTML). */
export function parseZillowDetailHtml(html: string): ListingContact | null {
  const field = (scope: string, key: string) => new RegExp(`\\\\?"${key}\\\\?":\\\\?"([^"\\\\]+)`).exec(scope)?.[1] ?? null;
  const listed = /\\?"listedBy\\?":\[(.{0,1500}?)\]\}\]/.exec(html)?.[1];
  if (listed) {
    const id = field(listed, 'id');
    const text = (kind: string) => new RegExp(`\\\\?"id\\\\?":\\\\?"${kind}\\\\?",\\\\?"text\\\\?":\\\\?"([^"\\\\]+)`).exec(listed)?.[1] ?? null;
    const found = contact(text('NAME'), text('PHONE'), null, id, null, false);
    if (found) return found;
  }
  const at = html.search(/\\?"attributionInfo\\?":/);
  if (at < 0) return null;
  const scope = html.slice(at, at + 1200);
  const agent = field(scope, 'agentName'), broker = field(scope, 'brokerName');
  return contact(agent ?? broker, field(scope, 'agentPhoneNumber') ?? field(scope, 'brokerPhoneNumber'), agent ? broker : null, field(scope, 'listedBy') ?? (broker ? 'broker' : null), field(scope, 'agentBadgeType'), true, field(scope, 'agentLicenseNumber'));
}

// deno-lint-ignore no-explicit-any
export function zillowZpid(listing: Record<string, any> | null | undefined): string | null {
  if (!listing) return null;
  const direct = String(listing.zpid ?? '').trim();
  if (/^\d{4,}$/.test(direct)) return direct;
  const fromId = /^zillow:(\d{4,})$/.exec(String(listing.rentcast_id ?? ''))?.[1];
  return fromId ?? /\/(\d{4,})_zpid/.exec(String(listing.listing_url ?? listing.source_url ?? ''))?.[1] ?? null;
}

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** null = could not be read (retry later); { role: 'unknown' } with no name/phone = the listing shows no contact. */
export async function fetchZillowListingContact(zpid: string, listingUrl?: string | null, firecrawlKey?: string | null): Promise<ListingContact | null> {
  let answered = false;
  try {
    const res = await fetch('https://www.zillow.com/rentals/api/rcf/v1/rcf', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { accept: '*/*', 'content-type': 'application/json', origin: 'https://www.zillow.com', 'user-agent': BROWSER },
      body: JSON.stringify({ zpid, pageType: 'HDP', isInstantTourEnabled: false, isCachedInstantTourAvailability: true, tourTypes: [] }),
    });
    if (res.ok) {
      const body = await res.json();
      answered = !!body?.propertyInfo;
      const found = parseZillowContactResponse(body);
      if (found) return found;
    } else await res.body?.cancel();
  } catch { /* fall through to the page */ }
  const url = listingUrl && /^https:\/\/(www\.)?zillow\.com\//i.test(listingUrl) ? listingUrl : `https://www.zillow.com/homedetails/${zpid}_zpid/`;
  if (firecrawlKey) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/scrape', {
        method: 'POST', signal: AbortSignal.timeout(25000),
        headers: { Authorization: `Bearer ${firecrawlKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, formats: ['rawHtml'], onlyMainContent: false }),
      });
      const payload = await res.json().catch(() => null);
      const html = payload?.data?.rawHtml;
      if (res.ok && typeof html === 'string' && html.length > 1000) return parseZillowDetailHtml(html) ?? { name: null, phone: null, role: 'unknown', business: null };
    } catch { /* unreadable */ }
  }
  return answered ? { name: null, phone: null, role: 'unknown', business: null } : null;
}

export function listingContactFields(found: ListingContact, checkedAt = new Date().toISOString()) {
  return {
    listing_contact_name: found.name, listing_contact_phone: found.phone, listing_contact_role: found.role,
    listing_contact_business: found.business, listing_contact_checked_at: checkedAt,
    listing_contact_role_reason: found.roleReason ?? 'no role evidence', listing_contact_role_evidence: found.roleEvidence ?? {},
  };
}

/** Cached per zpid across users (service-only table). */
// deno-lint-ignore no-explicit-any
export async function zillowListingContact(admin: any, listing: Record<string, any>): Promise<ListingContact | null> {
  const zpid = zillowZpid(listing);
  if (!zpid) return null;
  const key = { provider: 'zillow_listing', cache_key: zpid };
  const { data: cached } = await admin.from('owner_provider_cache').select('response,expires_at').match(key).maybeSingle();
  if (cached?.response && Date.parse(cached.expires_at) > Date.now()) return reclassifyListingContact(cached.response as ListingContact, listing);
  // deno-lint-ignore no-explicit-any
  const fetched = await fetchZillowListingContact(zpid, listing.listing_url ?? listing.source_url, (globalThis as any).Deno?.env.get('FIRECRAWL_API_KEY'));
  const found = fetched ? reclassifyListingContact(fetched, listing) : null;
  if (found) await admin.from('owner_provider_cache').upsert({ ...key, response: found, expires_at: new Date(Date.now() + 30 * 86400000).toISOString() });
  return found;
}
