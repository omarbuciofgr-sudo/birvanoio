// Adds the listing's own "Listed by" contact to Find Owners rows whose contact lookup found nothing.
// It only reads the listing (free, once per listing): no skip-trace provider calls and no credits.
// Reads rows on stdin and prints one SQL statement to review and run.
//
//   lovable supabase query "select r.id, r.listing_data from owner_search_results r
//     where r.listing_data->>'listing_contact_checked_at' is null and exists (select 1 from owner_contact_lookups l
//       where l.user_id = r.user_id and l.listing_id = r.external_id and l.status = 'no_match')" > /tmp/rows.json
//   bun scripts/backfill-zillow-listing-contacts.ts < /tmp/rows.json > /tmp/backfill.sql
import { fetchZillowListingContact, isManagedListingRole, listingContactFields, zillowZpid, type ListingContact } from '../supabase/functions/_shared/zillowListingContact.ts';

const rows = JSON.parse(await Bun.stdin.text()) as Array<{ id: string; listing_data: Record<string, any> }>;
const seen = new Map<string, ListingContact | null>();
const patches: string[] = [], cache: string[] = [];
const quote = (json: string) => { if (json.includes('$zl$')) throw new Error('Unexpected delimiter in data'); return `$zl$${json}$zl$::jsonb`; };
for (const { id, listing_data } of rows) {
  const zpid = zillowZpid(listing_data);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !zpid || listing_data.listing_contact_checked_at) continue;
  if (!seen.has(zpid)) {
    const found = await fetchZillowListingContact(zpid, listing_data.listing_url, null);
    seen.set(zpid, found);
    if (found) cache.push(`('zillow_listing', '${zpid}', ${quote(JSON.stringify(found))}, now() + interval '30 days')`);
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  const found = seen.get(zpid);
  console.error(`${listing_data.address}: ${found ? `${found.name ?? '(no name)'} · ${found.phone ?? '(no phone)'} · ${found.role}` : 'could not be read'}`);
  if (!found) continue;
  const listingOnly = !!found.phone && !isManagedListingRole(found.role) && !listing_data.owner_phone && !listing_data.owner_email;
  patches.push(`('${id}'::uuid, ${quote(JSON.stringify({ ...listingContactFields(found), ...(listingOnly ? { contact_status: 'phone_only', contact_source: 'listing' } : {}) }))})`);
}
if (cache.length) console.log(`insert into owner_provider_cache(provider, cache_key, response, expires_at) values\n${cache.join(',\n')}\non conflict (provider, cache_key) do update set response = excluded.response, expires_at = excluded.expires_at;`);
if (patches.length) console.log(`update owner_search_results r set listing_data = r.listing_data || v.patch, updated_at = now()\nfrom (values\n${patches.join(',\n')}\n) as v(id, patch)\nwhere r.id = v.id and r.listing_data->>'listing_contact_checked_at' is null;`);
