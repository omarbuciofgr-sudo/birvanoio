import type { BatchDataEmail, BatchDataPerson, BatchDataPhone } from './batchData.ts';

export type OwnerMatchSource = 'listing_name' | 'deed_owner' | 'none';
export type OwnerMatchStatus = 'matched' | 'partial' | 'unverified' | 'entity';
export type NameMatch = 'matched' | 'partial' | 'none';

export interface ConfidenceCheck { label: string; points: number; passed: boolean }
export interface OwnerConfidence { score: number; band: 'High' | 'Medium' | 'Low'; checks: ConfidenceCheck[] }
export interface FeedbackSignal { wrongReports?: number; correctReports?: number }

export interface OwnerIdentityResult {
  ownerName: string | null;
  firstName: string | null;
  lastName: string | null;
  ownerMatchSource: OwnerMatchSource;
  ownerMatchStatus: OwnerMatchStatus;
  listingMatch: NameMatch;
  deedMatch: NameMatch;
  entityOwnerName: string | null;
  entityContactName: string | null;
  person: BatchDataPerson | null;
  unverifiedPerson: BatchDataPerson | null;
  providerMatched: boolean;
}

const NICKNAMES: Record<string, string> = {
  bob: 'robert', bobby: 'robert', rob: 'robert', robbie: 'robert',
  bill: 'william', billy: 'william', will: 'william', willie: 'william',
  joe: 'joseph', joey: 'joseph', mike: 'michael', mikey: 'michael',
  liz: 'elizabeth', beth: 'elizabeth', betty: 'elizabeth', lizzie: 'elizabeth',
  jim: 'james', jimmy: 'james', jamie: 'james', jack: 'john', johnny: 'john',
  tom: 'thomas', tommy: 'thomas', dave: 'david', dan: 'daniel', danny: 'daniel',
  chris: 'christopher', matt: 'matthew', tony: 'anthony', nick: 'nicholas',
  kate: 'katherine', katie: 'katherine', kathy: 'katherine', kat: 'katherine',
  cathy: 'katherine', peggy: 'margaret', peg: 'margaret', maggie: 'margaret',
  sue: 'susan', suzy: 'susan', sandy: 'sandra', rick: 'richard', dick: 'richard',
  rich: 'richard', ed: 'edward', eddie: 'edward', ted: 'theodore', al: 'albert',
  sam: 'samuel', ben: 'benjamin', greg: 'gregory', jeff: 'jeffrey', ken: 'kenneth',
  larry: 'lawrence', pat: 'patrick', phil: 'phillip', ray: 'raymond', ron: 'ronald',
  steve: 'steven', tim: 'timothy', tomás: 'thomas', jerry: 'gerald', gerry: 'gerald',
  debbie: 'deborah', deb: 'deborah', becky: 'rebecca', jen: 'jennifer', jenny: 'jennifer',
  jess: 'jessica', jessie: 'jessica', cindy: 'cynthia', barb: 'barbara', ann: 'anne',
};
const SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'v', 'md', 'phd', 'dds']);
const GENERIC_EMAIL_PARTS = new Set(['info', 'contact', 'office', 'admin', 'support', 'sales', 'hello', 'mail', 'rentals', 'properties', 'property', 'management', 'home', 'homes', 'realty', 'gmail', 'yahoo', 'outlook', 'icloud', 'me', 'my']);

export function isEntityOwner(name?: string | null): boolean {
  return /\b(llc|l\.l\.c|inc|corp|corporation|trust|trustee|llp|lp|ltd|holdings|ventures|investments|properties|partners|associates|company|bank|church|authority)\b/i.test(name ?? '');
}

function cleanWords(name?: string | null): string[] {
  return (name ?? '').normalize('NFKD').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/)
    .filter(w => w && !SUFFIXES.has(w));
}
const canonicalFirst = (word?: string) => word ? (NICKNAMES[word] ?? word) : '';
const lastVariants = (word?: string | null) => new Set((word ?? '').split(/[-\s]/).filter(Boolean));

function splitName(name?: string | null): { first: string; last: string; words: string[] } {
  const words = cleanWords(name);
  if (!words.length) return { first: '', last: '', words };
  return { first: words[0], last: words.at(-1) ?? '', words };
}

function personNames(person: BatchDataPerson): string[] {
  return [...new Set([person.fullName, [person.firstName, person.lastName].filter(Boolean).join(' ')].filter((v): v is string => !!v))];
}

function oneNameMatch(person: BatchDataPerson, target?: string | null): NameMatch {
  if (!target?.trim() || isEntityOwner(target)) return 'none';
  const t = splitName(target);
  if (!t.first || !t.last) return 'none';
  for (const name of personNames(person)) {
    const p = splitName(name);
    if (!p.first || !p.last) continue;
    const arrangements = [{ first: t.first, last: t.last }, { first: t.last, last: t.first }];
    for (const candidate of arrangements) {
      const firstMatches = canonicalFirst(candidate.first) === canonicalFirst(person.firstName || p.first)
        || canonicalFirst(candidate.first) === canonicalFirst(p.first);
      const targetLast = lastVariants(candidate.last);
      const personLast = new Set([...lastVariants(person.lastName), ...lastVariants(p.last)]);
      const lastMatches = [...targetLast].some(last => personLast.has(last));
      if (firstMatches && lastMatches) return 'matched';
      const firstInitialMatches = candidate.first[0] === p.first[0] && (candidate.first.length === 1 || p.first.length === 1);
      if (lastMatches && (firstMatches || firstInitialMatches)) return 'partial';
    }
  }
  return 'none';
}

function coOwnerNames(value?: string | null): string[] {
  if (!value) return [];
  return value.split(/\s+(?:&|and)\s+|\s*;\s*/i).map(v => v.trim()).filter(Boolean);
}

function bestNameMatch(person: BatchDataPerson, value?: string | null): NameMatch {
  const matches = coOwnerNames(value).map(name => oneNameMatch(person, name));
  return matches.includes('matched') ? 'matched' : matches.includes('partial') ? 'partial' : 'none';
}

export function selectOwnerPerson(
  persons: BatchDataPerson[],
  listingContactName?: string | null,
  deedOwnerName?: string | null,
  representativeName?: string | null,
): OwnerIdentityResult {
  const providerMatched = persons.some(p => p.matched);
  const entityName = [deedOwnerName, listingContactName].find(isEntityOwner) ?? null;
  let selected: { person: BatchDataPerson; listingMatch: NameMatch; deedMatch: NameMatch; source: OwnerMatchSource } | null = null;
  let bestRank = -1;
  for (const person of persons) {
    if (person.deceased) continue;
    const listingMatch = bestNameMatch(person, listingContactName);
    const deedMatch = bestNameMatch(person, deedOwnerName);
    const representativeMatch = bestNameMatch(person, representativeName);
    const effectiveDeed = deedMatch !== 'none' ? deedMatch : representativeMatch;
    const rank = listingMatch === 'matched' ? 100 : effectiveDeed === 'matched' ? 80 : listingMatch === 'partial' ? 60 : effectiveDeed === 'partial' ? 40 : person.ownerOfRecord ? 20 : -1;
    if (rank > bestRank) {
      bestRank = rank;
      selected = { person, listingMatch, deedMatch: effectiveDeed, source: listingMatch !== 'none' ? 'listing_name' : effectiveDeed !== 'none' ? 'deed_owner' : 'none' };
    }
  }

  if (entityName && (!selected || selected.source === 'none')) {
    const representative = representativeName ? persons.find(p => bestNameMatch(p, representativeName) !== 'none') : null;
    return {
      ownerName: entityName, firstName: null, lastName: null, ownerMatchSource: 'deed_owner', ownerMatchStatus: 'entity',
      listingMatch: 'none', deedMatch: 'none', entityOwnerName: entityName, entityContactName: representative?.fullName ?? null,
      person: representative ?? null, unverifiedPerson: null, providerMatched,
    };
  }

  if (!selected || selected.source === 'none') {
    return {
      ownerName: listingContactName?.trim() || deedOwnerName?.trim() || null,
      firstName: null, lastName: null,
      ownerMatchSource: listingContactName?.trim() ? 'listing_name' : deedOwnerName?.trim() ? 'deed_owner' : 'none',
      ownerMatchStatus: entityName ? 'entity' : 'unverified', listingMatch: 'none', deedMatch: 'none',
      entityOwnerName: entityName, entityContactName: null, person: null,
      unverifiedPerson: entityName ? null : persons.find(p => !p.deceased && (p.phones.length || p.emails.length)) ?? null,
      providerMatched,
    };
  }

  const matched = selected.listingMatch === 'matched' || selected.deedMatch === 'matched';
  return {
    ownerName: entityName || selected.person.fullName || listingContactName || deedOwnerName || null,
    firstName: selected.person.firstName, lastName: selected.person.lastName,
    ownerMatchSource: selected.source, ownerMatchStatus: entityName ? 'entity' : matched ? 'matched' : 'partial',
    listingMatch: selected.listingMatch, deedMatch: selected.deedMatch,
    entityOwnerName: entityName, entityContactName: entityName ? selected.person.fullName : null,
    person: selected.person, unverifiedPerson: null, providerMatched,
  };
}

function phoneGroup(phone: BatchDataPhone): number {
  const type = `${phone.type} ${phone.lineType ?? ''}`.toLowerCase();
  if (/mobile|cell|wireless/.test(type)) return phone.reachable === true ? 0 : 1;
  if (/landline|land line|fixed/.test(type)) return 2;
  if (/voip|voice over/.test(type)) return 4;
  return 3;
}

export function rankOwnerPhones(phones: BatchDataPhone[], signals: Record<string, FeedbackSignal> = {}): BatchDataPhone[] {
  return phones.map(phone => {
    const key = phone.number.replace(/\D/g, '');
    const signal = signals[key] ?? signals[phone.number];
    return {
      ...phone,
      lowConfidence: phone.trestle?.nameMatch === false || (phone.score ?? 0) > 0 && (phone.score ?? 0) < 20 && phone.reachable !== true,
      globalDemoted: (signal?.wrongReports ?? 0) >= 2,
    };
  }).sort((a, b) => {
    if (!!a.hiddenBad !== !!b.hiddenBad) return a.hiddenBad ? 1 : -1;
    if (!!a.verifiedOwner !== !!b.verifiedOwner) return a.verifiedOwner ? -1 : 1;
    if (a.globalDemoted !== b.globalDemoted) return a.globalDemoted ? 1 : -1;
    if (a.lowConfidence !== b.lowConfidence) return a.lowConfidence ? 1 : -1;
    const group = phoneGroup(a) - phoneGroup(b);
    if (group) return group;
    const score = (b.score ?? -1) - (a.score ?? -1);
    if (score) return score;
    if (a.reachable !== b.reachable) return a.reachable === true ? -1 : 1;
    return a.number.localeCompare(b.number);
  });
}

export function rankOwnerEmails(emails: BatchDataEmail[], ownerName?: string | null, signals: Record<string, FeedbackSignal> = {}): BatchDataEmail[] {
  const owner = cleanWords(ownerName);
  const ownerNames = new Set(owner.flatMap(w => [w, canonicalFirst(w)]));
  return emails.map(email => {
    const address = email.address.toLowerCase();
    const [rawLocal, domain] = address.split('@');
    const local = rawLocal?.split('+')[0] ?? '';
    const parts = cleanWords(local).filter(part => !GENERIC_EMAIL_PARTS.has(part));
    const compact = local.replace(/[^a-z]/g, '');
    const ownerEvidence = [...ownerNames].some(name => name.length >= 3 && (compact.includes(name) || parts.includes(name)));
    const differentPersonPattern = /^[a-z][a-z]{4,}\d*$/i.test(local) && !ownerEvidence && !GENERIC_EMAIL_PARTS.has(compact);
    const signal = signals[address];
    return {
      ...email,
      address,
      stale: domain === 'edu' || domain?.endsWith('.edu') || differentPersonPattern,
      globalDemoted: (signal?.wrongReports ?? 0) >= 2,
    };
  }).sort((a, b) => {
    const quality = (e: BatchDataEmail) => e.status === 'valid' ? 0 : e.status === 'catch-all' ? 1 : e.status === 'invalid' ? 4 : 2;
    return Number(!!a.globalDemoted) - Number(!!b.globalDemoted)
      || quality(a) - quality(b) || Number(!!a.stale) - Number(!!b.stale) || a.address.localeCompare(b.address);
  });
}

export function confidenceBand(score: number): 'High' | 'Medium' | 'Low' {
  return score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';
}

export function computeOwnerConfidence(input: {
  identity: OwnerIdentityResult;
  phones: BatchDataPhone[];
  emails: BatchDataEmail[];
  listingStatus?: string | null;
  lastVerifiedAt?: string | null;
  now?: Date;
  feedback?: { correctReports?: number };
  originalBestPhoneNumber?: string;
}): OwnerConfidence {
  const { identity } = input;
  const checks: ConfidenceCheck[] = [];
  const listingPoints = identity.listingMatch === 'matched' ? 30 : identity.listingMatch === 'partial' ? 15 : 0;
  const deedPoints = identity.deedMatch === 'matched' ? 25 : identity.deedMatch === 'partial' ? 15 : 0;
  const identityPoints = identity.ownerMatchStatus === 'unverified' ? 0 : Math.min(40, Math.max(listingPoints, deedPoints, listingPoints + deedPoints));
  checks.push({ label: identity.ownerMatchStatus === 'unverified' ? 'Owner not verified' : identity.ownerMatchStatus === 'entity' ? 'Entity owner identified' : identity.ownerMatchStatus === 'partial' ? 'Partial owner name match' : 'Owner name matched', points: identityPoints, passed: identityPoints > 0 });

  const best = input.phones.find(p => !p.hiddenBad && !p.lowConfidence && !p.globalDemoted && !p.tcpa);
  let phonePoints = 0;
  if (best) {
    const score = Math.max(0, Math.min(100, best.score ?? 35));
    const type = `${best.type} ${best.lineType ?? ''}`.toLowerCase();
    const typeFactor = /mobile|cell|wireless/.test(type) ? 1 : /landline|fixed/.test(type) ? 0.65 : /voip/.test(type) ? 0.35 : 0.5;
    phonePoints = Math.round(25 * (score / 100) * typeFactor * (best.reachable === true ? 1 : 0.7));
    if (best.reachable === true && /mobile|cell|wireless/.test(type) && (best.score ?? 0) >= 80) phonePoints = 25;
  }
  checks.push({ label: best ? `${best.reachable === true ? 'Recently active ' : ''}${best.type || 'phone'}${best.score != null ? `, provider score ${best.score}` : ''}` : 'No usable phone', points: phonePoints, passed: phonePoints > 0 });

  const valid = input.emails.some(e => e.status === 'valid' && !e.globalDemoted);
  const catchAll = input.emails.some(e => e.status === 'catch-all' && !e.globalDemoted);
  const emailPoints = valid ? 15 : catchAll ? 7 : 0;
  checks.push({ label: valid ? 'Valid email verified' : catchAll ? 'Catch-all email' : 'No verified email', points: emailPoints, passed: emailPoints > 0 });

  const now = input.now ?? new Date();
  const verifiedTime = input.lastVerifiedAt ? Date.parse(input.lastVerifiedAt) : NaN;
  const fresh = !/off.market|rented|sold|removed|no.longer/i.test(input.listingStatus ?? '')
    && Number.isFinite(verifiedTime) && now.getTime() - verifiedTime >= 0 && now.getTime() - verifiedTime <= 72 * 60 * 60 * 1000;
  checks.push({ label: fresh ? 'Listing verified active in the last 72 hours' : 'Listing not verified active in the last 72 hours', points: fresh ? 15 : 0, passed: fresh });
  const providerPoints = identity.providerMatched ? 5 : 0;
  checks.push({ label: identity.providerMatched ? 'Provider confirmed a property/person match' : 'Provider match not confirmed', points: providerPoints, passed: identity.providerMatched });
  const correctBoost = Math.min(10, Math.max(0, input.feedback?.correctReports ?? 0) * 5);
  if (correctBoost) checks.push({ label: 'Confirmed correct by user feedback', points: correctBoost, passed: true });
  if (identity.person) {
    const verified = input.phones.some(p => p.verifiedOwner && !p.hiddenBad && !p.globalDemoted && !p.tcpa);
    const corroborated = input.phones.some(p => !p.hiddenBad && !p.globalDemoted && !p.tcpa && p.sources?.includes('batchdata') && p.sources?.includes('tracerfy')) || input.emails.some(e => e.status !== 'invalid' && !e.globalDemoted && e.sources?.includes('batchdata') && e.sources?.includes('tracerfy'));
    const originalBest = input.originalBestPhoneNumber ? input.phones.find(p => p.number === input.originalBestPhoneNumber) : input.phones.find(p => !p.tcpa && !p.globalDemoted);
    const mismatch = originalBest?.trestle?.nameMatch === false;
    checks.push({label:'Verified owner phone (Trestle)',points:verified?15:0,passed:verified});
    checks.push({label:'Confirmed by 2 sources',points:corroborated?10:0,passed:corroborated});
    checks.push({label:'Best phone registered to someone else',points:mismatch?-15:0,passed:mismatch});
  }
  const score = Math.max(0, Math.min(100, checks.reduce((sum, check) => sum + check.points, 0)));
  return { score, band: confidenceBand(score), checks };
}
