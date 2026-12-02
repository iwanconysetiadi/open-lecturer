# Academic Cowork — Wave 6 Progress

Status: Teams landing, PPTX export, and project-bound local persistence shipped.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md), [academic-cowork-wave3.md](./academic-cowork-wave3.md), [academic-cowork-wave4.md](./academic-cowork-wave4.md), [academic-cowork-wave5.md](./academic-cowork-wave5.md).

## Shipped

### Teams landing (`/team`)

- `pages/team/index.tsx` now renders a landing list when there is no `:id`.
- The landing page lists real teams with member counts, opens a team, and uses
  the existing `TeamCreateModal` to create one.
- `/team/:id` keeps the existing `TeamPage` behavior.
- `ROUTE_STATUS.teams` is `partial`, so Collaboration > Teams is reachable.

### PPTX export

- Added `pptxgenjs` (with `bun.lock` updated).
- `pages/presentation/pptx.ts` builds a 16:9 `.pptx` from the deck: title slide,
  section slides, content bullets, and speaker notes.
- Presentation now has both `Export PPTX` (no engine required) and `Export PDF`
  (Beamer via the authoring engine).
- `studio.presentation.exportPptx` added to all 14 locales.

### Project-bound persistence

- Shared project key `studio-project-id`.
- Scientific Data and Figure persist to `studio-state-v1:<project|global>`.
- Presentation persists to `presentation-deck-v2:<project|global>` and migrates
  the previous `presentation-deck-v1` deck into the global slot.
- Figure and Presentation expose a project selector; choosing a project saves
  the current draft and loads that project's saved state.
- Scientific Data writes to the same project slot, so the dataset + figure
  definition survive a reload for the selected project.

## Verification

- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 errors (one pre-existing warning in the
  visualization import loop).
- `bunx vitest run` — 14 tests passed.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.

## Honest limitations

- Persistence is `localStorage`, not a server-side project store. Large datasets
  can exceed the quota; the session keeps working but the reload may not.
- PPTX uses a generated text layout, not the Beamer Academic theme.
- Teams landing lists and creates teams but does not add new team-management
  features beyond the existing team page.
