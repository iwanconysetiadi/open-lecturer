---
id: tutorial-template-project
order: 38
category: tutorials
route: /settings/templates
title: From template to compiled LaTeX project
summary: Register a template, start a project from its files, set the compile root, and produce a clean PDF.
---

## What you need

- A template folder that already compiles, with its main file and style files.
- A local LaTeX engine: XeLaTeX, LuaLaTeX, Tectonic, or latexmk.
- A project folder for the new document.

## Steps

1. Open **Settings → Templates** and choose **Add template**.
2. Register the template folder, choose the category, and set the entrypoint to the real main file.
3. Set the template as the default for that category if it should be used when no explicit template is given.
4. Create a project and copy the template files into the project workspace, or start from a project that already uses the template.
5. Open **LaTeX Studio** from the project.
6. Set **Compile root** to the main document.
7. Open **Assets** and confirm the manuscript, references, figures, tables, and style files are inside the project.
8. Compile. Read **Problems** from the first error. Fix the earliest error before the later ones.
9. Save the project and check the **Output** tab in the build drawer for the PDF.
10. Open the PDF and verify figures, references, and page layout.

## What to expect

- The template registry remembers a path; it does not copy files.
- LaTeX Studio does not apply a registered template with one click. Copy the files or start from a project that already uses them.
- A compile can succeed while the PDF still has layout problems. The build drawer and the PDF both matter.

## Checklist

- The template folder compiles before registration.
- The entrypoint matches the real filename.
- The project contains all style, figure, and bibliography files.
- The compile root is the main file.
- Problems has no unresolved errors.
- The output PDF opens and the references resolve.

## If something goes wrong

- **No engine**: install one and refresh the engine list.
- **File not found**: check paths relative to the compile root.
- **Citation undefined**: check the bibliography path and compile again.
- **Wrong document**: change the compile root.
- **Figure missing**: confirm the figure is inside the project and the path is correct.
