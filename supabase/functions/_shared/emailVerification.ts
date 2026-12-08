import type { BatchDataEmail } from './batchData.ts';

const CACHE_MS = 30 * 24 * 60 * 60 * 1000;
const normalize = (email: string) => email.trim().toLowerCase();

function mapStatus(value: unknown): BatchDataEmail['status'] {
  const status = String(value ?? '').toLowerCase().replace(/_/g, '-');
  if (status === 'valid') return 'valid';
  if (status === 'catch-all' || status === 'catchall') return 'catch-all';
  if (['invalid', 'spamtrap', 'abuse', 'do-not-mail'].includes(status)) return 'invalid';
  return 'unknown';
}

export async function verifyOwnerEmails(admin: any, emails: BatchDataEmail[]): Promise<BatchDataEmail[]> {
  const unique = [...new Map(emails.filter(e => e.address.includes('@')).map(e => [normalize(e.address), { ...e, address: normalize(e.address) }])).values()];
  if (!unique.length) return [];
  const addresses = unique.map(e => e.address);
  const { data: cached, error: cacheError } = await admin.from('email_verification_cache').select('email,status,sub_status,checked_at').in('email', addresses);
  if (cacheError) console.error('[Email verification] Cache read failed:', cacheError.message);
  const fresh = new Map((cached ?? []).filter((row: any) => Date.now() - Date.parse(row.checked_at) <= CACHE_MS).map((row: any) => [row.email, row]));
  const apiKey = Deno.env.get('ZEROBOUNCE_API_KEY');
  const output: BatchDataEmail[] = [];

  for (const email of unique) {
    const prior: any = fresh.get(email.address);
    if (prior) {
      const status = mapStatus(prior.status);
      if (status !== 'invalid') output.push({ ...email, status });
      continue;
    }
    if (!apiKey) {
      output.push({ ...email, status: 'unverified' });
      continue;
    }
    try {
      const res = await fetch(`https://api.zerobounce.net/v2/validate?api_key=${encodeURIComponent(apiKey)}&email=${encodeURIComponent(email.address)}&ip_address=`, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        console.error('[Email verification] Provider status:', res.status);
        output.push({ ...email, status: 'unknown' });
        continue;
      }
      const body = await res.json();
      const status = mapStatus(body?.status);
      const subStatus = typeof body?.sub_status === 'string' ? body.sub_status.slice(0, 200) : null;
      const checkedAt = new Date().toISOString();
      const { error } = await admin.from('email_verification_cache').upsert({ email: email.address, status, sub_status: subStatus, source: 'zerobounce', checked_at: checkedAt });
      if (error) console.error('[Email verification] Cache write failed:', error.message);
      if (status !== 'invalid') output.push({ ...email, status });
    } catch (error) {
      console.error('[Email verification] Request failed:', error instanceof Error ? error.message : 'unknown error');
      output.push({ ...email, status: 'unknown' });
    }
  }
  return output;
}
