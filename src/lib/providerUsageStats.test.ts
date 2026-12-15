import { describe, expect, it } from 'bun:test';
import { answerGroupLabel, answerRates, formatRate, pivotDaily, providerRates, resultLabel, type ProviderWindow } from './providerUsageStats';

const empty: ProviderWindow = { live: 0, cached: 0, capped: 0, success: 0, error: 0, pending: 0, hits: 0, misses: 0, name_match: 0, name_mismatch: 0, no_answer: 0, cost: 0, avg_ms: null };

describe('provider response rates', () => {
  it('response rate is answered calls over answered plus failed', () => {
    expect(providerRates({ ...empty, live: 10, success: 8, error: 2 }).responseRate).toBe(0.8);
  });
  it('found rate counts Tracerfy hits against misses and cost per found owner', () => {
    const rates = providerRates({ ...empty, live: 7, success: 7, hits: 5, misses: 2, cost: 1.3 });
    expect(rates.foundRate).toBeCloseTo(5 / 7);
    expect(rates.costPerFound).toBeCloseTo(0.26);
  });
  it('found rate counts Trestle name matches against all name verdicts', () => {
    expect(providerRates({ ...empty, name_match: 3, name_mismatch: 1, no_answer: 2 }).foundRate).toBe(0.5);
  });
  it('cache rate is saved answers over all lookups, and skipped lookups are ignored', () => {
    expect(providerRates({ ...empty, live: 15, cached: 35, capped: 40 }).cacheRate).toBe(0.7);
  });
  it('shows a dash rather than 0% when there is nothing to measure', () => {
    const rates = providerRates(empty);
    expect([rates.responseRate, rates.foundRate, rates.cacheRate, rates.costPerFound]).toEqual([null, null, null, null]);
    expect(formatRate(null)).toBe('—');
  });
});

describe('call labels and chart rows', () => {
  it('describes each kind of call', () => {
    expect(resultLabel({ status: 'success', cached: false, outcome: 'miss', error_kind: null })).toBe('No match (no charge)');
    expect(resultLabel({ status: 'error', cached: false, outcome: null, error_kind: 'http_429' })).toBe('Failed (HTTP 429)');
    expect(resultLabel({ status: 'capped', cached: false, outcome: null, error_kind: null })).toBe('Skipped: daily cap reached');
    expect(resultLabel({ status: 'cached', cached: true, outcome: 'hit', error_kind: null })).toBe('Saved answer · Owner found');
  });
  it('puts both providers on one row per day', () => {
    expect(pivotDaily([
      { day: '2026-12-10', provider: 'tracerfy', live: 7, cached: 5, errors: 0, cost: 1.3 },
      { day: '2026-12-10', provider: 'trestle', live: 15, cached: 3, errors: 0, cost: 0.45 },
    ])).toEqual([{ day: '2026-12-10', tracerfy_calls: 7, tracerfy_cost: 1.3, trestle_calls: 15, trestle_cost: 0.45 }]);
  });
});

describe('phone answer rates', () => {
  it('answer rate is answered calls over all logged calls; voicemail and no answer are not answered', () => {
    const rates = answerRates({ calls: 20, answered: 5, voicemail: 6, no_answer: 9, leads_called: 10, leads_reached: 4 });
    expect(rates.answerRate).toBe(0.25);
    expect(rates.voicemailRate).toBe(0.3);
    expect(rates.leadsReachedRate).toBe(0.4);
  });
  it('shows a dash when no calls were logged', () => {
    const rates = answerRates({ calls: 0, answered: 0, voicemail: 0, no_answer: 0, leads_called: 0, leads_reached: 0 });
    expect([rates.answerRate, rates.leadsReachedRate]).toEqual([null, null]);
  });
  it('names each phone source and check group', () => {
    expect(answerGroupLabel('both')).toBe('BatchData + Tracerfy');
    expect(answerGroupLabel('verified')).toBe('Verified owner by Trestle');
  });
});
