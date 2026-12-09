---
id: tutorial-weekly-digest
order: 37
category: tutorials
route: /scheduled
title: Set up a weekly literature digest
summary: Create a scheduled task that summarizes new papers, keeps a history, and can become a reusable skill.
---

## What you need

- A folder or project with the papers or notes to watch.
- An assistant that can read files and write a summary.
- A clear scope: one topic, one folder, one output file.

## Steps

1. Open **Scheduled Tasks** (labelled **Automation** in the sidebar) and choose **New task**.
2. Name the task, for example "Weekly reading digest".
3. Write the prompt: which folder to read, which questions to answer, the summary format, and the maximum length.
4. Choose the assistant and, optionally, the project.
5. Set the frequency to weekly and pick a day and time. Write a schedule description in plain language.
6. Choose **New conversation** if each digest should stand alone, or **Ongoing conversation** if you want one growing thread.
7. Enable **Queue protection** so a slow run does not overlap the next one.
8. Enable **Keep awake** if the computer might sleep at the scheduled time.
9. Use **Run now** to test the prompt. Read the result and tighten the instructions.
10. When the prompt is stable, use **Turn this task into a skill** so future tasks can reuse it.

## What to expect

- The task runs only while the computer is awake.
- The first runs often need prompt tuning; check the history and the last error.
- A digest is a summary of the files you gave it, not a literature search unless the prompt asks for one.

## Checklist

- Scope names a folder and a topic.
- Output format and length are explicit.
- The assistant can access the project.
- Queue protection is on.
- A test run produced a usable digest.
- The task appears in the history with the expected schedule.

## If something goes wrong

- **No run**: check that the computer was awake and the task is active.
- **Empty digest**: confirm the folder has readable files and the assistant can open them.
- **Overlapping runs**: enable queue protection and reduce the scope.
- **Bad output**: make the prompt more specific and run it again before the next schedule.
