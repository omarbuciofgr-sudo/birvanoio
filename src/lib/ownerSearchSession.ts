import type { RentCastListing } from './api/rentcastApi';
import { listingResultScore } from './ownerAccuracy';

export type OwnerSearchType = 'sale' | 'rental' | 'both';
type SingleType = Exclude<OwnerSearchType, 'both'>;
export const citySessionKey = (city: string) => city.trim().toLowerCase().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');
export const searchTypes = (type: OwnerSearchType): SingleType[] => type === 'both' ? ['sale', 'rental'] : [type];
const rowKey = (row: RentCastListing) => `${row.listing_kind}:${row.rentcast_id || row.address}`;

/** Component-lifetime, user-bound results; never a substitute for saved search history. */
export class OwnerSearchSession {
  private user: string | null = null;
  private cities = new Map<string, Map<SingleType, RentCastListing[]>>();
  bindUser(user: string | null) {
    if (user !== this.user) { this.cities.clear(); this.user = user; return true; }
    return false;
  }
  missing(city: string, type: OwnerSearchType): SingleType[] {
    return searchTypes(type).filter(t => !this.cities.get(citySessionKey(city))?.has(t));
  }
  record(city: string, type: SingleType, rows: RentCastListing[]) {
    const key = citySessionKey(city);
    const sets = this.cities.get(key) || new Map<SingleType, RentCastListing[]>();
    sets.set(type, rows.map(row => ({ ...row, listing_kind: type })));
    this.cities.set(key, sets);
  }
  rows(city: string, type: OwnerSearchType): RentCastListing[] {
    const sets = this.cities.get(citySessionKey(city));
    const rows = searchTypes(type).flatMap(t => sets?.get(t) || []);
    return [...new Map(rows.map(row => [rowKey(row), row])).values()];
  }
  update(city: string, rows: RentCastListing[]) {
    const updates = new Map(rows.map(row => [rowKey(row), row]));
    const sets = this.cities.get(citySessionKey(city));
    sets?.forEach((old, type) => sets.set(type, old.map(row => updates.get(rowKey(row)) || row)));
  }
}

export function visibleOwnerRows(rows: RentCastListing[], type: OwnerSearchType): RentCastListing[] {
  return rows.filter(row => type === 'both' || (row.listing_kind === 'sale' ? 'sale' : 'rental') === type)
    .map((row, index) => ({ row, index, score: listingResultScore(row, rows) }))
    .sort((a, b) => b.score - a.score || a.index - b.index).map(({ row }) => row);
}
