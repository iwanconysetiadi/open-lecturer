---
id: skills
order: 7
category: start
route: /settings/skills
title: Skills
summary: Import skill packs, inspect them, attach them to assistants, and map activities.
---

Skills are instruction packs that teach an assistant a specialised workflow. Open Settings, Skills.

## Tabs

- Custom lists skills you imported.
- Official lists built-in skills and shows which are injected automatically.
- Assistant skills shows, per assistant, which skills are assigned. Filter by built-in, generated, or user assistants, then expand an assistant to inspect its skills.
- Activity map links an academic activity to the assistants and skills used at each step. It is a plan, not a record of past runs.

## Import a skill

1. Choose Add Skill.
2. Choose Add via chat to have an assistant help, or Import Skills to pick a folder, a parent folder containing skills, or a zip archive.
3. The import needs a SKILL.md. A per-file and per-skill size limit applies.
4. Importing a skill with the same name overwrites the existing skill.
5. Check Import history when an import is rejected; it explains the reason and the repair step.

## Use a skill

- Open a custom skill to see its description, files, and the assistants that use it. Attach or detach an assistant from the detail page.
- In an assistant editor, set Default Configuration, Skills. Leave Remember last used automatically, or choose a fixed set.
- Built-in auto skills are injected by default; disable one only when it conflicts with the work.
- Changes affect new conversations. Deleting a skill leaves existing conversations untouched.

If a skill does not appear in a conversation, confirm it is assigned to that assistant, the assistant is enabled, and the conversation started after the change.

## Skill anatomy

A skill is a folder with a `SKILL.md` file and optional supporting files. The `SKILL.md` describes when the skill applies and what the assistant should do. Extra scripts, templates, or reference files are copied with the skill.

## Where skills come from

- **Official** — installed with the app and updated by the app.
- **Custom** — imported by you and editable.
- **Generated** — created by an assistant or by turning a scheduled task into a skill.

The source matters: official skills may be replaced on update, while custom skills stay until you remove them.

## Importing and attaching

Import a folder, a parent folder, or a zip archive. The importer looks for `SKILL.md`, enforces size limits, and overwrites a skill with the same name. After importing, attach the skill to an assistant in **Assistants → Default Configuration → Skills**.

## Activity map

The activity map links an academic activity to the assistants and skills used at each step. It is a planning view, not a record of past runs. Use it to see which specialist is expected to handle a step and which skills they bring.

## Troubleshooting

- Import rejected: open **Import history** and read the reason; common causes are a missing `SKILL.md`, an oversized file, or a symlink.
- Skill not available: check that it is attached to the assistant and that the conversation started after the change.
- Skill conflicts: disable a built-in auto skill only when it duplicates or contradicts the custom skill.

## Skill sources

| Source    | Editable | Updated with the app | Best for                                    |
| --------- | -------- | -------------------- | ------------------------------------------- |
| Official  | No       | Yes                  | Shared academic workflows                   |
| Custom    | Yes      | No                   | Your own methods and house style            |
| Generated | Yes      | No                   | Turning a proven task into a reusable skill |

## Example: a house-style skill

Create a custom skill with a `SKILL.md` that states the journal, citation style, section order, and forbidden phrasing. Attach it to the manuscript assistant. In the next conversation, ask the assistant to follow the skill and check one section; if the output matches, keep the skill and reuse it for the next manuscript.
