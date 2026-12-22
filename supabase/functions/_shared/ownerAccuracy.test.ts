import { expect, test } from 'bun:test';
import { computeOwnerConfidence, emailNameEvidence, rankOwnerEmails, rankOwnerPhones, rescoreStoredOwner, selectOwnerPerson } from './ownerAccuracy.ts';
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

// --- Misspelled deed names and email evidence ---
const namedPerson = (fullName: string, emails: string[]): BatchDataPerson => ({ ...person(fullName, 'x@example.com'), emails: emails.map(address => ({ address, status: 'valid' as const })) });

test('a misspelled deed first name still matches when the last name is exact', () => {
  const result = selectOwnerPerson([namedPerson('Guillermo Marrero', ['gmarrero@marvelarchitects.com'])], null, 'Gullermo Marrero');
  expect(result.ownerMatchStatus).toBe('matched');
  expect(result.deedMatch).toBe('matched');
  expect(result.ownerName).toBe('Guillermo Marrero');
});

test('a first initial with the same last name is a partial match', () => {
  const result = selectOwnerPerson([namedPerson('Guillermo Marrero', [])], null, 'G Marrero');
  expect(result.ownerMatchStatus).toBe('partial');
});

test('last names are never fuzzed', () => {
  const result = selectOwnerPerson([namedPerson('Guillermo Marrera', ['gmarrero@example.com'])], null, 'Guillermo Marrero');
  expect(result.ownerMatchStatus).toBe('unverified');
});

test('same last name with a different first name needs email support', () => {
  const without = selectOwnerPerson([namedPerson('Maria Gonzalez', ['maria.g@example.com'])], null, 'Jose Gonzalez');
  expect(without.ownerMatchStatus).toBe('unverified');
  expect(without.person).toBeNull();
  const withEmail = selectOwnerPerson([namedPerson('Maria Gonzalez', ['jgonzalez@example.com'])], null, 'Jose Gonzalez');
  expect(withEmail.ownerMatchStatus).toBe('partial');
  expect(withEmail.deedMatch).toBe('partial');
});

test('an exactly spelled person outranks a typo-tolerant one, and merging providers stays exact', () => {
  const picked = selectOwnerPerson([namedPerson('Mario Lopez', []), namedPerson('Maria Lopez', [])], null, 'Maria Lopez');
  expect(picked.person?.fullName).toBe('Maria Lopez');
  expect(selectOwnerPerson([namedPerson('Mario Lopez', [])], 'Maria Lopez', null, null, { exact: true }).ownerMatchStatus).toBe('unverified');
});

test('emails carrying the owner name sort first and another person name is flagged, not deleted', () => {
  const emails = rankOwnerEmails([
    { address: 'diana.mcclurg@gmail.com', status: 'valid' },
    { address: 'guillermos@cox.net', status: 'catch-all' },
    { address: 'gmarrero@marvelarchitects.com', status: 'valid' },
  ], 'Guillermo Marrero');
  expect(emails.map(e => e.address)).toEqual(['gmarrero@marvelarchitects.com', 'guillermos@cox.net', 'diana.mcclurg@gmail.com']);
  expect(emails[0].nameMatch).toBe(true);
  expect(emails[1].nameMatch).toBe(true);
  expect(emails[2].differentName).toBe(true);
  expect(emails[0].differentName).toBe(false);
  expect(emailNameEvidence('diana.marrero@gmail.com', 'Guillermo Marrero').differentName).toBe(false);
  expect(emailNameEvidence('info@marvelarchitects.com', 'Guillermo Marrero').differentName).toBe(false);
});

test('an email that matches the owner name adds 10 points', () => {
  const identity = selectOwnerPerson([namedPerson('Guillermo Marrero', [])], null, 'Gullermo Marrero');
  const score = (addresses: string[]) => computeOwnerConfidence({ identity, phones: [], emails: rankOwnerEmails(addresses.map(address => ({ address, status: 'valid' as const })), 'Guillermo Marrero') });
  const named = score(['gmarrero@marvelarchitects.com']);
  const other = score(['diana.mcclurg@gmail.com']);
  expect(named.checks.find(c => c.label === 'Email matches owner name')).toEqual({ label: 'Email matches owner name', points: 10, passed: true });
  expect(named.score - other.score).toBe(10);
});

test('re-scoring the stored Parnell row makes it matched and High without touching phone evidence', () => {
  const stored = {
    owner_name: 'Gullermo Marrero', deed_owner_name: 'Gullermo Marrero', listing_contact_name: null,
    owner_match_status: 'unverified', owner_match_source: 'deed_owner',
    all_emails: [
      { address: 'diana.mcclurg@gmail.com', status: 'valid', stale: false, globalDemoted: false },
      { address: 'gmarrero@marvelarchitects.com', status: 'valid', stale: false, globalDemoted: false },
      { address: 'guillermos@cox.net', status: 'catch-all', stale: true, globalDemoted: false },
    ],
    confidence_breakdown: [
      { label: 'Owner not verified', points: 0, passed: false },
      { label: 'Recently active Land Line, provider score 100', points: 13, passed: true },
      { label: 'Valid email verified', points: 15, passed: true },
      { label: 'Listing verified active in the last 72 hours', points: 15, passed: true },
      { label: 'Provider confirmed a property/person match', points: 5, passed: true },
    ],
  };
  const next = rescoreStoredOwner(stored);
  expect(next.owner_match_status).toBe('matched');
  expect(next.skip_trace_confidence).toBe(83);
  expect(next.confidence_band).toBe('high');
  expect(next.owner_email).toBe('gmarrero@marvelarchitects.com');
  expect(next.all_emails.at(-1)).toMatchObject({ address: 'diana.mcclurg@gmail.com', differentName: true });
  expect(next.confidence_breakdown.find(c => c.label.includes('Land Line'))?.points).toBe(13);
  // Running it twice changes nothing more.
  expect(rescoreStoredOwner({ ...stored, ...next }).skip_trace_confidence).toBe(83);
});

test('re-scoring leaves a row unverified without email support and never downgrades a match', () => {
  const none = rescoreStoredOwner({ owner_name: 'Andrzej Roszak', deed_owner_name: 'Andrzej Roszak', owner_match_status: 'unverified', all_emails: [], confidence_breakdown: [{ label: 'Owner not verified', points: 0, passed: false }] });
  expect(none.owner_match_status).toBe('unverified');
  expect(none.upgraded).toBe(false);
  const kept = rescoreStoredOwner({ owner_name: 'Arthur M Abuda', deed_owner_name: 'Arthur Sean Malan Abuda', owner_match_status: 'matched', all_emails: [{ address: 'zzz@example.com', status: 'valid' }], confidence_breakdown: [{ label: 'Owner name matched', points: 25, passed: true }] });
  expect(kept.owner_match_status).toBe('matched');
  expect(kept.skip_trace_confidence).toBe(25);
});

test('a listing phone on a provider person is a strong owner match worth 20 points', () => {
  const dalton = { ...person('Dalton Wilson', 'dw@example.com'), phones: [{ number: '7024302744', type: 'Mobile', score: 90, reachable: true }] };
  const other = { ...person('Mai Tran', 'mai@example.com'), phones: [{ number: '7025550000', type: 'Mobile' }] };
  const identity = selectOwnerPerson([other, dalton], null, null, null, { listingPhone: '(702) 430-2744' });
  expect(identity.person?.fullName).toBe('Dalton Wilson');
  expect(identity.ownerMatchStatus).toBe('matched');
  const confidence = computeOwnerConfidence({ identity, phones: dalton.phones, emails: [] });
  expect(confidence.checks).toContainEqual({ label: 'Listing phone matches owner', points: 20, passed: true });
});

test('a first-name-only listing contact is a partial match for a provider person with that first name', () => {
  const identity = selectOwnerPerson([person('Dalton Wilson', 'dw@example.com'), person('Mai Wilson', 'mw@example.com')], 'Mai', 'Dalton Wilson', null);
  expect(identity.deedMatch === 'matched' || identity.listingMatch === 'partial').toBe(true);
  const only = selectOwnerPerson([person('Mai Wilson', 'mw@example.com')], 'Mai', null, null);
  expect(only.ownerMatchStatus).toBe('partial');
  expect(only.person?.fullName).toBe('Mai Wilson');
  expect(selectOwnerPerson([person('Dalton Wilson', 'dw@example.com')], 'Mai', null, null).ownerMatchStatus).toBe('unverified');
});
