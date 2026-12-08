import { verifySavedOwnerRows } from '@/lib/ownerVerification';
import { supabase } from '@/integrations/supabase/client';

export type FreshnessRecord = {
  id?: string;
  rentcast_id?: string | null;
  external_id?: string | null;
  listing_url?: string | null;
  source_url?: string | null;
  last_verified_at?: string | null;
  listing_status?: string | null;
};

export function listingNeedsFreshnessCheck(row: FreshnessRecord, now = Date.now()): boolean {
  if (/no.longer|off.market|rented|sold|removed/i.test(row.listing_status ?? '')) return false;
  if (!(row.listing_url || row.source_url)) return false;
  const time = row.last_verified_at ? Date.parse(row.last_verified_at) : NaN;
  return !Number.isFinite(time) || now - time > 72 * 60 * 60 * 1000 || now - time < 0;
}

function withFreshnessConfidence<T extends FreshnessRecord>(row: T, status: string): Partial<T> {
  const checks = (row as any).confidence_breakdown ?? (row as any).owner_confidence_breakdown;
  if (!Array.isArray(checks) || !checks.some((check: any) => String(check?.label ?? '').includes('72 hours'))) return {};
  const nextChecks = checks.map((check: any) => String(check?.label ?? '').includes('72 hours') ? { ...check, passed: status === 'active', points: status === 'active' ? 15 : 0 } : check);
  const score = Math.max(0, Math.min(100, nextChecks.reduce((sum: number, check: any) => sum + Number(check.points || 0), 0)));
  return { skip_trace_confidence: score, confidence_score: score, lead_score: score, confidence_breakdown: nextChecks, owner_confidence_breakdown: nextChecks, confidence_band: score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low' } as unknown as Partial<T>;
}

export async function refreshStaleListings<T extends FreshnessRecord>(rows: T[]): Promise<T[]> {
  const output = [...rows];
  let cursor = 0;
  const worker = async () => {
    while (cursor < output.length) {
      const index = cursor++;
      const row = output[index];
      if (!listingNeedsFreshnessCheck(row)) continue;
      const body = row.rentcast_id || row.external_id
        ? { listingId: row.rentcast_id || row.external_id }
        : row.id ? (String(row.listing_status ?? '').length >= 0 && 'business_name' in row ? { leadId: row.id } : { scrapedLeadId: row.id }) : { url: row.listing_url || row.source_url };
      try {
        const { data, error } = await supabase.functions.invoke('owner-listing-freshness', { body });
        if (error || !data?.success) continue;
        const status = data.listing_status ?? row.listing_status ?? 'unknown';
        output[index] = { ...row, ...(data.listing ?? {}), ...withFreshnessConfidence(row, status), listing_status: status, last_verified_at: data.last_verified_at ?? row.last_verified_at };
      } catch { /* A failed check remains unknown, never active or off-market. */ }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, output.length) }, worker));
  return verifySavedOwnerRows(output);
}
