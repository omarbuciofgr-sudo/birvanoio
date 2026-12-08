import { expect, test } from 'bun:test';
import { computeOwnerConfidence, rankOwnerEmails, rankOwnerPhones, selectOwnerPerson } from './ownerAccuracy.ts';
import type { BatchDataPerson } from './batchData.ts';

const person = (fullName: string, email: string, matched = true): BatchDataPerson => ({
  fullName, firstName: fullName.split(' ')[0], lastName: fullName.split(' ').at(-1) ?? null,
  phones: [{ number: '3125550000', type: 'Mobile', score: 90, reachable: true }],
  emails: [{ address: email }], matched, ownerOfRecord: false, deceased: false, tcpaLitigator: false,
});

test('selects only the matching owner and never merges another person contacts', () => {
  const joe = person('Joseph Smith', 'joe@example.com');
  const other = person('Millie Gebhardt', 'atsalazar54@yahoo.com');
  const result = selectOwnerPerson([other, joe], 'Joe Smith', null);
  expect(result.ownerName).toBe('Joseph Smith');
  expect(result.ownerMatchStatus).toBe('matched');
  expect(result.person?.emails).toEqual([{ address: 'joe@example.com' }]);
  expect(result.person?.emails.some(e => e.address.includes('salazar'))).toBe(false);
});

test('matches reversed order, optional middle names and hyphenated surnames', () => {
  const result = selectOwnerPerson([{ ...person('Elizabeth Ann Smith-Jones', 'liz@example.com'), firstName: 'Elizabeth', lastName: 'Smith-Jones' }], 'Jones Liz', null);
  expect(result.ownerMatchStatus).toBe('matched');
});

test('spouse co-owners on a deed can match', () => {
  const result = selectOwnerPerson([person('Jane Smith', 'jane@example.com')], null, 'Joe Smith & Jane Smith');
  expect(result.ownerMatchStatus).toBe('matched');
  expect(result.ownerMatchSource).toBe('deed_owner');
});

test('unmatched contacts remain unverified and retain the listing name', () => {
  const result = selectOwnerPerson([person('Someone Else', 'other@example.com')], 'Joe Smith', null);
  expect(result.ownerName).toBe('Joe Smith');
  expect(result.ownerMatchStatus).toBe('unverified');
  expect(result.person).toBeNull();
  expect(result.unverifiedPerson?.fullName).toBe('Someone Else');
});

test('an entity without an identified representative stays an entity owner', () => {
  const result = selectOwnerPerson([person('Joe Smith', 'joe@example.com')], null, 'Smith Family Trust');
  expect(result.ownerName).toBe('Smith Family Trust');
  expect(result.ownerMatchStatus).toBe('entity');
  expect(result.person).toBeNull();
});

test('ranks recently active high-score mobile first and demotes low-quality numbers', () => {
  const ranked = rankOwnerPhones([
    { number: '1', type: 'VoIP', score: 99, reachable: true },
    { number: '2', type: 'Landline', score: 90, reachable: true },
    { number: '3', type: 'Mobile', score: 85, reachable: true },
    { number: '4', type: 'Mobile', score: 10, reachable: false },
  ]);
  expect(ranked[0].number).toBe('3');
  expect(ranked.at(-1)?.lowConfidence).toBe(true);
});

test('globally reported contacts are demoted after two users', () => {
  const ranked = rankOwnerPhones([{ number: '3125550000', type: 'Mobile', score: 100 }], { '3125550000': { wrongReports: 2 } });
  expect(ranked[0].globalDemoted).toBe(true);
});

test('stale-looking and different-person email patterns are demoted', () => {
  const ranked = rankOwnerEmails([{ address: 'atsalazar54@yahoo.com' }, { address: 'millie@school.edu' }, { address: 'millie.gebhardt@example.com', status: 'valid' }], 'Millie Gebhardt');
  expect(ranked[0].address).toBe('millie.gebhardt@example.com');
  expect(ranked.find(e => e.address.includes('salazar'))?.stale).toBe(true);
  expect(ranked.find(e => e.address.includes('.edu'))?.stale).toBe(true);
});

test('confidence uses evidence and never defaults to 100', () => {
  const identity = selectOwnerPerson([person('Joe Smith', 'joe@example.com')], 'Joe Smith', null);
  const score = computeOwnerConfidence({ identity, phones: identity.person!.phones, emails: [{ address: 'joe@example.com', status: 'valid' }], listingStatus: 'active', lastVerifiedAt: '2026-12-08T00:00:00Z', now: new Date('2026-12-08T01:00:00Z') });
  expect(score.score).toBe(90);
  expect(score.band).toBe('High');
  expect(score.checks.some(c => c.label.includes('72 hours') && c.passed)).toBe(true);
});
