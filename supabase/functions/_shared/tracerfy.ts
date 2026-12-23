import type { BatchDataAddress, BatchDataPerson, BatchDataPhone } from './batchData.ts';
import { isEntityOwner, selectOwnerPerson, type OwnerIdentityResult } from './ownerAccuracy.ts';
import { cachedProviderCall, normalizedProviderKey } from './providerUsage.ts';
export const TRACERFY_STANDARD_ENDPOINT = 'https://tracerfy.com/v1/api/trace/lookup/';
export const TRACERFY_ADVANCED_ENDPOINT = 'https://tracerfy.com/v1/api/trace/enhanced/lookup/';
export function needsTracerfy(identity: OwnerIdentityResult): boolean {
  return !identity.person || !identity.person.phones.some(p => !p.tcpa && !p.lowConfidence && !p.globalDemoted && (p.score ?? 0) >= 60 && (/mobile|cell|wireless/i.test(p.type) || p.reachable === true));
}
export function tracerfyRequest(address: BatchDataAddress, ownerSearch = false) {
  const advanced = ownerSearch || !address.ownerName || isEntityOwner(address.ownerName);
  const words = (address.ownerName ?? '').trim().split(/\s+/);
  return { advanced, endpoint: advanced ? TRACERFY_ADVANCED_ENDPOINT : TRACERFY_STANDARD_ENDPOINT, body: { address: address.street, city: address.city, state: address.state, zip: address.zip, find_owner: advanced, ...(!advanced ? { first_name: words[0], last_name: words.slice(1).join(' ') } : {}) } };
}
export function parseTracerfy(body: any): BatchDataPerson[] {
  if (body?.hit !== true || !Array.isArray(body.persons)) return [];
  return body.persons.map((p: any) => ({
    fullName: typeof p.full_name === 'string' ? p.full_name : [p.first_name, p.last_name].filter(v => typeof v === 'string').join(' ') || null,
    firstName: typeof p.first_name === 'string' ? p.first_name : null, lastName: typeof p.last_name === 'string' ? p.last_name : null,
    matched: true, ownerOfRecord: p.property_owner === true, deceased: p.deceased === true, tcpaLitigator: p.litigator === true,
    phones: (Array.isArray(p.phones) ? p.phones : []).filter((v: any) => typeof v.number === 'string').map((v: any) => ({ number: v.number, type: v.type || 'unknown', carrier: v.carrier, dnc: typeof v.dnc === 'boolean' ? v.dnc : undefined, tcpa: p.litigator === true || v.tcpa === true || v.litigator === true, score: typeof v.score === 'number' ? v.score : undefined, reachable: typeof v.reachable === 'boolean' ? v.reachable : undefined, sources: ['tracerfy'] })),
    emails: (Array.isArray(p.emails) ? p.emails : []).flatMap((v: any) => { const address = typeof v === 'string' ? v : v.email; return typeof address === 'string' ? [{ address, sources: ['tracerfy'] }] : []; }),
  }));
}
export interface TracerfyLookup { answered: boolean; advanced: boolean; persons: BatchDataPerson[]; httpStatus: number; error?: string }
/** `answered` is false when Tracerfy could not be asked or failed (no key, daily cap, error), true for a hit or a miss.
 *  `ownerSearch` forces the address-based owner search, used when BatchData is down and a name lookup found nothing. */
export async function tracerfyLookup(admin: any, address: BatchDataAddress, leadId?: string, ownerSearch = false): Promise<TracerfyLookup> {
  const request = tracerfyRequest(address, ownerSearch);
  const none = { answered: false, advanced: request.advanced, persons: [], httpStatus: 0 };
  if (!Deno.env.get('TRACERFY_API_KEY')) { console.info('[tracerfy] key missing; skipped'); return { ...none, error: 'missing_api_key' }; }
  if (!address.city || !address.state || !address.street) { console.info('[tracerfy] incomplete address; skipped'); return { ...none, error: 'incomplete_address' }; }
  const key = normalizedProviderKey([address.street,address.city,address.state,address.zip]) + (ownerSearch ? '|owner' : '');
  let httpStatus = 0;
  let error: string | undefined;
  const body = await cachedProviderCall(admin, 'tracerfy', request.endpoint, key, leadId, request.advanced, async () => {
    const res = await fetch(request.endpoint, { method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('TRACERFY_API_KEY')}`, 'Content-Type': 'application/json' }, body: JSON.stringify(request.body), signal: AbortSignal.timeout(20000) });
    httpStatus = res.status;
    if (!res.ok) throw new Error(`http_${res.status}`);
    const data = await res.json(); if (typeof data.hit !== 'boolean') throw new Error('Invalid provider response'); return data;
  }, kind => { error = kind; });
  const answered = typeof body?.hit === 'boolean';
  return { answered, advanced: request.advanced, persons: parseTracerfy(body), httpStatus: answered ? httpStatus || 200 : httpStatus, ...(answered ? {} : { error: error ?? 'no_answer' }) };
}
export function mergeSameOwner(a: BatchDataPerson, b: BatchDataPerson): BatchDataPerson {
  if (selectOwnerPerson([b], a.fullName, null, null, { exact: true }).ownerMatchStatus !== 'matched') return a;
  const phones = new Map<string, BatchDataPhone>();
  for (const p of [...a.phones, ...b.phones]) {
    const key = p.number.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,''); const old = phones.get(key);
    phones.set(key, old ? { ...p, ...old, dnc: old.dnc === true || p.dnc === true ? true : old.dnc ?? p.dnc, tcpa: old.tcpa === true || p.tcpa === true, sources: [...new Set([...(old.sources ?? []), ...(p.sources ?? [])])] } : p);
  }
  const emails = new Map<string, typeof a.emails[number]>();
  for (const e of [...a.emails,...b.emails]) { const key=e.address.toLowerCase(); const old=emails.get(key); emails.set(key,{...old,...e,sources:[...new Set([...(old?.sources??[]),...(e.sources??[])])]}); }
  return { ...a, phones: [...phones.values()], emails: [...emails.values()] };
}
