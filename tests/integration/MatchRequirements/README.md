# Match screen requirements

These tests pin how the Match screen behaves, on V1 and on V2 (the same
`MatchContainer` with the `MatchV2Enabled` flag on). Each scenario's title
starts with its version and an ID. To list them all, add `--verbose`.

```bash
npx jest tests/integration/MatchRequirements            # both versions
npx jest tests/integration/MatchRequirements -t "^v2 "  # one version
npx jest tests/integration/MatchRequirements -t "\[bug\]"
```

`[bug]` scenarios assert today's behavior even though it looks wrong. The
comment on each explains why.

## Adding or changing a scenario

- Use the `scenario` function from `describeEachImplementation`, not `it`, and
  read the screen through `matchHarness.js`. Give new scenarios a new ID, and
  don't renumber old ones: the product spec and tickets refer to them.
- **V2 doesn't meet it yet:** list the ID in `v2NotYetMet.js`. V2 then has to
  fail it, and the run fails once it passes, until the ID comes off the list.
- **It only makes sense on one version:** list the ID in `oneVersionOnly.js`.
- **V2 differs on purpose, or fixes a `[bug]`:** branch the expectation with
  `byVersion( v1, v2 )`.
