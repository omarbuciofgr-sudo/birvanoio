// Single BatchData property client shared by all server functions.
export interface BatchDataAddress {
  street: string;
  city?: string;
  state?: string;
  zip?: string;
  ownerName?: string | null;
}

export interface BatchDataPhone {
  number: string;
  type: string;
  lineType?: string;
  carrier?: string;
  score?: number;
  reachable?: boolean;
  dnc?: boolean;
  tcpa?: boolean;
  trestle?: { nameMatch?: boolean; grade?: string; activityScore?: number; lineType?: string; isValid?: boolean; checkedAt: string };
  verifiedOwner?: boolean;
  hiddenBad?: boolean;
  verificationNote?: string;
  lowConfidence?: boolean;
  /** This number is the one shown on the listing itself. */
  fromListing?: boolean;
  sources?: string[];
  globalDemoted?: boolean;
}

export interface BatchDataEmail {
  address: string;
  type?: string;
  status?: 'valid' | 'catch-all' | 'invalid' | 'unknown' | 'unverified';
  stale?: boolean;
  /** Local part carries the identified owner's name. */
  nameMatch?: boolean;
  /** Local part looks like another person's name; kept, sorted last and tagged. */
  differentName?: boolean;
  sources?: string[];
  globalDemoted?: boolean;
}

export interface BatchDataPerson {
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  phones: BatchDataPhone[];
  emails: BatchDataEmail[];
  matched: boolean;
  ownerOfRecord: boolean;
  deceased: boolean;
  tcpaLitigator: boolean;
}

export interface BatchDataResult {
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  phones: BatchDataPhone[];
  emails: BatchDataEmail[];
  persons: BatchDataPerson[];
  matched: boolean;
  httpStatus: number;
  rawSummary: string;
  ok: boolean;
  error?: string;
}

export interface BatchDataPropertyOwner {
  ownerNames: string[];
  representativeName: string | null;
  entity: boolean;
  httpStatus: number;
  ok: boolean;
  error?: string;
}

const str = (v: unknown): string | null => typeof v === 'string' && v.trim()
  ? v.trim()
  : typeof v === 'number' ? String(v) : null;
const bool = (v: unknown): boolean | undefined => typeof v === 'boolean' ? v : undefined;
const num = (v: unknown): number | undefined => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : undefined;

export function nameParts(person: any): { full: string | null; first: string | null; last: string | null } {
  const n = person?.name;
  const alt = Array.isArray(person?.names) ? person.names[0] : null;
  const first = str(n?.first) ?? str(n?.firstName) ?? str(alt?.firstName) ?? str(alt?.first) ?? str(person?.firstName);
  const last = str(n?.last) ?? str(n?.lastName) ?? str(alt?.lastName) ?? str(alt?.last) ?? str(person?.lastName);
  const joined = [first, last].filter(Boolean).join(' ') || null;
  const full = str(n?.full) ?? str(n) ?? str(alt?.fullName) ?? str(alt?.full) ?? str(person?.fullName) ?? joined;
  return { full, first, last };
}

function responseRecords(data: any): any[] {
  const r = data?.results;
  const v3 = data?.result?.data;
  return [
    ...(Array.isArray(r) ? r : [r]),
    ...(Array.isArray(v3) ? v3 : []),
  ].filter(Boolean);
}

function findPersons(data: any): any[] {
  const people: any[] = [];
  for (const record of responseRecords(data)) {
    for (const candidate of [record?.persons, record?.success]) {
      if (!Array.isArray(candidate)) continue;
      for (const item of candidate) {
        if (Array.isArray(item?.persons)) people.push(...item.persons);
        else people.push(item);
      }
    }
  }
  return people.filter(Boolean);
}

function parsePhones(person: any): BatchDataPhone[] {
  const phones: BatchDataPhone[] = [];
  for (const ph of [...(Array.isArray(person?.phoneNumbers) ? person.phoneNumbers : []), ...(Array.isArray(person?.phones) ? person.phones : [])]) {
    const number = typeof ph === 'string' ? ph : str(ph?.number) ?? str(ph?.phoneNumber);
    if (!number || number.replace(/\D/g, '').length < 7) continue;
    const next: BatchDataPhone = {
      number,
      type: str(ph?.type) ?? str(ph?.phoneType) ?? str(ph?.lineType) ?? 'unknown',
      lineType: str(ph?.carrierType) ?? str(ph?.lineType) ?? undefined,
      carrier: str(ph?.carrier) ?? str(ph?.carrierName) ?? undefined,
      score: num(ph?.score),
      reachable: bool(ph?.reachable) ?? bool(ph?.isReachable) ?? bool(ph?.recentlyActive),
      dnc: bool(ph?.dnc),
      tcpa: bool(ph?.tcpa) ?? bool(ph?.tcpaLitigator),
    };
    const existing = phones.find(x => x.number.replace(/\D/g, '') === number.replace(/\D/g, ''));
    if (existing) {
      existing.dnc = existing.dnc === true || next.dnc === true ? true : existing.dnc ?? next.dnc;
      existing.tcpa = existing.tcpa === true || next.tcpa === true ? true : existing.tcpa ?? next.tcpa;
      existing.score = Math.max(existing.score ?? 0, next.score ?? 0) || undefined;
      existing.reachable = existing.reachable === true || next.reachable === true ? true : existing.reachable ?? next.reachable;
      existing.carrier = existing.carrier ?? next.carrier;
      if (existing.type === 'unknown' && next.type !== 'unknown') existing.type = next.type;
    } else phones.push(next);
  }
  return phones;
}

function parseEmails(person: any): BatchDataEmail[] {
  const emails: BatchDataEmail[] = [];
  for (const e of [...(Array.isArray(person?.emails) ? person.emails : []), ...(Array.isArray(person?.emailAddresses) ? person.emailAddresses : [])]) {
    const address = typeof e === 'string' ? e : str(e?.email) ?? str(e?.emailAddress) ?? str(e?.address);
    if (address && address.includes('@') && !emails.some(x => x.address.toLowerCase() === address.toLowerCase())) {
      emails.push({ address: address.toLowerCase(), type: str(e?.type) ?? undefined });
    }
  }
  return emails;
}

export function parseBatchDataBody(data: any): Omit<BatchDataResult, 'httpStatus' | 'rawSummary' | 'ok'> {
  const persons = findPersons(data).map((p): BatchDataPerson => ({
    fullName: nameParts(p).full,
    firstName: nameParts(p).first,
    lastName: nameParts(p).last,
    phones: parsePhones(p),
    emails: parseEmails(p),
    matched: p?.meta?.matched === true || p?.matched === true,
    ownerOfRecord: p?.meta?.ownerOfRecord === true || p?.ownerOfRecord === true || p?.isOwner === true,
    deceased: p?.deceased === true || p?.meta?.deceased === true,
    tcpaLitigator: p?.tcpaLitigator === true || p?.litigator === true || p?.meta?.tcpaLitigator === true,
  }));
  const first = persons[0];
  const responseMatched = responseRecords(data).some(r => r?.meta?.matched === true);
  return {
    fullName: first?.fullName ?? null,
    firstName: first?.firstName ?? null,
    lastName: first?.lastName ?? null,
    phones: first?.phones ?? [],
    emails: first?.emails ?? [],
    persons,
    matched: responseMatched || persons.some(p => p.matched),
  };
}

/** BatchData refused the request because the account is out of balance or quota. */
export function batchDataBalanceError(httpStatus: number, body: string): { balance: number | null; cost: number | null } | null {
  if (![402, 403].includes(httpStatus) || !/insufficient balance|out of credits|quota/i.test(body)) return null;
  const amount = (pattern: RegExp) => { const m = body.match(pattern); return m && Number.isFinite(Number(m[1])) ? Number(m[1]) : null; };
  return { balance: amount(/available balance is ([\d.]+\d)/i), cost: amount(/cost up to ([\d.]+\d)/i) };
}

function ownerNameRequest(name?: string | null) {
  const clean = name?.trim().replace(/\s+/g, ' ');
  if (!clean) return undefined;
  const words = clean.split(' ');
  if (words.length < 2) return { first: clean };
  return { first: words.slice(0, -1).join(' '), last: words[words.length - 1] };
}

function emptyBatchDataResult() {
  return { fullName: null, firstName: null, lastName: null, phones: [], emails: [], persons: [], matched: false };
}

export async function batchDataSkipTrace(address: BatchDataAddress, apiKey = Deno.env.get('BATCHDATA_API_KEY')): Promise<BatchDataResult> {
  const empty = emptyBatchDataResult();
  if (!apiKey) return { ...empty, ok: false, httpStatus: 0, rawSummary: '', error: 'BATCHDATA_API_KEY not configured' };
  try {
    const request: Record<string, unknown> = {
      propertyAddress: { street: address.street || '', city: address.city || '', state: address.state || '', zip: address.zip || '' },
    };
    const name = ownerNameRequest(address.ownerName);
    if (name) request.name = name;
    const res = await fetch('https://api.batchdata.com/api/v1/property/skip-trace', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ requests: [request], options: { includeTCPABlacklistedPhones: true } }),
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    const rawSummary = text.slice(0, 4000);
    console.log('[BatchData] skip-trace status', res.status);
    if (!res.ok) return { ...empty, ok: false, httpStatus: res.status, rawSummary, error: `BatchData API error: ${res.status}` };
    let data: unknown = null;
    try { data = JSON.parse(text); } catch { return { ...empty, ok: false, httpStatus: res.status, rawSummary, error: 'Invalid BatchData response' }; }
    return { ...parseBatchDataBody(data), ok: true, httpStatus: res.status, rawSummary };
  } catch (e) {
    return { ...empty, ok: false, httpStatus: 0, rawSummary: String(e).slice(0, 4000), error: e instanceof Error ? e.message : 'BatchData request failed' };
  }
}

function propertyOwnerNames(property: any): string[] {
  const owner = property?.owner ?? property?.owners ?? property?.ownerOfRecord ?? property?.assessor?.owner;
  const deed = property?.deed ?? property?.transactions?.lastDeed ?? property?.lastDeed;
  const candidates = [
    owner?.name, owner?.fullName, owner?.ownerName, property?.ownerName,
    ...(Array.isArray(owner) ? owner.flatMap(o => [o?.name, o?.fullName]) : []),
    ...(Array.isArray(owner?.names) ? owner.names.map((n: any) => typeof n === 'string' ? n : n?.fullName ?? n?.name) : []),
    ...(Array.isArray(property?.ownerNames) ? property.ownerNames : []),
    ...(Array.isArray(owner?.owners) ? owner.owners.map((n: any) => typeof n === 'string' ? n : n?.fullName ?? n?.name) : []),
    deed?.buyer, deed?.buyerName, deed?.grantee,
    ...(Array.isArray(deed?.buyers) ? deed.buyers.map((n: any) => typeof n === 'string' ? n : n?.fullName ?? n?.name) : []),
  ];
  return [...new Set(candidates.map(str).filter((v): v is string => !!v))];
}

export async function batchDataPropertyOwner(address: BatchDataAddress, apiKey = Deno.env.get('BATCHDATA_API_KEY')): Promise<BatchDataPropertyOwner> {
  if (!apiKey) return { ownerNames: [], representativeName: null, entity: false, httpStatus: 0, ok: false, error: 'BATCHDATA_API_KEY not configured' };
  try {
    const res = await fetch('https://api.batchdata.com/api/v1/property/lookup/all-attributes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ requests: [{ address: { street: address.street || '', city: address.city || '', state: address.state || '', zip: address.zip || '' } }] }),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    console.log('[BatchData] property-owner status', res.status);
    if (!res.ok) return { ownerNames: [], representativeName: null, entity: false, httpStatus: res.status, ok: false, error: `Property lookup unavailable (${res.status})` };
    const data = JSON.parse(text);
    const properties = data?.results?.properties ?? data?.results ?? data?.result?.properties ?? [];
    const property = Array.isArray(properties) ? properties[0] : properties;
    const ownerNames = propertyOwnerNames(property);
    const owner = property?.owner ?? property?.owners ?? {};
    const representativeName = str(owner?.registeredAgent) ?? str(owner?.registeredAgentName) ?? str(owner?.manager) ?? str(owner?.managerName)
      ?? str(property?.registeredAgent) ?? str(property?.registeredAgentName) ?? str(property?.managerName) ?? null;
    const ownerType = `${str(owner?.type) ?? ''} ${str(owner?.ownerType) ?? ''} ${str(property?.ownerType) ?? ''}`;
    return { ownerNames, representativeName, entity: /llc|trust|inc|corp|company|entity|business|organization/i.test(`${ownerNames.join(' ')} ${ownerType}`), httpStatus: res.status, ok: true };
  } catch (error) {
    return { ownerNames: [], representativeName: null, entity: false, httpStatus: 0, ok: false, error: error instanceof Error ? error.message : 'Property lookup failed' };
  }
}
