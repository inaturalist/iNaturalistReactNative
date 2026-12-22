---
paths:
  - "**/src/realmModels/**"
---

# Realm schema

- Any schema change bumps `schemaVersion` in `src/realmModels/index.ts`; forgetting it crashes
  on launch for every user who already has data. Add a version-gated branch to `migration`
  only when existing data must be transformed — additive changes need none.
- A fresh install never runs `migration`, so it proves nothing about a schema change. Verify
  by upgrading an install that already has data from the previous version.
- Store a media file as its path under `photoUploads/` or `soundUploads/`, and read it back
  through `Photo.getLocalPhotoUri` / `Sound.getLocalSoundUri`. The app container's absolute
  path changes on app update, and every other media directory is emptied on launch, so any
  other stored path stops resolving. Lifecycle: `agent-docs/architecture/media-filesystem-lifecycle.md`.
