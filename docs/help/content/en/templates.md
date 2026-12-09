---
id: templates
order: 24
category: settings
route: /settings/templates
title: Templates
summary: Register document templates and choose a default for each output type.
---

Templates registers existing template folders and chooses a default per category.

- Categories are books, papers, slides, reports, and others.
- Add template records a name, category, template folder, and main file or style file. Files stay in their original location.
- Set as default marks the template used for that category when no explicit choice is made.
- Remove registration stops using the template without deleting its files.
- Example templates are seeded once. If you remove one, it does not come back on the next load.

How templates are chosen: an explicit requirement in the task or an existing project template wins, then the configured default for the output type.

!!! important

    The template registry is injected into a team leader's context when the team starts. Single conversations only use a template when you give an explicit path. LaTeX Studio does not apply a registered template with one click, so copy the template files into the project or start from a project that already uses them.

## Registering a template

A template registration records a name, category, template folder, and the main file or style file. The files are not copied; the app remembers their location. Register a folder that already contains a working template, not a zip archive or an empty parent folder.

## Categories and defaults

Categories are books, papers, slides, reports, and others. Each category can have one default. The default is used when a task does not name a template and the project does not already contain one.

## How templates are chosen

1. An explicit template path or requirement in the task.
2. A template already present in the project.
3. The default registered for the output type.

This order matters when a project has its own style but you also set a global default. The project wins.

## Where templates are used

- **Team lead context** — the registry is injected when a team starts, so the leader can choose a template for the work.
- **Single conversations** — a template is used only when you give an explicit path.
- **LaTeX Studio** — the studio compiles the project as it is; it does not apply a registered template automatically. Copy the template files into the project or start from a project that already uses them.

## Example templates

Example templates are seeded once. Removing an example stops using it but does not delete its files, and the seeding step does not add it back.

## Checklist

1. The folder contains the main file.
2. The entrypoint matches the real filename.
3. The category is correct.
4. One default exists per category you care about.
5. A team task or explicit path can reach the template.

## Category reference

| Category | Typical output                       | Default behavior            |
| -------- | ------------------------------------ | --------------------------- |
| Books    | Book manuscripts and chapters        | One default book template   |
| Papers   | Journal or conference papers         | One default paper template  |
| Slides   | Lecture, seminar, or defense decks   | One default slide template  |
| Reports  | Reports, proposals, and deliverables | One default report template |
| Others   | Styles or documents that do not fit  | One default other template  |

## Example: a conference paper

Register the conference template under **Papers**, set the entrypoint to the main `.tex` file, and make it the default for papers. When a team writes a paper, the leader can use that default; when you work alone, copy the template files into the project and open LaTeX Studio.
