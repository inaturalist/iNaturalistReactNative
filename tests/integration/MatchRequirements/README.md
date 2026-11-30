# Match screen requirements

These tests record how the Match screen behaves today, so that Match V2 can be
run against the same scenarios. Any change in behavior then has to be a
deliberate edit to a test, not an accident.

## Summary

About 100 scenarios cover what a person sees and where they end up:

- **The result:** the verdict wording and score thresholds, common-ancestor and
  human results, the no-results group picker, and names and photos.
- **Choosing and saving:** picking another suggestion or a group, then Save,
  Discard, Edit and Learn more, and what each one stores.
- **Network:** offline from the start, the 5-second timeout, retries, losing or
  regaining the connection, and the on-device model's fallbacks.
- **Location:** permission (allowed, denied, blocked), GPS timing and accuracy,
  imports, the location picker, the map, and place names.
- **Round trips:** leaving Match for ObsEdit or a species page and coming back.
- **Measurement:** the AI camera to Match performance trace.

### Suspected bugs, at a glance

These are pinned as they behave today (see [Suspected bugs](#suspected-bugs)).

| Where the person notices it | IDs |
| --- | --- |
| Wrong or missing result: a confident match lost after GPS, no species photo offline for some stored taxa | R-CHOOSE-03, R-PHOTO-04 |
| Location: overwritten after picking by hand, never used to ask the AI again, place name one fix behind | B-03, R-LOC-14, R-LOC-12 |
| Saved data: earlier camera-roll photos get the new location, a picked group goes to ObsEdit as an AI ID | B-01, R-NAV-05 |
| Round trips: Discard on a species page reached through Edit deletes the observation, backing out of Edit warns about changes nobody made, My Observations reopens scrolled down | J-01, J-02, J-03, J-04 |
| Other screens after Match: species maps and Suggest ID show the last observation, regrouping imports opens an empty ObsEdit, the camera's photo limit counts the wrong photos | S-01, S-02, S-03, S-04 |
| Invisible to the person: unhandled errors from retries | R-NET-05 |

## Files

- `matchWorld.js` controls everything outside the screen: network, location
  permission, GPS, the online CV API, the on-device model, and time. Scenarios
  set it up, render Match, then drive it mid-test (for example, "lose signal
  now" or "GPS fix arrives").
- `matchHarness.js` renders Match inside a small navigator and reads what's on
  screen into plain values (verdict, top match, alternatives, map and so on), so
  scenarios don't depend on V1's markup. Screens Match navigates to are stubs
  unless a test passes real ones with `renderMatch( { screens } )`.
- `Match.requirements.test.js` holds the main scenarios (`R-…` and `B-…` IDs),
  with those screens stubbed.
- `Match.journeys.test.js` (`J-…`) follows a person from Match to the real
  ObsEdit, Suggestions and TaxonDetails screens and back.
- `ObservationFlowState.test.js` (`S-…`) covers the observation-flow state
  that Match shares with other screens. Some of what it checks shows up on
  other screens, not on Match.
- `oneVersionOnly.js` lists the scenarios that run on only V1 or only V2.
- `v2NotYetMet.js` lists the scenarios V2 doesn't meet yet (see
  [V1 and V2](#v1-and-v2)).
- [`REQUIREMENTS.md`](REQUIREMENTS.md) lists every scenario by ID, grouped by
  topic, with suspected bugs marked.

## Suspected bugs

Scenarios with `[bug]` in their title assert today's behavior even where that
behavior looks wrong. A `// SUSPECTED BUG:` comment on each explains the cause
and what probably should happen instead. Fixing the bug means updating the test
on purpose.

```bash
# Only the suspected bugs
npx jest tests/integration/MatchRequirements -t "\[bug\]"
# Everything except the suspected bugs
npx jest tests/integration/MatchRequirements -t "^(?!.*\[bug\])"
```

The IDs are referenced from the acceptance criteria, the product spec and the
Product quiz, so keep them stable. Renumbering means updating all three, plus
`REQUIREMENTS.md`.

## V1 and V2

Every scenario runs twice, once per entry in `IMPLEMENTATIONS` in
`matchHarness.js`: `v1`, and `v2`, which is the same `MatchContainer` with the
`MatchV2Enabled` flag on. Test names start with the version, so `-t` can pick
one:

```bash
npx jest tests/integration/MatchRequirements -t "^v2 "
```

`readV2` returns the same shape as `readV1`, with `null` for whatever V2
doesn't show yet. Scenarios V2 doesn't meet yet are listed by ID, with what's
missing, in `v2NotYetMet.js`. Under V2 they run as `it.failing`, so their
titles end in `[V2 not yet: …]` and each one has to keep failing. When a V2
module makes one pass, Jest reports "Failing test passed even though it was
supposed to fail": take its ID off the list, and fill in `readV2` or the `v2`
actions if the scenario needs them.

To add a scenario, use the `scenario` function that `describeEachImplementation`
passes in, not `it`, and start its title with its ID.

### Scenarios for one version only

Not every V1 scenario carries over. When one doesn't make sense on V2's
screen, or V2 does that job differently on purpose, add its ID to `V1_ONLY` in
`oneVersionOnly.js` with the reason, and mark its row in REQUIREMENTS.md
**V1 only**. V2's different version is a new scenario with its own ID.

Behavior that's new in V2 gets new scenarios, written the same way V1's were:
an ID, a row in REQUIREMENTS.md marked **V2 only**, and a test that reads the
screen through the harness. List those IDs in `V2_ONLY`. Each version leaves
the other's one-version scenarios out entirely, so they don't show as skipped.

### `[bug]` rows while building V2

When V2 work runs into a `[bug]` row, do whatever is more natural or easier, and
when it's ambiguous, fix it. If a fix forces a product decision, ask Product one
yes/no question then. A bug fixed in V2 keeps its V1 expectation (the bug) and
gets a V2 one (the fix): branch on the `implementation` that
`describeEachImplementation` passes in, and mark the row in REQUIREMENTS.md as
fixed in V2.
