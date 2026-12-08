import { parseBatchDataBody } from './batchData.ts';
import { expect, test } from 'bun:test';

test('reads documented v1 shape with name object and complete phone quality fields', () => {
  const r = parseBatchDataBody({ status: { code: 200 }, results: { persons: [{ name: { first: 'Jane', last: 'Doe', full: 'Jane Doe' }, phoneNumbers: [{ number: '7135551234', type: 'Mobile', score: 91, reachable: true, carrier: 'Example Wireless' }, { number: '7135550000', dnc: true }], emails: [{ email: 'j@x.com' }], meta: { matched: true } }] } });
  expect(r.fullName).toBe('Jane Doe');
  expect(r.phones.map(p => p.number)).toEqual(['7135551234', '7135550000']);
  expect(r.emails[0].address).toBe('j@x.com');
  expect(r.phones[0]).toMatchObject({ score: 91, reachable: true, carrier: 'Example Wireless' });
  expect(r.phones[1]).toMatchObject({ number: '7135550000', dnc: true });
});

test('preserves an explicitly flagged TCPA litigator in provider data', () => {
  const r = parseBatchDataBody({ results: { persons: [{ phoneNumbers: [{ number: '2125551234', dnc: false, tcpa: true }] }] } });
  expect(r.phones[0]).toMatchObject({ dnc: false, tcpa: true });
});

test('tolerates legacy names[] and results[0].persons', () => {
  const r = parseBatchDataBody({ results: [{ persons: [{ names: [{ firstName: 'A', lastName: 'B' }], phones: [{ phoneNumber: '2125551234' }], emails: ['a@b.co'] }] }] });
  expect(r.fullName).toBe('A B');
  expect(r.phones.length).toBe(1);
  expect(r.emails[0].address).toBe('a@b.co');
});

test('keeps every person contacts separate', () => {
  const r = parseBatchDataBody({ results: { persons: [
    { name: { full: 'Joe Smith' }, phoneNumbers: [{ number: '1111111111' }], emails: [{ email: 'joe@example.com' }] },
    { name: { full: 'Millie Gebhardt' }, phoneNumbers: [{ number: '2222222222' }], emails: [{ email: 'atsalazar54@yahoo.com' }] },
  ] } });
  expect(r.persons).toHaveLength(2);
  expect(r.persons[0].emails[0].address).toBe('joe@example.com');
  expect(r.persons[1].emails[0].address).toBe('atsalazar54@yahoo.com');
  expect(r.phones).toHaveLength(1);
});

test('does not mark a response matched merely because contacts exist', () => {
  const r = parseBatchDataBody({ results: { persons: [{ name: { full: 'Joe Smith' }, phoneNumbers: [{ number: '1111111111' }], meta: { matched: false } }] } });
  expect(r.matched).toBe(false);
});

test('no persons means no match', () => { expect(parseBatchDataBody({ results: { persons: [] } }).matched).toBe(false); });

test('tolerates v3 result.data persons', () => {
  const r = parseBatchDataBody({ result: { data: [{ persons: [{ name: { full: 'V Three' }, phones: [{ number: '2125559999', rank: 1 }] }] }] } });
  expect(r.persons[0].fullName).toBe('V Three');
  expect(r.persons[0].phones[0].number).toBe('2125559999');
});
