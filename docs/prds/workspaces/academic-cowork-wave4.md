# Academic Cowork — Wave 4 Progress

Status: Presentation Studio shipped with a real PDF export. Figure separation
remains planned.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md), [academic-cowork-wave3.md](./academic-cowork-wave3.md).

## Shipped

### Presentation Studio (`/presentation`)

- Deck metadata: title and audience.
- Slide list with add, remove, move up/down, and selection.
- Slide editor: layout (`title`, `content`, `section`), title, bullets (one per
  line), and speaker notes.
- Live 16:9 slide preview.
- Present mode: fullscreen overlay, keyboard navigation (`←`, `→`, `Space`,
  `Esc`), slide counter, and previous/next controls.
- Export PDF: builds a Beamer document and compiles it through the Wave 3
  `POST /api/authoring/latex/compile` endpoint, then shows the PDF inline.
- Export is disabled with an honest message when no LaTeX engine is available.
- Deck state persists in `localStorage` (`presentation-deck-v1`).

### Shared UI

- `usePdfBlobUrl` moved to `renderer/hooks/ui/usePdfBlobUrl.ts` and reused by
  both LaTeX and Presentation.
- `ROUTE_STATUS.presentation` is now `partial`, so Presentation appears in the
  sidebar.

### i18n

- `studio.presentation.*` added to all 14 locales.

## Verification

- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` — 12 tests passed (navigation, focus mode, workspace
  activities, presentation deck).
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.

## Honest limitations

- Export is Beamer PDF only; PPTX export is not implemented.
- The default Beamer theme is used; the bundled Academic theme is not copied
  into the compile scratch dir yet.
- One deck is stored per app profile in `localStorage`; project binding and
  multi-deck management are not implemented.
- Figure still shares `/visualization`. The separate `/figure` route and shared
  studio store remain planned.
