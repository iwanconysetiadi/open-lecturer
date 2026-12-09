---
id: new-task
order: 9
category: workspaces
route: /guid
title: New conversation
summary: 'The welcome composer: pick an assistant and project, adjust model and skills, and send the first message.'
keywords:
  - new chat
  - send
  - model
  - permission
  - skills
  - mcp
  - project
  - prompt
---

The **New Chat** button and the Home composer open the welcome page. This is the starting point for a new conversation.

- Pick a provider preset above the composer, or an assistant from the **Choose an assistant** row below it.
- The workspace pill selects a project folder. Without one, the conversation runs without project files.
- The composer takes the prompt; `/` opens commands and `@` references files.
- The action row sets the model, thought level (ACP agents), permission mode, files, skills, and MCP servers.
- Example prompts appear after you select an assistant.
- The send button creates the conversation and opens the workspace beside the chat.

When you arrive from a workspace, studio, Zotero panel, or scheduled task, the page may already have an assistant, project, or prompt filled in.

## Picking an assistant

The page has two chip rows. The smaller row above the composer lists provider presets; the **Choose an assistant** row below lists the configured assistants, with their role and avatar. **More** opens the rest of a long list, and a search box appears when the list is long enough to scan.

Only enabled assistants appear here. Enable or reorder them on the Assistants page.

## Project and files

The workspace pill under the composer reads **Work in a project** when no folder is selected. Choose a recent folder or browse for another one; the pill then shows the project name, and the **×** removes the project from this conversation. Pick a project when the task will produce or modify files.

## Composer controls

The action row under the input changes the settings for this conversation only:

- **Model** — pick another enabled model for the assistant.
- **Thought level** — available for ACP agents that expose it.
- **Permission** — choose the permission mode for this run.
- **Add files** — upload from the device or pick from the project.
- **Skills** — enable or disable skills for this conversation.
- **MCP** — enable or disable MCP servers for this conversation.

## Prompt patterns

- **Produce**: "Create a 10-slide lecture deck from these notes for first-year students."
- **Transform**: "Turn this transcript into a structured summary with decisions and action items."
- **Check**: "Review this manuscript section for unsupported claims and list each issue with a fix."
- **Analyse**: "Inspect this CSV, describe the columns, and propose three useful plots."

## After sending

The new conversation opens immediately. The workspace panel shows generated files, previews, activity, or code changes depending on the work. You can keep editing the prompt in the chat, attach more files, or switch the model. If the task was too broad, send a follow-up that narrows the scope instead of starting over.
