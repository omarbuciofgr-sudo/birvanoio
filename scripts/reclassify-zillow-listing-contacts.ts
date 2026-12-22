// Stored-data-only repair: stdin { cache, rows } -> SQL, with no fetches or credits.
// Uses the same role decision and frontend score helpers as new lookups and saved searches.
import { reclassifyListingContact, zillowZpid, type ListingContact } from '../supabase/functions/_shared/zillowListingContact.ts';
import { listingMatchScore, listingResultScore } from '../src/lib/ownerAccuracy.ts';
const input = JSON.parse(await Bun.stdin.text()) as { cache: Array<{ cache_key: string; response: ListingContact }>; rows: Array<{ id: string; external_id: string; search_location: string; listing_kind: string; listing_data: any }> };
const quote = (value: unknown) => { const s = JSON.stringify(value); if (s.includes('$role$')) throw new Error('Unexpected delimiter'); return `$role$${s}$role$::jsonb`; };
const cached = new Map(input.cache.map(c => [c.cache_key, c.response]));
const patches: string[] = [], cachePatches: string[] = [];
const corrected = input.rows.map(r => {
  const data = r.listing_data;
  const source = cached.get(zillowZpid(data) ?? '') ?? { name: data.listing_contact_name ?? null, phone: data.listing_contact_phone ?? null, business: data.listing_contact_business ?? null, role: data.listing_contact_role, roleEvidence: data.listing_contact_role_evidence };
  const found = reclassifyListingContact(source, data);
  return { ...r, found, next: { ...data, listing_contact_role: found.role, listing_contact_role_reason: found.roleReason, listing_contact_role_evidence: found.roleEvidence, listing_match_before_lookup: undefined } };
});
for (const r of corrected) {
  if (!/^[0-9a-f-]{36}$/i.test(r.id)) throw new Error('Invalid row id');
  const peers = corrected.filter(p => p.search_location === r.search_location && p.listing_kind === r.listing_kind).map(p => p.next);
  const patch = { listing_contact_role: r.found.role, listing_contact_role_reason: r.found.roleReason, listing_contact_role_evidence: r.found.roleEvidence, listing_match_before_lookup: listingMatchScore(r.next, peers) };
  patches.push(`('${r.id}'::uuid, ${quote(patch)})`);
  console.error(`${r.external_id}: ${r.listing_data.listing_contact_role} -> ${r.found.role}; listing ${listingMatchScore(r.listing_data, peers)} -> ${patch.listing_match_before_lookup}; combined ${listingResultScore(r.next, peers)}`);
}
for (const c of input.cache) {
  if (!/^\d+$/.test(c.cache_key)) throw new Error('Invalid cache key');
  const listing = input.rows.find(r => zillowZpid(r.listing_data) === c.cache_key)?.listing_data ?? {};
  cachePatches.push(`('${c.cache_key}', ${quote(reclassifyListingContact(c.response, listing))})`);
}
if (cachePatches.length) console.log(`UPDATE owner_provider_cache c SET response = v.response FROM (VALUES ${cachePatches.join(',\n')}) v(cache_key,response) WHERE c.provider = 'zillow_listing' AND c.cache_key = v.cache_key;`);
if (patches.length) console.log(`UPDATE owner_search_results r SET listing_data = r.listing_data || v.patch, updated_at = now() FROM (VALUES ${patches.join(',\n')}) v(id,patch) WHERE r.id = v.id AND r.listing_data->>'listing_contact_checked_at' IS NOT NULL;`);
