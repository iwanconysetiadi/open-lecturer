# Academic Cowork — Wave 0 Audit and Contracts

Status: Wave 0 complete (audit + contracts + git baseline).
Updated: 2026-12-03.
Parent plan: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md).

## Baseline

| Repo                    | Branch               | Commit    | Notes                                                                                               |
| ----------------------- | -------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `Open-Lecturer` (root)  | `main`               | `f3a1dcf` | Baseline commit. `core/` is ignored here.                                                           |
| `core/` (own backend) | `open-lecturer-core` | `ce3ee8e` | Working tree committed here. This is the backend in use. |

`core/` is a separate git repository. The root repo does not track it as a
submodule, so root worktrees do not contain `core/`. Frontend work (Waves 0–2)
does not need it; backend work is committed directly in `core/`.

## Capability matrix

Status meanings:

- `ready` — route exists and the core flow works.
- `partial` — route exists or the flow exists, but work remains.
- `planned` — in scope, not built yet; hidden from navigation.
- `unavailable` — out of scope or no engine; hidden from navigation.

| Page                | Route                        | Current capability                                                                          | Status    |
| ------------------- | ---------------------------- | ------------------------------------------------------------------------------------------- | --------- |
| Home                | `/home`                      | Composer exists at `/guid`; recent/continue work not built                                  | `planned` |
| Projects            | `/projects`, `/projects/:id` | Sidebar read model + project detail API exist; pages not built                              | `planned` |
| Research            | `/research`                  | Assistant/skill flows exist; no page                                                        | `planned` |
| Teaching            | `/teaching`                  | Assistant/skill flows exist; no page                                                        | `planned` |
| Writing             | `/writing`                   | `academic-paper` assistant; no document editor/model                                        | `planned` |
| Review              | `/review`                    | `reviewer-response` assistant; no findings model                                            | `planned` |
| Scientific Data     | `/visualization`             | Data, Explore, Statistics, Fit, Signal, Figure, Notebook, Report, undo, lineage, provenance | `ready`   |
| Figure              | `/figure` (tab today)        | Figure engine + renderer exist; route and shared store pending                              | `partial` |
| LaTeX               | `/latex`                     | **No TeX engine**; editor/preview primitives exist                                          | `planned` |
| Presentation        | `/presentation`              | **No authoring engine**; PPTX preview + `pptx2json` export exist                            | `planned` |
| References          | `/zotero`                    | Zotero status, collections, references, BibTeX (read-only)                                  | `partial` |
| Assistants & Skills | `/assistants`                | Skill listing, file read/write, materialize for agent                                       | `ready`   |
| Teams               | `/team/:id`                  | Create/get/list, agents, session, run-state, mailbox, activity                              | `ready`   |
| Automation          | `/scheduled`                 | Cron jobs CRUD, run-now, skill attach                                                       | `ready`   |
| Settings            | `/settings/*`                | Complete                                                                                    | `ready`   |

> Capability status above describes what the backend supports. Navigation
> visibility follows `ROUTE_STATUS`: Figure and Teams are `planned` there until
> their dedicated routes/pages exist, so the sidebar never shows a dead link.

### Backend capabilities already present

- Projects: `GET /api/projects/:id`, attach/remove folder, `resolve-ref`.
- Sidebar: `GET /api/sidebar` with project groups, archive, pin, remove.
- Scientific studio: `studio.render-figure`, `studio.save-analysis`, `studio.search-kaggle`, CSV/JSON import, local/remote compute.
- Zotero: `/api/zotero/status`, `/collections`, `/references`, `/references/:key/bibtex`.
- Skills: `/api/skills`, skill file read/write, materialize for agent.
- Teams: `/api/teams/*` including run-state, mailbox, activity.
- Cron: `/api/cron/jobs/*` including run-now and skill attach.
- Office: PPTX/DOCX/XLSX preview via officecli; `pptx2json` (`toPPTX`), `docx`.

### Engine audit: LaTeX and Presentation

Verified in this repo:

- No TeX engine: no `pdflatex`/`xelatex`/`lualatex`/`latexmk`/`tectonic` in `core/`.
- PDF preview exists (`Preview/components/viewers/PDFViewer.tsx`).
- CodeMirror + `tex()` language mode available (`@uiw/codemirror-extensions-langs`).
- KaTeX + `remark-math` available.
- Open Lecturer slides template (16:9 Beamer canvas, XeLaTeX) at `core/crates/open-lecturer-app/assets/builtin-skills/beamer-presentation/assets/templates/open-lecturer-slides/`.
- Presentation export can start without TeX via `pptx2json.toPPTX`; Beamer PDF needs the LaTeX engine.

Engine plan:

1. Add an `open-lecturer-authoring` domain crate (`routes.rs` / `service.rs` / `state.rs`, types in `open-lecturer-api-types`).
2. Detect engines: `xelatex`, `lualatex`, `pdflatex`, `latexmk`, `tectonic`.
3. Prefer `xelatex`/`latexmk` for the vendored Beamer theme.
4. If no engine is installed, report that state honestly and offer install guidance; never expose a fake compile button.
5. Optional follow-up: bundle `tectonic` with a one-click install, mirroring `officecli_runtime.rs`.

## Shared contracts

New files:

| File                                               | Purpose                                             |
| -------------------------------------------------- | --------------------------------------------------- |
| `renderer/config/capabilities.ts`                  | `CapabilityStatus` + `isNavigable` policy.          |
| `renderer/config/routes.ts`                        | Canonical `ROUTE_PATHS` + `ROUTE_STATUS`.           |
| `renderer/config/navigation.ts`                    | Sidebar groups, items, visibility helpers.          |
| `renderer/config/index.ts`                         | Barrel export.                                      |
| `renderer/components/workspace/WorkspaceShell.tsx` | Header + artifact area + optional contextual panel. |

Rules:

- `ROUTE_STATUS` is the single source of truth for reachability.
- Navigation renders only `ready` and `partial` items; empty groups are dropped.
- Settings is rendered in the sidebar footer, not in a collapsible group.
- `WorkspaceShell` owns no copy; pages pass translated strings in.
- Existing routes stay in `Router.tsx` until Wave 1 migrates the router onto
  `ROUTE_PATHS`.

## i18n

Added `common.navigation.*` to all 14 locales:

- `common.navigation.groups.{main,workspaces,studios,resources,collaboration}`
- `common.navigation.{home,projects,research,teaching,writing,review,figure,latex,presentation,assistantsSkills,automation}`

Reused existing keys:

- Scientific Data: `common.visualization.title`
- References: `zotero.library`
- Teams: `team.sider.title`
- Settings: `common.settings`

`bun run i18n:types` regenerated the key union; `node scripts/check-i18n.js`
passes with pre-existing warnings only.

## File ownership / hotspots

Single owner during parallel work:

- `components/layout/Router.tsx`
- `components/layout/Sider/index.tsx` and `SiderNav/*`
- `components/layout/Layout.tsx`
- `common/config/i18n-config.json`, `i18n-keys.d.ts`
- `uno.config.ts`, `package.json`, `bun.lock`
- Locale JSON: one owner per module to avoid overlap.

## Workstreams

```text
Wave 0  Audit + contracts + git baseline          done
Wave 1  Shell / navigation / routes / layout      next
Wave 2  Home+Projects | Research+Teaching |
        Writing+Review | Resources                parallel
Wave 3  Authoring foundation (shared)             serial
Wave 4  Scientific+Figure | LaTeX | Presentation  parallel
Wave 5  Integration + full build + visual QA      serial
```

Maximum 4 active workers; build and preview remain single-owner.

## Verification (Wave 0)

- `bunx tsc --noEmit` — passed.
- `bunx vitest run tests/unit/renderer/config/navigation.test.ts` — 5 tests passed.
- `bun run i18n:types` — generated.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).

## Known limitations

- `core/` is not tracked by the root repo; root worktrees do not include it.
- LaTeX and Presentation remain `planned` and hidden until their engines and
  studios ship; this is intentional, not a missing feature.
- Figure still shares `/visualization`; the separate `/figure` route and shared
  studio store land in Wave 4.
- Writing and Review entry pages will point to real assistant flows; a document
  editor and findings model are separate, larger work items.
