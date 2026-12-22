# Automatic Selling and Renting results

## Confirmed current behavior
The Looking for selector only updates the selected type. Results still require choosing one of four separate Selling/Renting strong/possible boxes. The existing search handler uses the selected type and already checks credits, city access and saved results. Applying a result currently replaces the loaded rows; the table reads its displayed match score through rowScore, which uses listingResultScore.

## Intended experience
- Remove all four Selling/Renting strong/possible boxes.
- When a city is entered, selecting a type immediately shows its results. Reuse results already loaded for that city and type during this session without another request or charge; search only for missing types.
- Selling displays sale listings, Renting displays rentals, and Both displays both, without a second category selection.
- Both combines the loaded sale and rental sets. If only one set is loaded, fetch only the missing type and retain the loaded set. A completed search with zero rows still counts as loaded; failures do not.
- Without a city, selecting a type only sets the choice; do not run a search or charge credits.
- Keep Find Owners available as an explicit search/refresh action. It bypasses session reuse but retains the existing server-saved-result and charging behavior. Changing the city commits a search for the selected type; do not search on each typed character or display another city’s rows.
- Sort visible rows by the existing listing/combined match score, highest first, keeping ties stable. Keep match badges, contact lookups, saving to leads, Flagged only, Show no longer listed, DNC behavior, and the list/map layout unchanged.
- Preserve existing credit rules: automatic searches have the same checks and charges as pressing Find Owners; eligible cached searches remain free. No automatic contact lookups.

## Implementation
1. Add an explicit selected-type override to the existing search handler so an immediate search uses the new selection, not the previous React state.
2. Keep session-only result sets and successful-load markers by normalized city and sale/rental type, isolated to the signed-in user and this session. Populate these from successful search/saved-result loads; mark a type loaded only when that type completed successfully. Preserve enriched row updates when switching. A successful Both search marks both types only if both succeeded.
3. Before selector-triggered searches, check these markers ahead of all request/credit paths. Reuse loaded sets immediately, even with no remaining credits. Fetch only missing types, merge/deduplicate sets for Both, and never charge for the reused set. Prevent overlapping searches and stale responses from overwriting the newly selected city/type.
4. Wire committed city changes and the manual Find Owners button separately from session-reuse switching; no effect that searches on page load, every keystroke or result updates.
5. Remove the four result-category buttons and their separate selected-tab state. Filter visible rows by Looking for instead, allowing all match scores for that type.
6. Sort filtered rows descending with the existing rowScore/listingResultScore, without mutating loaded arrays or changing scoring rules. Keep the Best matches / All results control and its current behavior; do not change the scoring helper or introduce new score-based exclusions.
7. Preserve current lookup, saved-history, charging and first-search tracking paths by reusing the existing handler.

## Checks
- Unit tests: sale → rental → sale reuses the first set; sale + rental → Both makes no request or charge; Both with one missing type requests only that type; successful empty sets are reused, failed sets retry; city keys remain isolated; manual search and committed city changes take the search path; empty city does not search; overlapping requests are prevented.
- Sorting tests: listing and combined scores determine descending order, ties remain stable, and loaded arrays and badges remain unchanged.
- Signed-in preview checks using saved-row responses: select Renting, Selling, Renting again and Both for the same city; verify no repeated search or charge for loaded sets, no match boxes, retained rows/lookup updates, and highest scores first. Include Las Vegas rental rows and a sale set.
- Verify manual Find Owners, no-city selection, desktop and phone layouts, existing badges and other filters.
- No paid provider calls for testing. Run the existing test suite and verify the final build check.

## Scope
Frontend selection and result display only, plus focused tests and work tracking. Add session reuse and score sorting to roadmap.md when implementation starts (plan mode does not edit that file). No migration, pricing change, contact provider change, or publishing.
