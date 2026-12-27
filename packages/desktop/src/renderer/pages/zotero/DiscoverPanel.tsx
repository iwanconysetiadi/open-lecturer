import {
  Alert,
  Button,
  Checkbox,
  Empty,
  Input,
  InputNumber,
  Message,
  Pagination,
  Popover,
  Radio,
  Select,
  Skeleton,
  Tag,
} from '@arco-design/web-react';
import { Copy, Info, Plus, Search } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { openExternalUrl } from '@renderer/utils/platform';
import { createZoteroItem } from '@renderer/services/zotero';
import styles from './DiscoverPanel.module.css';
import {
  DISCOVER_RESULT_LIMIT,
  appendDiscoveryRecords,
  filterDiscoveryRecords,
  mergeDiscoveryResults,
  sortDiscoveryRecords,
  type DiscoverProvider,
  type DiscoveryCreator,
  type DiscoveryProviderPage,
  type DiscoveryRecord,
  type DiscoverySort,
} from './discoverModel';

type ProviderSelection = DiscoverProvider | 'all';

const PAGE_SIZE = 20;

const providerLabels: Record<DiscoverProvider, string> = {
  openalex: 'OpenAlex',
  crossref: 'Crossref',
  pubmed: 'PubMed',
  europepmc: 'Europe PMC',
};

const ALL_PROVIDERS: DiscoverProvider[] = ['openalex', 'crossref', 'pubmed', 'europepmc'];

const readJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}`);
  return (await response.json()) as T;
};

const numericTotal = (value: unknown): number | null => {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const stripTags = (value: string): string =>
  value
    .replace(/<[^>]+>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();

const reconstructAbstract = (inverted: unknown): string => {
  if (!inverted || typeof inverted !== 'object') return '';
  const positions: Array<[number, string]> = [];
  for (const [word, indexes] of Object.entries(inverted as Record<string, number[]>)) {
    if (!Array.isArray(indexes)) continue;
    for (const index of indexes) {
      if (typeof index === 'number') positions.push([index, word]);
    }
  }
  return positions
    .toSorted((left, right) => left[0] - right[0])
    .map(([, word]) => word)
    .join(' ');
};

const authorNames = (authors: unknown): string => {
  if (!Array.isArray(authors)) return '';
  return authors
    .map((author) => {
      if (author && typeof author === 'object') {
        const item = author as Record<string, unknown>;
        return [item.given, item.family, item.name].filter((part) => typeof part === 'string').join(' ');
      }
      return '';
    })
    .filter(Boolean)
    .slice(0, 8)
    .join(', ');
};

const splitDisplayName = (value: string): DiscoveryCreator => {
  const parts = value.trim().split(/\s+/u).filter(Boolean);
  if (parts.length < 2) return { name: value.trim() };
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1] };
};

const crossrefCreators = (authors: unknown): DiscoveryCreator[] => {
  if (!Array.isArray(authors)) return [];
  return authors
    .map((author): DiscoveryCreator | null => {
      if (!author || typeof author !== 'object') return null;
      const item = author as Record<string, unknown>;
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      if (name) return { name };
      const firstName = typeof item.given === 'string' ? item.given.trim() : '';
      const lastName = typeof item.family === 'string' ? item.family.trim() : '';
      if (!firstName && !lastName) return null;
      return { firstName: firstName || undefined, lastName: lastName || undefined };
    })
    .filter((creator): creator is DiscoveryCreator => creator !== null);
};

const openAlexItemType = (value: unknown): string => {
  switch (String(value ?? '').toLowerCase()) {
    case 'preprint':
      return 'preprint';
    case 'book':
      return 'book';
    case 'book-chapter':
      return 'bookSection';
    case 'proceedings-article':
      return 'conferencePaper';
    case 'dissertation':
      return 'thesis';
    case 'report':
      return 'report';
    default:
      return 'journalArticle';
  }
};

const crossrefItemType = (value: unknown): string => {
  switch (String(value ?? '').toLowerCase()) {
    case 'posted-content':
      return 'preprint';
    case 'book':
      return 'book';
    case 'book-chapter':
      return 'bookSection';
    case 'proceedings-article':
      return 'conferencePaper';
    case 'dissertation':
      return 'thesis';
    case 'report':
      return 'report';
    default:
      return 'journalArticle';
  }
};

const europePmcItemType = (value: unknown): string => {
  const type = String(value ?? '').toLowerCase();
  if (type.includes('preprint')) return 'preprint';
  if (type.includes('book')) return 'book';
  return 'journalArticle';
};

const mapOpenAlex = (results: Array<Record<string, unknown>>): DiscoveryRecord[] =>
  results.map((item): DiscoveryRecord => {
    const id = String(item.id ?? '');
    const access = item.open_access as { is_oa?: boolean; oa_url?: string | null } | undefined;
    const authorships = item.authorships as Array<{ author?: { display_name?: string } }> | undefined;
    const creators = (authorships ?? [])
      .map((entry) => entry.author?.display_name)
      .filter((name): name is string => Boolean(name))
      .map(splitDisplayName);
    const source = (item.primary_location as { source?: { display_name?: string } } | undefined)?.source;
    return {
      id: id || String(item.doi ?? item.title ?? Math.random()),
      provider: 'openalex',
      providerId: id.split('/').pop() ?? id,
      title: String(item.title ?? ''),
      authors: creators
        .map((creator) => [creator.firstName, creator.lastName, creator.name].filter(Boolean).join(' '))
        .slice(0, 8)
        .join(', '),
      year: String(item.publication_year ?? ''),
      doi: String(item.doi ?? '').replace(/^https?:\/\/doi\.org\//iu, ''),
      abstract: '',
      url: id,
      openAccess: typeof access?.is_oa === 'boolean' ? access.is_oa : null,
      creators,
      publicationTitle: source?.display_name,
      itemType: openAlexItemType(item.type),
    };
  });

const fetchOpenAlexPage = async (query: string, perPage: number, cursor: string) => {
  const params = new URLSearchParams({
    search: query,
    per_page: String(perPage),
    cursor,
    select: 'id,doi,title,publication_year,authorships,open_access,biblio,type,primary_location',
    mailto: 'service@open-lecturer.com',
  });
  return readJson<{
    meta?: { count?: number; next_cursor?: string | null };
    results?: Array<Record<string, unknown>>;
  }>(`https://api.openalex.org/works?${params}`);
};

const fetchOpenAlexAbstract = async (id: string): Promise<string> => {
  const data = await readJson<{ abstract_inverted_index?: unknown }>(
    `https://api.openalex.org/works/${encodeURIComponent(id)}?select=abstract_inverted_index`
  );
  return reconstructAbstract(data.abstract_inverted_index);
};

const searchOpenAlex = async (query: string, cursor: string | null): Promise<DiscoveryProviderPage> => {
  let nextCursor = cursor ?? '*';
  let remaining = DISCOVER_RESULT_LIMIT;
  const records: DiscoveryRecord[] = [];
  let total: number | null = null;

  while (remaining > 0) {
    const page = await fetchOpenAlexPage(query, Math.min(200, remaining), nextCursor);
    total = numericTotal(page.meta?.count) ?? total;
    const pageRecords = mapOpenAlex(page.results ?? []);
    records.push(...pageRecords);
    const next = typeof page.meta?.next_cursor === 'string' && page.meta.next_cursor ? page.meta.next_cursor : null;
    if (!next || pageRecords.length === 0) {
      nextCursor = null;
      break;
    }
    nextCursor = next;
    remaining -= pageRecords.length;
  }

  return { records: records.slice(0, DISCOVER_RESULT_LIMIT), total, next: nextCursor };
};

const searchCrossref = async (query: string, cursor: string | null): Promise<DiscoveryProviderPage> => {
  const offset = Number(cursor ?? 0) || 0;
  const params = new URLSearchParams({
    'query.bibliographic': query,
    rows: String(DISCOVER_RESULT_LIMIT),
    offset: String(offset),
    mailto: 'service@open-lecturer.com',
  });
  const data = await readJson<{
    message?: { items?: Array<Record<string, unknown>>; 'total-results'?: number };
  }>(`https://api.crossref.org/works?${params}`);
  const records = (data.message?.items ?? []).map((item, index): DiscoveryRecord => {
    const title = Array.isArray(item.title) ? String(item.title[0] ?? '') : '';
    const doi = String(item.DOI ?? '');
    const date = item.published as { 'date-parts'?: number[][] } | undefined;
    const creators = crossrefCreators(item.author);
    const container = Array.isArray(item['container-title']) ? String(item['container-title'][0] ?? '') : '';
    return {
      id: doi || `crossref-${offset + index}-${title}`,
      provider: 'crossref',
      providerId: doi,
      title,
      authors: authorNames(item.author),
      year: String(date?.['date-parts']?.[0]?.[0] ?? ''),
      doi,
      abstract: stripTags(String(item.abstract ?? '')),
      url: doi ? `https://doi.org/${encodeURIComponent(doi)}` : String(item.URL ?? ''),
      openAccess: null,
      creators,
      publicationTitle: container || undefined,
      itemType: crossrefItemType(item.type),
    };
  });
  const total = numericTotal(data.message?.['total-results']);
  const nextOffset = offset + records.length;
  const next =
    records.length > 0 && (total === null ? records.length === DISCOVER_RESULT_LIMIT : nextOffset < total)
      ? String(nextOffset)
      : null;
  return { records, total, next };
};

const fetchPubMedAbstract = async (pmid: string): Promise<string> => {
  if (typeof DOMParser === 'undefined') return '';
  const params = new URLSearchParams({ db: 'pubmed', id: pmid, retmode: 'xml' });
  const response = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${params}`);
  if (!response.ok) throw new Error(`PubMed returned HTTP ${response.status}`);
  const document = new DOMParser().parseFromString(await response.text(), 'application/xml');
  return Array.from(document.getElementsByTagName('AbstractText'))
    .map((node) => {
      const text = node.textContent?.trim() ?? '';
      const label = node.getAttribute('Label');
      return label ? `${label}: ${text}` : text;
    })
    .filter(Boolean)
    .join(' ');
};

const searchPubMed = async (query: string, cursor: string | null): Promise<DiscoveryProviderPage> => {
  const start = Number(cursor ?? 0) || 0;
  const searchParams = new URLSearchParams({
    db: 'pubmed',
    term: query,
    retmode: 'json',
    retstart: String(start),
    retmax: String(DISCOVER_RESULT_LIMIT),
  });
  const search = await readJson<{ esearchresult?: { idlist?: string[]; count?: string } }>(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams}`
  );
  const ids = search.esearchresult?.idlist ?? [];
  const total = numericTotal(search.esearchresult?.count);
  if (ids.length === 0) return { records: [], total, next: null };

  const summaryParams = new URLSearchParams({ db: 'pubmed', id: ids.join(','), retmode: 'json' });
  const summary = await readJson<{ result?: { uids?: string[]; [key: string]: unknown } }>(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams}`
  );
  const records = (summary.result?.uids ?? []).map((uid): DiscoveryRecord => {
    const item = summary.result?.[uid] as Record<string, unknown> | undefined;
    const creators = Array.isArray(item?.authors)
      ? item.authors
          .map((author) => (author as { name?: string }).name)
          .filter((name): name is string => Boolean(name))
          .map((name) => ({ name }))
      : [];
    const authors = creators.map((creator) => creator.name).join(', ');
    return {
      id: `pubmed:${uid}`,
      provider: 'pubmed',
      providerId: uid,
      title: String(item?.title ?? ''),
      authors,
      year: String(item?.pubdate ?? '').match(/\d{4}/u)?.[0] ?? '',
      doi: '',
      abstract: '',
      url: `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(uid)}/`,
      openAccess: null,
      creators,
      publicationTitle: String(item?.fulljournalname ?? item?.source ?? '') || undefined,
      itemType: 'journalArticle',
    };
  });
  const next = total !== null && start + ids.length < total && ids.length > 0 ? String(start + ids.length) : null;
  return { records, total, next };
};

const searchEuropePmc = async (query: string, cursor: string | null): Promise<DiscoveryProviderPage> => {
  const cursorMark = cursor ?? '*';
  const params = new URLSearchParams({
    query,
    format: 'json',
    pageSize: String(DISCOVER_RESULT_LIMIT),
    resultType: 'core',
    cursorMark,
  });
  const data = await readJson<{
    hitCount?: number;
    nextCursorMark?: string;
    resultList?: { result?: Array<Record<string, unknown>> };
  }>(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params}`);
  const records = (data.resultList?.result ?? []).map((item, index): DiscoveryRecord => {
    const authorList = (item.authorList as { author?: Array<Record<string, unknown>> } | undefined)?.author;
    const creators: DiscoveryCreator[] = Array.isArray(authorList)
      ? authorList
          .map((author): DiscoveryCreator | null => {
            const firstName = String(author.firstName ?? '').trim();
            const lastName = String(author.lastName ?? '').trim();
            if (firstName || lastName) {
              return { firstName: firstName || undefined, lastName: lastName || undefined };
            }
            const fullName = String(author.fullName ?? '').trim();
            return fullName ? splitDisplayName(fullName) : null;
          })
          .filter((creator): creator is DiscoveryCreator => creator !== null)
      : String(item.authorString ?? '')
          .split(/,\s*/u)
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => ({ name }));
    const journal = (item.journalInfo as { journal?: { title?: string } } | undefined)?.journal;
    return {
      id: `europepmc:${String(item.id ?? index)}`,
      provider: 'europepmc',
      providerId: String(item.id ?? ''),
      title: String(item.title ?? ''),
      authors: creators
        .map((creator) => [creator.firstName, creator.lastName, creator.name].filter(Boolean).join(' '))
        .slice(0, 8)
        .join(', '),
      year: String(item.firstPublicationDate ?? '').slice(0, 4),
      doi: String(item.doi ?? ''),
      abstract: stripTags(String(item.abstractText ?? '')),
      url: `https://europepmc.org/article/${String(item.source ?? 'MED')}/${String(item.id ?? '')}`,
      openAccess: typeof item.isOpenAccess === 'string' ? item.isOpenAccess === 'Y' : null,
      creators,
      publicationTitle: journal?.title || String(item.journalTitle ?? '') || undefined,
      itemType: europePmcItemType(item.pubType),
    };
  });
  const next =
    data.nextCursorMark && data.nextCursorMark !== cursorMark && records.length > 0 ? data.nextCursorMark : null;
  return { records, total: numericTotal(data.hitCount), next };
};

const providerSearch: Record<
  DiscoverProvider,
  (query: string, cursor: string | null) => Promise<DiscoveryProviderPage>
> = {
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  pubmed: searchPubMed,
  europepmc: searchEuropePmc,
};

type RecentSearch = {
  term: string;
  provider: ProviderSelection;
};

const DiscoverPanel: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [provider, setProvider] = useState<ProviderSelection>('all');
  const [query, setQuery] = useState('');
  const [records, setRecords] = useState<DiscoveryRecord[]>([]);
  const [resultMeta, setResultMeta] = useState<{ loaded: number; total: number | null }>({
    loaded: 0,
    total: null,
  });
  const [cursors, setCursors] = useState<Partial<Record<DiscoverProvider, string>>>({});
  const [hasMore, setHasMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [expandedAbstracts, setExpandedAbstracts] = useState<Set<string>>(new Set());
  const [abstracts, setAbstracts] = useState<Record<string, string>>({});
  const [abstractLoading, setAbstractLoading] = useState<Set<string>>(new Set());
  const [addingIds, setAddingIds] = useState<Set<string>>(new Set());
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [yearFrom, setYearFrom] = useState<number | undefined>();
  const [yearTo, setYearTo] = useState<number | undefined>();
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [doiOnly, setDoiOnly] = useState(false);
  const [providerFilter, setProviderFilter] = useState<DiscoverProvider[]>(ALL_PROVIDERS);
  const [sort, setSort] = useState<DiscoverySort>('relevance');

  const activeProviders = useMemo<DiscoverProvider[]>(
    () => (provider === 'all' ? ALL_PROVIDERS : [provider]),
    [provider]
  );

  const providerFilterKey = providerFilter.join(',');
  useEffect(() => {
    setPage(1);
  }, [yearFrom, yearTo, openAccessOnly, doiOnly, providerFilterKey, sort]);

  const filteredRecords = useMemo(
    () =>
      sortDiscoveryRecords(
        filterDiscoveryRecords(records, { yearFrom, yearTo, openAccessOnly, doiOnly, providers: providerFilter }),
        sort
      ),
    [records, yearFrom, yearTo, openAccessOnly, doiOnly, providerFilter, sort]
  );

  const runSearch = useCallback(
    async (term: string, mode: 'new' | 'more') => {
      const normalized = term.trim();
      if (!normalized) return;
      const baseCursors = mode === 'new' ? {} : cursors;
      const providerLabel = provider === 'all' ? t('zotero.discoverAllProviders') : providerLabels[provider];

      if (mode === 'new') {
        setSearching(true);
        setHasSearched(true);
        setError(null);
        setPage(1);
        setExpandedAbstracts(new Set());
        setAbstracts({});
        setAbstractLoading(new Set());
        setRecentSearches((current) =>
          [{ term: normalized, provider }, ...current.filter((item) => item.term !== normalized)].slice(0, 6)
        );
      } else {
        setLoadingMore(true);
      }

      try {
        const settled = await Promise.allSettled(
          activeProviders.map((activeProvider) =>
            providerSearch[activeProvider](normalized, baseCursors[activeProvider] ?? null)
          )
        );
        const outcomes = settled.flatMap((result, index) =>
          result.status === 'fulfilled' ? [{ provider: activeProviders[index], page: result.value }] : []
        );
        if (outcomes.length === 0) {
          const failure = settled.find((result) => result.status === 'rejected');
          throw failure?.status === 'rejected' ? failure.reason : new Error('No provider returned results.');
        }

        const nextCursors = { ...baseCursors };
        let anyNext = false;
        for (const outcome of outcomes) {
          nextCursors[outcome.provider] = outcome.page.next ?? undefined;
          if (outcome.page.next) anyNext = true;
        }

        const totals = outcomes.map((outcome) => outcome.page.total);
        const total = totals.every((value): value is number => typeof value === 'number')
          ? totals.reduce((sum, value) => sum + value, 0)
          : null;

        if (mode === 'new') {
          const merged = mergeDiscoveryResults(outcomes.map((outcome) => outcome.page));
          setRecords(merged.records);
          setResultMeta({ loaded: merged.records.length, total: merged.total });
        } else {
          const merged = appendDiscoveryRecords(
            records,
            outcomes.flatMap((outcome) => outcome.page.records)
          );
          setRecords(merged);
          setResultMeta({ loaded: merged.length, total: resultMeta.total });
        }
        setCursors(nextCursors);
        setHasMore(anyNext);

        const failedCount = settled.length - outcomes.length;
        if (failedCount > 0) Message.warning(t('zotero.discoverPartialFailure', { count: failedCount }));
      } catch (cause) {
        console.error(`Could not search ${providerLabel}:`, cause);
        if (mode === 'new') {
          setRecords([]);
          setResultMeta({ loaded: 0, total: null });
          setCursors({});
          setHasMore(false);
          setError(t('zotero.discoverFailed'));
        } else {
          Message.error(t('zotero.discoverFailed'));
        }
      } finally {
        setSearching(false);
        setLoadingMore(false);
      }
    },
    [activeProviders, cursors, provider, records, resultMeta.total, t]
  );

  const changeProvider = (value: ProviderSelection) => {
    setProvider(value);
    setProviderFilter(value === 'all' ? ALL_PROVIDERS : [value]);
    setRecords([]);
    setResultMeta({ loaded: 0, total: null });
    setCursors({});
    setHasMore(false);
    setHasSearched(false);
    setError(null);
    setPage(1);
    setAbstracts({});
    setAbstractLoading(new Set());
    setExpandedAbstracts(new Set());
  };

  const copyDoi = async (doi: string) => {
    try {
      await navigator.clipboard.writeText(doi);
      Message.success(t('zotero.discoverDoiCopied'));
    } catch {
      Message.error(t('common.failed'));
    }
  };

  const addToZotero = async (record: DiscoveryRecord) => {
    const abstractText = abstracts[record.id] ?? record.abstract;
    setAddingIds((current) => new Set(current).add(record.id));
    try {
      const result = await createZoteroItem({
        itemType: record.itemType ?? 'journalArticle',
        title: record.title.trim() || t('zotero.discoverUntitled'),
        creators:
          record.creators && record.creators.length > 0
            ? record.creators
            : record.authors
              ? record.authors
                  .split(/,\s*/u)
                  .map((name) => name.trim())
                  .filter(Boolean)
                  .map((name) => ({ name }))
              : [],
        date: record.year || undefined,
        publicationTitle: record.publicationTitle,
        doi: record.doi || undefined,
        url: record.url || undefined,
        abstractNote: abstractText || undefined,
      });
      if (result.duplicate) {
        Message.info(t('zotero.discoverAlreadyInLibrary'));
        return;
      }
      setAddedIds((current) => new Set(current).add(record.id));
      Message.success(t('zotero.discoverAddedToZotero'));
    } catch (cause) {
      console.error('Could not add the record to Zotero:', cause);
      Message.error(t('zotero.discoverAddFailed'));
    } finally {
      setAddingIds((current) => {
        const next = new Set(current);
        next.delete(record.id);
        return next;
      });
    }
  };

  const openRecord = (record: DiscoveryRecord) => {
    void openExternalUrl(record.url).catch((cause: unknown) =>
      console.error('Could not open scholarly record:', cause)
    );
  };

  const toggleAbstract = (id: string) => {
    setExpandedAbstracts((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const revealAbstract = async (record: DiscoveryRecord) => {
    if (record.abstract || abstracts[record.id]) {
      toggleAbstract(record.id);
      return;
    }
    if (record.provider !== 'openalex' && record.provider !== 'pubmed') return;

    setAbstractLoading((current) => new Set(current).add(record.id));
    try {
      const text =
        record.provider === 'openalex'
          ? await fetchOpenAlexAbstract(record.providerId)
          : await fetchPubMedAbstract(record.providerId);
      if (!text) {
        Message.info(t('zotero.discoverNoAbstract'));
        return;
      }
      setAbstracts((current) => ({ ...current, [record.id]: text }));
      setExpandedAbstracts((current) => new Set(current).add(record.id));
    } catch (cause) {
      console.error('Could not load the abstract:', cause);
      Message.error(t('zotero.discoverAbstractFailed'));
    } finally {
      setAbstractLoading((current) => {
        const next = new Set(current);
        next.delete(record.id);
        return next;
      });
    }
  };

  const resultSummary =
    resultMeta.total !== null
      ? t('zotero.discoverResultCount', {
          loaded: resultMeta.loaded,
          total: resultMeta.total.toLocaleString(i18n.language),
        })
      : t('zotero.discoverResultCountUnknown', { loaded: resultMeta.loaded });

  const hasProviderFilter = provider === 'all' && providerFilter.length !== ALL_PROVIDERS.length;
  const hasActiveFilters = Boolean(
    yearFrom != null || yearTo != null || openAccessOnly || doiOnly || sort !== 'relevance' || hasProviderFilter
  );
  const resetFilters = () => {
    setYearFrom(undefined);
    setYearTo(undefined);
    setOpenAccessOnly(false);
    setDoiOnly(false);
    setProviderFilter(ALL_PROVIDERS);
    setSort('relevance');
  };
  const yearFilterLabel =
    yearFrom != null && yearTo != null
      ? `${yearFrom}–${yearTo}`
      : yearFrom != null
        ? t('zotero.discoverFilterFromYear', { year: yearFrom })
        : yearTo != null
          ? t('zotero.discoverFilterUntilYear', { year: yearTo })
          : '';
  const sortLabels: Record<DiscoverySort, string> = {
    relevance: t('zotero.discoverSortRelevance'),
    newest: t('zotero.discoverSortNewest'),
    oldest: t('zotero.discoverSortOldest'),
    title: t('zotero.discoverSortTitle'),
  };

  const pageRecords = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const exampleQueries = [
    t('zotero.discoverExampleTopic'),
    t('zotero.discoverExampleAuthor'),
    t('zotero.discoverExampleDoi'),
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <Radio.Group
          type='button'
          value={provider}
          onChange={(value) => changeProvider(value as ProviderSelection)}
          className={styles.providerGroup}
          aria-label={t('zotero.discoverProvider')}
        >
          <Radio value='all'>{t('zotero.discoverAllProviders')}</Radio>
          {ALL_PROVIDERS.map((item) => (
            <Radio key={item} value={item}>
              {providerLabels[item]}
            </Radio>
          ))}
        </Radio.Group>

        <div className={styles.searchRow}>
          <Input.Search
            allowClear
            className={styles.searchInput}
            value={query}
            placeholder={t('zotero.discoverSearchPlaceholder')}
            onChange={setQuery}
            onSearch={() => void runSearch(query, 'new')}
          />
          <Button
            type='primary'
            icon={<Search />}
            loading={searching}
            disabled={!query.trim()}
            onClick={() => void runSearch(query, 'new')}
          >
            {t('zotero.discoverSearch')}
          </Button>
          <Popover content={<span className='max-w-280px text-12px leading-18px'>{t('zotero.discoverMethod')}</span>}>
            <Button
              type='text'
              size='mini'
              icon={<Info theme='outline' size={14} />}
              aria-label={t('zotero.discoverMethod')}
            />
          </Popover>
        </div>

        <div className={styles.filterRow}>
          <InputNumber
            className={styles.yearInput}
            value={yearFrom}
            min={1900}
            max={2100}
            placeholder={t('zotero.discoverYearFrom')}
            onChange={(value) => setYearFrom(typeof value === 'number' ? value : undefined)}
          />
          <span className={styles.yearSeparator}>–</span>
          <InputNumber
            className={styles.yearInput}
            value={yearTo}
            min={1900}
            max={2100}
            placeholder={t('zotero.discoverYearTo')}
            onChange={(value) => setYearTo(typeof value === 'number' ? value : undefined)}
          />
          <Checkbox checked={openAccessOnly} onChange={setOpenAccessOnly}>
            {t('zotero.discoverOpenAccessOnly')}
          </Checkbox>
          <Checkbox checked={doiOnly} onChange={setDoiOnly}>
            {t('zotero.discoverDoiOnly')}
          </Checkbox>
          <Select
            className={styles.sortSelect}
            value={sort}
            aria-label={t('zotero.discoverSort')}
            onChange={(value) => setSort(value as DiscoverySort)}
          >
            {(Object.keys(sortLabels) as DiscoverySort[]).map((key) => (
              <Select.Option key={key} value={key}>
                {sortLabels[key]}
              </Select.Option>
            ))}
          </Select>
          {hasActiveFilters ? (
            <Button type='text' size='mini' onClick={resetFilters}>
              {t('zotero.discoverResetFilters')}
            </Button>
          ) : null}
        </div>

        {provider === 'all' ? (
          <Checkbox.Group
            className={styles.providerFilter}
            value={providerFilter}
            onChange={(values) => {
              const next = values as DiscoverProvider[];
              setProviderFilter(next.length > 0 ? next : ALL_PROVIDERS);
            }}
          >
            {ALL_PROVIDERS.map((item) => (
              <Checkbox key={item} value={item}>
                {providerLabels[item]}
              </Checkbox>
            ))}
          </Checkbox.Group>
        ) : null}

        {hasActiveFilters ? (
          <div className={styles.activeFilters}>
            {yearFilterLabel ? (
              <Tag
                closable
                onClose={() => {
                  setYearFrom(undefined);
                  setYearTo(undefined);
                }}
              >
                {yearFilterLabel}
              </Tag>
            ) : null}
            {openAccessOnly ? (
              <Tag closable onClose={() => setOpenAccessOnly(false)}>
                {t('zotero.discoverOpenAccessOnly')}
              </Tag>
            ) : null}
            {doiOnly ? (
              <Tag closable onClose={() => setDoiOnly(false)}>
                {t('zotero.discoverDoiOnly')}
              </Tag>
            ) : null}
            {hasProviderFilter ? (
              <Tag closable onClose={() => setProviderFilter(ALL_PROVIDERS)}>
                {providerFilter.map((item) => providerLabels[item]).join(', ')}
              </Tag>
            ) : null}
            {sort !== 'relevance' ? (
              <Tag closable onClose={() => setSort('relevance')}>
                {sortLabels[sort]}
              </Tag>
            ) : null}
          </div>
        ) : null}
      </div>

      {hasSearched && !error ? (
        <div className={styles.summary}>
          <span className={styles.resultCount} data-testid='discover-result-count'>
            {resultSummary}
          </span>
          <span className={styles.summaryHint}>
            {hasActiveFilters
              ? t('zotero.discoverFilteredCount', { filtered: filteredRecords.length, loaded: records.length })
              : provider === 'all'
                ? t('zotero.discoverAllProviders')
                : providerLabels[provider]}
          </span>
        </div>
      ) : null}

      {error ? (
        <Alert
          type='error'
          content={
            <div className={styles.errorRow}>
              <span>{error}</span>
              <Button size='mini' onClick={() => void runSearch(query, 'new')}>
                {t('common.retry')}
              </Button>
            </div>
          }
        />
      ) : null}

      {searching && records.length === 0 ? (
        <div className={styles.skeletonList}>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className={styles.skeletonCard}>
              <Skeleton animation text={{ rows: 3, width: ['80%', '55%', '92%'] }} />
            </div>
          ))}
        </div>
      ) : !hasSearched ? (
        <div className={styles.emptyState}>
          <Empty description={t('zotero.discoverStart')} />
          <div className={styles.examples}>
            {exampleQueries.map((example) => (
              <Button
                key={example}
                size='small'
                type='outline'
                className={styles.exampleChip}
                onClick={() => {
                  setQuery(example);
                  void runSearch(example, 'new');
                }}
              >
                {example}
              </Button>
            ))}
          </div>
        </div>
      ) : records.length === 0 && !searching ? (
        <div className={styles.emptyState}>
          <Empty description={t('zotero.discoverEmpty')} />
        </div>
      ) : filteredRecords.length === 0 && !searching ? (
        <div className={styles.emptyState}>
          <Empty description={t('zotero.discoverFilterEmpty')} />
          <Button size='small' onClick={resetFilters}>
            {t('zotero.discoverResetFilters')}
          </Button>
        </div>
      ) : (
        <>
          <div className={styles.results} data-testid='discover-results'>
            {pageRecords.map((record) => {
              const expanded = expandedAbstracts.has(record.id);
              const abstractText = abstracts[record.id] ?? record.abstract;
              const canLoadAbstract = record.provider === 'openalex' || record.provider === 'pubmed';
              return (
                <article key={record.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <button type='button' className={styles.title} onClick={() => openRecord(record)}>
                      {record.title || t('zotero.discoverUntitled')}
                    </button>
                    <div className={styles.badges}>
                      <Tag>{providerLabels[record.provider]}</Tag>
                      <Tag color={record.openAccess === true ? 'green' : 'gray'}>
                        {record.openAccess === null
                          ? t('zotero.discoverMetadataOnly')
                          : record.openAccess
                            ? t('zotero.discoverOpenAccess')
                            : t('zotero.discoverAccessUnknown')}
                      </Tag>
                      {record.year ? <span className={styles.year}>{record.year}</span> : null}
                    </div>
                  </div>
                  <div className={styles.authors}>{record.authors || t('zotero.discoverUnknownAuthors')}</div>
                  {abstractText ? (
                    <>
                      <p className={`${styles.abstract} ${expanded ? styles.abstractOpen : ''}`}>{abstractText}</p>
                      {abstractText.length > 260 ? (
                        <Button
                          type='text'
                          size='mini'
                          className={styles.abstractToggle}
                          onClick={() => toggleAbstract(record.id)}
                        >
                          {t(expanded ? 'zotero.discoverShowLess' : 'zotero.discoverShowMore')}
                        </Button>
                      ) : null}
                    </>
                  ) : canLoadAbstract ? (
                    <Button
                      type='text'
                      size='mini'
                      className={styles.abstractToggle}
                      loading={abstractLoading.has(record.id)}
                      onClick={() => void revealAbstract(record)}
                    >
                      {t('zotero.discoverShowAbstract')}
                    </Button>
                  ) : null}
                  <div className={styles.cardFooter}>
                    {record.doi ? <code className={styles.doi}>{record.doi}</code> : <span />}
                    <div className={styles.cardActions}>
                      {addedIds.has(record.id) ? (
                        <Tag color='green'>{t('zotero.discoverAdded')}</Tag>
                      ) : (
                        <Button
                          type='text'
                          size='mini'
                          icon={<Plus size={12} />}
                          loading={addingIds.has(record.id)}
                          onClick={() => void addToZotero(record)}
                        >
                          {t('zotero.discoverAddToZotero')}
                        </Button>
                      )}
                      {record.doi ? (
                        <Button
                          type='text'
                          size='mini'
                          icon={<Copy size={12} />}
                          onClick={() => void copyDoi(record.doi)}
                        >
                          {t('zotero.discoverCopyDoi')}
                        </Button>
                      ) : null}
                      <Button type='text' size='mini' onClick={() => openRecord(record)}>
                        {t('zotero.discoverOpen')}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className={styles.pagerRow}>
            <Pagination
              current={page}
              pageSize={PAGE_SIZE}
              total={filteredRecords.length}
              showTotal
              size='small'
              onChange={setPage}
            />
            {hasMore ? (
              <Button loading={loadingMore} onClick={() => void runSearch(query, 'more')}>
                {t('zotero.discoverLoadMore')}
              </Button>
            ) : (
              <span className={styles.noMore}>{t('zotero.discoverNoMore')}</span>
            )}
          </div>
        </>
      )}

      {recentSearches.length > 0 ? (
        <section className={styles.history}>
          <div className={styles.historyTitle}>{t('zotero.discoverSearchLog')}</div>
          <div className={styles.historyChips}>
            {recentSearches.map((entry) => (
              <Button
                key={`${entry.provider}:${entry.term}`}
                size='mini'
                type='outline'
                className={styles.historyChip}
                onClick={() => {
                  setQuery(entry.term);
                  void runSearch(entry.term, 'new');
                }}
              >
                {entry.term}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <span className={styles.noMore}>{t('zotero.discoverNoSearches')}</span>
      )}
    </div>
  );
};

export default DiscoverPanel;
