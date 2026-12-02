# Academic Cowork — Wave 8 Progress

Status: Writing and Review are real workspaces, not entry pages.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md), [academic-cowork-wave3.md](./academic-cowork-wave3.md), [academic-cowork-wave4.md](./academic-cowork-wave4.md), [academic-cowork-wave5.md](./academic-cowork-wave5.md), [academic-cowork-wave6.md](./academic-cowork-wave6.md), [academic-cowork-wave7.md](./academic-cowork-wave7.md).

## Shipped

### Writing (`/writing`)

- Document list per project with create, delete, and selection.
- Markdown editor (CodeMirror) with:
  - live Markdown preview (GFM + math via KaTeX),
  - heading outline,
  - word count,
  - Markdown download,
  - `Copy LaTeX` (simple Markdown-to-LaTeX article export).
- References tab backed by the Zotero library: search, list, and insert a
  citation (`[@key]`) into the current document.
- Documents persist per project at `writing-documents-v1:<project|global>`.

### Review (`/review`)

- Source selector: any Writing document or pasted text.
- Findings with severity (`info`/`warning`/`error`), location, evidence,
  suggestion, and status (`open`/`resolved`).
- Add, edit, and delete findings; a source preview sits alongside.
- `Discuss with Risa` opens a real `reviewer-response` conversation with the
  document and findings prefilled.
- Findings persist per project at `review-findings-v1:<project|global>`.

### Integration

- Router now renders the new Writing and Review workspaces; the old entry-page
  wrappers were removed.
- New `authoring` i18n module in all 14 locales.

## Verification

- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` — 17 tests passed (including writing document helpers).
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.

## Honest limitations

- Documents and findings use `localStorage`, not a project/server store.
- `Copy LaTeX` is a simple heading/paragraph conversion, not a full Markdown
  converter (no tables, images, footnotes, or citations formatting).
- Findings are user-authored; there is no automatic AI finding detection.
  `Discuss with Risa` opens a conversation for that.
- Review locations are free text, not anchored to document ranges.
- References remain read-only Zotero data; attaching or editing references in
  the app is not implemented.
