# Media Filesystem Lifecycle

Where photos and sounds live on disk, what puts them there, and what deletes them. The
directories are in `src/appConstants/paths.ts`.

## Staging and upload directories

- **Staging**: `rotatedOriginalPhotos` (camera), `galleryPhotos` (photo library and
  multi-photo share), `computerVisionSuggestions`, `rollbackPhotos`. Emptied wholesale on
  every launch.
- **Upload**: `photoUploads` and `soundUploads`, the only directories Realm points at.

Camera and gallery files are moved into staging, so the camera's temp file and the picker's
copy are gone. `Photo.resizeImageForUpload` then writes a second, resized copy into
`photoUploads`; both exist until the next launch. Sounds move straight from the recorder's
cache into `soundUploads`.

iOS share-extension photos arrive in the App Group container, outside Documents. A single
shared photo is resized straight into `photoUploads`; several are first copied into
`galleryPhotos` and follow the gallery path. Either way the App Group source is then deleted.

## What deletes media, and when

- Removing a photo or sound in ObsEdit unlinks its file at once. Only ObsEdit opened from
  Match (`useNavigateToObsEdit`) backs photos up to `rollbackPhotos`, so only there does
  discarding restore them.
- Everything else waits for the next launch: `useDeferredStartup` runs
  `sharedHelpers/clearCaches.ts` in idle callbacks after first render. In the upload
  directories, `removeSyncedFilesFromDirectory` keeps files of any observation with an
  unsynced photo or sound, plus every file modified in the last 30 days (in case its
  observation is not in Realm yet). Synced media therefore stays on disk for a month.
- `Observation.deleteLocalObservation` deletes only the Realm object; its files go at a
  later launch, once they are past the 30-day window.
- `signOut` empties the upload and staging directories at once, except `rollbackPhotos`.
