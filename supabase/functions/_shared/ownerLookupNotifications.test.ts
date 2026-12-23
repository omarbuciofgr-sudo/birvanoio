import { test, expect } from 'bun:test';
import { batchDataNotificationDetails, notifyOwnerLookupAlert, tracerfyNotificationDetails } from './ownerLookupNotifications.ts';

test('provider details include balance, HTTP and timeout errors without owner data', () => {
  expect(batchDataNotificationDetails({ httpStatus: 403, rawSummary: 'Insufficient balance. This request can cost up to 0.07 and the available balance is 0.003' })).toBe('HTTP 403: Insufficient balance or quota. Available balance: 0.003; request cost up to: 0.07.');
  expect(batchDataNotificationDetails({ httpStatus: 503, error: 'BatchData API error: 503' })).toBe('HTTP 503: BatchData API error: 503');
  expect(batchDataNotificationDetails({ httpStatus: 0, error: 'timed out' })).toBe('Request timed out before BatchData answered.');
  expect(tracerfyNotificationDetails({ answered: false, advanced: true, persons: [], error: 'http_402' })).toBe('HTTP 402: Tracerfy request failed.');
  expect(tracerfyNotificationDetails({ answered: false, advanced: false, persons: [], error: 'daily_cap' })).toBe('The Tracerfy daily cap was reached.');
  expect(tracerfyNotificationDetails({ answered: true, advanced: true, persons: [{}], httpStatus: 200 })).toBe('HTTP 200: Advanced lookup answered with a possible owner contact.');
});

async function runAlert(shouldEmail: boolean, sent: boolean) {
  const original = (globalThis as any).Deno;
  (globalThis as any).Deno = { env: { get: () => 'test-only-not-a-real-key' } };
  const calls: any[] = [];
  const marks: any[] = [];
  const admin = { rpc: async (name: string, params: any) => {
    if (name === 'record_owner_lookup_email_alert') return { data: { should_email: shouldEmail, count: 3, alert_date: '2026-12-23' } };
    marks.push(params); return { data: null };
  } };
  try {
    const result = await notifyOwnerLookupAlert(admin, 'owner_lookup_failed', {
      reason: 'Both providers failed to answer.', batchData: 'HTTP 503: unavailable', tracerfy: 'HTTP 402: Tracerfy request failed.',
    }, async (message, options) => { calls.push({ message, options }); return { sent, ...(sent ? {} : { reason: 'rate_limited', message: 'Try later' }) }; });
    return { calls, marks, result };
  } finally { (globalThis as any).Deno = original; }
}

test('first daily failure email contains both providers, errors, count and a stable deduplication key', async () => {
  const { calls, marks, result } = await runAlert(true, true);
  expect(result?.sent).toBe(true);
  expect(calls).toHaveLength(1);
  expect(calls[0].message.subject).toBe('Brivano owner lookup failure alert');
  expect(calls[0].message.text).toContain('Events so far today: 3');
  expect(calls[0].message.text).toContain('BatchData: HTTP 503: unavailable');
  expect(calls[0].message.text).toContain('Tracerfy: HTTP 402: Tracerfy request failed.');
  expect(calls[0].options.idempotencyKey).toBe('owner-lookup-owner_lookup_failed-2026-12-23');
  expect(marks).toEqual([{ p_kind: 'owner_lookup_failed' }]);
});

test('later events on the same day do not send another email', async () => {
  const { calls, marks, result } = await runAlert(false, true);
  expect(calls).toHaveLength(0); expect(marks).toHaveLength(0); expect(result).toBeNull();
});

test('a rejected owner notification does not block lookups and can be retried by a later event', async () => {
  const { marks, result } = await runAlert(true, false);
  expect(result).toMatchObject({ sent: false, reason: 'rate_limited' }); expect(marks).toHaveLength(0);
});
