# Academic Cowork — Wave 5 Progress

Status: Figure Studio is a separate route sharing the Scientific Data state.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md), [academic-cowork-wave3.md](./academic-cowork-wave3.md), [academic-cowork-wave4.md](./academic-cowork-wave4.md).

## Shipped

### Shared studio store

- New `pages/visualization/studioStore.ts` built on `useSyncExternalStore`.
- Holds the dataset, source dataset, figure spec, axis mapping, plot settings,
  and transformation history.
- Scientific Data initializes its local state from the store and mirrors changes
  back through an effect, so the store is the cross-route source of truth.

### Figure Studio (`/figure`)

- New route rendering the existing `ScientificFigure` document.
- Reads the shared dataset and figure spec; edits write back to the store.
- Header shows the active dataset name.
- Assistant action opens a real `scientific-plotting` conversation with the
  current figure context prefilled.
- `ROUTE_STATUS.figure` is now `partial`, so Figure appears in the sidebar.

### Behavior

- Importing data or changing the figure in Scientific Data survives a switch to
  Figure and back; no reimport or rebuild is required within the session.
- Undo history remains local to Scientific Data.

## Verification

- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` — 13 tests passed (navigation, focus mode, workspace
  activities, presentation deck, studio store).
- Renderer production build — `✓ built`.

## Honest limitations

- The store is in-memory; a full app reload returns to the sample dataset.
- `/visualization` still contains the Figure tab alongside the new route.
- Dataset import and undo history are not persisted to a project store yet.
- Teams still has no landing page, and Presentation export is Beamer PDF only.
