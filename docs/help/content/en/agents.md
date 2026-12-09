---
id: agents
order: 6
category: start
route: /settings/agent
title: Agents
summary: Detect, test, configure, and repair the local runtimes that execute work.
keywords:
  - runtime
  - agent
  - cli
  - offline
  - missing
  - login
  - auth
  - repair
  - test connection
---

Agents are the local runtimes that execute assistant work. The Agents page lists detected runtimes and any custom agents you added.

## Detected agents

- Each card shows the runtime, its status, and the assistants bound to it.
- Test Connection runs a live check. Online means the handshake worked, not that you are signed in everywhere.
- Configure opens the repair page for that agent.
- Use All, Available, and Unavailable to filter, and the search box to find an agent by name.

## Add a custom agent

1. Choose Add custom Agent, then Add manually.
2. Set a name and avatar.
3. Enter the command that starts the CLI, plus optional arguments.
4. Add environment variables when the CLI needs an API key, base URL, or proxy.
5. Run Test Connection. A CLI failure means the command could not start; an ACP failure means the process started but the protocol handshake failed.
6. Save. The custom agent appears in the Custom Agents section.

## Repair an agent

- Open Configure from an agent card.
- Read the diagnostic banner first; it names the likely cause.
- Once a check has run, you can set a launch path override, edit environment variables, and choose Save & Test.
- The launch path override is only offered for direct CLI agents that are missing or offline, not for bridge-launched agents.
- Environment variables fix API keys, base URLs, and proxies, but not OAuth login. Sign in through the CLI when authentication is required.

Disable, edit, or delete a custom agent from its card. Deleting an agent does not delete the assistants that used it; reassign their engine instead.

## Status meanings

- **Online** — the process started and the protocol handshake succeeded.
- **Needs Sign-in** — the runtime is installed but requires an authentication step before it can run.
- **Offline** — the process exists but the handshake failed, often because of authentication, a missing dependency, or a proxy.
- **Missing** — the command was not found on the expected path.
- **Unchecked** — the runtime has not been probed yet.

Online does not always mean signed in. Some CLIs complete the handshake before they require authentication, then fail on the first real request.

## Bound assistants

Each agent card lists the assistants that use it. Open a bound assistant to change its engine or defaults. Removing an agent does not remove its assistants; reassign them first.

## Repair or reinstall

Use **Configure** when the runtime is installed but cannot start. The repair page offers a launch path override and environment variables, then **Save & Test**. Reinstall the CLI when the executable is missing or badly broken; a path override cannot fix a missing binary.

## Custom agent fields

- **Command** — the executable that starts the CLI.
- **Arguments** — optional flags passed at startup.
- **Environment** — API keys, base URLs, or proxy settings.
- **Advanced JSON** — runtime-specific overrides such as a skill directory or a side-question capability.

## Checklist

1. Test Connection reaches a known state.
2. Missing/offline errors are explained by the diagnostic message.
3. The bound assistants show the expected engine.
4. A short conversation starts and returns an answer.

## Status at a glance

| Status        | Meaning                                        | Next action                            |
| ------------- | ---------------------------------------------- | -------------------------------------- |
| Online        | Process started and the handshake succeeded    | Run a short conversation               |
| Needs Sign-in | Runtime found, authentication step is required | Sign in through the CLI, then retest   |
| Offline       | Process exists but the handshake failed        | Check auth, dependencies, and proxy    |
| Missing       | Command not found on the expected path         | Install the CLI or set the launch path |
| Unchecked     | Not probed yet                                 | Run Test Connection                    |

## Example: repairing a local CLI

The card says **Missing**. Open **Configure**, set the launch path to the installed binary, and choose **Save & Test**. If the path is correct but the result is **Offline**, the CLI is found but cannot connect; check authentication and the environment variables before changing the path again.
