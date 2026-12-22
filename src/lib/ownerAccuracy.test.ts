import { expect, test } from 'bun:test';
import { hasContactScore, isNoLongerListed, listingLikelyManaged, listingMatchScore, listingResultCategory, listingResultScore, ownerEmails, ownerListingPhone, ownerMatchLabel, ownerPhones, ownerScore } from './ownerAccuracy';

test('owner display keeps phone metadata and removes invalid emails', () => {
  const phones = ownerPhones({ owner_phone: '3125550000', all_phones: [{ number: '3125550000', type: 'Mobile', score: 88, reachable: true }] });
  expect(phones).toHaveLength(1);
  expect(phones[0].score).toBe(88);
  const emails = ownerEmails({ all_emails: [{ address: 'bad@example.com', status: 'invalid' }, { address: 'ok@example.com', status: 'valid' }] });
  expect(emails.map(e => e.address)).toEqual(['ok@example.com']);
});

test('inactive listings and owner statuses have explicit labels', () => {
  expect(isNoLongerListed({ listing_status: 'no_longer_listed' })).toBe(true);
  expect(ownerMatchLabel('entity')).toBe('Entity');
  expect(ownerMatchLabel(undefined)).toBe('Unverified');
});

test('missing confidence is zero, never a fabricated fallback', () => {
  expect(ownerScore({})).toBe(0);
});

const house = { listing_kind: 'rental', reason_codes: ['ZILLOW_BY_OWNER'], property_type: 'Single Family' };

test('pre-lookup match uses listing evidence rather than flat confidence fields', () => {
  expect(listingMatchScore({ ...house, confidence_score: 100, confidence_band: 'Likely' })).toBe(80);
  expect(listingResultScore({ ...house, skip_trace_confidence: null })).toBe(80);
  expect(hasContactScore(house)).toBe(false);
  expect(listingMatchScore({ confidence_score: 100 })).toBe(50);
});

test('rental and sale Zillow by-owner codes support array, JSON and comma formats', () => {
  for (const code of ['ZILLOW_BY_OWNER', 'ZILLOW_OWNER_POSTED']) {
    for (const reasons of [[code], JSON.stringify([code]), `${code},OTHER`]) {
      expect(listingMatchScore({ reason_codes: reasons })).toBe(70);
    }
  }
});

test('supported residential property types earn ten points, not larger multifamily', () => {
  for (const property_type of ['Single Family', 'Townhouse', 'Condo', 'Multi Family (2-4 units)', 'Multi-Family', 'Multi Family (2–4 units)']) {
    expect(listingMatchScore({ property_type })).toBe(60);
  }
  expect(listingMatchScore({ property_type: 'Multi Family (5+ units)' })).toBe(50);
});

test('unit apartment gets a penalty but a condo or townhouse unit does not', () => {
  for (const unit of ['APT 5', 'Unit 5', '#5', 'Ste 5']) {
    expect(listingMatchScore({ ...house, property_type: 'Apartment', address: `3916 Vegas Dr ${unit}` })).toBe(50);
  }
  expect(listingMatchScore({ ...house, property_type: 'Condo', address: '3916 Vegas Dr Unit 5' })).toBe(80);
});

test('existing managed filters and listing agent subtract thirty once', () => {
  for (const signal of [
    { listing_agent_name: 'An Agent' }, { scraped_listing_contact_name: 'Greystar Properties LLC' },
    { description: 'Contact the property manager. Contact manager' }, { owner_email: 'noreply@zillow.com' },
    { listing_url: 'https://hotpads.com/b/pad' }, { address: '840 King Richard Ave #D4f77bc09' },
  ]) expect(listingMatchScore({ ...house, ...signal })).toBe(50);
  expect(listingMatchScore({ ...house, listing_agent_name: 'An Agent', owner_email: 'noreply@zillow.com' })).toBe(50);
});

test('repeated nonblank listing contact phone or normalized name penalizes at three distinct listings', () => {
  const rows = [1, 2, 3].map(n => ({ ...house, rentcast_id: String(n), listing_contact_name: '  Pat Smith ', listing_contact_phone: n === 1 ? '+1 (702) 555-0101' : '7025550101' }));
  expect(listingMatchScore(rows[0], rows.slice(0, 2))).toBe(80);
  expect(listingMatchScore(rows[0], rows)).toBe(55);
  expect(listingMatchScore(rows[0], [rows[0], rows[0], rows[0]])).toBe(80);
  expect(listingMatchScore(house, [house, house, house])).toBe(80);
  expect(listingMatchScore({ ...rows[0], listing_contact_phone: null }, rows)).toBe(55);
  expect(listingMatchScore({ ...rows[0], listing_contact_name: null }, rows)).toBe(55);
});

test('freshness earns five only for a present 0–7 day value, long days are not penalized', () => {
  for (const days_on_market of [0, 1, 7]) expect(listingMatchScore({ ...house, days_on_market })).toBe(85);
  for (const days_on_market of [8, 500, null, undefined, -1, NaN]) expect(listingMatchScore({ ...house, days_on_market })).toBe(80);
});

test('listing match is clamped to 0–100', () => {
  const row = { property_type: 'Apartment', address: '12 Main St Apt 1', listing_agent_name: 'Agent', listing_contact_name: 'Pat' };
  expect(listingMatchScore(row, [1, 2, 3].map(n => ({ ...row, rentcast_id: String(n) })))).toBe(0);
  expect(listingMatchScore({ listing_match_before_lookup: 200 })).toBe(100);
});

test('lookup uses rounded equal weights, zero is a real contact score', () => {
  expect(listingResultScore({ ...house, skip_trace_confidence: 51 })).toBe(66);
  expect(listingResultScore({ ...house, skip_trace_confidence: 50.6 })).toBe(65);
  expect(listingResultScore({ ...house, skip_trace_confidence: 0 })).toBe(40);
  expect(hasContactScore({ ...house, skip_trace_confidence: 0 })).toBe(true);
});

test('matched owner has at least eighty, entity and unverified are capped at sixty', () => {
  expect(listingResultScore({ ...house, skip_trace_confidence: 0, owner_match_status: 'matched' })).toBe(80);
  for (const owner_match_status of ['entity', 'unverified']) expect(listingResultScore({ ...house, skip_trace_confidence: 100, owner_match_status })).toBe(60);
});

test('enriched deed owners never become scraped listing contact evidence', () => {
  expect(listingMatchScore({ ...house, skip_trace_confidence: 90, owner_name: 'Smith Holdings LLC', owner_email: 'noreply@zillow.com' })).toBe(80);
  expect(listingMatchScore({ ...house, skip_trace_confidence: 90, listing_match_before_lookup: 55 })).toBe(55);
});

test('four tabs use score at seventy, weak scores remain possible regardless of legacy labels', () => {
  for (const listing_kind of ['sale', 'rental']) {
    expect(listingResultCategory({ ...house, listing_kind })).toBe(`${listing_kind}-strong`);
    expect(listingResultCategory({ ...house, listing_kind, skip_trace_confidence: 50 })).toBe(`${listing_kind}-possible`);
    expect(listingResultCategory({ listing_kind, listing_agent_name: 'Agent', classification: 'Strong', qualification: 'likely' })).toBe(`${listing_kind}-possible`);
  }
});

test('Las Vegas examples: fresh Parnell house is strong, Vegas apartment is possible', () => {
  const parnell = { ...house, address: '7448 Parnell Ave, Las Vegas, NV 89147', days_on_market: 1 };
  const vegas = { ...house, address: '3916 Vegas Dr APT 5, Las Vegas, NV 89108', property_type: 'Apartment', days_on_market: 0 };
  expect(listingResultScore(parnell)).toBe(85);
  expect(listingResultCategory(parnell)).toBe('rental-strong');
  expect(listingResultScore(vegas)).toBe(55);
  expect(listingResultCategory(vegas)).toBe('rental-possible');
});

test('a listing that names an agent or management company is Likely managed and loses thirty once', () => {
  const base = { reason_codes: ['ZILLOW_BY_OWNER'], property_type: 'Single Family', listing_kind: 'rental' as const, address: '1 Main St' };
  const checked = '2026-12-22T00:00:00Z';
  const owner = { ...base, listing_contact_name: 'Mai', listing_contact_phone: '(702) 430-2744', listing_contact_role: 'owner' as const, listing_contact_checked_at: checked };
  expect(listingMatchScore(owner)).toBe(80);
  expect(listingLikelyManaged(owner, listingMatchScore(owner))).toBe(false);
  const managed = { ...base, listing_contact_name: 'ABC Property Management', listing_contact_role: 'management' as const, listing_contact_checked_at: checked };
  expect(listingMatchScore(managed)).toBe(50);
  expect(listingLikelyManaged(managed, 50)).toBe(true);
  // A score pinned before the listing contact was read is still lowered, and only once.
  expect(listingMatchScore({ ...managed, listing_match_before_lookup: 80 })).toBe(50);
  expect(listingMatchScore({ ...managed, listing_match_before_lookup: 45 })).toBe(45);
  expect(listingMatchScore({ ...owner, listing_match_before_lookup: 85 })).toBe(85);
  const agent = { ...base, listing_contact_name: 'Judy Gardner', listing_contact_role: 'agent' as const, listing_contact_checked_at: checked };
  expect(listingLikelyManaged(agent, listingMatchScore(agent))).toBe(true);
});

test('only an owner-listed phone is offered as the owner phone, never an agent or manager number', () => {
  const checked = '2026-12-22T00:00:00Z';
  expect(ownerListingPhone({ listing_contact_phone: '(702) 430-2744', listing_contact_role: 'owner', listing_contact_checked_at: checked })).toBe('(702) 430-2744');
  expect(ownerListingPhone({ listing_contact_phone: '(702) 996-8582', listing_contact_role: 'agent', listing_contact_checked_at: checked })).toBeNull();
  expect(ownerListingPhone({ listing_contact_phone: '(719) 417-8353', listing_contact_role: 'management', listing_contact_checked_at: checked })).toBeNull();
  expect(ownerListingPhone({ listing_contact_phone: '(702) 430-2744', listing_contact_role: 'owner' })).toBeNull();
});

test('correcting a profile-only agent to owner restores the listing penalty without altering contact scores', () => {
  const row = { ...house, days_on_market: 2, listing_contact_name: 'Lai', listing_contact_checked_at: '2026-12-22T00:00:00Z', skip_trace_confidence: 26, owner_match_status: 'unverified' };
  expect(listingMatchScore({ ...row, listing_contact_role: 'agent' })).toBe(55);
  expect(listingMatchScore({ ...row, listing_contact_role: 'owner' })).toBe(85);
  expect(listingResultScore({ ...row, listing_contact_role: 'agent' })).toBe(41);
  expect(listingResultScore({ ...row, listing_contact_role: 'owner' })).toBe(56);
});
