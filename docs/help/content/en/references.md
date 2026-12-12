---
id: references
order: 19
category: references
route: /zotero
title: References and citations
summary: Browse Zotero, ask the library, compare evidence, and discover papers.
keywords:
  - zotero
  - bibtex
  - citation
  - sitasi
  - doi
  - pdf
  - library
  - pustaka
  - compare
  - evidence
  - bukti
---

References connects to your local Zotero library. In Zotero, enable Allow other applications on this computer to communicate with Zotero under Settings, then Advanced.

- Library searches references, filters by collection, shows metadata, and copies BibTeX.
- Ask answers a question about selected papers. PDF text retrieval runs locally, and you can send the evidence to Cita or hand it to Rita for synthesis.
- Compare selects papers, asks research questions, and builds an evidence matrix from indexed attachment text.
- Discover searches scholarly providers. Access labels such as metadata or open access are shown, but access is not verified.

PDF preview is read-only. Citations use character offsets, so page navigation and highlighting are not available yet.

## Connecting Zotero

Open Zotero, then enable **Allow other applications on this computer to communicate with Zotero** in Zotero's Settings → Advanced. Return to Open Lecturer and choose **Connect to Zotero**. If the connection drops, the Library shows a cached banner with the last successful fetch and offers a reconnect action.

## Library

Library searches references, filters by collection, shows metadata, and copies BibTeX. Pagination loads more records. Use the copy action when you need a citation key for a manuscript or a LaTeX project.

## Ask

Ask answers a question about up to eight selected papers. Local keyword retrieval finds matching passages in indexed attachment text first; the question and those passages are then sent to Cita in the same panel. Page numbers are not inferred, and citations use character offsets. If no passage matches, narrow the question or select other papers. Without selected papers, Cita can still use the library search tools available to it.

Once evidence is available, **Synthesize with Rita** creates a separate Research Reader conversation with the same question and evidence bundle. Rita verifies claims against the quotes and, when available, reads the attached original PDFs for page numbers, figures, and tables. Use **Back to Cita** to return to the evidence and the Cita conversation without losing Rita's result.

## Compare

Compare selects up to eight papers and accepts up to six research questions, one per line. **Find evidence** extracts matching passages from indexed attachments and builds a matrix with character offsets and attachment locators. **Export CSV** saves the matrix, **Refresh sources** re-reads attachments, and **Sync Cita answers** brings Cita's extraction back into the matrix. Send the quotes to Cita when you want an evidence-grounded extraction rather than a summary from memory.

## Discover

Discover searches OpenAlex, Crossref, PubMed, and Europe PMC, one provider at a time or all together. Each search loads up to 300 records per provider, **Load more** continues from the provider cursor, and the summary shows loaded records against the provider's total matches. Abstracts load on demand for OpenAlex and PubMed records. **Add to Zotero** saves one record through the local Zotero connector and skips a DOI that is already in the library. Access labels such as metadata or open access are shown, but access is not verified. Use Discover to find candidates, then add the ones you need to Zotero.

## PDF preview

PDF preview is read-only. Page navigation and highlighting are not available yet. Use it to confirm the attachment, not as a full reader.

## Zotero panels

| Panel    | Use it for                  | Output                                    |
| -------- | --------------------------- | ----------------------------------------- |
| Library  | Browse, search, copy BibTeX | Citation keys and metadata                |
| Ask      | Ask about selected papers   | Local retrieval, then a Cita or Rita chat |
| Compare  | Ask questions across papers | Evidence matrix with quotes               |
| Discover | Find new records            | Candidate papers to add to Zotero         |

## Example: a literature review

Use **Discover** to find candidates, add the relevant ones to Zotero, then use **Library** to confirm metadata. Run **Compare** with three questions, send the strongest quotes to Cita, and finish by checking the citation keys you plan to use in the manuscript.
