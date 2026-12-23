import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { contactFound } from '../_shared/ownerContact.ts';
import { ownerNameString } from '../_shared/ownerName.ts';
import { checkPhones } from '../_shared/checkPhones.ts';
import { isManagedListingRole, reclassifyListingContact, listingContactFields, zillowListingContact, zillowZpid } from '../_shared/zillowListingContact.ts';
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
  /** Only read the contact shown on the listing itself: no provider call, no lookup or credits used. */
  listingOnly?: boolean;
}

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/** Reads the listing's own "Listed by" contact once and keeps it on the user's saved row. */
async function withListingContact(admin: any, userId: string, listingId: string, listing: Record<string, any>) {
  if (!zillowZpid(listing)) return listing;
  if (listing.listing_contact_checked_at && listing.listing_contact_role_reason) return listing;
  const found = listing.listing_contact_checked_at
    ? reclassifyListingContact({ name: listing.listing_contact_name ?? null, phone: listing.listing_contact_phone ?? null, business: listing.listing_contact_business ?? null, role: listing.listing_contact_role ?? 'unknown', roleEvidence: listing.listing_contact_role_evidence }, listing)
    : await zillowListingContact(admin, listing).catch(() => null);
  if (!found) return listing;
  const next = { ...listing, ...listingContactFields(found, listing.listing_contact_checked_at ?? new Date().toISOString()) };
  const { error } = await admin.from('owner_search_results').update({ listing_data: next, updated_at: new Date().toISOString() }).eq('user_id', userId).eq('external_id', listingId);
  if (error) console.error('[Skip Trace] Listing contact not saved');
  if (found.phone && !listing.listing_contact_checked_at) await checkPhones(admin, [found.phone]).catch(() => console.error('[Skip Trace] Phone check unavailable'));
  return next;
}
/** The owner's own number from the listing; an agent's or manager's number is never treated as the owner's. */
const ownerListingPhone = (listing: Record<string, any> | null) => listing?.listing_contact_phone && !isManagedListingRole(listing.listing_contact_role) ? String(listing.listing_contact_phone) : null;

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
      if (body.listingOnly) {
        listing = await withListingContact(admin, userId, body.listingId, listing ?? {});
        return reply({ success: true, matched: false, listing_only: true, listing, credits_spent: 0 });
      }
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

    if (listing && body.listingId) listing = await withListingContact(admin, userId, body.listingId, listing);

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

    const managedListing = isManagedListingRole(listing?.listing_contact_role);
    const listingContactName = managedListing ? null : body.listingContactName || listing?.listing_contact_name || listing?.scraped_listing_contact_name || null;
    const listingPhone = ownerListingPhone(listing);
    const deedOwnerName = body.deedOwnerName || listing?.deed_owner_name || listing?.skip_trace_assessor_name || (!listingContactName ? ownerNameString(listing?.owner_name) : null);
    const lastVerifiedAt = body.lastVerifiedAt || listing?.last_verified_at || listing?.last_seen_active || listing?.scraped_at || null;
    const listingStatus = body.listingStatus || listing?.listing_status || (/off.market|inactive|removed/i.test(listing?.market_status ?? '') ? 'no_longer_listed' : 'active');
    let result: AccurateOwnerContact;
    if (listing?.contact_accuracy_version === 2 && listing.provider_accuracy_version === 1 && (listing.owner_phone || listing.owner_email)) result = cachedResult(listing);
    else {
      result = await lookupAccurateOwnerContact(admin, { ...addressData }, { listingContactName, listingContactPhone: listingPhone, deedOwnerName, lastVerifiedAt, listingStatus, leadId: listingId, verifyPhones: true });
      lastProvider = { http_status: result.httpStatus, body: result.rawSummary };
    }
    if (!result.ok) console.error('[Skip Trace] Both providers failed:', result.error);
    const data = responseData(result);
    const found = contactFound(data);
    // What the listing itself shows always stays on the row, even when the provider finds nothing.
    const listingOnly = !found.phone && !found.email && !!listingPhone;
    const kept = listing?.listing_contact_checked_at ? { listing_contact_name: listing.listing_contact_name ?? null, listing_contact_phone: listing.listing_contact_phone ?? null, listing_contact_role: listing.listing_contact_role ?? null, listing_contact_role_reason: listing.listing_contact_role_reason ?? null, listing_contact_role_evidence: listing.listing_contact_role_evidence ?? {} } : {};
    const next = listing ? { ...listing, ...accurateOwnerListingFields(result), ...kept, ...(listingOnly ? { contact_status: 'phone_only', contact_source: 'listing' } : {}) } : null;
    const providerUsed = lastProvider ? (result.providerUsed?.join('+') || null) : 'saved';
    if (providerUsed) await admin.from('owner_contact_lookups').update({ provider_used: providerUsed }).eq('id', auditId);
    const { data: charge, error: finishError } = await admin.rpc('finish_owner_contact_lookup', {
      p_id: auditId, p_phone: found.phone, p_email: found.email, p_listing: next,
      p_error: result.ok ? null : 'provider_unavailable',
      p_provider_response: (!(found.phone || found.email) || result.httpStatus < 200 || result.httpStatus >= 300) && lastProvider ? lastProvider : null,
    });
    if (finishError) throw finishError;
    // A miss is not saved by the finalizer; keep the listing's own contact on the row (still no charge).
    if (listingOnly && next && body.listingId && charge?.success) await admin.from('owner_search_results').update({ listing_data: next, updated_at: new Date().toISOString() }).eq('user_id', userId).eq('external_id', body.listingId);
    if (!charge?.success) return new Response(JSON.stringify({ success: false, error: charge?.error === 'insufficient_credits' ? 'Not enough credits. Upgrade to get more contact lookups.' : 'Contact lookup is temporarily unavailable. No lookup or credits charged.', credits_spent: 0 }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (result.phones.length) await checkPhones(admin, result.phones.map(p => p.number), result.phones).catch(() => console.error('[Skip Trace] Phone check unavailable'));
    return new Response(JSON.stringify({
      success: true, provider: result.ownerSource?.join('+') || 'batchdata', data, matched: found.phone || found.email,
      owner_match_source: result.ownerMatchSource, owner_match_status: result.ownerMatchStatus,
      listing: next, listing_only: listingOnly, credits_spent: charge.spent, free_lookup_used: charge.free_used,
      message: listingOnly ? 'This phone number is from the listing itself. We found no other contact info, so no lookup or credits were charged.' : found.phone || found.email
        ? result.ownerMatchStatus === 'unverified' ? 'Contact information needs review because the owner name did not match.' : 'Owner contact found.'
        : "We couldn't find contact info for this owner. No lookup or credits charged. Try another listing.",
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Skip trace error:', error);
    if (auditId && auditClient) await auditClient.rpc('finish_owner_contact_lookup', { p_id: auditId, p_phone: false, p_email: false, p_error: 'lookup_failed' });
    return new Response(JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Skip trace failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
