# Academic Cowork — Wave 7 Progress

Status: Presentation Studio gained a Beamer source editor (one-way).
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md), [academic-cowork-wave3.md](./academic-cowork-wave3.md), [academic-cowork-wave4.md](./academic-cowork-wave4.md), [academic-cowork-wave5.md](./academic-cowork-wave5.md), [academic-cowork-wave6.md](./academic-cowork-wave6.md).

## Shipped

### Slides / Beamer source toggle

- Presentation Studio now has two modes: `Slides` (structured editor) and
  `Beamer source` (advanced editing).
- The Beamer pane is a `.tex` CodeMirror editor with:
  - engine selector and compile action,
  - PDF preview from the compiled output,
  - diagnostics with error/warning tags,
  - `Regenerate from slides` to discard edits and rebuild from the deck.
- When the source is edited it is marked `Detached from slides`; the structured
  slide model remains the source of truth and is never rewritten by source
  edits.
- `Export PDF` uses the edited source when present, otherwise the generated
  source.

### Persistence

- Beamer source is stored per project at
  `presentation-beamer-v1:<project|global>`.
- Switching projects saves the current source and loads the target project's
  source.
- `Regenerate from slides` clears the detached source and persists the reset.

### i18n

- Added `studio.presentation.{tabSlides,tabBeamer,regenerate,detached}` to all
  14 locales.

## Verification

- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` — 14 tests passed.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.

## Honest limitations

- One-way only: source edits do not update the structured slides, and later
  slide edits do not update a detached source. `Regenerate from slides` is the
  reset path.
- Compilation still requires a local TeX engine and the rebuilt `core` binary
  with the Wave 3 authoring endpoints.
- Two-way parsing of Beamer back into the slide model is intentionally not
  implemented; LaTeX is lossy to parse and would drop layout/macros/comments.
