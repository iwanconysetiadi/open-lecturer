export type DiscoverProvider = 'openalex' | 'crossref' | 'pubmed' | 'europepmc';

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
};

export type DiscoverySearchResult = {
  records: DiscoveryRecord[];
  total: number | null;
};

/** One provider page. `next` is the cursor for the following page. */
export type DiscoveryProviderPage = DiscoverySearchResult & {
  next: string | null;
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

/** Order newest work first, then by title for a stable list. */
export const sortDiscoveryRecords = (records: DiscoveryRecord[]): DiscoveryRecord[] =>
  records.toSorted((left, right) => yearValue(right) - yearValue(left) || left.title.localeCompare(right.title));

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
