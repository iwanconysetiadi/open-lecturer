import { describe, expect, it } from 'vitest';
import { dedupeRecords, mergeDiscoveryResults, type DiscoveryRecord } from '@/renderer/pages/zotero/discoverModel';

const record = (overrides: Partial<DiscoveryRecord>): DiscoveryRecord => ({
  id: 'id',
  provider: 'openalex',
  providerId: 'W1',
  title: 'Title',
  authors: '',
  year: '2024',
  doi: '',
  abstract: '',
  url: 'https://example.test',
  openAccess: null,
  ...overrides,
});

describe('discoverModel', () => {
  it('deduplicates DOI matches case-insensitively', () => {
    const records = [
      record({ id: 'a', doi: '10.1000/ABC' }),
      record({ id: 'b', provider: 'crossref', doi: '10.1000/abc' }),
      record({ id: 'c', doi: '10.1000/xyz' }),
    ];
    expect(dedupeRecords(records).map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('falls back to the provider-local id when there is no DOI', () => {
    const records = [
      record({ id: 'a', provider: 'pubmed', providerId: '1' }),
      record({ id: 'b', provider: 'pubmed', providerId: '1' }),
      record({ id: 'c', provider: 'pubmed', providerId: '2' }),
    ];
    expect(dedupeRecords(records).map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('merges providers newest first and sums totals', () => {
    const merged = mergeDiscoveryResults([
      { records: [record({ id: 'old', year: '2019' })], total: 10 },
      { records: [record({ id: 'new', year: '2025', doi: '10.1/new' })], total: 32 },
    ]);
    expect(merged.records.map((item) => item.id)).toEqual(['new', 'old']);
    expect(merged.total).toBe(42);
  });

  it('keeps the total unknown when a provider does not report one', () => {
    const merged = mergeDiscoveryResults([
      { records: [record({ id: 'a' })], total: 10 },
      { records: [record({ id: 'b', doi: '10.1/b' })], total: null },
    ]);
    expect(merged.total).toBeNull();
  });
});
