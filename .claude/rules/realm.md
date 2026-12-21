---
paths:
  - "**/src/realmModels/**"
---

# Realm schema — rationale in `agent-docs/architecture/realm-and-zustand.md`

- Any schema change bumps `schemaVersion` in `src/realmModels/index.ts`; forgetting it crashes
  on launch for every user who already has data. Add a version-gated branch to `migration`
  only when existing data must be transformed — additive changes need none.
