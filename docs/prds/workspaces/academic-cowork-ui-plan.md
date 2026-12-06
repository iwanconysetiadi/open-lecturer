# Open Lecturer: Academic Workspace and AI Cowork

Status: agreed concept recorded; implementation phases not started.
Updated: 2026-12-03.

## Agreed direction

Open Lecturer connects academic projects, AI conversations, and artifact editors.
Home emphasizes starting and continuing conversations. Workspaces and studios
emphasize the document, dataset, figure, or presentation being produced, with
contextual assistant conversations available alongside it.

This document records product intent. It does not assert that all proposed pages,
editing capabilities, integrations, or team execution features already exist.
Each phase begins by mapping the design to actual application capabilities.
Missing execution capabilities must be identified explicitly rather than represented
by nonfunctional controls or fabricated statuses.

## Sidebar

```text
Open Lecturer

MAIN
  Home
  Projects

WORKSPACES
  Research
  Teaching
  Writing
  Analysis

STUDIOS
  Scientific Data
  LaTeX
  Presentation

RESOURCES
  References
  Assistants & Skills

COLLABORATION
  Teams
  Automation

Settings
```

Groups can collapse; the sidebar can collapse to icons with tooltips. Remember
navigation and panel preferences. Keep Settings at the bottom. Show the active
project in the workspace header. Use semantic colors and compact navigation text.

## Conversations and continuity

- Preserve the existing conversation experience and its history.
- Project conversations live under Projects > selected project > Conversations.
- Home provides New conversation, recent conversations, and Continue work.
- Conversations without a project remain accessible from Home; starting a chat
  must not require creating a project. Offer linking to a project without resetting
  or duplicating the conversation.
- Opening a conversation from Home, Projects, or a workspace refers to the same
  conversation and its artifacts.
- Workspace assistant panels retain the appropriate conversation context. Do not
  silently start an unrelated conversation on each navigation.
- Preserve draft input, open files, document position, and working state when
  switching layouts or pages, within the same authorized project/account scope.

### Conversation layout

Header: assistant identity on the left, conversation title in the center, actual
model name on the right. Avoid a large enclosing rounded identity card.

Provide two resizable layouts, remembering the user's preference:

- Focus Chat: approximately 60% conversation and 40% optional preview.
- Focus Document: approximately 65% document and 35% conversation; compact sidebar.

These proportions are starting points, not fixed constraints. On narrow windows,
show panels alternately. File explorer is independently collapsible. Distinguish
files with identical basenames through path context.

## Page map

| Page                | Main experience                                                                     | AI cowork                                                       |
| ------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Home                | Request composer, work awaiting review, recent work and projects                    | Start or resume an assistant conversation                       |
| Projects            | Project list; Overview, Conversations, Files, Data, Figures, Documents              | Shared project context and links to real work/results           |
| Research            | Planning, reading, literature synthesis, evidence, methods, manuscript entry points | Sources, discussion, and results alongside relevant specialists |
| Teaching            | Courses; plans, materials, assessments, laboratory                                  | Assistance within a course or teaching task                     |
| Writing             | Shared room with a runnable brief, activity map, and manuscript editor access       | Nora-led writing team, live tasks, and activity monitoring      |
| Analysis            | Shared room for data inspection, statistics, modeling, and interpretation           | Nora-led analysis team, live tasks, and activity monitoring     |
| Scientific Data     | Data, Explore, Statistics, Fit, Signal, Figure, Notebook, Report                    | Dataset-aware assistance from relevant specialists              |
| LaTeX               | Author documents from outline through complete LaTeX source and PDF                 | Writing and revision with Tera, plus compilation assistance     |
| Presentation        | Author narrative, slide content, notes, visuals, and layouts                        | Develop and revise presentations with Lina                      |
| References          | Collections, search, metadata, attachments, project links                           | Reference assistance from Cita                                  |
| Assistants & Skills | Roles, active skills, model/provider, integrations, start conversation              | Understand and configure available assistant capabilities       |
| Teams               | Goals, members, tasks, conversations, outputs                                       | Visible coordination supported by actual execution capabilities |
| Automation          | Schedules, inputs, destinations, run history, manual trial                          | Traceable recurring work and reviewable results                 |
| Settings            | Appearance, providers, integrations, compute, storage, permissions, updates         | Configuration                                                   |

### LaTeX and Presentation are authoring environments

LaTeX Studio supports writing articles, books, theses, modules, and reports:
outline, chapters, prose, equations, tables, figures, references, source editing,
PDF preview, compilation diagnostics, and export.

Presentation Studio supports developing a presentation from its purpose and
audience through outline, slide narrative, content, speaker notes, visuals,
layout, presentation, and export.

Users can start directly in either studio. Writing is not a mandatory preceding
step. LaTeX is not limited to compilation, and Presentation is not limited to
layout or export.

### Studio context

Scientific Data includes figure editing with shared dataset references and analysis/figure
definitions where supported. Switching views must not require reimporting the
same data or rerunning an analysis merely to restore context.

Show compute providers and external data sources according to actual support.
Keep explicit user actions for external transfers and preserve provenance.

## Shared interaction rules

- Show the active assistant, meaningful progress, available output, and the next
  user decision.
- Use actual states: working, awaiting input, ready for review, completed, needs
  attention. Never fabricate live activity.
- Generate progress labels from available task/action/artifact metadata; never
  display raw translation keys or "the current task".
- Keep thought summaries visible and collapsed by default, expandable on click.
- Keep completed progress compact, completed indicators green, and failures clear.
- Attach compact, visually distinct Preview and Review actions to their artifact.
- Keep Activity for execution details and Review for findings/changes. Clarify
  the existing Work tab's purpose during the capability audit.
- Use assistant colors as restrained identity accents with accessible contrast.
- Preserve project and account boundaries, history, credentials, and permissions.

## Implementation phases

All phases below are pending. Recording this plan does not start implementation.
After each phase, produce a working preview and summarize what was implemented,
verified, and remains unavailable. Obtain design feedback before the next phase.

### Phase 1: Navigation and application shell

- Audit current routes, navigation, conversation views, and available capabilities.
- Implement agreed sidebar grouping, collapsed states, active indication, and
  consistent workspace/project headers.
- Preserve working routes and access to existing conversations.
- Refine conversation header and resizable Chat/Document focus layouts.
- Do not create dead navigation destinations for unavailable functionality;
  document capability gaps and resolve their scope before exposing them.

Acceptance: existing work remains reachable; navigation and panel controls work;
conversation state survives layout changes; narrow-window layouts are usable.

### Phase 2: Home, Projects, and conversation discovery

- Build Home request entry, recent conversations, Continue work, and review entry
  points using actual available state.
- Build/refine project list and project detail navigation.
- Make project Conversations and conversations without a project discoverable.
- Preserve conversation identity across entry points and project navigation.

Acceptance: users can start a standalone chat, resume existing chats, open project
work, and return without losing input or history.

### Phase 3: Research, Teaching, Writing, and Analysis

- Add/refine workspace entry pages and existing workflows.
- Connect actions to real assistants, project context, sources, and artifacts.
- Use the shared room, runnable brief, activity map, and live team monitor for all four workspaces.
- Keep the Writing editor and saved findings available as contextual tools inside their respective workspaces.
- Place assessments and laboratory work inside Teaching.

Acceptance: each exposed action leads to a working flow; artifact context and
review locations are clear; unsupported capabilities are recorded honestly.

### Phase 4: Studios and contextual AI authoring

- Refine Scientific Data and its Figure tab consistently while preserving existing
  scientific calculations, controls, and provenance.
- Develop/refine LaTeX as an authoring environment with contextual assistant,
  source, PDF, and diagnostics.
- Develop/refine Presentation as an authoring environment for narrative, slides,
  notes, visuals, and assistant discussion.
- Integrate collapsible conversation/Inspector/preview panels and persistent
  project/artifact context.
- Inventory missing authoring engines before implementation; separate new engine
  requirements from visual changes and agree on any additional scope.

Acceptance: direct authoring entry is available where implemented; switching
panels preserves work; existing exports and scientific results remain correct.

### Phase 5: Resources, Collaboration, and Settings

- Align References, Assistants & Skills, Teams, Automation, and Settings with the
  shared navigation and interaction model.
- Display actual active skills, integration state, task status, and run history.
- Connect outputs and review entry points back to project work.

Acceptance: configuration and existing collaboration flows remain functional;
status is accurate and outputs are traceable to their project/conversation.

## Verification and delivery for every implementation phase

1. Format and lint changed code, check TypeScript, and run relevant focused tests.
2. Generate i18n types and validate translations for renderer changes.
3. Build current source with Bun; verify the built artifacts include the changes.
4. Open the current preview and inspect relevant flows at normal/narrow widths,
   including panel switching and supported themes.
5. Check existing conversation access and working-state continuity.
6. Report actual verification results and known limitations for user review.

Do not produce an installer unless requested. Do not reset databases, switch user
profiles, or delete history to demonstrate UI changes. Do not terminate active
user work simply to refresh a preview. Preserve existing backend execution,
permissions, and scientific behavior unless a specific capability change is
separately authorized.

## Templates and team paper writing

- Settings → Templates registers existing template folders, their main/style
  files, and one default per output category: book, paper, slides, report, or
  others.
  Registrations are stored in the current user's backend client preferences;
  removing a registration leaves the source files intact. Academic Beamer reuses
  the bundled skill assets. Book and paper templates come from registered folders
  or an existing project rather than invented starter templates.
- Team leaders receive the current template registry on ordinary wake turns.
  Explicit user/project requirements take priority over a category default.
  Leaders inspect real template files and preserve styles, assets, and licenses
  within existing file permissions. Changes apply to subsequent turns.
- Paper-writing requests use a native workflow inspired by
  [Paper Orchestra](https://github.com/google-research/paper-orchestra): inventory,
  outline, literature and relevant visuals, sections, bounded review/revision,
  and delivery. Narrow edits keep their original scope. The team retains its
  configured leader, assistants, models, task board, mailbox, and artifact tools.
- The Teams header provides a detailed brief configurator for materials, output
  guidelines, optional plotting, and one to three review rounds. It appends to
  the normal leader composer; normal sending and runtime permissions apply.
- These are coordination instructions executed by existing agents, rather than
  an independent deterministic pipeline engine. Stage completion must be grounded
  in real task and artifact outcomes. Model execution, available search/export
  tools, source evidence, and human review determine the final manuscript quality.
