---
id: skills-tools
order: 25
category: settings
route: /settings/skills
title: Tools and MCP servers
summary: Connect external services to assistants through MCP.
---

Tools connects MCP servers so assistants can use external services.

- Open Settings, Tools. The page lists configured servers and their status.
- Add a server manually, or import a JSON configuration.
- Status loaded means the server is available; failed needs attention; unsupported means this environment cannot run it.
- Expand a server to inspect its tools and their status.
- Loaded MCP servers appear in the conversation panel and can be enabled per assistant in Default Configuration, MCP.

Changes affect new work. If a server fails, check its command, arguments, and environment variables, then reconnect it. For skills, see the Skills article.

## Skills Hub tabs

- **Custom** — skills you imported.
- **Official** — built-in skills and the ones injected automatically.
- **Assistant skills** — which skills each assistant has.
- **Activity map** — the activity-to-specialist plan.

## Importing a skill

Use **Add Skill → Import Skills** for a folder or zip, or **Add via chat** to have an assistant help. The importer needs `SKILL.md` and applies size limits. A same-name import overwrites the existing skill. Import history explains rejected packages.

## Tools and MCP

Settings → Tools manages MCP servers. Add a server manually or import a JSON configuration. Status **loaded** means the tools are available; **failed** needs attention; **unsupported** means the environment cannot run it. Loaded servers appear in the conversation panel and can be enabled per assistant.

## Per-assistant enablement

Skills and MCP servers are not global by default. Assign them in **Assistants → Default Configuration**. A skill or server that is installed but not assigned will not appear in that assistant's conversation.

## Troubleshooting

- Skill missing: confirm it is assigned to the assistant.
- MCP failed: check the command, arguments, and environment on the server.
- Tool missing: confirm the server status is loaded and the tool is enabled.
- Changes not visible: start a new conversation; skills and tools load when the conversation starts.
