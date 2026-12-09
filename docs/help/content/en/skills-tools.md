---
id: skills-tools
order: 25
category: settings
route: /settings/tools
title: Tools and MCP servers
summary: Connect external services through MCP and enable built-in tools such as image generation.
keywords:
  - mcp
  - server
  - json
  - oauth
  - tools
  - image generation
  - tool
---

Tools connects MCP servers and built-in tools to the app. Open Settings, Tools.

- The MCP servers section lists configured servers and their last check result.
- **Add MCP** opens the server editor. **Import from JSON** pastes a `mcpServers` configuration; **One-Click Import** scans a supported agent for servers you already configured elsewhere. **Add via chat** asks the workspace assistant for help.
- Expand a row to see the server's tools. The row actions test the connection, edit the configuration, or delete the server.
- OAuth-based servers show a login action in the row when authentication is required.
- Extension servers appear as read-only rows and cannot be edited or deleted here.
- **Image generation** is a built-in tool. Enable it and choose an image-capable model that is already configured on the Model page.

Loaded servers can be enabled per assistant in **Assistants → Default Configuration → MCP**. Changes apply to new conversations.

## Adding an MCP server

Every add action ends in the same JSON editor, so you can add one server or several at once. A stdio server uses `command`, `args`, and `env`; a remote server uses `type` (`sse`, `http`, or `streamable_http`), `url`, and optional `headers`. Wrap entries in a `mcpServers` object.

- **Import from JSON** — paste a configuration from the server's documentation.
- **One-Click Import** — choose a detected agent such as Claude or Codex, review the servers found in its configuration, and import the ones that are not already present.
- **Add via chat** — describe the server you need and let the assistant help write the configuration.

A new or edited server is tested immediately. If the test fails, review the command, arguments, environment, and URL before saving again.

## Reading the status

The row shows the last manual check, not a live conversation status.

- **Check** — the last test connected and the tools are available.
- **Cross** — the last test failed; open the status popover for the reason.
- **Triangle** — the server needs an OAuth login; start it from the row.
- **Info** — the server has not been tested yet.

Testing a server only verifies that the configuration can start and list tools. It does not prove that a running conversation is using it.

## Server tools

Expand a server to list its tools and their parameters. Use the list to confirm what an assistant can call, and to debug a tool that an assistant reports as missing. Removing a server removes its tools from new conversations; existing conversations keep their history.

## Image generation

The **Image generation** switch enables the built-in image tool. Choose a model from an image-capable provider; the list only shows models that support image output. Enabling the switch without a configured model is rejected, and disabling it removes the tool from new work. Configure the provider and key in **Settings → Model** first.

## Per-assistant enablement

MCP servers and tools are not global by default. Assign them in **Assistants → Default Configuration → MCP**. A server that is installed but not assigned will not appear in that assistant's conversation.

## Troubleshooting

- Server failed: test the command manually, then check the arguments and environment variables.
- OAuth error: start the login from the server row and retest.
- Tool missing: confirm the server test passes, the tool is listed, and the server is enabled for the assistant.
- Image generation unavailable: configure an image-capable model on the Model page, then return and select it.
- Changes not visible: start a new conversation; servers and tools load when the conversation starts.
