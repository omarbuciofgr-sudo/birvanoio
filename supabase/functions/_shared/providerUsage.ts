// Atomic reservations serialize daily budgets and identical in-flight lookups.
// What the provider answered, for the admin dashboard's response rates.
export function providerOutcome(provider: string, response: any): string {
  if (provider === 'tracerfy') return response?.hit === true ? 'hit' : 'miss';
  if (response?.nameMatch === true) return 'name_match';
  if (response?.nameMatch === false) return 'name_mismatch';
  return 'no_answer';
}
// Only fixed labels are stored: provider error bodies may echo credentials or PII.
export function providerErrorKind(error: any): string {
  const message = typeof error?.message === 'string' ? error.message : '';
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'timeout';
  if (/^http_\d{3}$/.test(message)) return message;
  if (message === 'Invalid provider response') return 'invalid_response';
  return 'network';
}
export async function cachedProviderCall(admin: any, provider: string, endpoint: string, cacheKey: string, leadId: string | undefined, advanced: boolean, call: () => Promise<any>, onError?: (kind: string) => void): Promise<any | null> {
  try {
    const { data: slot, error } = await admin.rpc('reserve_owner_provider_call', { p_provider: provider, p_endpoint: endpoint, p_lead_id: leadId ?? null, p_cache_key: cacheKey, p_advanced: advanced });
    if (error) { console.warn(`[${provider}] reservation unavailable`); onError?.('reservation_unavailable'); return null; }
    if (slot?.cached) return slot.response;
    if (!slot?.allowed) { console.info(`[${provider}] skipped: ${slot?.reason ?? 'unavailable'}`); onError?.(slot?.reason ?? 'unavailable'); return null; }
    const started = Date.now();
    try {
      const response = await call();
      const duration_ms = Date.now() - started;
      await admin.from('owner_provider_cache').update({ response, expires_at: new Date(Date.now() + 30 * 86400000).toISOString() }).eq('provider', provider).eq('cache_key', cacheKey);
      const patch: any = { status: 'success', outcome: providerOutcome(provider, response), duration_ms };
      if (provider === 'tracerfy' && response.hit !== true) patch.cost_estimate = 0;
      await admin.from('provider_usage').update(patch).eq('id', slot.id);
      return response;
    } catch (failure) {
      // Never log URLs, headers or provider error bodies (may echo credentials/PII).
      console.warn(`[${provider}] provider failed; continuing without this step`);
      await admin.from('provider_usage').update({ status: 'error', error_kind: providerErrorKind(failure), duration_ms: Date.now() - started }).eq('id', slot.id);
      await admin.from('owner_provider_cache').delete().eq('provider', provider).eq('cache_key', cacheKey);
      onError?.(providerErrorKind(failure));
      return null;
    }
  } catch { console.warn(`[${provider}] cache unavailable; skipped`); onError?.('cache_unavailable'); return null; }
}
export function normalizedProviderKey(values: Array<string | null | undefined>) { return values.map(v => (v ?? '').trim().toLowerCase().replace(/\s+/g, ' ')).join('|'); }
