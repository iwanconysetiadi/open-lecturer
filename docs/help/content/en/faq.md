---
id: faq
order: 39
category: support
title: Frequently asked questions
summary: Short answers to the questions that come up most often across setup, studios, references, teams, and scheduling.
---

## Getting started

**Do I need a project to start?**
No. A project is optional for a quick question. Use one when the work will produce or modify files.

**Where are my files stored?**
In the workspace folder you chose when the project was created. Template files stay in their original location; the app only remembers the path.

**Can I use the app offline?**
Local work, local models, and local studios can run without a network. Cloud compute handoffs and online providers need a connection.

## Models and providers

**Why is the send button disabled?**
Usually no model is configured or enabled. Check **Settings → Model**, then confirm the model appears in the assistant's default model picker.

**What happens when the quota runs out?**
The conversation offers a fallback model. You can accept it or switch manually. Existing work is not lost.

**Do model changes affect old conversations?**
No. Model and engine changes apply to new conversations; old conversations keep their starting configuration.

## Agents and teams

**What does "online" mean for an agent?**
The process started and the protocol handshake succeeded. It does not guarantee that every provider is authenticated.

**Why does a team member fail to start?**
Its model or runtime is unavailable. Change the model or remove the member, then retry. If the leader fails, check the leader first.

**Can a team run on a schedule?**
Yes, but the scheduled task must stay in the owning team conversation, so its execution mode cannot be changed.

## Studios and files

**Does LaTeX Studio apply my registered template?**
No. Copy the template files into the project or start from a project that already uses them. The registry is used by team leaders and explicit template paths.

**Why is my CSV showing one column?**
The delimiter is wrong. Re-import with the correct delimiter and check the decimal separator.

**Where do exported decks and reports go?**
The presentation PDF is downloaded from Preview in Presentation Studio. The data report is copied as Markdown from the Report tab. The project keeps the source files and artifacts the studio created.

## Zotero

**Why does Compare find no text?**
The attachment may be a scanned PDF with no indexed text. Check the attachment in Zotero or run OCR first.

**Can I see page numbers in evidence citations?**
Not yet. Evidence uses character offsets; page navigation and highlighting are not available.

## Scheduled tasks

**Why did my task not run?**
The computer may have been asleep, or the task may be paused. Check the status, the last error, and **Keep awake**.

**Can I change the execution mode later?**
No. Delete and recreate the task if you need a different mode.

## Settings and data

**Where is Help?**
**Settings → Help**, above About. The content is written in Markdown under `docs/help/content`.

**Does removing an archived item delete project files?**
Deleting an archived conversation or team removes that item. It does not delete the project workspace files on disk.

**How do I reset a preference?**
Change it back in the relevant settings page. Deleting archived items is the destructive action to use with care.
