import { expect, test } from 'bun:test';
import { listingContactFields, parseListedByText, parseZillowContactResponse, parseZillowDetailHtml, zillowZpid } from './zillowListingContact.ts';
import { buildLeadFromRentCast } from './leadMapping.ts';

test('reads the property owner name and phone from the listing contact data', () => {
  const found = parseZillowContactResponse({ propertyInfo: { agentInfo: { displayName: 'Mai', businessName: null, phoneNumber: '(702) 430-2744', agentBadgeType: null, profileUrl: null } } });
  expect(found).toEqual({ name: 'Mai', phone: '(702) 430-2744', role: 'owner', business: null });
  expect(parseListedByText('Listed by property owner: Mai, (702) 430-2744')).toEqual(found);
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
  expect(parseZillowDetailHtml(html)).toEqual({ name: null, phone: '(779) 875-7689', role: 'owner', business: null });
  expect(parseZillowContactResponse({ propertyInfo: { agentInfo: null } })).toBeNull();
});

test('finds the Zillow listing id on a saved row', () => {
  expect(zillowZpid({ rentcast_id: 'zillow:7145828' })).toBe('7145828');
  expect(zillowZpid({ listing_url: 'https://www.zillow.com/homedetails/6271-La-Palma-Pkwy-Las-Vegas-NV-89118/7145828_zpid/' })).toBe('7145828');
  expect(zillowZpid({ rentcast_id: 'abc', address: '1 Main St' })).toBeNull();
});
