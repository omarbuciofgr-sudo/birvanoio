// Rates shown on the admin provider dashboard. Counts come from the server; a rate with nothing to divide by is null ("—").
export type ProviderWindow = {
  live: number; cached: number; capped: number; success: number; error: number; pending: number;
  hits: number; misses: number; name_match: number; name_mismatch: number; no_answer: number;
  cost: number; avg_ms: number | null;
};
export type ProviderSummary = { provider: string; daily_cap: number; standard_cost: number; advanced_cost: number; today: ProviderWindow; period: ProviderWindow };
export type ProviderDaily = { day: string; provider: string; live: number; cached: number; errors: number; cost: number };
export type ProviderEndpoint = { provider: string; endpoint: string; live: number; success: number; errors: number; found: number; cost: number; avg_ms: number | null };
export type ProviderError = { provider: string; kind: string; count: number; last_at: string };
export type ProviderCall = { id: string; created_at: string; provider: string; endpoint: string; status: string; cached: boolean; outcome: string | null; cost: number; duration_ms: number | null; error_kind: string | null };
/** Logged outbound calls with an outcome. Answered = a person picked up (conversation, not interested, appointment set, do not call). */
export type AnswerGroup = { group?: string; calls: number; answered: number; voicemail: number; no_answer: number; leads_called: number; leads_reached: number };
/** One logged call, linked to its lead. Only the last four digits of the phone leave the server. */
export type AnswerCall = { id: string; created_at: string; call_date: string | null; lead_id: string; lead_name: string | null; owner_name: string | null; phone_last4: string | null; dialed: boolean; source_group: string; check_group: string; outcome: string; answered: boolean; duration_seconds: number | null };
export type AnswerStats = { total: AnswerGroup; by_source: AnswerGroup[]; by_check: AnswerGroup[]; recent?: AnswerCall[] };
export type ProviderDashboard = { generated_at: string; days: number; providers: ProviderSummary[]; daily: ProviderDaily[]; endpoints: ProviderEndpoint[]; errors: ProviderError[]; recent: ProviderCall[]; answers: AnswerStats };

const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : null);

export function providerRates(w: ProviderWindow) {
  const found = w.hits + w.name_match;
  const answeredWithResult = w.hits + w.misses + w.name_match + w.name_mismatch + w.no_answer;
  return {
    /** Share of paid-for calls the provider answered (answered ÷ answered + failed). */
    responseRate: ratio(w.success, w.success + w.error),
    /** Share of answers that found the owner (Tracerfy hit) or confirmed the name (Trestle). */
    foundRate: ratio(found, answeredWithResult),
    /** Share of lookups served from our 30-day cache at no cost. */
    cacheRate: ratio(w.cached, w.cached + w.live),
    costPerFound: found > 0 ? w.cost / found : null,
  };
}

export const formatRate = (value: number | null) => (value === null ? '—' : `${Math.round(value * 100)}%`);
export const formatMoney = (value: number | null) => (value === null ? '—' : `$${Number(value).toFixed(2)}`);

export function lookupLabel(endpoint: string) {
  if (endpoint.includes('/enhanced/')) return 'Address only';
  if (endpoint.includes('/trace/lookup')) return 'Name + address';
  if (endpoint.includes('real_contact')) return 'Phone owner check';
  return endpoint;
}

export function resultLabel(call: Pick<ProviderCall, 'status' | 'cached' | 'outcome' | 'error_kind'>) {
  const outcome = { hit: 'Owner found', miss: 'No match (no charge)', name_match: 'Name matches', name_mismatch: 'Registered to someone else', no_answer: 'No name verdict' }[call.outcome ?? ''];
  if (call.cached) return outcome ? `Saved answer · ${outcome}` : 'Saved answer (no charge)';
  if (call.status === 'capped') return 'Skipped: daily cap reached';
  if (call.status === 'error') return `Failed${call.error_kind ? ` (${call.error_kind.replace('http_', 'HTTP ').replace('_', ' ')})` : ''}`;
  if (call.status === 'reserved') return 'No answer recorded';
  return outcome ?? 'Answered';
}

/** One chart row per day with a calls and cost value per provider. */
export function pivotDaily(rows: ProviderDaily[]) {
  const days = new Map<string, Record<string, number | string>>();
  for (const row of rows) {
    const entry = days.get(row.day) ?? { day: row.day };
    entry[`${row.provider}_calls`] = row.live;
    entry[`${row.provider}_cost`] = Number(row.cost);
    days.set(row.day, entry);
  }
  return [...days.values()];
}

export function answerRates(g: AnswerGroup) {
  return {
    /** Share of logged calls where someone picked up. */
    answerRate: ratio(g.answered, g.calls),
    voicemailRate: ratio(g.voicemail, g.calls),
    /** Share of called leads reached at least once. */
    leadsReachedRate: ratio(g.leads_reached, g.leads_called),
  };
}

export function answerGroupLabel(group: string | undefined) {
  return ({
    batchdata: 'BatchData', tracerfy: 'Tracerfy', both: 'BatchData + Tracerfy', other: 'Other (imported or added by hand)',
    verified: 'Verified owner by Trestle', checked: 'Checked by Trestle, not confirmed', not_checked: 'Not checked', not_recorded: 'Not recorded (older calls)',
  } as Record<string, string>)[group ?? ''] ?? group ?? '';
}
