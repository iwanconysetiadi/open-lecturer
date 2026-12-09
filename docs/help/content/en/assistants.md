---
id: assistants
order: 21
category: collaboration
route: /assistants
title: Assistants
summary: Create, enable, and configure the AI workers you talk to.
---

Assistants is the top-level page for the AI workers in the app. The sidebar entry is labelled **Assistants & Skills**.

- The header has three tabs: Enabled, My Assistants, and Official, each with a count.
- **Enabled** lists the assistants that can be picked in a conversation; drag to reorder the list.
- **My Assistants** lists the assistants you created or duplicated, with delete and enable actions.
- **Official** lists the built-in assistants. They are partly read-only; you can duplicate one and adjust the copy.
- The search box filters by name, description, or engine.
- **Create Assistant** offers manual setup or help from the workspace assistant; **Add Skill** imports a skill without leaving this page.
- An editor sets the name, avatar, description, instructions, engine, model, skills, MCP servers, prompts, and rules.
- Engine selects the runtime that runs the assistant. Changing it updates which models and permission modes are available and applies to new conversations.
- Default Configuration sets the default model, permission mode, thought level, skills, and MCP servers, either fixed or Remember last used automatically.
- Deleting an assistant removes it from the list; existing conversations keep their history.

Assistants are different from agents. An assistant is the configured worker; an agent is the runtime. Use Settings, Agents to test and repair runtimes.

## Assistant list

The three tabs separate what you use, what you made, and what ships with the app. A card shows the avatar, model, and role. Use the search box when the list grows, and use Enabled to keep the picker short: only enabled assistants appear when you start a conversation.

## Creating an assistant

Choose **Create Assistant**, then either create it manually or ask the workspace assistant to walk you through it. Manual creation asks for a name and optional avatar; everything else can be edited later. Duplicating an official assistant is the safest way to start from a managed preset.

## Editor sections

The editor is organised into identity, prompts, engine, default configuration, and rules. Fill in a name and description first; they are shown in the picker. The engine determines which models and permission modes are available.

## Engine and model

Changing the engine updates the model list. The default model is used for new conversations; **Remember last used automatically** follows the model you selected last. A fixed model is better for reproducible team work or scheduled tasks.

## Defaults, skills, and MCP

Default Configuration sets the permission mode, thought level, skills, and MCP servers. Skills can be a fixed set or the automatic built-in skills. MCP servers must be enabled in Settings → Tools before they appear here.

## Built-in versus custom

A custom assistant is fully editable. A built-in assistant keeps its identity and managed instructions, but you can duplicate it if you need a differently configured version. Use duplication instead of editing the original when you want to preserve the default behavior.

## Troubleshooting

- No models: connect a provider in Settings → Model.
- Assistant fails to start: test the engine in Settings → Agents.
- Skills missing: confirm they are assigned to this assistant and enabled in Settings → Skills.
- MCP tool missing: check the server status in Settings → Tools.
