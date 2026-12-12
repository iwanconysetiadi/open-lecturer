# References Studio: source catalog and access rules

This companion document defines the external scholarly sources used only by the
References page. Recheck provider documentation, quotas, and licenses when each
adapter is implemented; do not hard-code changing corpus counts or rate limits
into the interface.

| Source                    | Use in References                                                         | What availability means                                                                                  | Provider documentation                                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAlex                  | Broad scholarly discovery and metadata search                             | A work record is metadata, not guaranteed abstract or full text. Show provider ID and link.              | [API authentication and pricing](https://help.openalex.org/api/authentication/) · [Example costs](https://help.openalex.org/access/example-costs/)                                                                  |
| Crossref                  | DOI lookup and bibliographic metadata verification                        | Confirms metadata matching; does not establish that the paper is accessible or its claims are correct.   | [REST API access and authentication](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/) · [REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) |
| PubMed / NCBI E-utilities | Biomedical search and record retrieval                                    | Abstracts and MEDLINE indexing, including MeSH where assigned. A PubMed record does not imply full text. | [NCBI APIs](https://ncbi.nlm.nih.gov/home/develop/api/) · [PubMed Help](https://pubmed.ncbi.nlm.nih.gov/help/)                                                                                                      |
| Europe PMC                | Biomedical metadata, references, annotations, and eligible open full text | Full text is available only for a subset; check the article-level access and reuse license.              | [REST API](https://dev.europepmc.org/RestfulWebService) · [Open access subset](https://dev.europepmc.org/downloads/openaccess)                                                                                      |

## Product rules

- Label metadata, abstract, open full text, and a Zotero-local PDF as separate
  availability states. Never infer full-text access from a DOI or search result.
- Preserve the provider, query, provider identifier, retrieval time, and license
  or access signal alongside each result. Deduplicate display records without
  discarding the source records.
- Follow each provider's current attribution, caching, and request-rate rules.
  Back off on rate limits and make provider errors visible in References.
- Use a no-charge OpenAlex mode by default. Stop when its free allowance is
  exhausted; never trigger paid/prepaid usage silently. If an optional
  user-owned key is supported, apply it only to that user's requests.
- Beaver publicly advertises a 240M+ corpus, but do not attribute that figure
  to OpenAlex without confirmation from product/provider documentation. Avoid a
  fixed corpus count in UI because counts and access terms change.
- Crossref DOI matching verifies bibliographic identity only. Academic claims
  still need direct evidence passages from accessible source text.
