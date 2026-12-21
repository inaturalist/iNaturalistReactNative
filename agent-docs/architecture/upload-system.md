# Upload System Architecture

Observations upload one at a time from a Zustand queue; media within one
observation uploads in parallel. `uploadObservation` in
`src/uploaders/observationUploader.ts` runs the stages in order, revalidating the
JWT before each.

## Partial failure is the normal failure

Media is uploaded *before* the observation exists on the server, then attached
to it in a later stage. Any stage can succeed while a later one fails, so a
failed upload may already have created server-side photos, sounds, or the
observation itself. Do not assume a failure means nothing was uploaded, and do
not assume a retry starts from a clean slate.

An update to an already-synced observation sends `ignore_photos: true`, because
its photos travel through the separate attach and update calls, not the
observation payload.

## Queue ordering is deliberately not FIFO

- `Observation.filterUnsyncedObservations` sorts `_created_at` **descending**.
- `uploadQueue` is consumed from the **tail** with `pop()`, while a single new
  UUID is added at the front with `unshift()`.

The two reversals cancel, so "upload all" goes oldest-first. Changing either
one alone silently flips the order users see. What counts as unsynced is
`UNSYNCED_FILTER` in `src/realmModels/Observation.js`.

## Timeouts and wakefulness

- `MS_BEFORE_UPLOAD_TIMES_OUT` applies to each **observation**, not each
  request, so a slow connection with many photos hits it. Each observation gets
  its own `AbortController`; the session-level one in the store aborts only when
  the user stops all uploads.
- Keep-awake is activated in `setStartUploadObservations()` and released only in
  `completeUploads()` or `stopAllUploads()`. An early return that skips both
  leaves the screen awake.
- There is no background upload task. An upload may continue briefly if the app
  is backgrounded mid-flight, but do not design a flow that assumes it
  completes.

## Errors are recognized by message string

`useUploadObservations` and `handleUploadError` branch on message text, not
status codes:

- `That observation no longer exists.` (a server 410) removes the observation
  from the queue and **deletes it locally**.
- `Network request failed` is marked retryable.

A server- or library-side wording change breaks these branches silently. A
missing token raises `RECOVERY_BY.LOGIN_AGAIN`, which stops all uploads and
navigates to `LoginStackNavigator`.

## Progress

Stages emit half-increments through `EventRegister` (`progressTracker.ts`);
`countTotalIncrements` in `createUploadObservationsSlice.ts` computes the
denominator separately. Adding or removing an emitted increment without
changing that count makes the bar overshoot or stall short of 100%.
