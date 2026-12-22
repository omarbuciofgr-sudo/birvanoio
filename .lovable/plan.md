# Automatic Selling and Renting results

## Confirmed current behavior
The Looking for selector only updates the selected type. Results still require choosing one of four separate Selling/Renting strong/possible boxes. The existing search handler uses the selected type and already checks credits, city access and saved results.

## Intended experience
- Remove all four Selling/Renting strong/possible boxes.
- When a city is entered, selecting Selling or Renting immediately runs Find Owners for that city and selected type.
- Selling displays sale listings, Renting displays rentals, and Both displays both, without a second category selection.
- Selecting Both will also refresh results when a city is entered, keeping the selector consistent.
- Without a city, selecting a type only sets the choice; do not run a search or charge credits.
- Keep Find Owners available to search again or search after entering/changing a city.
- Keep listing match badges, contact lookups, saving to leads, Flagged only, Show no longer listed, DNC behavior, and the list/map layout unchanged.
- Preserve existing credit rules: automatic searches have the same checks and charges as pressing Find Owners; eligible cached searches remain free. No automatic contact lookups.

## Implementation
1. Add an explicit selected-type override to the existing search handler so an immediate search uses the new selection, not the previous React state.
2. Wire the selector change to update the selection and run the search when a city exists. Prevent another automatic search while work is already running; do not introduce an effect that searches on page load or result updates.
3. Remove the four result-category buttons and their separate selected-tab state. Filter visible rows by Looking for instead, allowing all match scores for that type.
4. Keep the Best matches / All results control and its current behavior; do not change the scoring helper or introduce new score-based exclusions.
5. Preserve current lookup, saved-history, charging and first-search tracking paths by reusing the existing handler.

## Checks
- Unit tests: new type reaches the request; empty city does not search; duplicate selection/busy state does not start overlapping work; sale/rental/both visibility includes strong and possible rows.
- Signed-in preview checks using saved-row responses: selecting Renting loads the 20 Las Vegas rows together without match boxes; selecting Selling loads the sale rows together; Both shows both types.
- Verify manual Find Owners, no-city selection, desktop and phone layouts, existing badges and other filters.
- No paid provider calls for testing. Run the existing test suite and verify the final build check.

## Scope
Frontend selection and result display only, plus focused tests and work tracking. No migration, pricing change, contact provider change, or publishing.
