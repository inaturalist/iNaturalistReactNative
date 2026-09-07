---
name: verifier-ios
description: Evidence-capture protocol for verifying changes in the running iNaturalist iOS app - getting the app into the state under test, capturing JS logs that Metro no longer prints, and proving a result rather than assuming it. Use when verifying a PR, diff, or fix on a simulator. Driving and simulator targeting are the dev-slot skill's job; this skill covers what to capture and how to trust it.
---

# Verifying changes in the running iOS app

How to get the app into the state under test, and how to capture evidence that
a change actually works. Assumes a Debug build already running on a dev slot.

**This skill does not drive the app.** Use the `dev-slot` skill for that: it
claims a simulator, binds an `agent-device` session to it, and makes reaching
another worktree's simulator a hard error. Do not reach for Maestro (CLI or
MCP) here - it pins its iOS driver to whichever simulator was requested first,
then ignores `--device` while still printing the name you asked for, so it will
happily hand you a plausible screenshot of the wrong app.

## Handles

Everything targets the slot explicitly. Never `booted`: with several simulators
up, `xcrun simctl ... booted` does not fail, it silently picks one.

```bash
source .dev-slot/env.sh          # exports DEV_SLOT_UDID, DEV_SLOT_PORT, session vars
APP_ID=org.inaturalist.iNaturalistMobile
CONTAINER=$( xcrun simctl get_app_container "$DEV_SLOT_UDID" "$APP_ID" data )
```

Confirm the slot's session is actually bound before trusting anything:
`bash ~/.claude/skills/dev-slot/dev-slot.sh status`.

## Getting into the state under test

**Hardcode flags and debug switches in source - do not drive the debug UI.**
Reaching a flagged feature by tapping the About version text three times and
then hunting for the right switch on the Developer screen is several fragile
taps (the flag toggles all share the label `Override default value of false`,
so they can only be told apart by position), and it resets on every app
restart. Edit the source instead, let Fast Refresh apply it, and revert when
you're done:

- **Feature flags** - flip the entry in `initialFeatureFlagConfig`
  (`src/stores/createFeatureFlagSlice.ts`). Safe to hardcode: that slice is not
  persisted, so nothing in MMKV can shadow it.
- **Debug mode** (`isDebug`: map zoom badge, tile-visibility tracking, extra
  debug UI) - return `true` from `useDebugMode`
  (`src/sharedHooks/useDebugMode.ts`). Hardcode it in the *hook*, not in
  `createLayoutSlice`: the layout slice **is** persisted and
  `merge( current, persisted )` in `useStore.js` lets a stale MMKV value win
  over a changed default.

Mark every such edit with a grep-able tag (e.g. `// TEMP-<TAG>:`) and remove it
in the cleanup pass, same as log instrumentation.

**Resetting in-memory state** (e.g. the React Query cache): close and reopen
the app. State in Realm/MMKV survives a relaunch; anything in JS memory does
not.

## Capturing JS logs (console.log does NOT work)

Metro 0.83+ no longer prints JS `console.log` to its stdout ("JavaScript logs
have moved" to React Native DevTools), so teeing Metro output won't capture
instrumentation. Use the app's file logger instead:

1. Temporarily instrument the code under test with the app logger (mark it
   clearly and remove it when done). The config sits at the repo root and has
   no import alias, so the relative depth depends on the file:

   ```ts
   import { log } from "../../../react-native-logs.config";
   const verifyLogger = log.extend( "MY-VERIFY-TAG" );
   // ...at the spot you need a signal:
   verifyLogger.info( "something happened" );
   ```

2. The logger writes to
   `$CONTAINER/Documents/logs/inaturalist-rn-log.<YYYY-M-D>.txt`.

3. Snapshot a byte-offset baseline before driving, then diff against it so you
   only see lines from your session:

   ```bash
   LOG="$CONTAINER/Documents/logs/inaturalist-rn-log.$(date +%Y-%-m-%-d).txt"
   OFF=$(wc -c < "$LOG" | tr -d ' ')          # baseline
   # ...drive the app...
   tail -c +$((OFF+1)) "$LOG" | grep "MY-VERIFY-TAG"
   ```

## Proving a silence

Absence of a log line is only evidence if you have shown the line *can* appear.
For cache/dedup verification, put the log inside the fetch function (e.g. a
React Query `queryFn`) so it fires on real fetches only - then silence after an
action is evidence of a cache hit. Pair it with a probe that **must** fetch
(kill and relaunch) to prove the logger pipeline is alive and the silence is
genuine rather than a broken instrument.

The same rule applies to any measurement, not just logs: check the instrument
against a case whose answer you already know before trusting it on the case you
don't. A measurement that cannot fail is not evidence.

## Metro

Each worktree has its own Metro on its own port - `DEV_SLOT_PORT`, not 8081.
Do not kill "the" Metro on 8081: it almost certainly belongs to another
worktree's slot. If you need bundler output as evidence, read this slot's log
at `.dev-slot/metro-$DEV_SLOT_PORT.log`.

## Evidence

- Screenshots: `xcrun simctl io "$DEV_SLOT_UDID" screenshot <path>.png`.
- **Screenshot anything visual.** React Native `Image` testIDs do not appear in
  the accessibility tree, so a snapshot cannot prove a photo rendered - only a
  screenshot can. Same for anything whose correctness is its appearance.
- Prefer filesystem or log facts over UI text where both are available: UI
  strings may not be exposed as queryable text at all, and a transient file
  (e.g. a temp copy created then deleted) is stronger evidence of a code path
  than any label.
- Collect log extracts and screenshots in one directory (e.g.
  `/tmp/<ticket>-evidence/`) and reference it in the report.
- Timestamp state transitions (`date -u`) when timing matters, e.g. proving a
  cache survived an N-minute window.

## Cleanup checklist

- Remove all temporary instrumentation *and* hardcoded flags/debug switches
  (grep for your verify tag).
- Re-run eslint on any file you touched.
- Confirm `git diff` is back to exactly the change under review.
