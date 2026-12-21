/** Owner contact lookups a plan's monthly credits cover. Shared by the Pricing section and the homepage offer so they cannot disagree. */
export function ownerLookupsFor(credits: number, ownerContactCost: number): number {
  return Math.floor(credits / (ownerContactCost || 10));
}
