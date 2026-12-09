---
id: presentation
order: 17
category: studios
route: /presentation
title: Presentation Studio
summary: Edit Beamer source, compile it with a local engine, and review the PDF and diagnostics.
keywords:
  - beamer
  - slides
  - deck
  - presentation
  - compile
  - pdf
  - pptx
  - slide
  - presentasi
---

Presentation Studio is the Beamer side of the LaTeX workspace. It edits the `.tex` files inside your project's `slides` folder and compiles them with a local LaTeX engine.

- Choose a project, then a document from the slides folder.
- Compile root selects the main Beamer file. The studio looks for `\documentclass{beamer}` and prefers `main.tex`, `slides.tex`, then `presentation.tex`.
- Engine selects the local engine. Install XeLaTeX, LuaLaTeX, Tectonic, or latexmk first.
- Source holds the Beamer LaTeX; Preview shows the compiled PDF.
- Compile builds the deck. Problems, Warnings, Build log, and Output sit in the build drawer under the preview.
- The Slides button in the top bar shows or hides the slides folder navigator.
- The studio has no visual slide editor. Edit the Beamer source directly, then compile.

## Choose a project and document

Open Presentation Studio from a project, or pick a project in the top bar. The Document selector lists the `.tex` files in the `slides` folder. Open the file that contains the slides you want to change; use the slides folder navigator to switch files without leaving the studio.

## Compile root and included files

The studio scans the slides folder for files that use `\documentclass{beamer}` and fills the Compile root selector with them. Keep the compile root on the main deck when you edit an included file, so the output stays complete. If no Beamer file is found, the studio explains that the slides folder has no Beamer `.tex` file.

## Source, preview, and build

Source is a LaTeX editor with syntax highlighting. Preview shows the PDF after a successful compile and offers zoom, full-screen, and download actions. Compile saves pending edits first, so the PDF matches the source you see.

## Problems and diagnostics

The build drawer groups errors under Problems, warnings under Warnings, and keeps the raw Build log and Output artifacts. Choose a diagnostic to jump to its line when the error belongs to the open file. Read the first error before fixing later ones; a missing package or brace often produces a long cascade.

## The slides folder

The Slides button toggles the slides folder navigator beside the editor. It lists the files under `slides` so you can open another `.tex` file or confirm that a figure and its style files are in the right place. Only `.tex` files open in the editor.

## Importing an existing deck

Use the project source action in the top bar to import a `.tex` file. Importing is a starting point: review the Beamer preamble, theme, and `\input` paths, then compile once before editing content.

## Troubleshooting

- **No Beamer .tex files**: move or create a deck inside the project's `slides` folder.
- **No engine**: install XeLaTeX, LuaLaTeX, Tectonic, or latexmk, then refresh the engine list.
- **Build failed**: open Problems, start at the first error, and check the file and line it names.
- **Figure or theme missing**: confirm the path is relative to the compile root and that the file is inside the project.
- **Document changed outside the studio**: reopen it from the slides navigator before compiling.

## Example: a 45-minute lecture

Keep the deck in `slides/main.tex` and put figures in the same folder tree. Draft three sections with a section slide before each one, compile early to catch theme and package errors, then use Problems to fix one error at a time. Export the PDF from the preview when the deck is ready.
