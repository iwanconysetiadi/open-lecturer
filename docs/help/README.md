# Open Lecturer Help

This directory is the **source of truth** for the in-app Help workspace.

Authors write Markdown here and can preview it with MkDocs. The desktop app does
not load MkDocs HTML: `bun run help:build` converts these files into
`packages/desktop/src/renderer/pages/settings/HelpSettings/helpContent.generated.json`,
which the native Help UI renders.

## Structure

```text
docs/help/
  mkdocs.yml
  requirements.txt
  content/
    en/<article>.md
    id/<article>.md
```

`en` is the fallback locale. A language without its own folder falls back to the
English article, while Help chrome (tabs, labels, buttons) still follows the app
locale.

## Preview

```bash
python -m pip install -r docs/help/requirements.txt
mkdocs serve -f docs/help/mkdocs.yml
```

## Authoring

Every article starts with frontmatter:

```yaml
---
id: providers
order: 5
category: start
route: /settings/model
title: Providers and models
summary: Connect an LLM provider, add models, choose defaults, and test them.
---
```

- `id` must match the filename and stay stable; it is used in Help deep links.
- `order` is the global order used by the sidebar and previous/next navigation.
- `category` must be one of: `start`, `workspaces`, `studios`, `references`,
  `collaboration`, `settings`, `tutorials`, `support`.
- `route` is optional and adds an **Open this page** action plus a contextual
  Help link on that page.
- `title` and `summary` are required.
- `keywords` is an optional list of search synonyms (for example `xelatex` or
  `kompilasi`). Keywords are added to the search text only; they are not shown.
- `related` is an optional list of article ids. Without it, the build picks up to
  three articles from the same category (or the nearest articles by order when
  the category has only one entry).

### Article structure

- The text before the first `##` heading becomes the article overview.
- Each `## Heading` becomes a section and an entry in **On this page**.
- Markdown lists, ordered procedures, tables, links, bold text, inline code, and
  fenced code blocks are supported.
- Ordered lists render as numbered procedure steps.
- Use MkDocs admonitions for callouts:

```markdown
!!! note

    Online means the handshake worked.

!!! important

    Templates keep their files in the original folder.
```

Supported admonition kinds: `note`, `tip`, `important`, `warning`.

## Build the app data

```bash
bun run help:build
```

Commit the regenerated `helpContent.generated.json` and
`helpRoutes.generated.json`. To verify they are current in CI:

```bash
bun run help:check
```

Do not edit `helpContent.generated.json` by hand.

## Adding a language

1. Create `content/<locale>/` with the same article filenames.
2. Translate the frontmatter `title` and `summary`, then the body.
3. Add the locale to `mkdocs.yml` if you want a MkDocs preview.
4. Run `bun run help:build`.
