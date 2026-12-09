---
id: setup
order: 4
category: start
route: /settings/model
title: Set up models, agents, and skills
summary: 'The three layers behind every assistant: providers and models, agent runtimes, and skills.'
keywords:
  - setup
  - install
  - configure
  - provider
  - agent
  - skill
  - persiapan
---

An assistant only works when three layers are in place: a model provider, an agent runtime, and the skills it can use.

- Providers and models: connect an LLM provider, add its models, and enable the models you want available. See Providers and models.
- Agent runtimes: install or detect the local runtime that executes work, test the connection, and repair it if needed. See Agents.
- Skills: import instruction packs and choose which skills each assistant can use. See Skills.
- Assistants: combine an engine, a model, skills, tools, and instructions. See Assistants.
- Tools: add MCP servers when an assistant needs external services.

After each layer, run a short test conversation. Model and engine changes apply to new conversations.

## The three layers

A working assistant needs three layers:

1. **Provider and model** — the LLM endpoint and the models enabled on it.
2. **Agent runtime** — the local process that executes the work.
3. **Skills and tools** — optional instruction packs and MCP services.

Assistants sit on top of these layers. If one layer is missing, the assistant cannot complete the task.

## Recommended setup order

1. Connect a provider in **Settings → Model** and test one model.
2. Open **Settings → Agents**, run **Test Connection**, and repair the runtime if needed.
3. Open **Settings → Skills** and import any skill packs you need.
4. Open **Settings → Tools** only if the assistant needs an external service.
5. Open **Assistants** and confirm the engine, default model, skills, and tools.
6. Start a short conversation to verify the whole chain.

## Verifying the setup

A successful test conversation should show the model name in the header, accept a short prompt, and return an answer without a startup error. If it fails, use the error code and the page where it appeared to decide which layer to fix.

## Changing setup later

Model and engine changes apply to new conversations. Existing conversations keep the configuration they started with. To change an assistant's default behavior, edit it in **Assistants → Default Configuration**.
