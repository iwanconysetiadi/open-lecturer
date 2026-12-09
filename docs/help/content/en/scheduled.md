---
id: scheduled
order: 22
category: collaboration
route: /scheduled
title: Scheduled tasks
summary: Run prompts on a schedule, with queue protection and run history.
keywords:
  - scheduled
  - cron
  - timer
  - automation
  - task
  - jadwal
  - tugas
---

Scheduled Tasks runs an assistant prompt on a timer. In the sidebar the entry is labelled **Automation**; the page itself is titled **Scheduled Tasks**.

- Create a task from the page or ask in any conversation to create one.
- Set the name, prompt, assistant, frequency (manual, hourly, daily, weekdays, weekly, or custom cron), and schedule description.
- Choose a new conversation for every run, or keep building in one ongoing conversation. Execution mode cannot be changed after creation.
- Optionally set a project for file work and a model for the run.
- Queue protection skips a new trigger while the previous run is still going.
- Keep awake prevents the computer from sleeping so tasks can run. Tasks only run while the computer is awake.
- Run now triggers a task immediately. The detail page shows the history, instructions, and errors.
- Pause, resume, or delete a task; deleting also deletes its conversations.
- Turn this task into a skill saves the prompt as a reusable skill.

## Creating a task

Open **Scheduled Tasks**, then choose **New task**. You can create it manually or ask in any conversation to create one. The form asks for a name, prompt, assistant, frequency, and schedule description.

## Frequency and cron

Presets cover manual, hourly, daily, weekdays, and weekly. Custom mode exposes an interval or a cron expression. The schedule description is shown in the task list, so write it in plain language. A custom cron task cannot be edited through the preset picker; changing the frequency replaces the custom schedule.

## Execution mode

Choose **New conversation** for an independent run, or **Ongoing conversation** to keep building in one thread. Execution mode cannot be changed after creation. A team task must keep its owning team conversation, so its mode is locked.

## Project, model, and queue

Set a project when the task needs files. Choose a model when the task should not inherit the assistant default. **Queue protection** skips a new trigger while the previous run is still going, preventing overlapping work.

## Keeping the computer awake

Scheduled tasks run only while the computer is awake. **Keep awake** prevents sleep while the task is active. If a task did not run, check the task status, the last error, and whether the computer was asleep.

## History and actions

The detail page shows instructions, schedule, history, and errors. Use **Run now** to test immediately. Pause, resume, or delete a task; deleting also deletes its conversations. **Turn this task into a skill** saves the prompt as a reusable skill.

## Frequency options

| Frequency   | Use when                             | Notes                                              |
| ----------- | ------------------------------------ | -------------------------------------------------- |
| Manual      | You want a saved prompt, not a timer | Run from the detail page                           |
| Hourly      | Short recurring checks               | Can overlap if a run is slow                       |
| Daily       | A morning or end-of-day digest       | Set the time and keep the computer awake           |
| Weekdays    | Workday-only routines                | Skips weekends                                     |
| Weekly      | Literature or status digests         | Choose the day and time                            |
| Custom cron | A precise schedule                   | Changing the preset replaces the custom expression |

## Example: two schedules

Use a daily task for a short inbox summary and a weekly task for a literature digest. Keep queue protection on for both. If the daily run is slow, the weekly task is unaffected; if the same task is still running, the next trigger is skipped.
