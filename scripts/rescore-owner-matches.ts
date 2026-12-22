// Re-scores owner matches on already looked-up Find Owners rows from stored data only.
// No provider calls and no credits: it reads rows on stdin and prints one SQL update to review and run.
//
//   lovable supabase query "select id, listing_data from owner_search_results
//     where listing_data->>'contact_accuracy_version' = '2'" > /tmp/rows.json
//   bun scripts/rescore-owner-matches.ts < /tmp/rows.json > /tmp/rescore.sql
import { rescoreStoredOwner } from '../supabase/functions/_shared/ownerAccuracy.ts';

const rows = JSON.parse(await Bun.stdin.text()) as Array<{ id: string; listing_data: Record<string, unknown> }>;
const values: string[] = [];
for (const { id, listing_data } of rows) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || listing_data?.contact_accuracy_version !== 2 || listing_data.owner_match_status === 'entity') continue;
  const { upgraded, ...patch } = rescoreStoredOwner(listing_data);
  const changed = Object.entries(patch).some(([key, value]) => JSON.stringify(listing_data[key] ?? null) !== JSON.stringify(value));
  if (!changed) continue;
  console.error(`${listing_data.address}: ${listing_data.owner_match_status} ${listing_data.skip_trace_confidence} -> ${patch.owner_match_status} ${patch.skip_trace_confidence}${upgraded ? ' (upgraded)' : ''}`);
  const json = JSON.stringify({ ...patch, owner_rescored_at: new Date().toISOString() });
  if (json.includes('$rescore$')) throw new Error('Unexpected delimiter in data');
  values.push(`('${id}'::uuid, $rescore$${json}$rescore$::jsonb)`);
}
if (values.length) {
  console.log(`update owner_search_results r set listing_data = r.listing_data || v.patch, updated_at = now()\nfrom (values\n${values.join(',\n')}\n) as v(id, patch)\nwhere r.id = v.id and r.listing_data->>'contact_accuracy_version' = '2';`);
}
