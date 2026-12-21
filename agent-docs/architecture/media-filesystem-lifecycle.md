# Media Filesystem Lifecycle

Where photos and sounds live on disk, when they get copied, and what deletes
them. For the upload pipeline once media is on disk, see `upload-system.md`.
`src/appConstants/paths.ts` is the list of directories.

## Two kinds of directory

- **Staging** — `rotatedOriginalPhotos` (camera), `galleryPhotos` (photo
  library and multi-photo share), `computerVisionSuggestions`, `rollbackPhotos`.
  Emptied wholesale on every launch. A URI pointing here is valid for the
  current session only; never persist one.
- **Upload** — `photoUploads` and `soundUploads`. What Realm points at. Files
  persist until their observation has synced and cleanup runs.

Camera and gallery files are **moved** into staging, so the camera temp file
and the picker's copy are gone afterwards. `Photo.resizeImageForUpload` then
writes a separate copy into `photoUploads`; until the next launch both copies
exist. Sounds are moved straight from the recorder's cache into `soundUploads`.

iOS share-extension photos arrive as App Group paths outside the app's
Documents directory, and the app deletes the App Group source once it has its
own copy. A single shared photo is resized straight into `photoUploads`;
several are first copied into `galleryPhotos` and then follow the gallery path.

`photoLibraryPhotosPath` still points at the `galleryPhotos` folder name on
disk. Renaming it would orphan files already on users' devices, because cleanup
only empties the directory it is told about.

## Always store and read back through `getLocalPhotoUri`

The absolute container path changes when the app is updated, so a stored
absolute path stops resolving. `Photo.getLocalPhotoUri` / `Sound.getLocalSoundUri`
rebuild the URI from whatever follows `photoUploads/` / `soundUploads/`. A path
that does not contain that segment returns `null`.

## `originalPhotoUri` is not persisted, and its path is the photo's source

`ObservationPhoto.new(uri)` records where a photo came from in
`originalPhotoUri`, on the in-memory observation-create object only — it is not
in `ObservationPhoto.schema`, so it is gone once the observation is read back
from Realm. `shouldFetchObservationLocation` infers the source from the path
prefix (staging directory, or outside Documents for share) to decide whether to
fetch GPS. Moving where a source lands changes location behavior.

## Rollback photos

Removing a photo in ObsEdit unlinks its file immediately, so opening ObsEdit
from Match (`useNavigateToObsEdit`) copies the observation's `photoUploads`
files into `rollbackPhotos` for a discard to restore. ObsEdit opened from
anywhere else has no file rollback.
`clearRollbackPhotos` runs on observation-flow exit and on every launch.

## Cleanup runs on the next launch, not now

`useDeferredStartup` runs the cache clears from `sharedHelpers/clearCaches.ts`
in idle callbacks after first render. Media created or orphaned during a session
lingers until the *next* launch.

For the upload directories, `removeSyncedFilesFromDirectory` keeps:

1. files referenced by any observation that has an unsynced photo or sound, and
2. **every file modified in the last 30 days** (`TRASHABLE_VINTAGE_MS`), to
   cover a file written just before its observation reaches Realm. Synced media
   therefore stays on disk for a month.

Its 5GB overflow branch (delete largest-then-oldest once the kept files exceed
the cap) **never runs**: `deletionPromises` is not awaited, so `totalSize` is
still `0` at the comparison. Do not plan around it until it is fixed.

## Every RNFS call shares one native thread

`react-native-fs` is a TurboModule, and on Android every promise method does its IO
inline on one shared native thread (`copyFile`, `downloadFile` and `uploadFiles` excepted).
`Promise.all` over unlinks or stats therefore runs them one at a time, and any file
work started meanwhile — saving a photo, writing a log line — waits for the whole batch.
Calls that start together and resolve within milliseconds of each other are queueing,
not a slow disk. `sharedHelpers/util.unlink` costs two trips (`exists`, then `unlink`).

## Deleting

- Removing one photo or sound from an observation unlinks its file right away.
- **`Observation.deleteLocalObservation` deletes only the Realm object.** Its
  media is collected on a later launch, once it falls outside the 30-day window.
