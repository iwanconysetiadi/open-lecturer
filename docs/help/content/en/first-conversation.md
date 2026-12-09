---
id: first-conversation
order: 3
category: start
route: /guid
title: Start your first conversation
summary: Pick an assistant, choose a project, and send your first message.
---

Open **New Chat** from the sidebar, or start from a quick start card on Home.

1. Choose an assistant. Each assistant has its own model, skills, and tools.
2. Optionally choose a project. The assistant then works with that project's files and the results stay together.
3. Describe the outcome you want. Use a suggested prompt or write your own.
4. Press the send button.

The conversation opens with the chat and a workspace panel beside it. The panel shows generated files, previews, activity, or code changes depending on the work.

Before sending, the action row lets you change the model, permission mode, skills, MCP servers, and attached files for this conversation.

From the conversation header you can change the model, attach files, open mode and permission settings, or switch the assistant.

## Before you start

You need a working provider and model. If the assistant list is empty or the send button stays disabled, open **Settings → Model**, add a provider, and make sure at least one model is enabled. For local runtimes, open **Settings → Agents** and run **Test Connection**.

## Choosing an assistant

The assistant determines the engine, model, instructions, skills, and tools. Pick by the kind of work:

- A writing assistant for manuscripts and revisions.
- A review assistant for evidence and methods.
- A data assistant for analysis and figures.
- A teaching assistant for courses and assessments.

You can change the model or assistant later from the conversation header, but the first choice usually sets the tone of the work.

## Choosing a project

A project is optional, but it is the right choice when the work will produce files you want to keep. The assistant gets access to the project workspace, and generated documents stay with the project. For a quick question, no project is fine.

## Writing a useful first prompt

A good prompt names the outcome, the inputs, and the constraints. For example:

- "Read the three PDFs in this project and produce an evidence table with method, sample, and finding for each."
- "Turn this outline into a 12-slide lecture deck for second-year students."
- "Review chapter 2 for unsupported claims and list each issue with a suggested revision."

Mention the audience, language, length, and any file the assistant should use.

## What happens after sending

The conversation opens with Chat and a workspace panel. The assistant may ask a clarifying question, read files, run commands, or produce artifacts. Use **Work** to inspect generated files, **Review** to see changes, and **Activity** to follow the plan and skills used.

## If something goes wrong

- No model: check **Settings → Model**.
- Assistant fails to start: check **Settings → Agents**.
- The assistant cannot see a file: confirm the file is inside the project workspace.
- The answer is too broad: reply with the audience, length, and format you need.
