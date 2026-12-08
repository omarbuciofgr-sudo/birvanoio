import { expect, test } from 'bun:test';
import { isNoLongerListed, ownerEmails, ownerMatchLabel, ownerPhones, ownerScore } from './ownerAccuracy';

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
