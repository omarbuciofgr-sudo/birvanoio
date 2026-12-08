import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { OwnerEmailDetail, OwnerPhoneDetail } from '@/lib/ownerContactTypes';

export interface SkipTraceInput {
  address: string;
  city?: string;
  state?: string;
  zip?: string;
  fullAddress?: string;
  /** When `apartments`, backend strips unit/APT from street before BatchData (building-level match). */
  source_platform?: string;
  listingContactName?: string;
  deedOwnerName?: string;
  listingUrl?: string;
  lastVerifiedAt?: string;
  listingStatus?: string;
}

export interface SkipTraceResult {
  success: boolean;
  data?: {
    ownerSource?: string[];
    fullName: string | null;
    firstName: string | null;
    lastName: string | null;
    phones: OwnerPhoneDetail[];
    emails: OwnerEmailDetail[];
    ownerMatchSource?: 'listing_name' | 'deed_owner' | 'none';
    ownerMatchStatus?: 'matched' | 'partial' | 'unverified' | 'entity';
    ownerEntityName?: string | null;
    entityContactName?: string | null;
    listingContactName?: string | null;
    deedOwnerName?: string | null;
    confidenceBand?: 'High' | 'Medium' | 'Low';
    confidenceBreakdown?: Array<{ label: string; points: number; passed: boolean }>;
    lastVerifiedAt?: string | null;
    listingStatus?: string;
    providerMatched?: boolean;
    mailingAddress?: {
      street: string;
      city: string;
      state: string;
      zip: string;
    };
    propertyAddress?: {
      street: string;
      city: string;
      state: string;
      zip: string;
    };
    confidence?: number;
  };
  error?: string;
  message?: string;
}

async function getUserAccessTokenForEdgeFunction(): Promise<string | null> {
  const {
    data: { session: first },
  } = await supabase.auth.getSession();
  if (first?.access_token) return first.access_token;

  const {
    data: { session: refreshed },
  } = await supabase.auth.refreshSession();
  return refreshed?.access_token ?? null;
}

async function lookupViaSupabaseEdgeFunction(
  input: SkipTraceInput,
  accessToken: string
): Promise<SkipTraceResult> {
  const { data, error } = await supabase.functions.invoke('tracerfy-skip-trace', {
    body: input,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (error) {
    console.error('Skip trace invoke error:', error);
    let message = error instanceof Error ? error.message : 'Skip trace failed';
    if (error instanceof FunctionsHttpError && error.context) {
      try {
        const body = (await error.context.json()) as { error?: string; message?: string };
        if (typeof body?.error === 'string' && body.error.trim()) message = body.error;
        else if (typeof body?.message === 'string' && body.message.trim()) message = body.message;
      } catch {
        /* response body not JSON */
      }
    }
    return { success: false, error: message };
  }

  if (data && typeof data === 'object' && 'success' in data) {
    return data as SkipTraceResult;
  }

  return { success: false, error: 'Unexpected skip trace response' };
}

/**
 * Order: (1) Flask/Railway `POST /api/skip-trace` with server-side BATCHDATA_API_KEY.
 * (2) Supabase Edge Function `tracerfy-skip-trace` if the backend is unreachable or old (no route).
 */
export const skipTraceApi = {
  async lookupOwner(input: SkipTraceInput): Promise<SkipTraceResult> {
    // Identity selection must happen server-side; never accept pre-merged contacts from another backend.
    const accessToken = await getUserAccessTokenForEdgeFunction();
    if (!accessToken) {
      return {
        success: false,
        error:
          'Skip trace could not reach the scraper backend (check it is running and has BATCHDATA_API_KEY). Sign in to fall back to cloud skip trace.',
      };
    }

    return lookupViaSupabaseEdgeFunction(input, accessToken);
  },

  async batchLookup(addresses: SkipTraceInput[]): Promise<SkipTraceResult[]> {
    return Promise.all(addresses.map((addr) => this.lookupOwner(addr)));
  },

  /**
   * FSBO.com (and some scrapers) use a single line with no commas, e.g.
   * "7313 North Oleander Avenue Chicago IL 60631" from the listing URL slug.
   * BatchData needs street / city / state / zip — comma-only parsing leaves everything in `street`.
   */
  parseAddress(fullAddress: string): SkipTraceInput {
    const parts = fullAddress.split(',').map((p) => p.trim());

    if (parts.length >= 3) {
      const stateZip = parts[parts.length - 1].trim().split(/\s+/);
      return {
        address: parts[0],
        city: parts[1],
        state: stateZip[0] || '',
        zip: stateZip.length > 1 ? stateZip[stateZip.length - 1] : '',
        fullAddress,
      };
    }

    const spaceParsed = tryParseSpaceSeparatedUsAddress(fullAddress);
    if (spaceParsed) return spaceParsed;

    return { address: fullAddress, fullAddress };
  },
};

/** Match "... City ST 12345" at end (US), split street vs city heuristically for two-word cities. */
function tryParseSpaceSeparatedUsAddress(full: string): SkipTraceInput | null {
  const t = full.trim().replace(/\s+/g, ' ');
  const m = t.match(/\s+([A-Za-z]{2})\s+(\d{5})(?:-\d{4})?\s*$/i);
  if (!m || m.index === undefined) return null;
  const state = m[1].toUpperCase();
  const zip = m[2];
  const before = t.slice(0, m.index).trim();
  const words = before.split(/\s+/);
  if (words.length < 2) return null;

  const multiWordCityEndings = new Set([
    'antonio',
    'angeles',
    'diego',
    'paul',
    'worth',
    'brook',
    'island',
    'beach',
    'falls',
    'hills',
    'springs',
    'city',
    'plano',
    'collins',
    'wayne',
    'orleans',
  ]);
  const twoWordCityPrefixes = new Set([
    'new',
    'fort',
    'west',
    'east',
    'north',
    'south',
    'lake',
    'little',
    'el',
    'st',
    'san',
    'los',
    'las',
    'des',
    'la',
  ]);

  const lastW = words[words.length - 1].toLowerCase();
  const secondLast = words.length >= 2 ? words[words.length - 2].toLowerCase().replace(/\.$/, '') : '';
  let cityWords = 1;
  if (words.length >= 3 && (multiWordCityEndings.has(lastW) || twoWordCityPrefixes.has(secondLast))) {
    cityWords = 2;
  }

  const city = words.slice(-cityWords).join(' ');
  const street = words.slice(0, -cityWords).join(' ');
  if (!street) return null;

  return { address: street, city, state, zip, fullAddress: full };
}
