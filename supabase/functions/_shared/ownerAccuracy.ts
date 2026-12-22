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
  /** The phone shown on the listing is one of this person's provider phones. */
  listingPhoneMatch?: boolean;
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


/** Optimal string alignment distance: insert, delete, substitute or swap neighbours. */
export function damerauLevenshtein(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aHit = Array(a.length).fill(false), bHit = Array(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - range); j < Math.min(b.length, i + range + 1); j++) {
      if (bHit[j] || a[i] !== b[j]) continue;
      aHit[i] = bHit[j] = true; matches++; break;
    }
  }
  if (!matches) return 0;
  let transpositions = 0, k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aHit[i]) continue;
    while (!bHit[k]) k++;
    if (a[i] !== b[k]) transpositions++;
    k++;
  }
  const jaro = (matches / a.length + matches / b.length + (matches - transpositions / 2) / matches) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

/** First names only: tolerate a deed typo (Gullermo/Guillermo). Last names are never fuzzed. */
function firstNamesMatch(a: string, b: string, fuzzy = true): boolean {
  const x = canonicalFirst(a), y = canonicalFirst(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const shortest = Math.min(x.length, y.length);
  if (!fuzzy || shortest < 4) return false;
  return damerauLevenshtein(x, y) <= (shortest >= 7 ? 2 : 1) || jaroWinkler(x, y) >= 0.92;
}

const KNOWN_FIRST_NAMES = new Set([...Object.keys(NICKNAMES), ...Object.values(NICKNAMES),
  'maria', 'jose', 'juan', 'diana', 'mary', 'linda', 'sarah', 'karen', 'nancy', 'lisa', 'laura', 'emily', 'anna', 'carlos', 'luis', 'jorge', 'mark', 'paul', 'kevin', 'brian', 'jason', 'ryan', 'eric', 'scott', 'andrew', 'peter', 'amanda', 'melissa', 'michelle', 'stephanie', 'angela', 'nicole', 'rachel', 'heather', 'amy', 'kimberly', 'donna', 'carol', 'sharon', 'patricia'].filter(n => n.length >= 4));

export interface EmailNameEvidence { lastInitial: boolean; firstName: boolean; lastName: boolean; match: boolean; differentName: boolean }

/** What an email's local part says about a person name, e.g. gmarrero@ or guillermos@ for Guillermo Marrero. */
export function emailNameEvidence(address: string, ownerName?: string | null): EmailNameEvidence {
  const none = { lastInitial: false, firstName: false, lastName: false, match: false, differentName: false };
  const local = (address.toLowerCase().split('@')[0] ?? '').split('+')[0];
  const tokens = local.split(/[^a-z]+/).filter(Boolean);
  const compact = tokens.join('');
  if (!compact || !ownerName || isEntityOwner(ownerName)) return none;
  let lastInitial = false, firstName = false, lastName = false;
  for (const name of coOwnerNames(ownerName)) {
    const { first, last } = splitName(name);
    if (!first || !last || first === last) continue;
    const lasts = [...lastVariants(last), last].filter(l => l.length >= 4);
    const initial = first[0];
    for (const l of lasts) {
      if (compact.includes(l)) lastName = true;
      if (compact.includes(initial + l) || compact.includes(l + initial)
        || tokens.includes(l) && tokens.some(t => t !== l && t[0] === initial)) lastInitial = true;
    }
    const firsts = [...new Set([first, canonicalFirst(first)])].filter(f => f.length >= 3);
    for (const f of firsts) {
      if (f.length < 4) { if (tokens.includes(f)) firstName = true; continue; }
      for (const token of tokens) {
        for (let len = Math.max(4, f.length - 1); len <= Math.min(token.length, f.length + 1); len++) {
          if (firstNamesMatch(token.slice(0, len), f)) firstName = true;
        }
      }
    }
  }
  const match = lastInitial || firstName;
  let differentName = false;
  if (!match && !lastName) {
    const generic = (part: string) => GENERIC_EMAIL_PARTS.has(part);
    // first.last / first_last with someone else's surname
    const dotted = /^([a-z]{2,})[._-]([a-z]{4,})\d*$/.exec(local);
    if (dotted && !generic(dotted[1]) && !generic(dotted[2])) differentName = true;
    // firstlast with a recognizable first name and someone else's surname
    if (!differentName && tokens.length === 1) {
      const lead = [...KNOWN_FIRST_NAMES].find(n => compact.startsWith(n) && compact.length - n.length >= 4);
      if (lead && !generic(compact.slice(lead.length))) differentName = true;
    }
  }
  return { lastInitial, firstName, lastName, match, differentName };
}

function emailsSupportName(person: BatchDataPerson, name: string): boolean {
  return person.emails.some(e => e.status !== 'invalid' && emailNameEvidence(e.address, name).match);
}

function oneNameMatch(person: BatchDataPerson, target?: string | null, fuzzy = true): NameMatch {
  if (!target?.trim() || isEntityOwner(target)) return 'none';
  const t = splitName(target);
  if (!t.first || !t.last) return 'none';
  for (const name of personNames(person)) {
    const p = splitName(name);
    if (!p.first || !p.last) continue;
    const arrangements = [{ first: t.first, last: t.last }, { first: t.last, last: t.first }];
    for (const candidate of arrangements) {
      const firstMatches = firstNamesMatch(candidate.first, cleanWords(person.firstName)[0] || p.first, fuzzy)
        || firstNamesMatch(candidate.first, p.first, fuzzy);
      const targetLast = lastVariants(candidate.last);
      const personLast = new Set([...lastVariants(person.lastName), ...lastVariants(p.last)]);
      const lastMatches = [...targetLast].some(last => personLast.has(last));
      if (firstMatches && lastMatches) return 'matched';
      const firstInitialMatches = candidate.first[0] === p.first[0] && (candidate.first.length === 1 || p.first.length === 1);
      if (lastMatches && (firstMatches || firstInitialMatches)) return 'partial';
      // Same surname, different first name: only email evidence for the target name keeps this person.
      if (fuzzy && lastMatches && emailsSupportName(person, `${candidate.first} ${candidate.last}`)) return 'partial';
    }
  }
  return 'none';
}

function coOwnerNames(value?: string | null): string[] {
  if (!value) return [];
  return value.split(/\s+(?:&|and)\s+|\s*;\s*/i).map(v => v.trim()).filter(Boolean);
}

function bestNameMatch(person: BatchDataPerson, value?: string | null, fuzzy = true): NameMatch {
  const matches = coOwnerNames(value).map(name => oneNameMatch(person, name, fuzzy));
  return matches.includes('matched') ? 'matched' : matches.includes('partial') ? 'partial' : 'none';
}

const phoneKey = (value?: string | null) => (value ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
export const LISTING_PHONE_CHECK = 'Listing phone matches owner';

/** A listing that shows only a first name ("Mai") partially matches a provider person with that first name. */
function firstNameOnlyMatch(person: BatchDataPerson, target?: string | null): boolean {
  const words = cleanWords(target);
  if (words.length !== 1 || words[0].length < 3 || isEntityOwner(target)) return false;
  return personNames(person).some(name => firstNamesMatch(words[0], splitName(name).first)) || firstNamesMatch(words[0], cleanWords(person.firstName)[0] ?? '');
}

export function selectOwnerPerson(
  persons: BatchDataPerson[],
  listingContactName?: string | null,
  deedOwnerName?: string | null,
  representativeName?: string | null,
  /** exact: no typo tolerance or email inference; used when merging two providers' records of one person. */
  options: { exact?: boolean; listingPhone?: string | null } = {},
): OwnerIdentityResult {
  const fuzzy = !options.exact;
  const providerMatched = persons.some(p => p.matched);
  const entityName = [deedOwnerName, listingContactName].find(isEntityOwner) ?? null;
  const listingPhone = fuzzy && phoneKey(options.listingPhone).length === 10 ? phoneKey(options.listingPhone) : '';
  let selected: { person: BatchDataPerson; listingMatch: NameMatch; deedMatch: NameMatch; source: OwnerMatchSource; phone: boolean } | null = null;
  let bestRank = -1;
  for (const person of persons) {
    if (person.deceased) continue;
    const named = bestNameMatch(person, listingContactName, fuzzy);
    const listingMatch: NameMatch = named === 'none' && fuzzy && firstNameOnlyMatch(person, listingContactName) ? 'partial' : named;
    const phone = !!listingPhone && person.phones.some(p => phoneKey(p.number) === listingPhone);
    const deedMatch = bestNameMatch(person, deedOwnerName, fuzzy);
    const representativeMatch = bestNameMatch(person, representativeName, fuzzy);
    const effectiveDeed = deedMatch !== 'none' ? deedMatch : representativeMatch;
    const baseRank = listingMatch === 'matched' ? 100 : effectiveDeed === 'matched' ? 80 : listingMatch === 'partial' ? 60 : effectiveDeed === 'partial' ? 40 : person.ownerOfRecord ? 20 : -1;
    // An exactly spelled name outranks a typo-tolerant one at the same level (Maria vs Mario in one household).
    const exactName = listingMatch === 'matched' ? listingContactName : effectiveDeed === 'matched' ? (deedMatch !== 'none' ? deedOwnerName : representativeName) : null;
    const rank = (phone ? 200 : 0) + baseRank + (fuzzy && exactName && bestNameMatch(person, exactName, false) === 'matched' ? 1 : 0);
    if (rank > bestRank) {
      bestRank = rank;
      selected = { person, listingMatch, deedMatch: effectiveDeed, phone, source: listingMatch !== 'none' || phone ? 'listing_name' : effectiveDeed !== 'none' ? 'deed_owner' : 'none' };
    }
  }

  if (entityName && (!selected || selected.source === 'none')) {
    const representative = representativeName ? persons.find(p => bestNameMatch(p, representativeName, fuzzy) !== 'none') : null;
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

  const matched = selected.phone || selected.listingMatch === 'matched' || selected.deedMatch === 'matched';
  return {
    ownerName: entityName || selected.person.fullName || listingContactName || deedOwnerName || null,
    firstName: selected.person.firstName, lastName: selected.person.lastName,
    ownerMatchSource: selected.source, ownerMatchStatus: entityName ? 'entity' : matched ? 'matched' : 'partial',
    listingMatch: selected.listingMatch, deedMatch: selected.deedMatch,
    entityOwnerName: entityName, entityContactName: entityName ? selected.person.fullName : null,
    person: selected.person, unverifiedPerson: null, providerMatched, listingPhoneMatch: selected.phone,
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
    const evidence = emailNameEvidence(address, ownerName);
    const ownerEvidence = evidence.match || [...ownerNames].some(name => name.length >= 3 && (compact.includes(name) || parts.includes(name)));
    const differentPersonPattern = /^[a-z][a-z]{4,}\d*$/i.test(local) && !ownerEvidence && !GENERIC_EMAIL_PARTS.has(compact);
    const signal = signals[address];
    return {
      ...email,
      address,
      nameMatch: evidence.match,
      differentName: evidence.differentName && !ownerEvidence,
      stale: domain === 'edu' || domain?.endsWith('.edu') || differentPersonPattern,
      globalDemoted: (signal?.wrongReports ?? 0) >= 2,
    };
  }).sort((a, b) => {
    const quality = (e: BatchDataEmail) => e.status === 'valid' ? 0 : e.status === 'catch-all' ? 1 : e.status === 'invalid' ? 4 : 2;
    return Number(!!a.globalDemoted) - Number(!!b.globalDemoted)
      || Number(a.status === 'invalid') - Number(b.status === 'invalid')
      || Number(!!a.differentName) - Number(!!b.differentName)
      || Number(!!b.nameMatch) - Number(!!a.nameMatch)
      || quality(a) - quality(b) || Number(!!a.stale) - Number(!!b.stale) || a.address.localeCompare(b.address);
  });
}

export const EMAIL_NAME_CHECK = 'Email matches owner name';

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
  checks.push({ label: identity.ownerMatchStatus === 'unverified' ? 'Owner not verified' : identity.ownerMatchStatus === 'entity' ? 'Entity owner identified' : identity.ownerMatchStatus === 'partial' ? 'Partial owner name match' : identity.listingPhoneMatch && !identityPoints ? 'Owner identified by listing phone' : 'Owner name matched', points: identityPoints, passed: identityPoints > 0 || !!identity.listingPhoneMatch });
  if (identity.listingPhoneMatch) checks.push({ label: LISTING_PHONE_CHECK, points: 20, passed: true });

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
  const emailNamed = input.emails.some(e => (e.status === 'valid' || e.status === 'catch-all') && !e.globalDemoted && e.nameMatch);
  if (input.emails.length) checks.push({ label: EMAIL_NAME_CHECK, points: emailNamed ? 10 : 0, passed: emailNamed });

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

const IDENTITY_LABELS = new Set(['Owner not verified', 'Entity owner identified', 'Partial owner name match', 'Owner name matched', 'Owner identified by listing phone']);

export interface StoredOwnerRow {
  owner_name?: unknown; deed_owner_name?: unknown; listing_contact_name?: unknown;
  owner_match_status?: string | null; owner_match_source?: string | null;
  all_emails?: unknown; confidence_breakdown?: unknown;
}

/**
 * Re-scores an already looked-up row from what is stored, without any provider call.
 * Stored rows do not keep the looked-up person's own name when the match failed, so an unverified row is
 * upgraded only on email evidence for the deed/listing name: surname plus first name -> matched,
 * surname plus initial or first name alone -> partial. A stored status is never downgraded.
 */
export function rescoreStoredOwner(row: StoredOwnerRow) {
  const text = (v: unknown) => typeof v === 'string' && v.trim() ? v.trim() : null;
  const listingName = text(row.listing_contact_name), deedName = text(row.deed_owner_name)?.split(';')[0]?.trim() || null;
  const targetName = listingName || deedName || text(row.owner_name);
  const stored = (Array.isArray(row.all_emails) ? row.all_emails : [])
    .map(e => typeof e === 'string' ? { address: e } : e as BatchDataEmail).filter(e => typeof e?.address === 'string' && e.address.includes('@'));
  let status = (row.owner_match_status ?? 'unverified') as OwnerMatchStatus;
  const rankName = status === 'unverified' ? targetName : text(row.owner_name) || targetName;
  const emails = rankOwnerEmails(stored, rankName).map(e => ({ ...e, globalDemoted: stored.find(o => o.address.toLowerCase() === e.address)?.globalDemoted ?? false }));
  const usable = emails.filter(e => e.status !== 'invalid' && !e.globalDemoted);
  let source = row.owner_match_source ?? 'none';
  let upgradedFrom: OwnerMatchStatus | null = null;
  if ((status === 'unverified' || status === 'partial') && targetName && !isEntityOwner(targetName)) {
    const evidence = usable.map(e => emailNameEvidence(e.address, targetName));
    const next: OwnerMatchStatus = evidence.some(e => e.firstName) && evidence.some(e => e.lastName) ? 'matched' : evidence.some(e => e.match) ? 'partial' : status;
    if (next !== status && !(status === 'partial' && next !== 'matched')) {
      upgradedFrom = status; status = next; source = listingName ? 'listing_name' : 'deed_owner';
    }
  }
  const oldChecks = (Array.isArray(row.confidence_breakdown) ? row.confidence_breakdown : []) as ConfidenceCheck[];
  const checks = oldChecks.filter(c => c.label !== EMAIL_NAME_CHECK).map(c => {
    if (!upgradedFrom || !IDENTITY_LABELS.has(c.label)) return c;
    const points = status === 'matched' ? (source === 'listing_name' ? 30 : 25) : 15;
    return { label: status === 'matched' ? 'Owner name matched' : 'Partial owner name match', points, passed: true };
  });
  if (emails.length) {
    const named = usable.some(e => (e.status === 'valid' || e.status === 'catch-all') && e.nameMatch);
    const at = Math.max(0, checks.findIndex(c => /email/i.test(c.label)) + 1);
    checks.splice(at, 0, { label: EMAIL_NAME_CHECK, points: named ? 10 : 0, passed: named });
  }
  const score = Math.max(0, Math.min(100, checks.reduce((sum, c) => sum + Number(c.points || 0), 0)));
  const bestEmail = bestOwnerEmail(emails);
  return {
    owner_match_status: status, owner_match_source: source, all_emails: emails, owner_email: bestEmail?.address ?? null,
    skip_trace_confidence: score, confidence_score: score, confidence_band: confidenceBand(score).toLowerCase(), confidence_breakdown: checks,
    upgraded: upgradedFrom !== null,
  };
}

/** The email shown as the owner's: verified first, never another person's name when a better one exists. */
export function bestOwnerEmail<T extends BatchDataEmail>(emails: T[]): T | null {
  const usable = emails.filter(e => !e.globalDemoted && e.status !== 'invalid');
  return usable.find(e => e.status === 'valid' && !e.differentName) ?? usable.find(e => !e.differentName)
    ?? usable.find(e => e.status === 'valid') ?? emails.find(e => !e.globalDemoted) ?? null;
}
