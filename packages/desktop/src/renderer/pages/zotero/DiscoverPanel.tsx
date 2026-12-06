import { Button, Empty, Input, Message, Popover, Select, Spin, Table, Tag } from '@arco-design/web-react';
import { Info, Search } from '@icon-park/react';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TableColumnProps } from '@arco-design/web-react';
import { openExternalUrl } from '@renderer/utils/platform';

type Provider = 'openalex' | 'crossref' | 'pubmed' | 'europepmc';
type DiscoveryRecord = {
  id: string;
  provider: Provider;
  providerId: string;
  title: string;
  authors: string;
  year: string;
  doi: string;
  abstract: string;
  url: string;
  openAccess: boolean | null;
};

const providerLabels: Record<Provider, string> = {
  openalex: 'OpenAlex',
  crossref: 'Crossref',
  pubmed: 'PubMed',
  europepmc: 'Europe PMC',
};

const readJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}`);
  return (await response.json()) as T;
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

const searchOpenAlex = async (query: string): Promise<DiscoveryRecord[]> => {
  const params = new URLSearchParams({
    search: query,
    per_page: '20',
    select: 'id,doi,title,publication_year,authorships,open_access,biblio',
  });
  const data = await readJson<{ results?: Array<Record<string, unknown>> }>(`https://api.openalex.org/works?${params}`);
  return (data.results ?? []).map((item): DiscoveryRecord => {
    const id = String(item.id ?? '');
    const access = item.open_access as { is_oa?: boolean; oa_url?: string | null } | undefined;
    const authorships = item.authorships as Array<{ author?: { display_name?: string } }> | undefined;
    return {
      id: id || String(item.doi ?? item.title ?? Math.random()),
      provider: 'openalex',
      providerId: id.split('/').pop() ?? id,
      title: String(item.title ?? ''),
      authors: (authorships ?? [])
        .map((entry) => entry.author?.display_name)
        .filter(Boolean)
        .slice(0, 8)
        .join(', '),
      year: String(item.publication_year ?? ''),
      doi: String(item.doi ?? '').replace(/^https?:\/\/doi\.org\//iu, ''),
      abstract: '',
      url: id,
      openAccess: typeof access?.is_oa === 'boolean' ? access.is_oa : null,
    };
  });
};

const searchCrossref = async (query: string): Promise<DiscoveryRecord[]> => {
  const params = new URLSearchParams({ 'query.bibliographic': query, rows: '20', mailto: 'service@open-lecturer.com' });
  const data = await readJson<{ message?: { items?: Array<Record<string, unknown>> } }>(
    `https://api.crossref.org/works?${params}`
  );
  return (data.message?.items ?? []).map((item, index): DiscoveryRecord => {
    const title = Array.isArray(item.title) ? String(item.title[0] ?? '') : '';
    const doi = String(item.DOI ?? '');
    const date = item.published as { 'date-parts'?: number[][] } | undefined;
    return {
      id: doi || `crossref-${index}-${title}`,
      provider: 'crossref',
      providerId: doi,
      title,
      authors: authorNames(item.author),
      year: String(date?.['date-parts']?.[0]?.[0] ?? ''),
      doi,
      abstract: '',
      url: doi ? `https://doi.org/${encodeURIComponent(doi)}` : String(item.URL ?? ''),
      openAccess: null,
    };
  });
};

const searchPubMed = async (query: string): Promise<DiscoveryRecord[]> => {
  const searchParams = new URLSearchParams({ db: 'pubmed', term: query, retmode: 'json', retmax: '15' });
  const search = await readJson<{ esearchresult?: { idlist?: string[] } }>(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams}`
  );
  const ids = search.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];
  const summaryParams = new URLSearchParams({ db: 'pubmed', id: ids.join(','), retmode: 'json' });
  const summary = await readJson<{ result?: { uids?: string[]; [key: string]: unknown } }>(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams}`
  );
  return (summary.result?.uids ?? []).map((uid): DiscoveryRecord => {
    const item = summary.result?.[uid] as Record<string, unknown> | undefined;
    const authors = Array.isArray(item?.authors)
      ? item.authors
          .map((author) => (author as { name?: string }).name)
          .filter(Boolean)
          .join(', ')
      : '';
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
    };
  });
};

const searchEuropePmc = async (query: string): Promise<DiscoveryRecord[]> => {
  const params = new URLSearchParams({ query, format: 'json', pageSize: '20', resultType: 'core' });
  const data = await readJson<{ resultList?: { result?: Array<Record<string, unknown>> } }>(
    `https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params}`
  );
  return (data.resultList?.result ?? []).map((item, index) => ({
    id: `europepmc:${String(item.id ?? index)}`,
    provider: 'europepmc',
    providerId: String(item.id ?? ''),
    title: String(item.title ?? ''),
    authors: String(item.authorString ?? ''),
    year: String(item.firstPublicationDate ?? '').slice(0, 4),
    doi: String(item.doi ?? ''),
    abstract: String(item.abstractText ?? ''),
    url: `https://europepmc.org/article/${String(item.source ?? 'MED')}/${String(item.id ?? '')}`,
    openAccess: typeof item.isOpenAccess === 'string' ? item.isOpenAccess === 'Y' : null,
  }));
};

const providerSearch: Record<Provider, (query: string) => Promise<DiscoveryRecord[]>> = {
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  pubmed: searchPubMed,
  europepmc: searchEuropePmc,
};

const dedupeRecords = (records: DiscoveryRecord[]): DiscoveryRecord[] => {
  const seen = new Set<string>();
  return records.filter((record) => {
    const key = record.doi ? `doi:${record.doi.toLocaleLowerCase()}` : `${record.provider}:${record.providerId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const DiscoverPanel: React.FC = () => {
  const { t } = useTranslation();
  const [provider, setProvider] = useState<Provider>('openalex');
  const [query, setQuery] = useState('');
  const [records, setRecords] = useState<DiscoveryRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchLog, setSearchLog] = useState<string[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const search = useCallback(async () => {
    const term = query.trim();
    if (!term) return;
    setSearching(true);
    setHasSearched(true);
    setSearchLog((current) =>
      [`${new Date().toLocaleTimeString()} · ${providerLabels[provider]} · ${term}`, ...current].slice(0, 10)
    );
    try {
      setRecords(dedupeRecords(await providerSearch[provider](term)));
    } catch (error) {
      console.error(`Could not search ${providerLabels[provider]}:`, error);
      setRecords([]);
      Message.error(t('zotero.discoverFailed'));
    } finally {
      setSearching(false);
    }
  }, [provider, query, t]);

  const columns = useMemo<TableColumnProps[]>(
    () => [
      {
        title: t('zotero.titleColumn'),
        dataIndex: 'title',
        render: (_: unknown, item: DiscoveryRecord) => (
          <div className='flex flex-col gap-4px min-w-0'>
            <Button
              type='text'
              className='!h-auto !justify-start !px-0 !text-left'
              onClick={() =>
                void openExternalUrl(item.url).catch((error: unknown) =>
                  console.error('Could not open scholarly record:', error)
                )
              }
            >
              {item.title || t('zotero.discoverUntitled')}
            </Button>
            <span className='text-12px text-t-secondary'>{item.authors}</span>
            {item.abstract ? <span className='text-12px text-t-tertiary line-clamp-3'>{item.abstract}</span> : null}
          </div>
        ),
      },
      { title: t('zotero.yearColumn'), dataIndex: 'year', width: 80 },
      {
        title: t('zotero.discoverProvider'),
        dataIndex: 'provider',
        width: 115,
        render: (_: unknown, item: DiscoveryRecord) => <Tag>{providerLabels[item.provider]}</Tag>,
      },
      {
        title: t('zotero.discoverAccess'),
        dataIndex: 'openAccess',
        width: 130,
        render: (_: unknown, item: DiscoveryRecord) =>
          item.openAccess === null ? (
            <Tag>{t('zotero.discoverMetadataOnly')}</Tag>
          ) : (
            <Tag color={item.openAccess ? 'green' : 'gray'}>
              {item.openAccess ? t('zotero.discoverOpenAccess') : t('zotero.discoverAccessUnknown')}
            </Tag>
          ),
      },
    ],
    [t]
  );

  return (
    <div className='flex flex-col gap-16px'>
      <div className='flex justify-end'>
        <Popover content={<span className='max-w-280px text-12px leading-18px'>{t('zotero.discoverMethod')}</span>}>
          <Button
            type='text'
            size='mini'
            icon={<Info theme='outline' size='14' />}
            aria-label={t('zotero.discoverMethod')}
          />
        </Popover>
      </div>
      <div className='flex flex-wrap items-center gap-8px'>
        <Select
          value={provider}
          onChange={(value) => setProvider(value as Provider)}
          className='min-w-170px'
          aria-label={t('zotero.discoverProvider')}
        >
          <Select.Option value='openalex'>OpenAlex</Select.Option>
          <Select.Option value='crossref'>Crossref</Select.Option>
          <Select.Option value='pubmed'>PubMed</Select.Option>
          <Select.Option value='europepmc'>Europe PMC</Select.Option>
        </Select>
        <Input.Search
          allowClear
          className='max-w-480px'
          value={query}
          placeholder={t('zotero.discoverSearchPlaceholder')}
          onChange={setQuery}
          onSearch={() => void search()}
        />
        <Button
          type='primary'
          icon={<Search />}
          loading={searching}
          disabled={!query.trim()}
          onClick={() => void search()}
        >
          {t('zotero.discoverSearch')}
        </Button>
      </div>
      <Spin loading={searching}>
        <Table
          rowKey='id'
          columns={columns}
          data={records}
          pagination={{ pageSize: 10 }}
          noDataElement={<Empty description={hasSearched ? t('zotero.discoverEmpty') : t('zotero.discoverStart')} />}
          border={{ wrapper: true, cell: false }}
        />
      </Spin>
      <section className='flex flex-col gap-6px'>
        <div className='text-13px font-600 text-t-primary'>{t('zotero.discoverSearchLog')}</div>
        {searchLog.length ? (
          searchLog.map((entry, index) => (
            <span key={`${entry}-${index}`} className='text-12px text-t-secondary'>
              {entry}
            </span>
          ))
        ) : (
          <span className='text-12px text-t-tertiary'>{t('zotero.discoverNoSearches')}</span>
        )}
      </section>
    </div>
  );
};

export default DiscoverPanel;
