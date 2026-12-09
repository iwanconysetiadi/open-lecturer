---
id: skills
order: 7
category: start
route: /settings/skills
title: Skills
summary: Import skill packs, inspect them, attach them to assistants, and map activities.
keywords:
  - skill
  - import
  - zip
  - SKILL.md
  - custom
  - official
  - activity map
---

Skills are instruction packs that teach an assistant a specialised workflow. Open Settings, Skills.

## Tabs

- **Official** lists built-in skills maintained by the app. It also has read-only sections for extension skills and auto-injected skills.
- **Custom** lists the skills you imported. Batch manage selects several skills for deletion.
- **Assistant skills** shows, per assistant, which skills are assigned. Expand an assistant to inspect its skills.
- **Activity map** links an academic activity to the assistants and skills used at each step. It is a plan, not a record of past runs.

The header also has a search box, **Import history**, and **Add Skill**.

## Import a skill

1. Choose Add Skill, then Add via chat to have an assistant help, or Import Skills to pick a folder, a parent folder containing skills, or a zip archive.
2. The import needs a SKILL.md. A per-file and per-skill size limit applies.
3. Importing a skill with the same name overwrites the existing skill.
4. Check Import history when an import is rejected; each record explains the reason and the repair step.

Add Skill is also available on the Assistants page, so you can import and attach in one place.

## Use a skill

- Open a skill to see its description, files, and the assistants that use it. The card shows avatars of the assistants using it.
- In an assistant editor, set Default Configuration, Skills. Leave Remember last used automatically, or choose a fixed set.
- Built-in auto skills are injected by default; disable one only when it conflicts with the work.
- Changes affect new conversations. Deleting a skill leaves existing conversations untouched.

If a skill does not appear in a conversation, confirm it is assigned to that assistant, the assistant is enabled, and the conversation started after the change.

## Skill anatomy

A skill is a folder with a `SKILL.md` file and optional supporting files. The `SKILL.md` describes when the skill applies and what the assistant should do. Extra scripts, templates, or reference files are copied with the skill.

## Where skills come from

- **Official** — installed with the app and updated by the app.
- **Custom** — imported by you and editable.
- **Extension** — supplied by an installed extension and read-only here.
- **Generated** — created by an assistant or by turning a scheduled task into a skill.

The source matters: official skills may be replaced on update, while custom skills stay until you remove them.

## Importing and attaching

Import a folder, a parent folder, or a zip archive. The importer looks for `SKILL.md`, enforces size limits, and overwrites a skill with the same name. Links and oversized files are rejected with a repair note in **Import history**. After importing, attach the skill to an assistant in **Assistants → Default Configuration → Skills**.

## Activity map

The activity map links an academic activity to the assistants and skills used at each step. It is a planning view, not a record of past runs. Use it to see which specialist is expected to handle a step and which skills they bring.

## Troubleshooting

- Import rejected: open **Import history** and read the repair note; common causes are a missing `SKILL.md`, an oversized file, a linked file, or an invalid name.
- Skill not available: check that it is attached to the assistant, the assistant is enabled, and the conversation started after the change.
- Skill conflicts: disable a built-in auto skill only when it duplicates or contradicts the custom skill.

## Skill sources

| Source    | Editable | Updated with the app | Best for                                    |
| --------- | -------- | -------------------- | ------------------------------------------- |
| Official  | No       | Yes                  | Shared academic workflows                   |
| Custom    | Yes      | No                   | Your own methods and house style            |
| Extension | No       | With the extension   | Workflows added by an installed extension   |
| Generated | Yes      | No                   | Turning a proven task into a reusable skill |

## Example: a house-style skill

Create a custom skill with a `SKILL.md` that states the journal, citation style, section order, and forbidden phrasing. Attach it to the manuscript assistant. In the next conversation, ask the assistant to follow the skill and check one section; if the output matches, keep the skill and reuse it for the next manuscript.
