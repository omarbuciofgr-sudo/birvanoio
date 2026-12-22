import { expect, test } from 'bun:test';
import { listingContactFields, parseListedByText, parseZillowContactResponse, parseZillowDetailHtml, reclassifyListingContact, zillowListingContact, zillowZpid } from './zillowListingContact.ts';
import { buildLeadFromRentCast } from './leadMapping.ts';

test('reads the property owner name and phone from the listing contact data', () => {
  const found = parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Mai', businessName: null, phoneNumber: '(702) 430-2744', agentBadgeType: null, profileUrl: null } } });
  expect(found).toMatchObject({ name: 'Mai', phone: '(702) 430-2744', role: 'owner', business: null });
  expect(parseListedByText('Listed by property owner: Mai, (702) 430-2744')).toMatchObject({ name: 'Mai', phone: '(702) 430-2744', role: 'owner' });
});

test('"Listed by: ABC Property Management" is a management company', () => {
  expect(parseListedByText('Listed by: ABC Property Management')?.role).toBe('management');
  expect(parseListedByText('Listed by management company: Sunrise Rentals, 702-555-0100')?.role).toBe('management');
});

test('agents and brokerages are not treated as the owner', () => {
  const agent = parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Judy Gardner', businessName: 'Cornel Realty', phoneNumber: '(702) 996-8582', agentBadgeType: 'Agent' } } });
  expect(agent?.role).toBe('agent');
  const lead = buildLeadFromRentCast({ address: '1 Main St', ...listingContactFields(agent!) }, 'user');
  expect(lead.phone).toBeNull();
  const owner = buildLeadFromRentCast({ address: '1 Main St', ...listingContactFields({ name: 'Mai', phone: '(702) 430-2744', role: 'owner', business: null }) }, 'user');
  expect(owner.phone).toBe('(702) 430-2744');
});

test('for-sale-by-owner page data gives the phone and no made-up name', () => {
  const html = String.raw`x\"listedBy\":[{\"id\":\"PROPERTY_OWNER\",\"elements\":[{\"id\":\"NAME\",\"text\":\"Property Owner\"},{\"id\":\"PHONE\",\"text\":\"(779) 875-7689\"}]}],\"priceChange\":null`;
  expect(parseZillowDetailHtml(html)).toMatchObject({ name: null, phone: '(779) 875-7689', role: 'owner', business: null });
  expect(parseZillowContactResponse({ propertyInfo: { agentInfo: null } })).toBeNull();
});

test('finds the Zillow listing id on a saved row', () => {
  expect(zillowZpid({ rentcast_id: 'zillow:7145828' })).toBe('7145828');
  expect(zillowZpid({ listing_url: 'https://www.zillow.com/homedetails/6271-La-Palma-Pkwy-Las-Vegas-NV-89118/7145828_zpid/' })).toBe('7145828');
  expect(zillowZpid({ rentcast_id: 'abc', address: '1 Main St' })).toBeNull();
});

for (const code of ['ZILLOW_BY_OWNER', 'ZILLOW_OWNER_POSTED']) {
  test(`unbadged individual with profile URL on ${code} is owner`, () => {
    const found = parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Lai', phoneNumber: '(725) 223-1169', profileUrl: '/profile/Lai/', agentBadgeType: null } } }, { reason_codes: [code] });
    expect(found).toMatchObject({ role: 'owner', roleReason: 'by-owner filter' });
    expect(listingContactFields(found!).listing_contact_role_reason).toBe('by-owner filter');
  });
}
test('explicit agent badge overrides by-owner filter, not a profile URL', () => {
  const found = parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Lai', agentBadgeType: 'agent', profileUrl: '/profile/Lai/' } } }, { reason_codes: ['ZILLOW_BY_OWNER'] });
  expect(found).toMatchObject({ role: 'agent', roleReason: 'agent badge' });
  expect(reclassifyListingContact(found!, { reason_codes: ['ZILLOW_BY_OWNER'] }).role).toBe('agent');
});
test('business name overrides by-owner filter as management', () => {
  expect(parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Lai', businessName: 'ABC Property Management' } } }, { reason_codes: ['ZILLOW_BY_OWNER'] })).toMatchObject({ role: 'management', roleReason: 'business name' });
});
test('legacy cached agent role without explicit evidence is not trusted', () => {
  expect(reclassifyListingContact({ name: 'Lai', phone: '(725) 223-1169', role: 'agent', business: null }, { reason_codes: ['ZILLOW_BY_OWNER'] })).toMatchObject({ role: 'owner', roleReason: 'by-owner filter' });
});
test('explicit listed-by label, license, and company-like name override owner default', () => {
  expect(parseListedByText('Listed by realtor: Pat, 702-555-0100')).toMatchObject({ role: 'agent', roleReason: 'listed-by label' });
  expect(parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Pat', licenseNumber: 'NV-123' } } }, { reason_codes: ['ZILLOW_BY_OWNER'] })).toMatchObject({ role: 'agent', roleReason: 'license number' });
  expect(parseListedByText('Listed by: ABC Property Management')).toMatchObject({ role: 'management', roleReason: 'company-like name' });
});

test('cached contact role is corrected without any network fetch', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (() => { calls++; throw new Error('Unexpected fetch'); }) as typeof fetch;
  const admin = { from: () => ({ select: () => ({ match: () => ({ maybeSingle: async () => ({ data: { response: { name: 'Lai', phone: '(725) 223-1169', role: 'agent', business: null }, expires_at: '2099-01-01T00:00:00Z' } }) }) }) }) };
  try {
    expect(await zillowListingContact(admin, { zpid: '79877806', reason_codes: ['ZILLOW_BY_OWNER'] })).toMatchObject({ role: 'owner', roleReason: 'by-owner filter' });
    expect(calls).toBe(0);
  } finally { globalThis.fetch = originalFetch; }
});
