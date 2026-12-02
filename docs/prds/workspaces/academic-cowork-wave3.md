# Academic Cowork — Wave 3 Progress

Status: Authoring Foundation shipped; LaTeX Studio has a real compile flow.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md), [academic-cowork-wave2.md](./academic-cowork-wave2.md).

## Shipped

### Backend: `open-lecturer-authoring`

- New domain crate following the core layout (`lib.rs`, `routes.rs`, `service.rs`, `state.rs`).
- API types in `open-lecturer-api-types/src/authoring.rs`.
- `GET /api/authoring/engines` discovers `xelatex`, `lualatex`, `tectonic`,
  `latexmk`, and `pdflatex`, with their version lines and a preferred engine.
- `POST /api/authoring/latex/compile` compiles source in a per-user scratch
  directory and returns a base64 PDF, structured diagnostics, and a bounded log.
- Registered behind the existing auth middleware in `open-lecturer-app`.

Safety properties:

- Engine ids are whitelisted; arbitrary commands are rejected.
- Source is capped at 2 MB, compile time at 120 seconds, log tail at 8 KB,
  and diagnostics at 50 entries.
- Scratch dirs live under `{work_dir}/authoring/{user_id}` and are removed with
  the `TempDir`, including on error.
- Engines are spawned through `open_lecturer_runtime::Builder`, not raw
  `tokio::process::Command`.

### Renderer: LaTeX Studio

- `ipcBridge.authoring` exposes engine discovery and compilation.
- `/latex` renders:
  - a CodeMirror TeX editor (`langs.tex()`),
  - an engine selector populated with available engines,
  - a compile action with loading state,
  - a PDF preview from a blob URL,
  - a diagnostics panel with error/warning tags.
- When no engine is installed, the page says so explicitly, disables compile,
  and offers a refresh; it does not show a fake success state.
- `ROUTE_STATUS.latex` is now `partial`, so LaTeX appears in the sidebar.

### i18n

- New `studio` module in all 14 locales with the LaTeX page copy.
- Module registered in `i18n-config.json` and each locale `index.ts`.

## Verification

- `cargo test -p open-lecturer-authoring` — 5 tests passed.
- `cargo clippy -p open-lecturer-authoring -- -D warnings` — clean.
- `cargo check -p open-lecturer-app` — clean (route + state wiring).
- `cargo fmt -p open-lecturer-authoring -- --check` — clean.
- `bunx tsc --noEmit` — clean.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` on navigation, focus mode, workspace activities — 9 tests passed.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.

## Honest limitations

- No TeX engine is bundled. Without a system installation the editor still
  works, but compilation stays disabled with an explicit message.
- The source is in-memory for the visit; project/document persistence is Wave 4.
- Presentation Studio and PPTX/Beamer export are not implemented yet.
- The PDF preview is an iframe over a blob URL, not the full preview-panel
  integration.
