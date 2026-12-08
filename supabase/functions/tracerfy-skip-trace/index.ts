import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { contactFound } from '../_shared/ownerContact.ts';
import { ownerNameString } from '../_shared/ownerName.ts';
import { checkPhones } from '../_shared/checkPhones.ts';
import { accurateOwnerListingFields, lookupAccurateOwnerContact, type AccurateOwnerContact } from '../_shared/ownerContactAccuracy.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};

interface SkipTraceRequest {
  address?: string;
  listingId?: string;
  city?: string;
  state?: string;
  zip?: string;
  fullAddress?: string;
  listingContactName?: string;
  deedOwnerName?: string;
  listingUrl?: string;
  lastVerifiedAt?: string;
  listingStatus?: string;
}

function responseData(result: AccurateOwnerContact) {
  return {
    ownerSource: result.ownerSource ?? [],
    fullName: result.fullName,
    firstName: result.firstName,
    lastName: result.lastName,
    phones: result.phones,
    emails: result.emails,
    confidence: result.confidence.score,
    confidenceBand: result.confidence.band,
    confidenceBreakdown: result.confidence.checks,
    ownerMatchSource: result.ownerMatchSource,
    ownerMatchStatus: result.ownerMatchStatus,
    ownerEntityName: result.ownerEntityName,
    entityContactName: result.entityContactName,
    listingContactName: result.listingContactName,
    deedOwnerName: result.deedOwnerName,
    lastVerifiedAt: result.lastVerifiedAt,
    listingStatus: result.listingStatus,
    providerMatched: result.providerMatched,
  };
}

function cachedResult(listing: Record<string, any>): AccurateOwnerContact {
  const phones = Array.isArray(listing.all_phones) ? listing.all_phones : listing.owner_phone ? [{ number: listing.owner_phone, type: 'unknown' }] : [];
  const emails = Array.isArray(listing.all_emails) ? listing.all_emails.map((e: any) => typeof e === 'string' ? { address: e } : e) : listing.owner_email ? [{ address: listing.owner_email }] : [];
  const score = Number(listing.skip_trace_confidence ?? listing.confidence_score ?? 0);
  return {
    ownerSource: listing.owner_source ?? [],
    fullName: ownerNameString(listing.owner_name), firstName: null, lastName: null, phones, emails, persons: [],
    matched: !!(phones.length || emails.length), providerMatched: listing.provider_matched === true,
    ownerMatchSource: listing.owner_match_source ?? 'none', ownerMatchStatus: listing.owner_match_status ?? 'unverified',
    ownerEntityName: listing.owner_entity_name ?? null, entityContactName: listing.entity_contact_name ?? null,
    confidence: { score, band: score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low', checks: listing.confidence_breakdown ?? [] },
    listingContactName: listing.listing_contact_name ?? listing.scraped_listing_contact_name ?? null,
    deedOwnerName: listing.deed_owner_name ?? null, lastVerifiedAt: listing.last_verified_at ?? null,
    listingStatus: listing.listing_status ?? 'unknown', httpStatus: 200, rawSummary: '', ok: true,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const requestedHeaders = req.headers.get('access-control-request-headers');
    return new Response(null, { headers: { ...corsHeaders, ...(requestedHeaders ? { 'Access-Control-Allow-Headers': requestedHeaders } : {}) } });
  }

  let auditId: string | null = null;
  let auditClient: any = null;
  let lastProvider: { http_status: number; body: string } | null = null;
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return new Response(JSON.stringify({ success: false, error: 'Unauthorized - Missing or invalid token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) return new Response(JSON.stringify({ success: false, error: 'Contact lookup is temporarily unavailable.' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: { user }, error: userError } = await admin.auth.getUser(jwt);
    if (userError || !user) return new Response(JSON.stringify({ success: false, error: 'Unauthorized - Sign in again.' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const userId = user.id;
    const body: SkipTraceRequest = await req.json();
    auditClient = admin;
    let listing: Record<string, any> | null = null;
    if (body.listingId) {
      const { data: saved, error: savedError } = await admin.from('owner_search_results').select('listing_data').eq('user_id', userId).eq('external_id', body.listingId).maybeSingle();
      if (savedError || !saved) return new Response(JSON.stringify({ success: false, error: 'Listing not available. Run a search first.' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      listing = saved.listing_data;
      body.address = listing?.address_line1 || listing?.address;
      body.city = listing?.city || '';
      body.state = listing?.state || '';
      body.zip = listing?.zip_code || '';
      if (!listing?.address_line1 && listing?.address?.includes(',')) body.fullAddress = listing.address;
    }
    const listingId = body.listingId || body.fullAddress || [body.address, body.city, body.state, body.zip].filter(Boolean).join(', ');
    const { data: attempt, error: attemptError } = await admin.from('owner_contact_lookups').insert({ user_id: userId, listing_id: listingId || 'invalid' }).select('id').single();
    if (attemptError || !attempt) return new Response(JSON.stringify({ success: false, error: 'A lookup is already running for this listing. Please wait and try again.' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    auditId = attempt.id;

    if (!body.fullAddress && !body.address) {
      await admin.rpc('finish_owner_contact_lookup', { p_id: auditId, p_phone: false, p_email: false, p_error: 'invalid_address' });
      return new Response(JSON.stringify({ success: false, error: 'Address is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let addressData = { street: body.address || '', city: body.city || '', state: body.state || '', zip: body.zip || '' };
    if (body.fullAddress) {
      const parts = body.fullAddress.split(',').map(p => p.trim());
      if (parts.length >= 3) {
        const stateZip = parts.at(-1)!.trim().split(/\s+/);
        addressData = { street: parts[0], city: parts[1], state: stateZip[0], zip: stateZip.length > 1 ? stateZip.at(-1)! : '' };
      } else if (parts.length === 2) {
        const stateZip = parts[1].trim().split(/\s+/);
        addressData = { street: parts[0], city: '', state: stateZip[0], zip: stateZip.length > 1 ? stateZip.at(-1)! : '' };
      } else addressData.street = body.fullAddress;
    }

    const listingContactName = body.listingContactName || listing?.listing_contact_name || listing?.scraped_listing_contact_name || null;
    const deedOwnerName = body.deedOwnerName || listing?.deed_owner_name || listing?.skip_trace_assessor_name || (!listingContactName ? ownerNameString(listing?.owner_name) : null);
    const lastVerifiedAt = body.lastVerifiedAt || listing?.last_verified_at || listing?.last_seen_active || listing?.scraped_at || null;
    const listingStatus = body.listingStatus || listing?.listing_status || (/off.market|inactive|removed/i.test(listing?.market_status ?? '') ? 'no_longer_listed' : 'active');
    let result: AccurateOwnerContact;
    if (listing?.contact_accuracy_version === 2 && listing.provider_accuracy_version === 1 && (listing.owner_phone || listing.owner_email)) result = cachedResult(listing);
    else {
      result = await lookupAccurateOwnerContact(admin, { ...addressData }, { listingContactName, deedOwnerName, lastVerifiedAt, listingStatus, leadId: listingId, verifyPhones: true });
      lastProvider = { http_status: result.httpStatus, body: result.rawSummary };
    }
    if (!result.ok) console.error('[Skip Trace] BatchData failed:', result.error);
    const data = responseData(result);
    const found = contactFound(data);
    const next = listing ? { ...listing, ...accurateOwnerListingFields(result) } : null;
    const { data: charge, error: finishError } = await admin.rpc('finish_owner_contact_lookup', {
      p_id: auditId, p_phone: found.phone, p_email: found.email, p_listing: next,
      p_error: result.ok ? null : 'provider_unavailable',
      p_provider_response: (!(found.phone || found.email) || result.httpStatus < 200 || result.httpStatus >= 300) && lastProvider ? lastProvider : null,
    });
    if (finishError) throw finishError;
    if (!charge?.success) return new Response(JSON.stringify({ success: false, error: charge?.error === 'insufficient_credits' ? 'Not enough credits. Upgrade to get more contact lookups.' : 'Contact lookup is temporarily unavailable. No lookup or credits charged.', credits_spent: 0 }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (result.phones.length) await checkPhones(admin, result.phones.map(p => p.number), result.phones).catch(() => console.error('[Skip Trace] Phone check unavailable'));
    return new Response(JSON.stringify({
      success: true, provider: result.ownerSource?.join('+') || 'batchdata', data, matched: found.phone || found.email,
      owner_match_source: result.ownerMatchSource, owner_match_status: result.ownerMatchStatus,
      listing: next, credits_spent: charge.spent, free_lookup_used: charge.free_used,
      message: found.phone || found.email
        ? result.ownerMatchStatus === 'unverified' ? 'Contact information needs review because the owner name did not match.' : 'Owner contact found.'
        : "We couldn't find contact info for this owner. No lookup or credits charged. Try another listing.",
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Skip trace error:', error);
    if (auditId && auditClient) await auditClient.rpc('finish_owner_contact_lookup', { p_id: auditId, p_phone: false, p_email: false, p_error: 'lookup_failed' });
    return new Response(JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Skip trace failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
