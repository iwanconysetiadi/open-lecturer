---
id: tutorial-lecture-deck
order: 33
category: tutorials
route: /presentation
title: From outline to lecture deck
summary: Turn a course outline into a slide deck with speaker notes, then present or export it.
---

## What you need

- An outline, a chapter, or a set of notes.
- The audience and the time limit.
- A project if the deck should stay with the course files.

## Steps

1. Open **Presentation** and set the deck title and audience.
2. Add a title slide, then one slide per main idea. Keep one idea per slide.
3. Choose a layout for each slide: title, content, or section. Use section slides to mark transitions, not to hide missing content.
4. Put the bullet points in the content field and the explanation in speaker notes. The notes carry the detail; the slide carries the structure.
5. Add the examples, figures, or data that the audience needs. If a figure is not ready, leave a placeholder and note the source.
6. Open **Preview** and check the flow. Delete slides that repeat, and split slides that try to do too much.
7. Add **Beamer source** checks only if you need custom LaTeX. Regenerate from slides after editing the visual side.
8. Use **Present** for a full-screen run, then **Export PDF** or **Export PPTX** for sharing.
9. Check the exported file: fonts, figure placement, and notes are the common breakages.

## What to expect

- The visual editor and the Beamer source can diverge. **Detached** means the source has edits that no longer match the slides.
- Export is a snapshot; changes after export are not included.
- Speaker notes are for you; they are not shown during Present.

## Checklist

- One idea per slide.
- Every slide has a title that states the point.
- Speaker notes explain the evidence, not the bullet text.
- Figures have sources and readable labels.
- The deck fits the time limit.
- The exported file opens on a clean machine.

## If something goes wrong

- **Slides and source disagree**: regenerate from slides or edit the source and stop using the visual editor.
- **Text overflows**: reduce the bullet count or split the slide.
- **Export is missing a figure**: check the figure path and the export log.
