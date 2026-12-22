import { expect, test } from 'bun:test';
import type { RentCastListing } from './api/rentcastApi';
import { citySessionKey, OwnerSearchSession, visibleOwnerRows } from './ownerSearchSession';

const row = (id: string, type = 'sale', extra = {}): RentCastListing => ({ rentcast_id: id, address: id, listing_kind: type, ...extra } as RentCastListing);
const city = 'Las Vegas, NV';

test('sale to rental to sale reuses the sale set, Both reuses both sets', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'sale', [row('sale')]);
  expect(session.missing(city, 'rental')).toEqual(['rental']);
  session.record(city, 'rental', [row('rent', 'rental')]);
  expect(session.missing(city, 'sale')).toEqual([]);
  expect(session.missing(city, 'both')).toEqual([]);
  expect(session.rows(city, 'both').map(r => r.rentcast_id)).toEqual(['sale', 'rent']);
});

test('Both fetches only the missing type', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'rental', [row('rent', 'rental')]);
  expect(session.missing(city, 'both')).toEqual(['sale']);
  expect(session.rows(city, 'both')).toHaveLength(1);
});

test('successful empty sets stay loaded; failures without a record retry', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'sale', []);
  expect(session.missing(city, 'sale')).toEqual([]);
  expect(session.rows(city, 'sale')).toEqual([]);
  expect(session.missing(city, 'rental')).toEqual(['rental']);
});

test('city keys normalize spacing and case without mixing different cities', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'sale', [row('sale')]);
  expect(citySessionKey('  LAS  VEGAS , nv ')).toBe(citySessionKey(city));
  expect(session.missing('las vegas,nv', 'sale')).toEqual([]);
  expect(session.missing('Arlington, VA', 'sale')).toEqual(['sale']);
  expect(session.rows('Arlington, VA', 'both')).toEqual([]);
});

test('user changes clear session sets but a token refresh for the same user does not', () => {
  const session = new OwnerSearchSession();
  session.bindUser('one'); session.record(city, 'sale', [row('sale')]);
  session.bindUser('one'); expect(session.missing(city, 'sale')).toEqual([]);
  session.bindUser('two'); expect(session.rows(city, 'both')).toEqual([]);
  session.record(city, 'sale', []); session.bindUser(null);
  expect(session.missing(city, 'sale')).toEqual(['sale']);
});

test('lookup updates survive switching types without dropping the other set', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'sale', [row('sale')]);
  session.record(city, 'rental', [row('rent', 'rental')]);
  session.update(city, [row('sale', 'sale', { owner_name: 'Smith LLC', skip_trace_confidence: 42 })]);
  expect(session.rows(city, 'sale')[0].owner_name).toBe('Smith LLC');
  expect(session.rows(city, 'both')).toHaveLength(2);
});

test('refresh replaces a type, not the other loaded type; Both deduplicates rows', () => {
  const session = new OwnerSearchSession();
  session.record(city, 'rental', [row('rent', 'rental')]);
  session.record(city, 'sale', [row('old')]); session.record(city, 'sale', [row('new'), row('new')]);
  expect(session.rows(city, 'both').map(r => r.rentcast_id)).toEqual(['new', 'rent']);
});

test('visible rows include all scores for the selected type, Both includes both', () => {
  const rows = [row('strong', 'sale', { listing_match_before_lookup: 85 }), row('weak', 'sale', { listing_match_before_lookup: 25 }), row('rent', 'rental')];
  expect(visibleOwnerRows(rows, 'sale').map(r => r.rentcast_id)).toEqual(['strong', 'weak']);
  expect(visibleOwnerRows(rows, 'rental').map(r => r.rentcast_id)).toEqual(['rent']);
  expect(visibleOwnerRows(rows, 'both')).toHaveLength(3);
});

test('sort uses existing listing and combined scores, keeps ties stable and input untouched', () => {
  const rows = [row('low', 'sale', { listing_match_before_lookup: 25 }), row('tie1', 'sale', { listing_match_before_lookup: 80 }), row('matched', 'sale', { listing_match_before_lookup: 40, skip_trace_confidence: 0, owner_match_status: 'matched' }), row('tie2', 'sale', { listing_match_before_lookup: 80 }), row('entity', 'sale', { listing_match_before_lookup: 100, skip_trace_confidence: 100, owner_match_status: 'entity' })];
  const before = JSON.stringify(rows);
  expect(visibleOwnerRows(rows, 'sale').map(r => r.rentcast_id)).toEqual(['tie1', 'matched', 'tie2', 'entity', 'low']);
  expect(JSON.stringify(rows)).toBe(before);
});
