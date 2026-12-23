import { needsTracerfy, tracerfyLookup, mergeSameOwner, type TracerfyLookup } from './tracerfy.ts';
import { recordAdminAlert } from './adminAlerts.ts';
import { batchDataNotificationDetails, notifyOwnerLookupAlert, tracerfyNotificationDetails } from './ownerLookupNotifications.ts';
import { verifyTopOwnerPhones } from './trestle.ts';
import { batchDataBalanceError, batchDataPropertyOwner, batchDataSkipTrace, type BatchDataAddress, type BatchDataPerson, type BatchDataEmail, type BatchDataPhone } from './batchData.ts';
import { verifyOwnerEmails } from './emailVerification.ts';
import { bestOwnerEmail, computeOwnerConfidence, rankOwnerEmails, rankOwnerPhones, selectOwnerPerson, type OwnerConfidence, type OwnerMatchSource, type OwnerMatchStatus } from './ownerAccuracy.ts';

export interface OwnerLookupContext {
  leadId?: string;
  verifyPhones?: boolean;
  listingContactName?: string | null;
  /** Phone shown on the listing by its owner (never an agent's or manager's). */
  listingContactPhone?: string | null;
  deedOwnerName?: string | null;
  lastVerifiedAt?: string | null;
  listingStatus?: string | null;
}

export interface AccurateOwnerContact {
  ownerSource?: string[];
  /** Providers that answered this lookup (hit or miss); empty when every provider failed. */
  providerUsed?: string[];
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  phones: BatchDataPhone[];
  emails: BatchDataEmail[];
  persons: unknown[];
  matched: boolean;
  providerMatched: boolean;
  ownerMatchSource: OwnerMatchSource;
  ownerMatchStatus: OwnerMatchStatus;
  ownerEntityName: string | null;
  entityContactName: string | null;
  confidence: OwnerConfidence;
  listingContactName: string | null;
  deedOwnerName: string | null;
  lastVerifiedAt: string | null;
  listingStatus: string;
  httpStatus: number;
  rawSummary: string;
  ok: boolean;
  error?: string;
  propertyLookupError?: string;
}

export function accurateOwnerListingFields(result: AccurateOwnerContact) {
  const bestPhone = result.phones.find(p => !p.hiddenBad && !p.lowConfidence && !p.globalDemoted && !p.tcpa) ?? null;
  const bestEmail = bestOwnerEmail(result.emails);
  return {
    owner_source: result.ownerSource ?? [],
    owner_name: result.fullName,
    owner_phone: bestPhone?.number ?? null,
    all_phones: result.phones,
    owner_email: bestEmail?.address ?? null,
    all_emails: result.emails,
    owner_match_source: result.ownerMatchSource,
    owner_match_status: result.ownerMatchStatus,
    owner_entity_name: result.ownerEntityName,
    entity_contact_name: result.entityContactName,
    listing_contact_name: result.listingContactName,
    deed_owner_name: result.deedOwnerName,
    skip_trace_confidence: result.confidence.score,
    confidence_score: result.confidence.score,
    confidence_band: result.confidence.band.toLowerCase(),
    confidence_breakdown: result.confidence.checks,
    provider_matched: result.providerMatched,
    last_verified_at: result.lastVerifiedAt,
    listing_status: result.listingStatus,
    contact_status: bestPhone && bestEmail ? 'phone_email' : bestPhone ? 'phone_only' : bestEmail ? 'email_only' : 'none',
    contact_accuracy_version: 2,
    provider_accuracy_version: 1,
    enriched_at: new Date().toISOString(),
  };
}

export async function lookupAccurateOwnerContact(admin: any, address: BatchDataAddress, context: OwnerLookupContext = {}): Promise<AccurateOwnerContact> {
  let deedOwnerName = context.deedOwnerName?.trim() || null;
  let propertyLookupError: string | undefined;
  // A lone first name from the listing ("Mai") cannot identify an owner on its own: still read the deed.
  const firstNameOnly = /^\S+$/.test(context.listingContactName?.trim() ?? '');
  const pick = { listingPhone: context.listingContactPhone };
  if ((!context.listingContactName?.trim() || firstNameOnly) && !deedOwnerName) {
    const property = await batchDataPropertyOwner(address);
    if (property.ok) {
      deedOwnerName = property.ownerNames.join(' & ') || null;
      if (property.entity && property.representativeName) deedOwnerName = `${deedOwnerName ?? ''};${property.representativeName}`;
    } else propertyLookupError = property.error;
  }

  const requestName = firstNameOnly ? deedOwnerName : context.listingContactName || deedOwnerName;
  const provider = await batchDataSkipTrace({ ...address, ownerName: requestName });
  const outOfBalance = batchDataBalanceError(provider.httpStatus, provider.rawSummary);
  if (outOfBalance) await recordAdminAlert(admin, 'batchdata_insufficient_balance', 'BatchData is out of balance. Owner lookups are running on Tracerfy only until it is topped up.', outOfBalance);
  const base = {
    fullName: context.listingContactName || deedOwnerName,
    firstName: null, lastName: null, phones: [] as BatchDataPhone[], emails: [] as BatchDataEmail[], persons: [],
    matched: false, providerMatched: false, ownerMatchSource: context.listingContactName ? 'listing_name' as const : deedOwnerName ? 'deed_owner' as const : 'none' as const,
    ownerMatchStatus: 'unverified' as const, ownerEntityName: null, entityContactName: null,
    confidence: computeOwnerConfidence({ identity: { ownerName: context.listingContactName || deedOwnerName, firstName: null, lastName: null, ownerMatchSource: context.listingContactName ? 'listing_name' : deedOwnerName ? 'deed_owner' : 'none', ownerMatchStatus: 'unverified', listingMatch: 'none', deedMatch: 'none', entityOwnerName: null, entityContactName: null, person: null, unverifiedPerson: null, providerMatched: false }, phones: [], emails: [], listingStatus: context.listingStatus, lastVerifiedAt: context.lastVerifiedAt }),
    listingContactName: context.listingContactName?.trim() || null, deedOwnerName,
    lastVerifiedAt: context.lastVerifiedAt ?? null, listingStatus: context.listingStatus || 'unknown',
    httpStatus: provider.httpStatus, rawSummary: provider.rawSummary, ok: provider.ok, error: provider.error, propertyLookupError,
  };

  const deedParts = deedOwnerName?.split(';') ?? [];
  const entityDeedName = deedParts[0]?.trim() || null;
  const representativeName = deedParts[1]?.trim() || null;
  const batchPersons = provider.persons.map(p => ({...p, phones:p.phones.map(v=>({...v,sources:['batchdata']})), emails:p.emails.map(v=>({...v,sources:['batchdata']}))}));
  let identity = selectOwnerPerson(batchPersons, context.listingContactName, entityDeedName, representativeName, pick);
  let ownerSource = identity.person ? ['batchdata'] : [];
  let persons: BatchDataPerson[] = batchPersons;
  let tracerfyAnswered = false;
  const tracerfyAttempts: TracerfyLookup[] = [];
  const fallbackNeeded = needsTracerfy(identity);
  if (fallbackNeeded) {
    let lookup = await tracerfyLookup(admin, {...address, ownerName:(firstNameOnly ? entityDeedName : context.listingContactName) || entityDeedName},context.leadId);
    tracerfyAnswered = lookup.answered;
    tracerfyAttempts.push(lookup);
    // BatchData is down (balance, quota, 5xx, timeout): a name-only miss cannot stand in for its address search.
    if (!provider.ok && !lookup.persons.length && !lookup.advanced) {
      lookup = await tracerfyLookup(admin, address, context.leadId, true);
      tracerfyAnswered = tracerfyAnswered || lookup.answered;
      tracerfyAttempts.push(lookup);
    }
    const backup = lookup.persons;
    const alternate = selectOwnerPerson(backup,context.listingContactName,entityDeedName,representativeName,pick);
    persons = [...batchPersons,...backup];
    if (alternate.person) {
      if (identity.person && selectOwnerPerson([alternate.person],identity.person.fullName,null,null,{exact:true}).ownerMatchStatus === 'matched') {
        identity = {...identity,person:mergeSameOwner(identity.person,alternate.person)}; ownerSource=['batchdata','tracerfy'];
      } else if (!identity.person || alternate.ownerMatchStatus === 'matched' && identity.ownerMatchStatus !== 'matched') {
        identity=alternate; ownerSource=['tracerfy'];
      }
    } else if (!identity.person && !identity.unverifiedPerson && alternate.unverifiedPerson) identity=alternate;
  }
  if (fallbackNeeded) {
    const failed = !provider.ok && !tracerfyAnswered;
    await notifyOwnerLookupAlert(admin, failed ? 'owner_lookup_failed' : 'owner_lookup_fallback', {
      reason: failed ? 'Both providers failed to answer.' : provider.ok ? 'BatchData did not return a strong matched mobile contact.' : 'BatchData failed, so Tracerfy was tried automatically.',
      batchData: batchDataNotificationDetails(provider),
      tracerfy: tracerfyAttempts.map(tracerfyNotificationDetails).join(' | '),
    });
  }
  // Unavailable only when both providers failed; a Tracerfy answer (even a miss) is a real result.
  if (!provider.ok && !tracerfyAnswered) return base;
  const providerUsed = [...(provider.ok ? ['batchdata'] : []), ...(tracerfyAnswered ? ['tracerfy'] : [])];
  const contactPerson = identity.person ?? identity.unverifiedPerson;
  const verifiedEmails = await verifyOwnerEmails(admin, contactPerson?.emails ?? []);
  const phoneValues = (contactPerson?.phones ?? []).flatMap(p => [p.number, p.number.replace(/\D/g, '')]);
  const emailValues = verifiedEmails.map(e => e.address);
  const values = [...new Set([...phoneValues, ...emailValues])];
  let signalRows: Array<{ value: string; wrong_reports: number; correct_reports: number }> = [];
  if (values.length) {
    const { data, error } = await admin.rpc('contact_feedback_signals', { p_values: values.slice(0, 200) });
    if (error) console.error('[Owner accuracy] Feedback signals unavailable:', error.message);
    else signalRows = data ?? [];
  }
  const signals = Object.fromEntries(signalRows.map(row => [row.value, { wrongReports: row.wrong_reports, correctReports: row.correct_reports }]));
  let phones = rankOwnerPhones(contactPerson?.phones ?? [], signals);
  const originalBestPhoneNumber = phones[0]?.number;
  if (context.verifyPhones && identity.person) phones = rankOwnerPhones(await verifyTopOwnerPhones(admin,phones,identity.person.fullName,address,verifiedEmails.find(e=>e.status!=='invalid')?.address,context.leadId),signals);
  // The number the owner put on the listing leads the list when a provider also returned it.
  const listingDigits = (context.listingContactPhone ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (listingDigits.length === 10) {
    const same = (p: BatchDataPhone) => p.number.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '') === listingDigits;
    phones = [...phones.filter(p => same(p) && !p.hiddenBad && !p.tcpa).map(p => ({ ...p, fromListing: true })), ...phones.filter(p => !same(p) || p.hiddenBad || p.tcpa)];
  }
  const emails = rankOwnerEmails(verifiedEmails, identity.person?.fullName || identity.ownerName, signals);
  const correctReports = Math.max(0, ...signalRows.map(row => row.correct_reports ?? 0));
  const confidence = computeOwnerConfidence({ identity, phones, emails, listingStatus: context.listingStatus, lastVerifiedAt: context.lastVerifiedAt, feedback: { correctReports }, originalBestPhoneNumber });
  return {
    fullName: identity.ownerName, firstName: identity.firstName, lastName: identity.lastName,
    phones, emails, persons, ownerSource, providerUsed,
    matched: phones.length > 0 || emails.length > 0, providerMatched: identity.providerMatched,
    ownerMatchSource: identity.ownerMatchSource, ownerMatchStatus: identity.ownerMatchStatus,
    ownerEntityName: identity.entityOwnerName, entityContactName: identity.entityContactName,
    confidence, listingContactName: context.listingContactName?.trim() || null, deedOwnerName: entityDeedName,
    lastVerifiedAt: context.lastVerifiedAt ?? null, listingStatus: context.listingStatus || 'unknown',
    httpStatus: provider.httpStatus, rawSummary: provider.rawSummary, ok: true, propertyLookupError,
  };
}
