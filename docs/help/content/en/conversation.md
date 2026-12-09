---
id: conversation
order: 10
category: workspaces
title: Conversation workspace
summary: Chat, work output, review, and activity in one place.
keywords:
  - chat
  - conversation
  - draft
  - btw
  - focus
  - tabs
  - activity
  - work
---

A conversation has a chat side and a workspace side. The workspace changes with the work.

- Chat shows messages, tool calls, and questions from the assistant.
- Work shows generated files, previews, documents, presentations, notebooks, and diagrams.
- Review shows changed files and diffs you can inspect.
- Activity shows the plan, steps, skills used, and anything that needs attention.

## Useful controls

- The plan bar tracks completed steps.
- The file explorer manages project files and git changes; the terminal shows running commands.
- Focus mode switches between a chat-focused and a document-focused layout.
- Context usage shows tokens and session cost; the minimap searches turns in a long conversation.
- The draft box holds messages you send while the assistant is still working.
- The side-question command, /btw, asks a quick question without interrupting the main task.

The composer accepts / for commands, @ for files, and @@ for other conversations.

## Workspace tabs

- **Chat** — messages, tool calls, questions, and the composer.
- **Work** — generated files, previews, documents, decks, notebooks, and diagrams.
- **Review** — changed files and diffs, with the ability to inspect before accepting.
- **Activity** — the plan, steps, skills used, and anything that needs attention.

The tabs show what the current conversation has produced. A long task may fill Work and Activity before the final answer arrives.

## Composer commands

- `/` opens commands.
- `@` references files in the project.
- `@@` references other conversations.
- `↑` / `↓` moves through message history.
- `Ctrl+Enter` / `Cmd+Enter` saves a message to the draft box while the assistant is working.
- `/btw` asks a side question without interrupting the main task.

## Draft box and queue

Messages sent while the assistant is busy wait in the draft box. In automatic mode they are sent after the current reply finishes; in manual mode you decide when to send each one. You can edit, reorder, or remove queued messages.

## Context, cost, and focus

Context usage shows tokens, cache reads, and session cost. The minimap searches turns in a long conversation. Focus mode switches between a chat-first and document-first layout.

## When the conversation stops

Use the conversation action menu to reconnect or start a new context. Starting a new context keeps the chat history and tasks but creates a fresh backend session.

## Tab comparison

| Tab      | Shows                                                  | Use it when                                  |
| -------- | ------------------------------------------------------ | -------------------------------------------- |
| Chat     | Messages, tool calls, questions, composer              | You are directing the work                   |
| Work     | Generated files, previews, documents, decks, notebooks | You need to inspect an artifact              |
| Review   | Changed files and diffs                                | You need to check what the assistant changed |
| Activity | Plan, steps, skills used, attention items              | You need to understand progress or a failure |

## Example: a long analysis task

Start in Chat and describe the dataset and the question. When the assistant starts producing a figure, open Work to check the chart. If it edits a notebook, open Review to see the change. If it stops, open Activity to find the step that failed before sending a follow-up.
