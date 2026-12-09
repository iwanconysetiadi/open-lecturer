---
id: teams
order: 20
category: collaboration
route: /team
title: Teams
summary: Let several assistants collaborate under one leader.
---

Teams put several assistants on one goal. Create a team from Teams, then choose a name, a team leader, team members, and a workspace folder.

- The leader understands the goal and coordinates the members.
- The same assistant can be selected more than once.
- Views switch between parallel, single, and board layouts.
- The activity feed filters by member, messages, tasks, and system messages.
- Add member adds another assistant; you can also ask the leader to arrange it.
- Rename the team from its header menu.
- Member actions reconnect an assistant or start a new context while keeping chat history and tasks.
- Archive removes a team from the active list without deleting its history.

If a member fails to start, switch its model or remove it from the member bar, then retry. Team work can also run on a schedule, but a team scheduled task must stay in the team conversation.

## Creating a team

Open **Teams**, choose **New Team**, then set a team name, a team leader, team members, and a workspace folder. The leader understands the goal and coordinates the members. The same assistant can be selected more than once, which is useful when one specialist handles several parallel tasks. Rename a team later from its header menu; archiving keeps its history.

## Leader and members

The leader receives your brief and turns it into tasks. Members work on their assigned tasks and report back. A member can be added after creation; you can also ask the leader to arrange an additional specialist when a gap appears.

## Views

Use **View** to switch between parallel, single, and board layouts. Parallel shows members working side by side; single focuses on one member; board groups work by task or status. The choice is about monitoring, not about changing the underlying run.

## Activity

The activity feed shows messages, tasks, system notices, and terminal output. Filter by member, message type, or task. Use it to find the exact moment a task failed instead of scrolling through every chat.

## Member actions

Open a member's action menu to reconnect it or start a new context. Starting a new context keeps the chat history and tasks but creates a fresh backend session. A member that fails to start can be retried after changing its model or removing it.

## Scheduled team tasks

A team can run on a schedule, but the task must stay in the owning team conversation. This preserves the team context and prevents a scheduled run from creating a detached conversation.

## Troubleshooting

- Leader fails to start: check its model and the agent runtime.
- One member fails: switch its model or remove it, then retry.
- The team looks idle: open the session and check the activity feed for a waiting question.
- Wrong context: start a new context for the member that is stuck.

## Team views

| View     | Best for                         | What you see                    |
| -------- | -------------------------------- | ------------------------------- |
| Parallel | Watching several members at once | Side-by-side member work        |
| Single   | Following one member closely     | One member's output and history |
| Board    | Grouping work by task or status  | Cards grouped by task state     |

## Example: a review team

Create a team with a leader, a methods reviewer, and a writing reviewer. Use Parallel while they read the manuscript, switch to Single when one finding needs investigation, and use Board to see which findings are still open. The leader keeps the shared objective and collects the final list.
