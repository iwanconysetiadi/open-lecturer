# Open Lecturer reference map

These repositories guide product behavior and integration choices. Their code is not copied into this project as part of the reference review. Preserve each project's license and attribution if code or assets are adopted later.

| Workspace                              | Reference                                                             | Use in Open Lecturer                                                                                                                                                                                        | Status                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Scientific Data Studio / Figure Studio | [Graphitum](https://github.com/jatismarsaha/graphitum)                | Reference for scientific plotting interactions and figure authoring.                                                                                                                                        | Repository details need direct review before selecting implementation patterns or code.               |
| LaTeX Studio                           | [Nexus LaTeX Editor](https://github.com/manaankit/nexus-latex-editor) | Reference for the LaTeX editor experience, to be connected to document preview, citations, and generated figures.                                                                                           | Repository details need direct review before selecting implementation patterns or code.               |
| Citation Library                       | [Zotero](https://github.com/zotero/zotero)                            | Use Zotero as an established reference library; connect citation metadata and bibliography workflows to Research Reader and LaTeX Studio. Prefer interoperability over cloning the full Zotero application. | Integration design pending technical review.                                                          |
| Research Reader                        | [PDF Scholar](https://github.com/emilmsh/pdf-scholar)                 | Reference for paper reading, split view, annotations, source-linked assistant answers, and Zotero-aware reading.                                                                                            | MIT-licensed upstream project. Preserve its notice and attribution if implementation code is adopted. |

## Integration principles

- Keep the five studios connected through the active research project and shared files.
- Reuse existing Open Lecturer preview, file explorer, editor, and agent activity surfaces where they fit.
- Treat Zotero as an external library of record; avoid creating a competing reference database.
- Keep PDFs and annotations local by default. Make any AI transfer explicit and show source passages in answers.
- Prefer editable and reproducible outputs: source data and plotting configuration alongside SVG/PDF/PNG exports; `.tex` and bibliography files alongside compiled PDFs.
- Before importing code from a reference project, review its exact license, dependencies, architecture fit, and attribution requirements.
