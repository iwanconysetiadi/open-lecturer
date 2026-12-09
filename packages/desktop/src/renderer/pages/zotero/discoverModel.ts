export type DiscoverProvider = 'openalex' | 'crossref' | 'pubmed' | 'europepmc';

export type DiscoveryCreator = {
  firstName?: string;
  lastName?: string;
  name?: string;
};

export type DiscoveryRecord = {
  id: string;
  provider: DiscoverProvider;
  providerId: string;
  title: string;
  authors: string;
  year: string;
  doi: string;
  abstract: string;
  url: string;
  openAccess: boolean | null;
  /** Structured creators for Zotero import; optional for cached/older data. */
  creators?: DiscoveryCreator[];
  publicationTitle?: string;
  itemType?: string;
};

export type DiscoverySearchResult = {
  records: DiscoveryRecord[];
  total: number | null;
};

/** One provider page. `next` is the cursor for the following page. */
export type DiscoveryProviderPage = DiscoverySearchResult & {
  next: string | null;
};

export type DiscoverySort = 'relevance' | 'newest' | 'oldest' | 'title';

export type DiscoveryFilters = {
  yearFrom?: number | null;
  yearTo?: number | null;
  openAccessOnly?: boolean;
  doiOnly?: boolean;
  providers?: DiscoverProvider[];
};

/** Records requested from each provider per search or load-more step. */
export const DISCOVER_RESULT_LIMIT = 300;

const recordKey = (record: DiscoveryRecord): string =>
  record.doi ? `doi:${record.doi.toLocaleLowerCase()}` : `${record.provider}:${record.providerId}`;

/** Deduplicate records by DOI, falling back to the provider-local id. */
export const dedupeRecords = (records: DiscoveryRecord[]): DiscoveryRecord[] => {
  const seen = new Set<string>();
  return records.filter((record) => {
    const key = recordKey(record);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const yearValue = (record: DiscoveryRecord): number => {
  const parsed = Number.parseInt(record.year, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Apply the client-side filters to the records already loaded. */
export const filterDiscoveryRecords = (records: DiscoveryRecord[], filters: DiscoveryFilters): DiscoveryRecord[] =>
  records.filter((record) => {
    if (filters.providers?.length && !filters.providers.includes(record.provider)) return false;
    if (filters.openAccessOnly && record.openAccess !== true) return false;
    if (filters.doiOnly && !record.doi) return false;

    if (filters.yearFrom != null || filters.yearTo != null) {
      const year = Number.parseInt(record.year, 10);
      if (!Number.isFinite(year)) return false;
      if (filters.yearFrom != null && year < filters.yearFrom) return false;
      if (filters.yearTo != null && year > filters.yearTo) return false;
    }

    return true;
  });

/** Order the loaded records; `relevance` keeps the provider order. */
export const sortDiscoveryRecords = (records: DiscoveryRecord[], sort: DiscoverySort = 'newest'): DiscoveryRecord[] => {
  if (sort === 'relevance') return [...records];
  return records.toSorted((left, right) => {
    if (sort === 'title') return left.title.localeCompare(right.title);
    const difference = yearValue(right) - yearValue(left);
    return sort === 'oldest'
      ? -difference || left.title.localeCompare(right.title)
      : difference || left.title.localeCompare(right.title);
  });
};

/** Append a new page to the records already on screen. */
export const appendDiscoveryRecords = (existing: DiscoveryRecord[], incoming: DiscoveryRecord[]): DiscoveryRecord[] =>
  sortDiscoveryRecords(dedupeRecords([...existing, ...incoming]));

/** Merge provider results, deduplicate, and order the newest work first. */
export const mergeDiscoveryResults = (results: DiscoverySearchResult[]): DiscoverySearchResult => {
  const records = sortDiscoveryRecords(dedupeRecords(results.flatMap((result) => result.records)));
  const totals = results.map((result) => result.total);
  const total = totals.every((value): value is number => typeof value === 'number')
    ? totals.reduce((sum, value) => sum + value, 0)
    : null;
  return { records, total };
};
