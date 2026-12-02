# Open Lecturer — Font & Color Concept

## 1. Brand Direction

Open Lecturer should feel like a premium academic productivity workspace: calm, precise, intelligent, modern, and comfortable for long working sessions.

The visual identity should avoid generic AI aesthetics. No excessive purple gradients, neon glows, glassmorphism, or oversized rounded cards.

Core visual principles:

- Academic, not corporate
- Modern, not futuristic
- Premium, not flashy
- Calm, not sterile
- Technical, but approachable
- High readability for long-form work

---

## 2. Typography System

### Primary UI Font

**Inter**

Use Inter for the main application interface because it is neutral, highly readable, compact, and works well for dense productivity software.

Use for:

- Navigation
- Buttons
- Inputs
- Settings
- Menus
- Labels
- Metadata
- Chat UI
- Tool activity
- File rows
- Dialogs

Recommended weights:

- 400 — Regular
- 500 — Medium
- 600 — Semibold
- 700 — Bold, used sparingly

### Reading / Academic Content Font

**Source Serif 4**

Use Source Serif 4 selectively for long-form academic reading surfaces where a more editorial feel improves readability.

Suitable for:

- Long academic outputs
- Reading mode
- Article preview
- Document preview
- Research notes
- Optional manuscript mode

Do not use serif typography for the whole application shell.

### Monospace Font

**JetBrains Mono**

Use for:

- Code
- Terminal
- Command output
- Paths
- Technical identifiers
- Inline code

Fallback:

`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

---

## 3. Typography Scale

Keep typography restrained. Open Lecturer is a working application, not a marketing website.

| Role             |     Size | Weight | Line Height |
| ---------------- | -------: | -----: | ----------: |
| App / page title | 22–24 px |    600 |        1.25 |
| Section title    | 17–18 px |    600 |        1.35 |
| Subsection       | 15–16 px |    600 |         1.4 |
| Body             | 14–15 px |    400 |        1.55 |
| UI label         | 13–14 px |    500 |        1.35 |
| Metadata         | 12–13 px |    400 |         1.4 |
| Caption          |    12 px |    400 |         1.4 |
| Code             | 13–14 px |    400 |        1.55 |

### Typography Rules

- Avoid huge headings inside the application.
- Use weight and spacing before increasing font size.
- Prefer sentence case over ALL CAPS.
- Use bold only for real hierarchy.
- Keep long-form content width around 680–820 px.
- Maintain comfortable line height for academic reading.

---

# 4. Core Color Philosophy

Open Lecturer should use a **neutral-first palette with academic blue as the primary accent**.

The interface should remain mostly neutral. Blue indicates action, focus, selection, and active states.

Do not make every surface blue.

---

# 5. Primary Brand Colors

## Academic Navy

`#0B1F3A`

Primary dark brand color.

Use for:

- Logo wordmark
- Strong headings
- Important dark accents
- Selected text emphasis

## Lecturer Blue

`#2563EB`

Primary interactive accent.

Use for:

- Primary buttons
- Active navigation
- Links
- Focus rings
- Selected controls
- Key interactive states

## Bright Academic Blue

`#3B82F6`

Secondary accent and hover color.

Use sparingly.

## Cyan Signal

`#22D3EE`

Optional supporting accent inspired by the Open Lecturer robot identity.

Use only for:

- Small status details
- Agent active indicator
- Technical accent
- Logo highlight

Never use Cyan Signal as a dominant UI color.

---

# 6. Light Mode Palette

## Background

Main canvas:

`#F7F8FA`

Primary surface:

`#FFFFFF`

Secondary surface:

`#F1F4F8`

Elevated surface:

`#FFFFFF`

## Text

Primary text:

`#172033`

Secondary text:

`#4B5565`

Muted text:

`#7B8494`

Disabled text:

`#A5ACB8`

## Borders

Default border:

`#E2E6EC`

Strong border:

`#CDD3DC`

Subtle divider:

`#EBEEF2`

## Interactive

Primary:

`#2563EB`

Primary hover:

`#1D4ED8`

Primary active:

`#1E40AF`

Soft selected background:

`#EEF4FF`

Focus ring:

`rgba(37, 99, 235, 0.30)`

---

# 7. Dark Mode Palette

Avoid pure black as the main background.

## Background

Main canvas:

`#11151C`

Primary surface:

`#171C24`

Secondary surface:

`#1D232D`

Elevated surface:

`#222A35`

## Text

Primary text:

`#F3F5F7`

Secondary text:

`#B8C0CC`

Muted text:

`#8892A1`

Disabled text:

`#626B78`

## Borders

Default border:

`#2A333F`

Strong border:

`#374252`

Subtle divider:

`#242C36`

## Interactive

Primary:

`#4C8DFF`

Primary hover:

`#6BA0FF`

Primary active:

`#2F6FE4`

Soft selected background:

`#17294A`

Focus ring:

`rgba(76, 141, 255, 0.35)`

---

# 8. Semantic Colors

Semantic colors should be clear but not saturated excessively.

## Success

Light:

`#16845B`

Dark:

`#39B982`

Soft background:

`#EAF8F1`

## Warning

Light:

`#B7791F`

Dark:

`#E5A840`

Soft background:

`#FFF7E6`

## Error

Light:

`#C43D4B`

Dark:

`#E96B75`

Soft background:

`#FDEEEF`

## Information

Use Lecturer Blue.

`#2563EB`

---

# 9. Agent / Tool Status Colors

Agent status colors should never turn the interface into a monitoring dashboard.

| Status    | Color     |
| --------- | --------- |
| Ready     | `#64748B` |
| Working   | `#2563EB` |
| Reading   | `#0891B2` |
| Searching | `#6366F1` |
| Running   | `#7C3AED` |
| Writing   | `#0F766E` |
| Waiting   | `#B7791F` |
| Completed | `#16845B` |
| Failed    | `#C43D4B` |

Use these primarily as small indicators, icons, or labels — not full-card backgrounds.

---

# 10. Surface Hierarchy

Avoid putting every element inside a card.

Recommended hierarchy:

1. Application canvas
2. Workspace surface
3. Subtle secondary surface
4. Elevated menus/dialogs
5. Focused/selected state

Use spacing and typography before borders.

Cards should be used only when an element genuinely behaves like an independent object.

---

# 11. Border Radius

Open Lecturer should feel modern without becoming overly soft.

Recommended scale:

- `4 px` — compact controls
- `6 px` — buttons, inputs, list selection
- `8 px` — composer, menus, dialogs
- `10 px` — larger panels
- `12 px` maximum for major surfaces

Avoid 16–24 px rounded cards across the entire interface.

---

# 12. Shadows

Keep shadows extremely restrained.

### Light mode

Small elevation:

`0 1px 2px rgba(15, 23, 42, 0.05)`

Dialog elevation:

`0 12px 32px rgba(15, 23, 42, 0.12)`

### Dark mode

Prefer border and surface contrast over shadows.

Use shadows only for floating menus and dialogs.

---

# 13. Composer Design

The main composer should visually anchor the workspace.

Recommended:

- Background: primary surface
- Border: default border
- Radius: 10 px
- Focus border: Lecturer Blue
- Subtle focus ring
- No glow
- No gradient
- Comfortable padding

Placeholder:

**What would you like to work on?**

The composer should feel calm, spacious, and capable.

---

# 14. Sidebar Design

The sidebar should use slightly stronger contrast than the canvas without feeling boxed in.

Light mode:

- Background: `#F3F5F8`
- Active item: `#E7EEFC`
- Active text: `#174EA6`

Dark mode:

- Background: `#151A21`
- Active item: `#1B2A45`
- Active text: `#79A7FF`

Selected state should rely on:

- subtle background
- medium font weight
- optional 2 px accent indicator

Avoid large pill navigation everywhere.

---

# 15. Academic Content Styling

Assistant output should feel closer to a clean academic document than chat bubbles.

Recommended:

- Body text: 15 px
- Line height: 1.6
- Max content width: 760 px
- Heading color: primary text
- Links: Lecturer Blue
- Inline code: subtle neutral background
- Block code: dark neutral surface
- Tables: restrained borders and clear column spacing
- Blockquotes: left border + muted surface

For equations, prioritize whitespace and readability.

---

# 16. Tables

Academic tables should be clean and functional.

Use:

- subtle horizontal separators
- muted header background
- semibold header text
- minimal vertical borders
- comfortable cell padding

Avoid heavy grids unless necessary for data interpretation.

---

# 17. Code & Terminal

Recommended dark code surface:

`#10151C`

Code text:

`#E6EDF3`

Muted code:

`#8B949E`

Accent:

`#79A7FF`

Success:

`#4FC68A`

Warning:

`#E0AA55`

Error:

`#E96B75`

Keep syntax highlighting understated and readable.

---

# 18. Iconography

Prefer a simple outline icon system.

Rules:

- 16 px for compact controls
- 18–20 px for navigation
- consistent stroke weight
- neutral by default
- accent only when active

Avoid multicolor icons inside primary application navigation.

---

# 19. Logo Color Direction

The Open Lecturer identity may use:

- Academic Navy — `#0B1F3A`
- Lecturer Blue — `#2563EB`
- Cyan Signal — `#22D3EE`
- White — `#FFFFFF`

The full robot mascot may use richer blue/cyan details, but the application itself should remain more restrained.

For small app icons, prioritize a simplified mark rather than the full detailed mascot.

---

# 20. Suggested CSS Tokens

```css
:root {
  --ol-bg: #f7f8fa;
  --ol-surface: #ffffff;
  --ol-surface-secondary: #f1f4f8;

  --ol-text-primary: #172033;
  --ol-text-secondary: #4b5565;
  --ol-text-muted: #7b8494;

  --ol-border: #e2e6ec;
  --ol-divider: #ebeef2;

  --ol-brand-navy: #0b1f3a;
  --ol-primary: #2563eb;
  --ol-primary-hover: #1d4ed8;
  --ol-primary-soft: #eef4ff;
  --ol-cyan: #22d3ee;

  --ol-success: #16845b;
  --ol-warning: #b7791f;
  --ol-error: #c43d4b;

  --ol-radius-sm: 4px;
  --ol-radius-md: 6px;
  --ol-radius-lg: 8px;
  --ol-radius-xl: 10px;

  --ol-font-ui: 'Inter', system-ui, sans-serif;
  --ol-font-reading: 'Source Serif 4', Georgia, serif;
  --ol-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}

[data-theme='dark'] {
  --ol-bg: #11151c;
  --ol-surface: #171c24;
  --ol-surface-secondary: #1d232d;

  --ol-text-primary: #f3f5f7;
  --ol-text-secondary: #b8c0cc;
  --ol-text-muted: #8892a1;

  --ol-border: #2a333f;
  --ol-divider: #242c36;

  --ol-primary: #4c8dff;
  --ol-primary-hover: #6ba0ff;
  --ol-primary-soft: #17294a;
}
```

---

# 21. Final Visual Rule

When evaluating any Open Lecturer screen, ask:

> Does this look like a serious academic productivity tool someone could comfortably use for several hours?

If an element feels decorative, trendy, overly futuristic, overly colorful, or unnecessarily large, simplify it.

Open Lecturer should feel quietly capable.

**Academic clarity first. Visual sophistication second. Decoration last.**

---

# 13. Highlight Feature — LaTeX Editor

The **LaTeX Editor** should be treated as one of Open Lecturer's signature academic UI experiences. It must feel like a serious writing and equation workspace, not a generic code editor bolted onto the app.

## Core Experience

Recommended layout:

```text
┌──────────────────────────────────────────────────────────────┐
│ document.tex                         Compile   Export   •••   │
├──────────────────────────────┬───────────────────────────────┤
│ LaTeX source                 │ Live PDF / equation preview   │
│                              │                               │
│ \section{Introduction}       │  Rendered document            │
│                              │                               │
│ E = mc^2                     │        E = mc²                 │
│                              │                               │
└──────────────────────────────┴───────────────────────────────┘
```

Primary modes:

- Source only
- Split view
- Preview only
- Focus writing mode

The split view should be the default for most academic work.

## Editor Font

Use **JetBrains Mono** for LaTeX source.

Recommended editor typography:

- Size: 13.5–14 px
- Weight: 400
- Line height: 1.55–1.65
- Ligatures: optional
- Tab size: 2 spaces

For rendered preview, use **Source Serif 4** or the actual document typeface produced by LaTeX.

## Syntax Color — Light Mode

Keep syntax highlighting restrained and academically readable.

| Token               | Color     |
| ------------------- | --------- |
| Plain text          | `#172033` |
| Commands            | `#2563EB` |
| Environments        | `#1D4ED8` |
| Math commands       | `#7C3AED` |
| Braces / delimiters | `#64748B` |
| Comments            | `#8A94A3` |
| Strings / paths     | `#0F766E` |
| Numbers             | `#B45309` |
| Warnings            | `#D97706` |
| Errors              | `#DC2626` |

Avoid rainbow syntax themes. The editor should feel calm enough for long writing sessions.

## Syntax Color — Dark Mode

| Token               | Color     |
| ------------------- | --------- |
| Plain text          | `#E5EAF0` |
| Commands            | `#60A5FA` |
| Environments        | `#93C5FD` |
| Math commands       | `#C4B5FD` |
| Braces / delimiters | `#94A3B8` |
| Comments            | `#7C8797` |
| Strings / paths     | `#5EEAD4` |
| Numbers             | `#FBBF24` |
| Warnings            | `#F59E0B` |
| Errors              | `#F87171` |

## Editor Surface

Light mode:

- Editor background: `#FBFCFE`
- Active line: `#F2F6FC`
- Selection: `#DCEAFE`
- Gutter: `#F7F9FC`
- Gutter text: `#98A2B3`
- Cursor: `#2563EB`

Dark mode:

- Editor background: `#111827`
- Active line: `#172033`
- Selection: `#1E3A5F`
- Gutter: `#0F172A`
- Gutter text: `#64748B`
- Cursor: `#60A5FA`

## Equation Experience

Mathematics is a first-class academic object.

The UI should support a polished equation workflow:

- inline equation rendering
- display equation rendering
- instant preview while typing
- equation number preview
- label / reference awareness
- syntax error indication
- copy rendered equation
- copy LaTeX source
- optional equation-only focus panel

Example interaction:

```text
Source
\frac{\partial u}{\partial t}=\alpha\nabla^2u

Preview
∂u/∂t = α∇²u
```

Equation preview cards should use neutral surfaces and minimal decoration. Do not place every equation inside a large rounded card.

## Compile Status

Compilation state should be clear but quiet.

Recommended states:

- Ready — neutral
- Compiling — Lecturer Blue
- Success — `#16A34A`
- Warning — `#D97706`
- Error — `#DC2626`

Example compact status:

```text
● Compiled successfully · 1.2 s
```

or

```text
⚠ 2 LaTeX warnings
```

Errors should link directly to the relevant line when possible.

## Toolbar

Keep the LaTeX toolbar compact.

Recommended actions:

- Compile
- Preview
- Insert Equation
- Insert Figure
- Insert Table
- Citation
- Reference
- Export PDF
- More

Do not build a Word-style ribbon.

Advanced actions can live inside menus or command palette.

## Academic Insert Menu

Provide quick insertion for common structures where supported:

- Section
- Subsection
- Equation
- Align
- Figure
- Table
- Itemize
- Enumerate
- Citation
- Cross-reference
- Theorem
- Definition

These are editor conveniences only and must not duplicate the existing OpenCode skill system.

## Preview Pane

The preview pane should look like a real academic page rather than a browser preview.

Recommended:

- neutral gray workspace behind page
- white paper surface in light mode
- realistic page width
- subtle page shadow
- selectable text where technically possible
- zoom controls
- page fit / width fit
- synchronized source-preview navigation when available

Preview background:

Light: `#EEF1F5`

Dark: `#0D1117`

Paper should remain visually distinct from the application shell.

## Focus Mode

Provide a distraction-free LaTeX writing mode where supported.

In Focus Mode:

- sidebar can collapse
- tool panels hide
- editor width increases
- typography remains unchanged
- compile state stays visible

This mode is particularly suitable for papers, books, lecture modules, equations, and technical reports.

## AI + LaTeX Interaction

Open Lecturer's AI capabilities should complement the editor rather than visually dominate it.

Possible contextual actions:

- Explain equation
- Fix LaTeX error
- Improve academic wording
- Complete environment
- Check notation consistency
- Generate table skeleton
- Convert equation description to LaTeX

Present these as subtle contextual actions, not permanently visible large AI buttons.

## LaTeX Design Principle

The editor must communicate:

**serious academic authoring + modern AI assistance.**

It should visually belong to the same Open Lecturer design system while retaining the precision and density expected from a professional scientific editor.

---

# 14. Updated Signature UI Highlights

The strongest visual experiences in Open Lecturer should be:

1. **Academic Composer** — calm, powerful task entry.
2. **Long-form Academic Workspace** — optimized for reading and writing.
3. **LaTeX Editor** — source + live academic preview as a signature feature.
4. **File & Artifact Preview** — polished handling of papers, documents, figures, and datasets.
5. **Agent / Tool Activity** — transparent but compact execution feedback.
6. **Light & Dark Academic Themes** — consistent across writing, coding, and research workflows.

The LaTeX Editor should receive the same visual priority as the main conversation workspace, because mathematical and scientific authoring is central to the lecturer/researcher experience.
