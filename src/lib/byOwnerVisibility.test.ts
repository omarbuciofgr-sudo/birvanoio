import { describe, expect, it } from 'bun:test';
import { listingPassesByOwnerVisibility, scrapedLeadInsertFields } from './byOwnerVisibility';

const frbo = {
  source_platform: 'zillow_frbo',
  owner_name: 'Joe Smith',
  scraped_listing_contact_name: 'Joe Smith',
  owner_email: null,
  description: 'Nice 2 bed house for rent by owner',
  price: '$1,800/mo',
  address: '12 Oak St, Houston, TX 77002',
};

function enrich(row: typeof frbo, fullName: string, status: string) {
  return {
    ...row,
    by_owner_visible_before_enrichment: listingPassesByOwnerVisibility(row),
    owner_name: fullName,
    deed_owner_name: fullName,
    owner_email: 'noreply@zillow.com',
    owner_phone: '7135550101',
    all_phones: [{ number: '7135550101', type: 'mobile' }],
    all_emails: [{ address: 'noreply@zillow.com' }],
    owner_match_status: status,
    skip_trace_confidence: 37.6,
    skip_trace_status: 'success',
  };
}

describe('by-owner visibility after enrichment', () => {
  it('scraped FRBO row is visible before enrichment', () => {
    expect(listingPassesByOwnerVisibility(frbo)).toBe(true);
  });
  it('stays visible when enriched to an LLC deed owner and saves as entity', () => {
    const row = enrich(frbo, 'Smith Holdings LLC', 'entity');
    expect(listingPassesByOwnerVisibility(row)).toBe(true);
    const insert = scrapedLeadInsertFields(row);
    expect(insert.full_name).toBe('Smith Holdings LLC');
    expect(insert.confidence_score).toBe(38);
  });
  it('stays visible when enriched to a different person', () => {
    const row = enrich(frbo, 'Maria Gonzalez', 'unverified');
    expect(listingPassesByOwnerVisibility(row)).toBe(true);
    expect(scrapedLeadInsertFields(row).all_emails).toEqual(['noreply@zillow.com']);
  });
  it('uses scraped data even without a stored pre-enrichment flag', () => {
    const { by_owner_visible_before_enrichment: _, ...row } = enrich(frbo, 'Smith Holdings LLC', 'entity');
    expect(listingPassesByOwnerVisibility(row)).toBe(true);
  });
  it('still hides a scraped corporate-managed listing', () => {
    expect(listingPassesByOwnerVisibility({ ...frbo, owner_name: 'Greystar Properties LLC', scraped_listing_contact_name: 'Greystar Properties LLC' })).toBe(false);
  });
});

import { pinTableView } from './byOwnerVisibility';
import { buildLeadFromRentCast } from '../../supabase/functions/_shared/leadMapping';

describe('owner search table after enrichment', () => {
  const category = (r: { skip_trace_confidence?: number }) => ((r.skip_trace_confidence ?? 0) >= 70 ? 'rental-strong' : 'rental-possible');
  const best = (r: { contact_accuracy_version?: number; skip_trace_confidence?: number }) => !(r.contact_accuracy_version === 2 && (r.skip_trace_confidence ?? 0) < 40);
  const scraped = { rentcast_id: 'z1', address: '12 Oak St', owner_name: 'Joe Smith', skip_trace_confidence: 85 };

  for (const [name, status] of [['Smith Holdings LLC', 'entity'], ['Maria Gonzalez', 'unverified']] as const) {
    it(`keeps ${status} row in its tab and saves it to leads`, () => {
      const enriched = pinTableView(scraped as any, { owner_name: name, owner_match_status: status, contact_accuracy_version: 2, skip_trace_confidence: 22.4, owner_phone: '7135550101' }, category, best);
      expect(enriched.table_category).toBe('rental-strong');
      expect(enriched.table_visible_in_best).toBe(true);
      const again = pinTableView(enriched, { skip_trace_confidence: 10 }, category, best);
      expect(again.table_category).toBe('rental-strong');
      const lead = buildLeadFromRentCast(enriched as any, 'user-1');
      expect(lead.contact_name).toBe(name);
      expect(lead.owner_match_status).toBe(status);
      expect(lead.lead_score).toBe(22);
      expect(lead.phone).toBe(status === 'entity' ? '7135550101' : null);
    });
  }
});
