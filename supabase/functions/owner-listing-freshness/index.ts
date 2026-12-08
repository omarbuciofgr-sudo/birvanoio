import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const stale = (value: unknown) => !value || Date.now() - Date.parse(String(value)) > 72 * 60 * 60 * 1000 || Date.now() - Date.parse(String(value)) < 0;
function freshnessConfidence(record: Record<string, any>, status: string) {
  if (!Array.isArray(record.confidence_breakdown)) return {};
  let found = false;
  const checks = record.confidence_breakdown.map((check: any) => {
    if (!String(check?.label ?? '').includes('72 hours')) return check;
    found = true;
    return { ...check, passed: status === 'active', points: status === 'active' ? 15 : 0 };
  });
  if (!found) return {};
  const score = Math.max(0, Math.min(100, checks.reduce((sum: number, check: any) => sum + Number(check.points || 0), 0)));
  return { confidence_breakdown: checks, confidence_score: score, skip_trace_confidence: score, lead_score: score, confidence_band: score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low' };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return json({ success: false, error: 'Unauthorized' }, 401);
    const url = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const admin = createClient(url, serviceKey);
    const { data: { user }, error: authError } = await admin.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
    if (authError || !user) return json({ success: false, error: 'Unauthorized' }, 401);
    const body = await req.json() as { listingId?: string; scrapedLeadId?: string; leadId?: string; url?: string; force?: boolean };
    let sourceUrl = typeof body.url === 'string' ? body.url : '';
    let listing: Record<string, any> | null = null;
    let scrapedLead: Record<string, any> | null = null;
    let crmLead: Record<string, any> | null = null;
    if (body.listingId) {
      const { data } = await admin.from('owner_search_results').select('listing_data').eq('user_id', user.id).eq('external_id', body.listingId).maybeSingle();
      listing = data?.listing_data ?? null;
      if (!listing) return json({ success: false, error: 'Listing not found' }, 404);
      sourceUrl = listing.listing_url || listing.source_url || sourceUrl;
      if (!body.force && !stale(listing.last_verified_at) && listing.listing_status === 'active') return json({ success: true, cached: true, listing });
    }
    if (body.scrapedLeadId) {
      const userClient = createClient(url, anonKey, { global: { headers: { Authorization: auth } } });
      const { data } = await userClient.from('scraped_leads').select('id,source_url,last_verified_at,listing_status,confidence_score,owner_confidence_breakdown').eq('id', body.scrapedLeadId).maybeSingle();
      scrapedLead = data;
      if (!data) return json({ success: false, error: 'Lead not found' }, 404);
      sourceUrl = data.source_url || sourceUrl;
      if (!body.force && !stale(data.last_verified_at) && data.listing_status === 'active') return json({ success: true, cached: true, lead: data });
    }
    if (body.leadId) {
      const userClient = createClient(url, anonKey, { global: { headers: { Authorization: auth } } });
      const { data } = await userClient.from('leads').select('id,source_url,last_verified_at,listing_status,lead_score,owner_confidence_breakdown').eq('id', body.leadId).maybeSingle();
      crmLead = data;
      if (!data) return json({ success: false, error: 'Lead not found' }, 404);
      sourceUrl = data.source_url || sourceUrl;
      if (!body.force && !stale(data.last_verified_at) && data.listing_status === 'active') return json({ success: true, cached: true, crm_lead: data });
    }
    if (!sourceUrl || !/^https:\/\/(www\.)?(zillow|hotpads|trulia|apartments|forsalebyowner|fsbo)\./i.test(sourceUrl)) return json({ success: true, checked: false, listing_status: listing?.listing_status || scrapedLead?.listing_status || crmLead?.listing_status || 'unknown', message: 'No supported source URL to re-check.' });
    const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
    if (!firecrawlKey) return json({ success: true, checked: false, listing_status: 'unknown', message: 'Listing re-check is not configured.' });
    const provider = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST', headers: { Authorization: `Bearer ${firecrawlKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: sourceUrl, formats: ['markdown'], onlyMainContent: false, waitFor: 1500 }),
    });
    const payload = await provider.json().catch(() => null);
    if (!provider.ok || payload?.success === false) return json({ success: true, checked: false, listing_status: 'unknown', message: 'The source could not be checked; its status remains unknown.' });
    const page = payload?.data ?? payload ?? {};
    const statusCode = Number(page?.metadata?.statusCode ?? page?.metadata?.status ?? 200);
    const text = `${page?.markdown ?? ''} ${page?.html ?? ''}`.toLowerCase();
    const noLongerListed = statusCode === 404 || /\b(off[ -]market|no longer available|listing has been removed|this home has been sold|rented|listing removed|page not found)\b/i.test(text);
    const listingStatus = noLongerListed ? 'no_longer_listed' : 'active';
    const verifiedAt = new Date().toISOString();
    if (listing && body.listingId) {
      const next = { ...listing, ...freshnessConfidence(listing, listingStatus), listing_status: listingStatus, last_verified_at: verifiedAt, source_url: sourceUrl };
      const { error } = await admin.from('owner_search_results').update({ listing_data: next, updated_at: verifiedAt }).eq('user_id', user.id).eq('external_id', body.listingId);
      if (error) throw error;
      listing = next;
    }
    if (scrapedLead && body.scrapedLeadId) {
      const confidence = freshnessConfidence(scrapedLead, listingStatus);
      const { error } = await admin.from('scraped_leads').update({ listing_status: listingStatus, last_verified_at: verifiedAt, ...(confidence.confidence_score != null ? { confidence_score: confidence.confidence_score, owner_confidence_breakdown: confidence.confidence_breakdown } : {}) }).eq('id', body.scrapedLeadId);
      if (error) throw error;
      scrapedLead = { ...scrapedLead, ...confidence, listing_status: listingStatus, last_verified_at: verifiedAt };
    }
    if (crmLead && body.leadId) {
      const confidence = freshnessConfidence(crmLead, listingStatus);
      const { error } = await admin.from('leads').update({ listing_status: listingStatus, last_verified_at: verifiedAt, ...(confidence.lead_score != null ? { lead_score: confidence.lead_score, owner_confidence_breakdown: confidence.confidence_breakdown } : {}) }).eq('id', body.leadId);
      if (error) throw error;
      crmLead = { ...crmLead, ...confidence, listing_status: listingStatus, last_verified_at: verifiedAt };
    }
    return json({ success: true, checked: true, listing_status: listingStatus, last_verified_at: verifiedAt, listing, lead: scrapedLead, crm_lead: crmLead });
  } catch (error) {
    console.error('[Listing freshness]', error instanceof Error ? error.message : error);
    return json({ success: false, error: 'Listing status could not be checked.' }, 500);
  }
});
