import { Alert, Button, Empty, Input, Message, Select, Spin, Table, Tag } from '@arco-design/web-react';
import { Copy, Refresh } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TableColumnProps } from '@arco-design/web-react';
import {
  getZoteroBibtex,
  getZoteroCollections,
  getZoteroReferences,
  getZoteroStatus,
  type ZoteroCollection,
  type ZoteroReference,
} from '@renderer/services/zotero';

const ZoteroLibrary: React.FC = () => {
  const { t } = useTranslation();
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [references, setReferences] = useState<ZoteroReference[]>([]);
  const [collections, setCollections] = useState<ZoteroCollection[]>([]);
  const [query, setQuery] = useState('');
  const [collectionKey, setCollectionKey] = useState('');
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const status = await getZoteroStatus();
      setConnected(status.connected);
      if (!status.connected) {
        setReferences([]);
        setCollections([]);
        return;
      }
      const [nextCollections, nextReferences] = await Promise.all([
        getZoteroCollections(),
        getZoteroReferences({ query, collectionKey: collectionKey || undefined }),
      ]);
      setCollections(nextCollections);
      setReferences(nextReferences);
    } catch (error) {
      console.error('Could not load Zotero library:', error);
      setConnected(false);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [collectionKey, query]);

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
          <Button type='secondary' size='small' icon={<Copy />} onClick={() => void copyBibtex(item.key)}>
            {t('zotero.copyBibtex')}
          </Button>
        ),
      },
    ],
    [copyBibtex, t]
  );

  return (
    <main className='size-full overflow-auto bg-canvas px-24px py-24px'>
      <div className='mx-auto max-w-1200px flex flex-col gap-20px'>
        <header className='flex items-start justify-between gap-16px'>
          <div className='flex flex-col gap-6px'>
            <h1 className='m-0 text-24px font-600 text-t-primary'>{t('zotero.title')}</h1>
            <p className='m-0 text-14px text-t-secondary'>{t('zotero.description')}</p>
          </div>
          <Button icon={<Refresh />} onClick={() => void load()} loading={loading}>
            {connected ? t('zotero.retry') : t('zotero.connect')}
          </Button>
        </header>

        {loadError ? (
          <Alert type='error' content={t('zotero.loadFailed')} />
        ) : !connected && !loading ? (
          <Alert type='warning' title={t('zotero.disconnectedTitle')} content={t('zotero.disconnectedHelp')} />
        ) : (
          <>
            {connected && (
              <div>
                <Tag color='green'>{t('zotero.connected')}</Tag>
              </div>
            )}
            <div className='flex flex-wrap gap-12px'>
              <Input.Search
                allowClear
                placeholder={t('zotero.search')}
                value={query}
                onChange={setQuery}
                className='max-w-420px'
              />
              <Select
                value={collectionKey}
                onChange={setCollectionKey}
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
            </div>
            <Spin loading={loading} className='w-full'>
              <Table
                rowKey='key'
                columns={columns}
                data={references}
                pagination={false}
                noDataElement={<Empty description={t('zotero.empty')} />}
                border={{ wrapper: true, cell: false }}
              />
            </Spin>
          </>
        )}
      </div>
    </main>
  );
};

export default ZoteroLibrary;
