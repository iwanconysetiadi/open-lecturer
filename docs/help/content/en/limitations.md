---
id: limitations
order: 30
category: support
title: Current limitations
summary: Known gaps that affect daily work.
---

These limitations are current behaviour, not setup mistakes.

- Templates: the registry is injected into a team leader's context when the team starts. Single conversations use a template only with an explicit path. LaTeX Studio has no one-click Use template action, so copy template files into the project.
- Scheduled tasks: they run only while the computer is awake unless Keep awake is enabled.
- Teams: a team scheduled task must keep running in the owning team conversation, so its execution mode cannot be changed.
- Zotero: PDF preview is read-only. Evidence citations use character offsets, and page navigation and highlighting are not available yet. Discover access labels are not verified.
- LaTeX: a local engine must be installed; the studio does not bundle one.
- Partial routes: some navigation entries are marked partial and may not cover every planned flow.
- Long-running work: a conversation or team session can stop; reconnecting or starting a new context may be needed.

## Templates

The template registry reaches a team leader when a team starts. Single conversations use a template only with an explicit path. LaTeX Studio does not apply a registered template with one click; copy the files into the project.

## Scheduling

Scheduled tasks run only while the computer is awake unless **Keep awake** is enabled. A team task must stay in its owning team conversation, so its execution mode cannot be changed.

## Zotero

PDF preview is read-only. Evidence citations use character offsets; page navigation and highlighting are not available yet. Discover access labels are not verified. Scanned PDFs may have no indexed text for Compare or Ask Library.

## LaTeX

A local engine must be installed. The studio does not bundle one. A compile can succeed while the PDF still shows an overfull box or a missing figure; read Diagnostics and check the output.

## Partial routes

Some navigation entries are marked partial and may not cover every planned flow. Planned studios stay hidden until they have a working flow.

## Data and compute

Cloud runtimes require uploading the exported analysis file. Imported results use provenance but are not automatically reconciled with the local dataset. Review the notebook before sharing it.

## Long-running work

A conversation or team session can stop. Reconnect or start a new context; starting a new context keeps history and tasks but creates a fresh backend session.

## What to do instead

When a one-click flow is missing, use the explicit path: copy template files, set the compile root, choose a project, or open the studio from the project. Report the missing flow with the page and the action you expected.
