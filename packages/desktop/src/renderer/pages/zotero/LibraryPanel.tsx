import { Alert, Button, Drawer, Empty, Input, Message, Select, Spin, Table, Tag } from '@arco-design/web-react';
import { Copy, Left, Refresh, Right } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TableColumnProps } from '@arco-design/web-react';
import { openExternalUrl } from '@renderer/utils/platform';
import {
  getZoteroAttachments,
  getZoteroBibtex,
  getZoteroCollections,
  getZoteroFulltext,
  getZoteroReferences,
  getZoteroStatus,
  type ZoteroCollection,
  type ZoteroReference,
} from '@renderer/services/zotero';

type TextStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'ready'; indexed: number | null; total: number | null; chars: number | null };

/** Zotero caps a single page at 100 items; larger pages return 400. */
const PAGE_SIZE = 100;

const LibraryPanel: React.FC = () => {
  const { t } = useTranslation();
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [references, setReferences] = useState<ZoteroReference[]>([]);
  const [collections, setCollections] = useState<ZoteroCollection[]>([]);
  const [query, setQuery] = useState('');
  const [collectionKey, setCollectionKey] = useState('');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const [selected, setSelected] = useState<ZoteroReference | null>(null);
  const [textStatus, setTextStatus] = useState<TextStatus>({ kind: 'idle' });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    let wasConnected = false;
    try {
      const status = await getZoteroStatus();
      wasConnected = status.connected;
      setConnected(status.connected);
      const [nextCollections, nextPage] = await Promise.all([
        // A collections failure must not discard a cached reference page.
        getZoteroCollections().catch(() => [] as ZoteroCollection[]),
        getZoteroReferences({
          query,
          collectionKey: collectionKey || undefined,
          start: page * PAGE_SIZE,
          limit: PAGE_SIZE,
        }),
      ]);
      setCollections(nextCollections);
      setReferences(nextPage.items);
      setTotal(nextPage.total);
      setCachedAt(nextPage.source === 'cache' ? (nextPage.builtAt ?? null) : null);
    } catch (error) {
      console.error('Could not load Zotero library:', error);
      setConnected(false);
      setReferences([]);
      setCollections([]);
      setTotal(null);
      setCachedAt(null);
      // A disconnected Zotero is an expected state with its own guidance, not a load error.
      setLoadError(wasConnected);
    } finally {
      setLoading(false);
    }
  }, [collectionKey, page, query]);

  useEffect(() => {
    const timer = window.setTimeout((): void => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const copyBibtex = useCallback(
    async (key: string) => {
      try {
        await navigator.clipboard.writeText(await getZoteroBibtex(key));
        Message.success(t('zotero.copied'));
      } catch (error) {
        console.error('Could not copy Zotero BibTeX:', error);
        Message.error(t('zotero.copyFailed'));
      }
    },
    [t]
  );

  const openSource = useCallback((reference: ZoteroReference) => {
    const target = reference.doi ? `https://doi.org/${reference.doi}` : reference.url;
    if (!target) return;
    void openExternalUrl(target).catch((error: unknown) => console.error('Could not open source:', error));
  }, []);

  // Whether Zotero has indexed text for this reference decides if it can feed
  // Compare or Ask, so surface it before the user plans work around it.
  useEffect(() => {
    let cancelled = false;
    if (!selected) {
      setTextStatus({ kind: 'idle' });
      return;
    }
    setTextStatus({ kind: 'loading' });
    void (async () => {
      try {
        const attachments = await getZoteroAttachments(selected.key);
        const attachment =
          attachments.find((item) => (item.contentType ?? '').toLowerCase().includes('pdf')) ?? attachments[0];
        if (!attachment) {
          if (!cancelled) setTextStatus({ kind: 'none' });
          return;
        }
        const fulltext = await getZoteroFulltext(attachment.key);
        if (cancelled) return;
        setTextStatus(
          fulltext
            ? {
                kind: 'ready',
                indexed: fulltext.indexedPages ?? fulltext.indexedChars ?? null,
                total: fulltext.totalPages ?? fulltext.totalChars ?? null,
                chars: fulltext.indexedChars ?? null,
              }
            : { kind: 'none' }
        );
      } catch (error) {
        console.error('Could not read attachment text status:', error);
        if (!cancelled) setTextStatus({ kind: 'none' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const columns = useMemo<TableColumnProps[]>(
    () => [
      {
        title: t('zotero.titleColumn'),
        dataIndex: 'title',
        render: (_: unknown, item: ZoteroReference) => (
          <div className='flex flex-col gap-4px min-w-0'>
            <span className='font-500 text-t-primary'>{item.title}</span>
            {item.publicationTitle && <span className='text-12px text-t-secondary'>{item.publicationTitle}</span>}
            {item.doi && <span className='text-12px text-t-tertiary'>DOI: {item.doi}</span>}
          </div>
        ),
      },
      {
        title: t('zotero.creatorColumn'),
        dataIndex: 'creators',
        render: (_: unknown, item: ZoteroReference) => item.creators.join(', ') || '—',
      },
      {
        title: t('zotero.yearColumn'),
        dataIndex: 'year',
        width: 90,
        render: (_: unknown, item: ZoteroReference) => item.year?.match(/\d{4}/)?.[0] || '—',
      },
      {
        title: t('zotero.typeColumn'),
        dataIndex: 'itemType',
        width: 130,
        render: (_: unknown, item: ZoteroReference) => <Tag>{item.itemType}</Tag>,
      },
      {
        title: '',
        width: 150,
        render: (_: unknown, item: ZoteroReference) => (
          <Button
            type='secondary'
            size='small'
            icon={<Copy />}
            onClick={(event) => {
              event.stopPropagation();
              void copyBibtex(item.key);
            }}
          >
            {t('zotero.copyBibtex')}
          </Button>
        ),
      },
    ],
    [copyBibtex, t]
  );

  const from = references.length > 0 ? page * PAGE_SIZE + 1 : 0;
  const to = page * PAGE_SIZE + references.length;
  const reachedEnd = total === null ? references.length < PAGE_SIZE : to >= total;

  return (
    <div className='flex flex-col gap-20px'>
      {loadError ? (
        <Alert type='error' content={t('zotero.loadFailed')} />
      ) : !connected && !loading && references.length === 0 ? (
        <Alert type='warning' title={t('zotero.disconnectedTitle')} content={t('zotero.disconnectedHelp')} />
      ) : (
        <>
          {connected && (
            <div>
              <Tag color='green'>{t('zotero.connected')}</Tag>
            </div>
          )}
          {cachedAt !== null && (
            <Alert
              type='warning'
              content={t('zotero.cachedBanner', {
                time: new Date(cachedAt).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })}
            />
          )}
          <div className='flex flex-wrap items-center gap-12px'>
            <Input.Search
              allowClear
              placeholder={t('zotero.search')}
              value={query}
              onChange={(value) => {
                setQuery(value);
                setPage(0);
              }}
              className='max-w-420px'
            />
            <Select
              value={collectionKey}
              onChange={(value) => {
                setCollectionKey(value);
                setPage(0);
              }}
              className='min-w-220px'
              placeholder={t('zotero.allCollections')}
            >
              <Select.Option value=''>{t('zotero.allCollections')}</Select.Option>
              {collections.map((collection) => (
                <Select.Option key={collection.key} value={collection.key}>
                  {collection.name}
                </Select.Option>
              ))}
            </Select>
            <Button className='ms-auto' icon={<Refresh />} onClick={() => void load()} loading={loading}>
              {connected ? t('zotero.retry') : t('zotero.connect')}
            </Button>
          </div>
          <Spin loading={loading} className='w-full'>
            <Table
              rowKey='key'
              columns={columns}
              data={references}
              pagination={false}
              onRow={(item) => ({
                onClick: () => setSelected(item),
                className: 'cursor-pointer',
              })}
              noDataElement={<Empty description={t('zotero.empty')} />}
              border={{ wrapper: true, cell: false }}
            />
          </Spin>
          {references.length > 0 && (
            <div className='flex items-center justify-between gap-12px text-12px text-t-secondary'>
              <span>
                {total === null
                  ? t('zotero.paginationUnknown', { from, to })
                  : t('zotero.paginationSummary', { from, to, total })}
              </span>
              <div className='flex items-center gap-8px'>
                <Button
                  size='small'
                  icon={<Left />}
                  disabled={page === 0 || loading}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  {t('zotero.previousPage')}
                </Button>
                <Button size='small' disabled={reachedEnd || loading} onClick={() => setPage((current) => current + 1)}>
                  {t('zotero.nextPage')}
                  <Right />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Drawer
        visible={selected !== null}
        width={520}
        title={t('zotero.details')}
        footer={null}
        onCancel={() => setSelected(null)}
      >
        {selected && (
          <div className='flex flex-col gap-16px'>
            <div className='flex flex-col gap-6px'>
              <h2 className='m-0 text-18px font-600 text-t-primary'>{selected.title}</h2>
              <span className='text-13px text-t-secondary'>{selected.creators.join(', ') || '—'}</span>
              <span className='text-12px text-t-tertiary'>
                {[selected.publicationTitle, selected.year?.match(/\d{4}/)?.[0], selected.itemType]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>

            <section className='flex flex-col gap-6px'>
              <h3 className='m-0 text-12px font-600 text-t-tertiary uppercase'>{t('zotero.attachmentText')}</h3>
              {textStatus.kind === 'loading' ? (
                <span className='text-12px text-t-tertiary'>{t('zotero.attachmentChecking')}</span>
              ) : textStatus.kind === 'ready' ? (
                <span className='text-12px text-t-secondary'>
                  {textStatus.total
                    ? t('zotero.attachmentPages', { indexed: textStatus.indexed ?? 0, total: textStatus.total })
                    : t('zotero.attachmentChars', { chars: textStatus.chars ?? 0 })}
                </span>
              ) : (
                <span className='text-12px text-t-tertiary'>{t('zotero.attachmentNoText')}</span>
              )}
            </section>

            {selected.abstractNote && (
              <section className='flex flex-col gap-6px'>
                <h3 className='m-0 text-12px font-600 text-t-tertiary uppercase'>{t('zotero.abstract')}</h3>
                <p className='m-0 text-14px leading-22px text-t-secondary'>{selected.abstractNote}</p>
              </section>
            )}

            <div className='flex flex-wrap gap-8px'>
              <Button size='small' icon={<Copy />} onClick={() => void copyBibtex(selected.key)}>
                {t('zotero.copyBibtex')}
              </Button>
              {(selected.doi || selected.url) && (
                <Button size='small' onClick={() => openSource(selected)}>
                  {t('zotero.openSource')}
                </Button>
              )}
            </div>

            {selected.doi && <span className='text-12px text-t-tertiary'>DOI: {selected.doi}</span>}
            {selected.url && <span className='text-12px text-t-tertiary break-all'>{selected.url}</span>}
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default LibraryPanel;
