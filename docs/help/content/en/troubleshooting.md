---
id: troubleshooting
order: 27
category: support
title: Troubleshooting
summary: Common problems and where to look first.
keywords:
  - error
  - fix
  - failed
  - gagal
  - masalah
  - not working
---

Start with the page that shows the problem.

- No model or cannot send: open Settings, Model, choose a provider and model, then retry. If the quota is exhausted, the conversation offers a fallback model.
- LaTeX will not compile: install XeLaTeX, LuaLaTeX, Tectonic, or latexmk, refresh the engine list, and read Problems. Check the compile root when editing an included file.
- A team member fails to start: switch its model or remove it, then retry. If the whole team fails, check the leader first.
- Zotero is not connected: enable Allow other applications on this computer to communicate with Zotero in Zotero settings, then reconnect.
- A scheduled task did not run: the computer must be awake. Check the task status, run history, and last error.
- A studio action fails: confirm a project is open and the file or folder still exists.
- An assistant stops: use the action menu to reconnect, or start a new context if the session is stuck.

Error messages include a code. Keep the code, the page name, and the steps that led to the error when you report the issue.

## Startup and authentication

- App does not open: check the backend startup view and the log location shown there.
- Login loop: clear the session and sign in again.
- Blank window: fully quit and reopen; a stale renderer build can leave a blank page after an update.

## Models and providers

- No model: add a provider and enable a model.
- Quota reached: accept the fallback model or switch manually.
- 404 or unexpected response: check the base URL and the protocol.
- Health check fails: verify the key, endpoint, and model ID.

## Agents and teams

- Missing agent: install the CLI or set the launch path.
- Offline agent: check authentication, dependencies, and proxy variables.
- Team member fails: change its model or remove it, then retry.
- Team idle: open the session and look for a pending question in Activity.

## Studios

- LaTeX: install an engine, refresh, and set the compile root.
- Presentation: confirm the deck is in the project's slides folder and that the compile root is the main Beamer file.
- Data: confirm the CSV delimiter and numeric columns; use Compute for heavy work.
- Missing artifact: confirm the project is open and the file still exists.

## References and schedules

- Zotero: enable local communication in Zotero, then reconnect.
- Scheduled task did not run: the computer must be awake; check status and last error.
- Scheduled run overlaps: enable queue protection.
- Discover provider unreachable: check the connection or try another provider.

## Reporting an issue

Include the page, the error code, the steps that led to the error, and whether the problem reproduces in a new conversation. Do not include secrets such as API keys.
