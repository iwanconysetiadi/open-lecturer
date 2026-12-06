import { Alert, Button, Empty, Input, Message, ResizeBox, Spin, Table, Tag, Tree } from '@arco-design/web-react';
import { BookOpen, Copy, FilePdf, FolderOpen, Left, Refresh, Right } from '@icon-park/react';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TableColumnProps } from '@arco-design/web-react';
import { openExternalUrl } from '@renderer/utils/platform';
import styles from './LibraryPanel.module.css';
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

const LIBRARY_ROOT_KEY = '__zotero_library__';

type CollectionNode = { key: string; title: string; children?: CollectionNode[] };
type DisplayCollectionNode = { key: string; title: React.ReactNode; children?: DisplayCollectionNode[] };

function buildCollectionTree(collections: ZoteroCollection[]): CollectionNode[] {
  const nodes = new Map<string, CollectionNode>(
    collections.map((collection) => [collection.key, { key: collection.key, title: collection.name }])
  );
  const roots: CollectionNode[] = [];
  for (const collection of collections.toSorted((left, right) => left.name.localeCompare(right.name))) {
    const node = nodes.get(collection.key);
    if (!node) continue;
    const parent = collection.parentCollection ? nodes.get(collection.parentCollection) : undefined;
    if (parent) {
      parent.children ??= [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function toDisplayCollectionNode(node: CollectionNode): DisplayCollectionNode {
  return {
    key: node.key,
    title: (
      <span className={styles.collectionTitle} title={node.title}>
        <FolderOpen size={14} />
        <span className='truncate'>{node.title}</span>
      </span>
    ),
    children: node.children?.map(toDisplayCollectionNode),
  };
}

function formatCreators(creators: string[], etAl: string): string {
  if (creators.length > 2) return `${creators[0]}, ${etAl}`;
  return creators.join(', ') || '—';
}

type LibraryPanelProps = {
  selection?: {
    references: ZoteroReference[];
    max: number;
    disabled?: boolean;
    onChange: (references: ZoteroReference[]) => void;
  };
  toolbarExtra?: React.ReactNode;
  inspectorHeader?: React.ReactNode;
  inspector?: React.ReactNode;
  onCollectionChange?: (key: string) => void;
};

const LibraryPanel: React.FC<LibraryPanelProps> = ({
  selection,
  toolbarExtra,
  inspectorHeader,
  inspector,
  onCollectionChange,
}) => {
  const { t } = useTranslation();
  const researchMode = Boolean(selection);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [references, setReferences] = useState<ZoteroReference[]>([]);
  const [sourceAttachments, setSourceAttachments] = useState<Record<string, string | null>>({});
  const [collections, setCollections] = useState<ZoteroCollection[]>([]);
  const libraryLayoutRef = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState<number | null>(null);
  const measuredPageSize = useRef<number | null>(null);
  const [expandedCollections, setExpandedCollections] = useState<string[]>([LIBRARY_ROOT_KEY]);
  const [query, setQuery] = useState('');
  const [collectionKey, setCollectionKey] = useState('');
  useEffect(() => {
    onCollectionChange?.(collectionKey);
  }, [collectionKey, onCollectionChange]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const [selected, setSelected] = useState<ZoteroReference | null>(null);
  const [textStatus, setTextStatus] = useState<TextStatus>({ kind: 'idle' });
  const [sidebarRatio, setSidebarRatio] = useState(0.16);
  const [tableRatio, setTableRatio] = useState(inspector ? 0.58 : 0.76);

  useLayoutEffect(() => {
    const area = libraryLayoutRef.current?.querySelector<HTMLElement>(`.${styles.tableArea}`);
    const header = area?.querySelector<HTMLElement>('thead');
    if (!area || !header) return;

    let frame = 0;
    const measure = (): void => {
      const areaStyle = window.getComputedStyle(area);
      const rowHeight = Math.max(
        Number.parseFloat(areaStyle.getPropertyValue('--reference-row-height')),
        Number.parseFloat(areaStyle.fontSize) * 1.5 + 12
      );
      const availableHeight = area.getBoundingClientRect().bottom - header.getBoundingClientRect().bottom - 2;
      if (!Number.isFinite(rowHeight) || rowHeight <= 0 || availableHeight <= 0) return;
      // Measure the empty table before fetching. Its fixed row height also
      // keeps the first request correct without loading a sample page.
      const fittingRows = Math.max(1, Math.min(100, Math.floor(availableHeight / rowHeight)));
      if (fittingRows === measuredPageSize.current) return;
      measuredPageSize.current = fittingRows;
      setPageSize(fittingRows);
      setPage(0);
    };
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    });
    observer.observe(area);
    observer.observe(header);
    measure();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [loadError]);

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const tableScrollAreas = libraryLayoutRef.current?.querySelectorAll<HTMLElement>(
        '.arco-table-container, .arco-table-content-inner, .arco-table-body'
      );
      tableScrollAreas?.forEach((element) => {
        element.scrollLeft = 0;
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [page, pageSize, references]);

  const load = useCallback(async () => {
    if (pageSize === null) return;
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
          start: page * pageSize,
          limit: pageSize,
        }),
      ]);
      setCollections(nextCollections);
      // Keep attachment rows out of the library even when an older backend
      // returns cached collection items that include child PDFs.
      const libraryItems = nextPage.items.filter((item) => item.itemType.trim().toLowerCase() !== 'attachment');
      setReferences(libraryItems);
      setSelected((current) => (current && libraryItems.some((item) => item.key === current.key) ? current : null));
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
  }, [collectionKey, page, pageSize, query]);

  useEffect(() => {
    const timer = window.setTimeout((): void => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    setSourceAttachments({});
    if (references.length === 0 || researchMode) return;

    void Promise.all(
      references.map(async (reference) => {
        try {
          const attachments = await getZoteroAttachments(reference.key);
          const pdf = attachments.find(
            (attachment) =>
              (attachment.contentType ?? '').toLowerCase().includes('pdf') ||
              (attachment.filename ?? '').toLowerCase().endsWith('.pdf')
          );
          return [reference.key, pdf?.key ?? null] as const;
        } catch (error) {
          console.error('Could not check Zotero PDF availability:', error);
          return [reference.key, null] as const;
        }
      })
    ).then((entries) => {
      if (!cancelled) setSourceAttachments(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [references, researchMode]);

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

  const openPdfInZotero = useCallback(
    (attachmentKey: string | null) => {
      if (!attachmentKey) return;
      void openExternalUrl(`zotero://open-pdf/library/items/${encodeURIComponent(attachmentKey)}`).catch(
        (error: unknown) => {
          console.error('Could not open the PDF in Zotero:', error);
          Message.error(t('zotero.openInZoteroFailed'));
        }
      );
    },
    [t]
  );

  const columns = useMemo<TableColumnProps[]>(() => {
    const allColumns: TableColumnProps[] = [
      {
        title: t('zotero.titleColumn'),
        dataIndex: 'title',
        width: '36%',
        render: (_: unknown, item: ZoteroReference) => (
          <div className='min-w-0'>
            <span className={`${styles.referenceTitle} font-500 text-t-primary`} title={item.title}>
              {item.title}
            </span>
          </div>
        ),
      },
      {
        title: t('zotero.creatorColumn'),
        dataIndex: 'creators',
        width: '22%',
        render: (_: unknown, item: ZoteroReference) => (
          <span className={styles.referenceCreator} title={item.creators.join(', ')}>
            {formatCreators(item.creators, t('zotero.etAl'))}
          </span>
        ),
      },
      {
        title: t('zotero.yearColumn'),
        dataIndex: 'year',
        width: '7%',
        render: (_: unknown, item: ZoteroReference) => item.year?.match(/\d{4}/)?.[0] || '—',
      },
      {
        title: t('zotero.typeColumn'),
        dataIndex: 'itemType',
        width: '13%',
        render: (_: unknown, item: ZoteroReference) => <Tag size='small'>{item.itemType}</Tag>,
      },
      {
        title: t('zotero.sourceColumn'),
        width: '14%',
        render: (_: unknown, item: ZoteroReference) => {
          const attachmentKey = sourceAttachments[item.key];
          return (
            <Button
              type='text'
              size='small'
              icon={<FilePdf />}
              loading={attachmentKey === undefined}
              disabled={!attachmentKey}
              title={attachmentKey ? t('zotero.openInZotero') : t('zotero.sourceUnavailable')}
              onClick={(event) => {
                event.stopPropagation();
                if (!attachmentKey) return;
                setSelected(item);
                openPdfInZotero(attachmentKey);
              }}
            >
              {t('zotero.openInZotero')}
            </Button>
          );
        },
      },
      {
        title: '',
        width: '8%',
        render: (_: unknown, item: ZoteroReference) => (
          <Button
            type='text'
            size='small'
            icon={<Copy />}
            aria-label={t('zotero.copyBibtex')}
            title={t('zotero.copyBibtex')}
            onClick={(event) => {
              event.stopPropagation();
              void copyBibtex(item.key);
            }}
          />
        ),
      },
    ];
    return researchMode
      ? allColumns.slice(0, 3).map((column, index) => ({ ...column, width: ['60%', '28%', '12%'][index] }))
      : allColumns;
  }, [copyBibtex, openPdfInZotero, researchMode, sourceAttachments, t]);

  const collectionTree = useMemo(() => buildCollectionTree(collections), [collections]);
  const treeData = useMemo<DisplayCollectionNode[]>(
    () => [
      {
        key: LIBRARY_ROOT_KEY,
        title: (
          <span className={styles.collectionTitle}>
            <BookOpen size={14} />
            <span>{t('zotero.myLibrary')}</span>
          </span>
        ),
        children: collectionTree.map(toDisplayCollectionNode),
      },
    ],
    [collectionTree, t]
  );
  const selectedCollection = collections.find((collection) => collection.key === collectionKey);

  const offset = page * (pageSize ?? 0);
  const from = references.length > 0 ? offset + 1 : 0;
  const to = offset + references.length;
  const reachedEnd = total === null ? references.length < pageSize : to >= total;

  return (
    <div ref={libraryLayoutRef} className={styles.libraryLayout}>
      <ResizeBox.Split
        className={styles.sidebarSplit}
        size={sidebarRatio}
        min={0.11}
        max={0.32}
        onMoving={(_event, ratio) => setSidebarRatio(Number(ratio))}
        panes={[
          <aside key='collections' className={`${styles.collectionsPane} border-r border-base bg-fill-1`}>
            <div className={styles.paneHeading}>{t('zotero.collectionSection')}</div>
            {collections.length === 0 ? (
              <div className={styles.collectionEmpty}>
                <Button
                  type='text'
                  long
                  className={`${styles.collectionRow} ${!collectionKey ? styles.collectionSelected : ''}`}
                  onClick={() => {
                    setCollectionKey('');
                    setPage(0);
                  }}
                >
                  <BookOpen size={14} />
                  <span>{t('zotero.myLibrary')}</span>
                </Button>
              </div>
            ) : (
              <Tree
                size='small'
                blockNode
                treeData={treeData}
                selectedKeys={[collectionKey || LIBRARY_ROOT_KEY]}
                expandedKeys={expandedCollections}
                onExpand={(keys) => setExpandedCollections(keys as string[])}
                onSelect={(keys) => {
                  const key = String(keys[0] ?? '');
                  setCollectionKey(key === LIBRARY_ROOT_KEY ? '' : key);
                  setPage(0);
                }}
              />
            )}
          </aside>,
          <ResizeBox.Split
            key='library'
            className={styles.contentSplit}
            size={tableRatio}
            min={0.3}
            max={0.82}
            onMoving={(_event, ratio) => setTableRatio(Number(ratio))}
            panes={[
              <section key='table' className={styles.libraryMain}>
                <div className={styles.libraryToolbar}>
                  <Input.Search
                    allowClear
                    size='small'
                    placeholder={t('zotero.search')}
                    value={query}
                    onChange={(value) => {
                      setQuery(value);
                      setPage(0);
                    }}
                  />
                  <Button
                    size='small'
                    icon={<Refresh />}
                    onClick={() => void load()}
                    loading={loading}
                    aria-label={connected ? t('zotero.retry') : t('zotero.connect')}
                  />
                  {toolbarExtra}
                </div>
                <div className={styles.collectionContext}>
                  <span className='truncate'>{selectedCollection?.name ?? t('zotero.myLibrary')}</span>
                  {cachedAt !== null && (
                    <Tag size='small' color='orange'>
                      {t('zotero.cachedBanner', {
                        time: new Date(cachedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
                      })}
                    </Tag>
                  )}
                </div>
                {loadError ? (
                  <Alert type='error' content={t('zotero.loadFailed')} />
                ) : !connected && !loading && references.length === 0 ? (
                  <Alert type='warning' title={t('zotero.disconnectedTitle')} content={t('zotero.disconnectedHelp')} />
                ) : (
                  <>
                    <Spin loading={loading} className={styles.tableArea}>
                      <Table
                        className={styles.referenceTable}
                        rowKey='key'
                        columns={columns}
                        data={references}
                        pagination={false}
                        rowSelection={
                          selection
                            ? {
                                checkAll: false,
                                columnWidth: 30,
                                preserveSelectedRowKeys: true,
                                selectedRowKeys: selection.references.map((reference) => reference.key),
                                onChange: (keys) => {
                                  const selectedKeys = new Set(keys);
                                  const candidates = new Map(
                                    [...selection.references, ...references].map((reference) => [
                                      reference.key,
                                      reference,
                                    ])
                                  );
                                  selection.onChange(
                                    Array.from(candidates.values())
                                      .filter((reference) => selectedKeys.has(reference.key))
                                      .slice(0, selection.max)
                                  );
                                },
                                checkboxProps: (item: ZoteroReference) => ({
                                  disabled:
                                    selection.disabled ||
                                    (!selection.references.some((reference) => reference.key === item.key) &&
                                      selection.references.length >= selection.max),
                                }),
                              }
                            : undefined
                        }
                        onRow={(item) => ({
                          onClick: () => setSelected(item),
                          className: `cursor-pointer ${selected?.key === item.key ? styles.selectedReferenceRow : ''}`,
                        })}
                        noDataElement={<Empty description={t('zotero.empty')} />}
                        border={{ wrapper: false, cell: false }}
                      />
                    </Spin>
                    <div className={styles.paginationBar}>
                      <span className={styles.inspectorMetadata}>
                        {total === null
                          ? t('zotero.paginationUnknown', { from, to })
                          : t('zotero.paginationSummary', { from, to, total })}
                      </span>
                      <div className='flex items-center gap-6px'>
                        <Button
                          size='small'
                          icon={<Left />}
                          disabled={page === 0 || loading}
                          onClick={() => setPage((current) => Math.max(0, current - 1))}
                        >
                          {t('zotero.previousPage')}
                        </Button>
                        <Button
                          size='small'
                          disabled={reachedEnd || loading}
                          onClick={() => setPage((current) => current + 1)}
                        >
                          {t('zotero.nextPage')}
                          <Right />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </section>,

              <aside
                key='inspector'
                className={`${styles.inspectorPane} ${inspector ? styles.inspectorChatPane : ''} border-l border-base`}
              >
                {inspector ?? (
                  <>
                    {inspectorHeader}
                    {selected ? (
                      <div className={styles.inspectorContent}>
                        <div className='flex flex-col gap-6px'>
                          <div className={styles.inspectorHeading}>{selected.title}</div>
                          <span className={styles.inspectorAuthors} title={selected.creators.join(', ')}>
                            {formatCreators(selected.creators, t('zotero.etAl'))}
                          </span>
                          <span className={styles.inspectorMetadata}>
                            {[selected.publicationTitle, selected.year?.match(/\d{4}/)?.[0], selected.itemType]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>

                        <section className='flex flex-col gap-6px'>
                          <h3 className='m-0 font-600 text-t-tertiary uppercase'>{t('zotero.attachmentText')}</h3>
                          {textStatus.kind === 'loading' ? (
                            <span className='text-t-tertiary'>{t('zotero.attachmentChecking')}</span>
                          ) : textStatus.kind === 'ready' ? (
                            <span className='text-t-secondary'>
                              {textStatus.total
                                ? t('zotero.attachmentPages', {
                                    indexed: textStatus.indexed ?? 0,
                                    total: textStatus.total,
                                  })
                                : t('zotero.attachmentChars', { chars: textStatus.chars ?? 0 })}
                            </span>
                          ) : (
                            <span className='text-t-tertiary'>{t('zotero.attachmentNoText')}</span>
                          )}
                        </section>

                        {selected.abstractNote && (
                          <section className='flex flex-col gap-6px'>
                            <h3 className='m-0 font-600 text-t-tertiary uppercase'>{t('zotero.abstract')}</h3>
                            <p className='m-0 text-t-secondary'>{selected.abstractNote}</p>
                          </section>
                        )}
                      </div>
                    ) : (
                      <Empty className={styles.inspectorEmpty} description={t('zotero.details')} />
                    )}
                  </>
                )}
              </aside>,
            ]}
          />,
        ]}
      />
    </div>
  );
};

export default LibraryPanel;
