import { expect, test } from 'bun:test';
import { cachedProviderCall, providerErrorKind, providerOutcome } from './providerUsage.ts';

const adminWith = (writes: any[]) => ({
  rpc: async () => ({ data: { allowed: true, id: 'row' } }),
  from: (table: string) => ({
    update: (patch: any) => { const chain: any = { eq: () => chain, then: (done: any) => { if (table === 'provider_usage') writes.push(patch); done({}); } }; return chain; },
    delete: () => { const chain: any = { eq: () => chain, then: (done: any) => done({}) }; return chain; },
  }),
});

test('outcomes label what each provider answered', () => {
  expect(providerOutcome('tracerfy', { hit: true })).toBe('hit');
  expect(providerOutcome('tracerfy', { hit: false })).toBe('miss');
  expect(providerOutcome('trestle', { nameMatch: true })).toBe('name_match');
  expect(providerOutcome('trestle', { nameMatch: false })).toBe('name_mismatch');
  expect(providerOutcome('trestle', { grade: 'B' })).toBe('no_answer');
});

test('error kinds are fixed labels, never provider text', () => {
  expect(providerErrorKind(new Error('http_429'))).toBe('http_429');
  expect(providerErrorKind(Object.assign(new Error('x'), { name: 'TimeoutError' }))).toBe('timeout');
  expect(providerErrorKind(new Error('Invalid provider response'))).toBe('invalid_response');
  expect(providerErrorKind(new Error('token abc123 rejected for jane@example.com'))).toBe('network');
});

test('a Tracerfy miss is recorded as answered, no match and no charge', async () => {
  const writes: any[] = [];
  await cachedProviderCall(adminWith(writes), 'tracerfy', 'endpoint', 'key', 'lead', false, async () => ({ hit: false }));
  expect(writes[0]).toMatchObject({ status: 'success', outcome: 'miss', cost_estimate: 0 });
  expect(writes[0].duration_ms).toBeGreaterThanOrEqual(0);
});

test('a failed call records its kind and response time', async () => {
  const writes: any[] = [];
  expect(await cachedProviderCall(adminWith(writes), 'trestle', 'endpoint', 'key', 'lead', false, async () => { throw new Error('http_503'); })).toBeNull();
  expect(writes[0]).toMatchObject({ status: 'error', error_kind: 'http_503' });
  expect(writes[0].duration_ms).toBeGreaterThanOrEqual(0);
});
