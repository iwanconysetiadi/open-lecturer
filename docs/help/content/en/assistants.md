---
id: assistants
order: 21
category: collaboration
route: /assistants
title: Assistants
summary: Create and manage the AI workers you talk to.
---

Assistants is the top-level page for the AI workers in the app.

- The list shows every assistant, with its avatar, model, and role. Built-in and custom assistants are separated.
- Create or edit an assistant to set its name, avatar, description, instructions, engine, model, skills, MCP tools, prompts, and rules.
- Engine selects the runtime that runs the assistant. Changing it updates which models and permission modes are available, and applies to new conversations.
- Default Configuration sets the default model, permission mode, thought level, skills, and MCP servers. Choose a fixed value or Remember last used automatically.
- Skills can be a fixed set for the assistant or automatic built-in skills.
- Delete removes an assistant from the list; existing conversations keep their history.
- Built-in assistants are partly read-only. Their identity stays managed, but you can adjust skills, engine, and defaults.

Assistants are different from agents. An assistant is the configured worker; an agent is the runtime. Use Settings, Agents to test and repair runtimes.

## Assistant list

The list separates built-in and custom assistants. A card shows the avatar, model, and role. Use the search and source filters when the list grows. Built-in assistants are partly read-only; you can adjust their skills, engine, and defaults, but not their identity or managed instructions.

## Editor sections

The editor is organised into identity, engine, default configuration, prompts, and rules. Fill in a name and description first; they are shown in the picker. The engine determines which models and permission modes are available.

## Engine and model

Changing the engine updates the model list. The default model is used for new conversations; **Remember last used automatically** follows the model you selected last. A fixed model is better for reproducible team work or scheduled tasks.

## Defaults, skills, and MCP

Default Configuration sets the permission mode, thought level, skills, and MCP servers. Skills can be a fixed set or the automatic built-in skills. MCP servers must be enabled in Settings → Tools before they appear here.

## Built-in versus custom

A custom assistant is fully editable. A built-in assistant keeps its identity and managed instructions, but you can duplicate it if you need a differently configured version. Use duplication instead of editing the original when you want to preserve the default behavior.

## Troubleshooting

- No models: connect a provider in Settings → Model.
- Assistant fails to start: test the engine in Settings → Agents.
- Skills missing: confirm they are assigned to this assistant.
- MCP tool missing: check the server status in Settings → Tools.
