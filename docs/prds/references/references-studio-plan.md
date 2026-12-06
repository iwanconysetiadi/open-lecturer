# References Studio: local-first research workflow

Status: standalone feature plan; References includes embedded Cita conversations, local passage retrieval, and provider search slices.
Updated: 2026-12-07.

> Scope: this plan changes the existing References page only. Keep every other
> application feature, page, sidebar destination, and workflow as it is. The
> project links described below are References-page actions that use the
> existing project context; they do not redesign those other areas.

Companion: [Sources and access notes](sources-and-access.md).

### Product intent

Evolve the existing References page from a Zotero metadata browser into the
entry point for a complete, verifiable research workflow. The north star is
“Beaver-killer” capability without an Open Lecturer subscription or usage
credits: the app itself remains free, while users pay their chosen model
provider directly through BYOK, or use an available local model. Do not imply
that hosted inference is free. Make provider, model, source scope, and estimated
token usage visible before expensive operations when the estimate is available.

The defining advantage is continuity across the existing project workflow:
Zotero library → source evidence → team synthesis → writing/LaTeX. Do not create
a second project system or move the References destination out of the sidebar.

### Current capability boundary

The References page has **Library**, **Ask**, **Compare**, and **Discover**
tabs. Library checks the local Zotero connection, searches and filters
references/collections, paginates results, copies BibTeX, opens DOI/URL sources,
and shows whether the selected attachment has Zotero-indexed text. The backend
persists the eight most recently fetched reference pages and collections for
offline browsing.

Compare currently lets users select up to eight references and ask up to six
questions. It searches Zotero-indexed attachment text locally and shows exact
matching passages with attachment key, character offsets, and attachment
version when available. Cita can read additional bounded source text and submit
structured answers into the paper-by-question matrix. The app checks item and
attachment ownership, exact quotations, offsets, source versions and content
hashes before applying the result. This validates literal provenance, not the
semantic correctness of an answer. Users can review individual cells, export
CSV, and restore the latest local table after refreshing. Restored or changed
sources are rechecked before their answers are presented as current. The table
is a local References snapshot, not a project artifact. Ask similarly retrieves
matching passages from selected papers locally. Both workflows can create a real,
persisted Cita conversation in the resizable right panel, using the existing
assistant configuration, model selection, message stream, and conversation
history. The supplied source context instructs Cita to identify unsupported or
conflicting claims. Ask and Compare keep separate conversation pointers across
refreshes; starting a new conversation preserves the previous history. Their
right panel contains chat rather than reference metadata or abstracts. Local
passage retrieval does not call a model; sending to Cita uses the configured
provider and can incur token charges.
Discover can search OpenAlex, Crossref, PubMed, or Europe PMC individually and
labels the provider and recorded access status. Search history is session-only;
cross-provider aggregation, Zotero import, and persistent search logs are not
implemented. Source actions open attachments in Zotero. Retrieved text still
has no verified page map, so citation page navigation and
highlights are not available. Reusable persistent indexing and the other
proposed workflows remain unimplemented.

The core also exposes authenticated attachment and full-text routes, and the
renderer service has client wrappers for them. Zotero's full-text response
includes extracted text plus indexed/total page counts, but returns the text as
one flat string without page boundaries or passage locators. The current UI
checks text availability for the selected reference, and Compare can retrieve
bounded local passages on demand; it does not persist a reusable library index.
Cita's Zotero MCP exposes bounded metadata search and browsing through
`library_search`, plus keyword search and continuous text slices within an
identified attachment through `library_get`. Ask can iterate through these
tools within the chosen collection or selected papers. Topic retrieval ranks
title/abstract keywords; semantic embeddings and a library-wide full-text index
are not implemented. `library_submit_comparison` returns validated structured
cells to the active comparison run and does not modify Zotero data. Rita's existing Research Reader workflow can read papers supplied to a
conversation, which is distinct from searching the Zotero library.

The References gap is therefore the indexed library workflow and source-location
grounding, not the complete absence of Zotero PDF text access. Relevant code:
[`open-lecturer-zotero` routes](../../../core/crates/open-lecturer-zotero/src/routes.rs),
[`ZoteroService`](../../../core/crates/open-lecturer-zotero/src/service.rs),
[renderer Zotero client](../../../packages/desktop/src/renderer/services/zotero.ts),
and [Cita's tool boundary](../../../packages/desktop/src/process/resources/builtinMcp/zoteroServer.ts).

Treat this boundary as the starting point for design and implementation. Keep
controls hidden or disabled until their underlying operation exists. Relevant
references: [Beaver features](https://www.beaverapp.ai/#features), [Beaver
pricing and BYOK](https://www.beaverapp.ai/pricing), [Zotero Local API](https://www.zotero.org/support/dev/web_api/v3/local_api),
and [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api).

### Proposed page structure

Keep **References** as the single sidebar destination. Inside it, use compact
page tabs or a secondary navigation for these workflows:

1. **Library** — default view of the connected Zotero library. Keep search,
   collections, creators, year, type, DOI, and BibTeX. Add attachment status,
   project-link status, and explicit actions to open in Zotero, add to a project,
   or index a selected attachment. Distinguish “metadata available”, “PDF
   available”, “indexed”, “needs re-index”, and “unsupported file”.
2. **Ask** — a focused research query with scope controls for the whole
   library, one collection, selected papers, or the active project. Return a
   concise answer beside evidence cards. Every factual research claim must link
   to the reference, exact quote, and attachment version, with an action to open
   the PDF at the supported source location. Show a page only when the indexed
   text has a verified page mapping; never infer a page from Zotero's page
   counts. Show conflicting or insufficient evidence explicitly; do not
   substitute a confidence score for traceable evidence.
3. **Compare** — a user-defined extraction table. Papers are rows and research
   questions are columns. Each populated cell links to its supporting passage;
   empty, conflicting, and unreported fields remain distinct. Let users save
   the table as a project artifact and export supported formats such as CSV.
4. **Discover** — search external scholarly metadata providers and indexes.
   Label each provider and access level. Do not imply that a metadata record
   includes full text or that every paper is open access. Import selected
   verified records to Zotero only after review.
5. **Organize** — preview proposed duplicate, collection, tag, or metadata
   changes before applying them. Require confirmation for Zotero writes and
   provide a clear change receipt; offer undo only when the underlying operation
   can reliably be reversed.

#### Provider coverage and access

| Provider                  | Role in References                                                                                   | What can be accessed                                                                                                                                                                                                                                                                              | Cost/access policy                                                                                                                                                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAlex                  | Broad, cross-disciplinary discovery index; intended as the primary scale source for scholarly search | Works, authors, venues, institutions, topics, filters, citation graph, and open-access/full-text availability where recorded. The product research note associates it with the roughly 240M-work scale referenced by Beaver; treat all corpus counts as dated and recheck before displaying them. | Basic API use has a free allowance; a free personal API key increases the allowance. API usage can become paid after that allowance. Default to no-charge usage only, never silently spend prepaid/paid quota, and stop with an explanation when the free allowance is exhausted. |
| Crossref                  | DOI lookup and bibliographic metadata verification                                                   | DOI metadata, title, creators, publication, dates, identifiers, and deposited relationships. Metadata is not itself the article full text; a content URL does not guarantee access.                                                                                                               | Public REST access does not require signup, but has rate limits. Identify the client with `mailto`, cache responsibly, and back off on rate-limit responses.                                                                                                                      |
| PubMed / NCBI E-utilities | Biomedical literature discovery and fielded search                                                   | PubMed records, abstracts and available MEDLINE indexing, including MeSH terms where assigned. PubMed metadata does not imply full-text access.                                                                                                                                                   | Public API with NCBI usage guidance and request limits. Use MeSH-aware query controls for biomedical searches; follow NCBI rate limits and attribution requirements.                                                                                                              |
| Europe PMC                | Biomedical discovery and open full-text retrieval                                                    | Publication metadata, abstracts, references, annotations, and full text for records whose content is available through Europe PMC. Full text is a subset; check each article's access and reuse license.                                                                                          | Public REST API. Retrieve and retain full text only when the article's access and license permit the intended use.                                                                                                                                                                |

Use provider filters in Discover rather than merging results without provenance.
Each result should show its provider, provider identifier (DOI/PMID/OpenAlex ID),
metadata freshness where available, and separate badges for **metadata**,
**abstract**, **open full text**, and **full text in Zotero**. Let users narrow by
discipline, date, type, language, MeSH term, and open-access availability only
where that provider supports the filter. DOI verification confirms metadata
matching; it does not verify that a paper's claims are true.

The roughly 240M figure is a product-research reference, not a permanent UI
promise. Counts and API access terms change; query provider metadata or omit
corpus-size claims rather than shipping a stale number. Beaver's public feature
page advertises 240M+ works, while OpenAlex publishes its own API and pricing
terms. Do not present the upstream attribution as confirmed unless verified by
the provider/product documentation at implementation time.

The Library view should keep the familiar reference table. Research-oriented
work should open in a split layout: evidence/results on the left and the source
PDF or citation details on the right. On narrow windows, switch between those
panels without losing query, selected sources, or table edits.

#### Desktop layout sketch

```text
References   Zotero: Connected · Local library        Model: Provider / Model
[Library] [Ask] [Compare] [Discover] [Organize]

Library
[Search title, author, DOI...] [Collection ▾] [Project ▾] [Index selected]
┌────────────────────────────────┬─────────────────────────────────────────┐
│ References and attachment state│ Selected reference                      │
│ Title · author · year · DOI    │ Metadata · attachments · project links  │
│ Indexed / Needs indexing       │ [Open in Zotero] [Add to project]        │
│ Batch select                   │                                         │
└────────────────────────────────┴─────────────────────────────────────────┘

Ask
[Question and source scope] [Run · estimated input tokens]
┌────────────────────────────────┬─────────────────────────────────────────┐
│ Answer with inline citations   │ Evidence · quote · locator · version   │
│ Supported / conflict / unknown │ [Open PDF at source location]           │
└────────────────────────────────┴─────────────────────────────────────────┘
```

Use the same compact header and page tabs across the References workflows.
Keep the source list/table as the main working surface, use a resizable inspector
for metadata and evidence, and show status with text plus restrained color rather
than color alone. On narrow windows, make the inspector a switchable panel.

### Cost, privacy, and evidence rules

- Keep PDF parsing, page-aware indexing, cache, and embedding storage on the
  user's device. Do not upload a Zotero library or PDFs to an Open Lecturer
  service.
- Reuse the connected Zotero desktop Local API and its local attachment paths
  where supported. Request permission before changing Zotero data. Never expose
  the local API port to the network.
- Retrieve a small set of relevant passages for each model call. Reuse unchanged
  extraction/index results and invalidate them when source versions change.
- With BYOK, send only the selected/retrieved context to the user's chosen model
  provider; disclose that the provider may charge for tokens. A local model can
  avoid API charges, with performance dependent on the user's hardware/model.
- Use public metadata APIs without claiming their rate limits or availability
  are unlimited. Cache responsibly and follow each provider's terms. For
  OpenAlex, enforce no-charge mode by default and stop before any paid/prepaid
  usage; do not use one shared app key to spend on behalf of all users.
- Keep provenance separate from assistant memory. Memory can guide how an
  assistant works; only source passages and verified metadata support academic
  claims.

### Implementation plan

Each phase is independently reviewable. Begin with a capability audit and
working preview; do not present proposed controls as functioning features.

#### Phase A: References page foundation

- Audit Zotero item, collection, attachment, full-text, version, file-opening,
  and write APIs against the current Zotero versions supported by the app.
- Map which capabilities are already in the core routes, renderer client,
  References UI, and Cita MCP. Preserve the existing assistant/model settings;
  do not create another assistant or provider configuration path.
- Refine the current page into Library, Ask, Compare, Discover, and
  Organize entry points, but expose only Library operations that already work.
- Add clear attachment and project-link states; keep the current search,
  collection filter, metadata, and BibTeX actions working.

Acceptance: users can tell whether Zotero is connected, what each item has
available, and which operations are supported. Existing reference and BibTeX
flows remain intact.

#### Phase B: Local attachment ingestion and indexing

- Use Zotero's existing full-text endpoint as the first text source for selected
  attachments, then index its content locally for reuse. Preserve item key,
  attachment key, attachment version, content hash, and exact text offsets.
- The current full-text response has no page boundaries. Add a page-aware local
  extraction fallback only where needed and technically supported; mark page
  locations unavailable until verified instead of deriving them from page
  counts.
- Support incremental indexing and re-index when the file changes. Show skipped
  or unsupported attachments with a reason.
- Keep PDFs in Zotero; store only extraction/index data needed for search unless
  a user explicitly chooses otherwise.

Acceptance: a selected local PDF can be indexed, inspected, refreshed after a
change, and searched without sending its contents to a hosted Open Lecturer
service.

#### Phase C: Evidence-grounded Ask

- Implement scoped BM25/keyword retrieval over indexed attachment text first;
  add semantic retrieval only when evaluation shows a need and an available
  embedding path is cost-transparent.
- Expose bounded `library_search` and `library_get` tools to the existing Cita
  assistant path. Return structured citations with Zotero item, attachment,
  source version, exact quote, and text offsets; include page only when a
  verified page mapping exists.
- Build evidence cards and source/PDF navigation. Require retrieved support for
  academic claims; label unsupported or conflicting claims rather than
  inventing a citation. Add page-level PDF deep links/highlights when page
  mapping is implemented.
- Show model/provider, selected source scope, and an input-token estimate when
  available before running; allow the user to narrow the scope.

Acceptance: a user can verify each displayed research claim against the exact
source passage and attachment version. Page navigation is available only for
sources with verified page mappings; source updates invalidate stale
citations/index entries.

#### Phase D: Comparison tables and project artifacts

- Let users define extraction questions and choose a bounded paper set.
- Generate cells with passage-level source links and explicit “not reported” or
  “conflicting evidence” states.
- Save accepted tables and evidence maps into the active project so team agents
  can retrieve them through existing artifact tools.
- Export only formats backed by working export code; start with CSV if no richer
  table export is already available.

Acceptance: the same evidence table is reviewable in References, discoverable
from the project, and reusable by Research/Teams without resending full PDFs.

#### Phase E: Discovery and safe organization

- Add provider adapters for OpenAlex, Crossref, PubMed/NCBI E-utilities, and
  Europe PMC. Implement source filters and a normalized result card while
  preserving provider-specific identifiers, query provenance, and source terms.
- Add OpenAlex's no-charge quota/key behavior, Crossref identification/rate
  handling, NCBI request pacing, and Europe PMC article-level full-text/license
  checks. Do not make paid calls by default or treat external metadata as
  article text.
- Distinguish metadata, abstract, open full text, and Zotero-local attachment
  availability. Deduplicate cross-provider results by DOI/PMID/OpenAlex ID
  without erasing the original provider records.
- Add staged Zotero organization: proposed changes → user review → explicit
  authorization → apply → receipt. Implement undo only for operations with
  reliable inverse actions.
- Add local caching and provider-specific attribution. Do not add paid search
  infrastructure or Open Lecturer credits.

Acceptance: external discovery and library changes are source-labelled,
permissioned, auditable, and usable without an Open Lecturer subscription.

### “Beaver-killer” quality bar

Do not use the label as a shipping claim until these conditions are met:

- Search works across a user's actual Zotero PDF library, not metadata alone.
- Every displayed source-backed claim and every extracted table cell can be
  traced to the exact paper, attachment version, and passage; page-level
  navigation is provided wherever verified page mappings are available.
- Changed or removed sources are detected so stale evidence is not silently
  presented as current.
- The workflow operates without an Open Lecturer subscription or credits; model
  charges are paid directly by the user, or avoided with a local model.
- Results flow into existing project conversations, team artifacts, Writing,
  and LaTeX without duplicating the user's project or reference library.
- Users can see what will be sent to their model provider and approve changes
  that modify Zotero data.
- Discover makes the four provider scopes explicit and never overstates the
  availability, license, or cost of a record/full-text result.

This is a product direction and implementation plan, not a claim that these
capabilities are currently available. Do not start implementation phases until
they are separately selected for execution.
