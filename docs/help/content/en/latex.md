---
id: latex
order: 16
category: studios
route: /latex
title: LaTeX Studio
summary: Edit LaTeX sources, compile with a local engine, and read diagnostics beside the PDF.
keywords:
  - compile
  - compilation
  - engine
  - xelatex
  - lualatex
  - tectonic
  - latexmk
  - pdf
  - error
  - kompilasi
  - galat
---

LaTeX Studio compiles with a local LaTeX engine. Install XeLaTeX, LuaLaTeX, Tectonic, or latexmk first; the studio shows a hint when no engine is found.

- Choose a project and a document, or open the studio from a project.
- Compile root selects the main document. When you edit an included file, the studio keeps compiling the root.
- Source edits the LaTeX; Preview shows the PDF; the build drawer lists Problems, Warnings, the Build log, and Output.
- Assets groups manuscript, references, figures, tables, templates and styles, and data from the project.
- Save writes changes back to the project; an unsaved indicator marks pending edits.

The **Output** tab in the build drawer shows what the compile produced. Templates are not applied with one click here: copy the template files into the project, or start from a project that already uses the template.

## Choose an engine

LaTeX Studio compiles with a local engine. Install one of XeLaTeX, LuaLaTeX, Tectonic, or latexmk before using the studio. If no engine is found, the studio shows a hint; install the engine, then refresh the engine list.

## Compile root and included files

The **Compile root** selector chooses the main document. When you edit a file included by the root, the studio keeps compiling the root so the output stays complete. If you open an included file directly, confirm the compile root before interpreting errors.

## Source, preview, and diagnostics

The source editor holds the LaTeX. **Preview** shows the compiled PDF. The build drawer groups errors under **Problems** and warnings under **Warnings**, and keeps the raw **Build log** and **Output** artifacts. Read the first error before fixing later ones; a single missing package or brace can produce a long cascade.

## Assets

The asset navigator groups the project into manuscript, references, figures, tables, templates and styles, and data. Use it to open a file without searching the tree, and to check that a figure or bibliography file is inside the project.

## Saving and output

**Save** writes changes back to the project. An unsaved indicator marks pending edits. The **Output** tab in the build drawer lists the produced PDF and auxiliary files.

## Troubleshooting

- No engine: install one and refresh.
- Command not found: check the engine installation and the PATH used by the app.
- Figure missing: confirm the path is relative to the compile root.
- Bibliography missing: check the bibliography path and run the compile again.
- Wrong document compiled: set the compile root to the main file.
