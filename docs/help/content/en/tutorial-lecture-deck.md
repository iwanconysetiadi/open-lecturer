---
id: tutorial-lecture-deck
order: 33
category: tutorials
route: /presentation
title: From outline to lecture deck
summary: Turn a course outline into a Beamer deck, compile it, and export the PDF.
---

## What you need

- An outline, a chapter, or a set of notes.
- The audience and the time limit.
- A project with a `slides` folder, and a local LaTeX engine (XeLaTeX, LuaLaTeX, Tectonic, or latexmk).

## Steps

1. Put the deck in the project's `slides` folder as `slides/main.tex`, or ask an assistant in a project conversation to draft a Beamer file there.
2. Write the title, author, and date in the preamble, then add `\section` and `\begin{frame}` blocks. Keep one idea per frame.
3. Use `\section` frames for transitions, not to hide missing content.
4. Put the bullet points in the frame and the explanation in `\note{}`. The notes carry the detail; the slide carries the structure.
5. Add the figures the audience needs to the same folder tree, and reference them with paths relative to the compile root.
6. Open **Presentation Studio**, choose the project, and confirm the Compile root is `slides/main.tex`.
7. Choose an engine and **Compile**. Read the first error under Problems before fixing later ones.
8. When the build succeeds, review the PDF in Preview. Use the zoom and full-screen controls to check overflow and figure placement.
9. Download the PDF from Preview, or open the workspace folder to share the project files.
10. Check the PDF on a clean machine: fonts, figure paths, and overfull frames are the common breakages.

## What to expect

- Presentation Studio edits Beamer source; there is no visual slide editor.
- A compile saves pending edits first, so the PDF always matches the source you see.
- Each compile is a snapshot; changes after compiling are not in the downloaded PDF.

## Checklist

- One idea per frame.
- Every frame has a title that states the point.
- `\note{}` explains the evidence, not the bullet text.
- Figures have sources and readable labels.
- The deck fits the time limit.
- The PDF opens on a clean machine.

## If something goes wrong

- **No Beamer .tex files**: the deck is not in the project's `slides` folder, or the file has no `\documentclass{beamer}`.
- **Build failed**: open Problems, start at the first error, and check the file and line it names.
- **Text overflows**: reduce the bullet count, split the frame, or shrink the font for that frame.
- **Export is missing a figure**: check the figure path and that the file is inside the project.
