import { expect, test } from 'bun:test';
import { grantPhoneCheckAccess } from './phoneCheckAccess';

test('phone cache access is granted only for the verified caller and requested numbers', async () => {
  let written: unknown;
  const admin = { from: (table: string) => {
    expect(table).toBe('phone_compliance_access');
    return { upsert: async (rows: unknown) => { written = rows; return { error: null }; } };
  } };
  expect(await grantPhoneCheckAccess(admin, 'verified-user', ['2025550101'])).toBe(true);
  expect(written).toEqual([{ user_id: 'verified-user', phone: '2025550101' }]);
});

test('access persistence failure fails closed', async () => {
  const admin = { from: () => ({ upsert: async () => ({ error: { message: 'unavailable' } }) }) };
  expect(await grantPhoneCheckAccess(admin, 'verified-user', ['2025550101'])).toBe(false);
});