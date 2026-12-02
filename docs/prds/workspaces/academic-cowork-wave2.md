# Academic Cowork — Wave 2 Progress

Status: Home, Projects, and the four workspace entry pages are implemented.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md), [academic-cowork-wave1.md](./academic-cowork-wave1.md).

## Shipped

### Home (`/home`)

- Request composer: text is carried to `/guid` as `prefillPrompt`; an empty
  submit opens a fresh conversation.
- Continue work: the three most recent conversations.
- Recent conversations: first page of `GET /api/conversations`, newest first.
- Projects summary with a link to `/projects`.
- `/` and unknown routes now land on `/home`; login redirects there too.

### Projects (`/projects`, `/projects/:id`)

- List built from real sidebar project groups (`GET /api/sidebar`), showing the
  project name, workspace path, and conversation count.
- Detail built from `GET /api/projects/:id` plus the same sidebar group:
  - Overview: folder and conversation counts, new conversation in the project
    workspace, and a link to Scientific Data Studio.
  - Conversations: every project conversation with an open action.
  - Files: project roots with a runtime-status badge (available/missing/error).
  - Documents: honest empty state; there is no document store yet.
- Missing project shows a not-found state instead of a blank page.

### Research, Teaching, Writing, Review

- One shared entry surface (`WorkspaceEntryPage`) used by the four routes.
- Activity cards reuse the already-translated `settings.skillsHub.activityMap`
  labels/examples, so there is no duplicated copy.
- Each card opens a real assistant conversation via `/guid` with
  `selectedAssistantId` and a prefill prompt.
- Optional project selector adds the project workspace to the composer.
- Assistants are checked against the builtin catalog; unavailable ones are
  disabled with an honest label instead of silently falling back.

### Plumbing

- New hooks: `useSidebarProjects`, `useRecentConversations`.
- New i18n module `workspace` in all 14 locales; module registered in
  `i18n-config.json` and each locale `index.ts`.
- `ROUTE_STATUS` now exposes `home`, `projects`, `projectDetail`, `research`,
  `teaching`, `writing`, `review`; Figure and Teams stay `planned`.

## Honest limitations

- Project Data/Figures are links to Scientific Data Studio, not separate tabs.
  The artifact tabs land in Wave 4 with the studio split.
- Project Documents is an empty state until an authoring store exists.
- Activity cards depend on the builtin assistant catalog; custom assistants are
  not offered by these presets.
- Home lists the first 12 conversations; it is not paged.

## Verification

- `bunx tsc --noEmit` — passed.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run` on navigation, focus mode, and workspace activities — 9 tests passed.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- Renderer production build — `✓ built`.
