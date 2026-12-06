---
id: presentation
order: 17
category: studios
route: /presentation
title: Presentation Studio
summary: Build a deck, edit slides and notes, present it, and export PDF or PPTX.
---

Presentation Studio turns an outline into a deck.

- Slides is the visual editor; Beamer source is the LaTeX source.
- Set the deck title and audience, then add slides. Each slide has a layout, a title, bullet content, and speaker notes.
- Layouts include title, content, and section.
- Move slides up or down, or remove them.
- Preview shows the deck; Present runs a full-screen presentation.
- Export PDF and Export PPTX produce files you can share.
- Regenerate from slides rebuilds the Beamer source; Detached means the source has edits that no longer match the slides.

Importing an existing Beamer file is supported from the project slides folder.

## Deck setup

Set the deck title and audience first. The title is used in the exported deck; the audience guides the amount of context each slide needs. Add slides from the Slides tab and choose a layout for each one.

## Slides and notes

Each slide has a layout, title, bullet content, and speaker notes. Layouts include title, content, and section. Use the move actions to reorder slides and the remove action to delete one. Speaker notes are exported with the deck and are not shown on the slide.

## Beamer source

**Beamer source** shows the generated LaTeX. **Regenerate from slides** rebuilds it after slide edits. **Detached** means the source has edits that no longer match the slide view; decide whether the source or the slides are authoritative before exporting.

## Present and export

**Preview** shows the deck in the studio. **Present** runs a full-screen presentation. **Export PDF** and **Export PPTX** produce shareable files. Check fonts and figures after export, especially when the deck uses custom LaTeX packages.

## Importing an existing deck

The studio can import a Beamer file from the project slides folder. Importing is a starting point: review the generated slides, then edit them in the visual editor or keep working in the Beamer source.

## Layout reference

| Layout  | Use for                    | Contains                    |
| ------- | -------------------------- | --------------------------- |
| Title   | Opening or section opener  | Title and optional subtitle |
| Content | A normal teaching slide    | Title, bullets, and notes   |
| Section | A transition between parts | Section label and notes     |

## Example: a 45-minute lecture

Plan three sections with a section slide before each one. Put the main claim in the slide title and the explanation in the notes. Add one figure per content slide at most; if a slide needs three figures, split it into three slides.
