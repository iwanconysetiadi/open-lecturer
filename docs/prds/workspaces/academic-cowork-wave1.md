# Academic Cowork — Wave 1 Progress

Status: Wave 1a and 1b complete.
Updated: 2026-12-03.
Parent: [academic-cowork-ui-plan.md](./academic-cowork-ui-plan.md), [academic-cowork-wave0.md](./academic-cowork-wave0.md).

## Shipped

### 1a — Sidebar and route registry

- `Sider` now renders grouped navigation from `renderer/config/navigation.ts`.
- Groups collapse independently; the collapsed state persists in
  `localStorage` (`sider-nav-collapsed-groups`).
- Only `ready`/`partial` routes render; planned routes stay hidden, so there are
  no dead destinations.
- The four flat entries (`SiderAssistantEntry`, `SiderZoteroEntry`,
  `SiderVisualizationEntry`, `SiderScheduledEntry`) were replaced by one
  generic `SiderNavItem`; the old files were removed.
- Active indication is derived from `ROUTE_PATHS` + the current pathname.
- `Router` uses `ROUTE_PATHS` for the references, scientific data, team detail,
  assistants, automation, and base settings routes.

### 1b — Conversation focus layouts

- Added a `Focus chat` / `Focus document` preset control in the conversation
  header (desktop, when the preview is open and the container is at least
  900px).
- Focus chat = 60% chat; Focus document = 35% chat (65% document).
- The preset writes the existing `chat-preview-split-ratio`, so the choice is
  already persisted and a manual drag stays consistent with the active preset.
- The split remains fully resizable; the toggle only applies presets.
- New i18n keys `conversation.focusMode.{label,chat,document}` in all 14
  locales.

## Verification

- `bunx tsc --noEmit` — passed.
- `bunx oxlint` on changed files — 0 warnings, 0 errors.
- `bunx vitest run tests/unit/renderer/config/navigation.test.ts tests/unit/renderer/conversation/focusMode.test.ts` — 8 tests passed.
- `node scripts/check-i18n.js` — passed (pre-existing warnings only).
- `bun run i18n:types` — regenerated.

## Deferred (not regressions)

- Teams landing page (`/team`): no route exists yet, so `ROUTE_STATUS.teams`
  stays `planned` and the item is hidden.
- Separate Figure route (`/figure`): the Figure work still lives inside
  `/visualization`; `ROUTE_STATUS.figure` stays `planned` until Wave 4.
- Focus Document's "compact sidebar": collapsing the global sidebar from the
  conversation header is deferred; it needs a layout-level contract to avoid
  fighting the user's own sidebar preference.
- Home, Projects, Research, Teaching, Writing, Review remain Wave 2.

## Commits

- `feat(sider): render grouped navigation from the registry`
- `feat(conversation): add focus chat/document presets`
