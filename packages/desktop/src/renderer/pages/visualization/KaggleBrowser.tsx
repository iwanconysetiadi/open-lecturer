import React, { useState } from 'react';
import { Alert, Button, Empty, Input, Message, Modal, Select, Spin } from '@arco-design/web-react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import type { KaggleDataset, KaggleFile } from '@/common/adapter/ipcBridge';
import type { ScientificDataset } from './dataUtils';
import { parseDelimitedText, parseJsonRecords } from './dataUtils';

type KaggleBrowserProps = { visible: boolean; onClose: () => void; onImport: (dataset: ScientificDataset) => void };

const formatBytes = (bytes: number): string =>
  bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(2)} MB`;

const KaggleBrowser: React.FC<KaggleBrowserProps> = ({ visible, onClose, onImport }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'relevance' | 'hottest' | 'updated'>('relevance');
  const [results, setResults] = useState<KaggleDataset[]>([]);
  const [selected, setSelected] = useState<KaggleDataset | null>(null);
  const [files, setFiles] = useState<KaggleFile[]>([]);
  const [file, setFile] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const errorMessage = () => Message.error(t('common.visualization.kaggle.failed'));
  const search = async () => {
    setBusy(true);
    setSelected(null);
    try {
      setResults(await ipcBridge.scientificStudio.searchKaggle.invoke({ search: query, sort }));
      setSearched(true);
    } catch {
      errorMessage();
    } finally {
      setBusy(false);
    }
  };
  const select = async (dataset: KaggleDataset) => {
    setBusy(true);
    setSelected(dataset);
    setFiles([]);
    setFile(undefined);
    try {
      setFiles(await ipcBridge.scientificStudio.kaggleFiles.invoke({ ref: dataset.ref }));
    } catch {
      errorMessage();
    } finally {
      setBusy(false);
    }
  };
  const importFile = async () => {
    if (!selected || !file) return;
    setBusy(true);
    try {
      const imported = await ipcBridge.scientificStudio.importKaggle.invoke({ dataset: selected, file });
      if (!imported) return;
      const dataset = /\.json$/i.test(imported.name)
        ? parseJsonRecords(imported.text, t('common.visualization.csvNeedsRows'))
        : parseDelimitedText(
            imported.text,
            /\.tsv$/i.test(imported.name) ? '\t' : ',',
            t('common.visualization.csvNeedsRows')
          );
      dataset.name = imported.name.replace(/\.[^.]+$/, '');
      dataset.source = `Kaggle: ${selected.ref} / ${imported.name}`;
      dataset.provenance = imported.provenance;
      onImport(dataset);
      Message.success(t('common.visualization.kaggle.imported', { directory: imported.directory }));
      onClose();
    } catch {
      errorMessage();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title='Kaggle'
      visible={visible}
      onCancel={onClose}
      footer={null}
      className='!w-900px !max-w-[92vw]'
      unmountOnExit
    >
      <div className='flex flex-col gap-14px'>
        <Alert type='info' content={t('common.visualization.kaggle.publicOnly')} />
        <div className='flex flex-wrap gap-8px'>
          <Input
            className='min-w-160px flex-1'
            value={query}
            onChange={setQuery}
            placeholder={t('common.visualization.kaggle.search')}
            onPressEnter={() => {
              if (query.trim() && !busy) void search();
            }}
            maxLength={200}
          />
          <Select
            className='w-130px'
            value={sort}
            onChange={setSort}
            aria-label={t('common.visualization.kaggle.sort')}
          >
            {(['relevance', 'hottest', 'updated'] as const).map((value) => (
              <Select.Option key={value} value={value}>
                {t(`common.visualization.kaggle.sorts.${value}`)}
              </Select.Option>
            ))}
          </Select>
          <Button type='primary' loading={busy} disabled={!query.trim()} onClick={() => void search()}>
            {t('common.visualization.kaggle.searchButton')}
          </Button>
        </div>
        <Spin loading={busy} className='w-full'>
          <div className='grid min-w-0 grid-cols-1 gap-16px md:grid-cols-2'>
            <div className='flex max-h-400px min-w-0 flex-col gap-6px overflow-auto'>
              {results.map((dataset) => (
                <Button
                  key={dataset.ref}
                  type={selected?.ref === dataset.ref ? 'primary' : 'secondary'}
                  disabled={busy}
                  className='h-auto w-full whitespace-normal py-10px text-left'
                  onClick={() => void select(dataset)}
                >
                  <span className='block text-12px font-600'>{dataset.title}</span>
                  <span className='block text-11px'>{dataset.ref}</span>
                </Button>
              ))}
              {!results.length ? (
                <Empty
                  description={t(
                    searched ? 'common.visualization.kaggle.noResults' : 'common.visualization.kaggle.searchHint'
                  )}
                />
              ) : null}
            </div>
            {selected ? (
              <div className='flex min-w-0 flex-col gap-10px rounded-8px border border-border-2 p-12px'>
                <h3 className='m-0 text-14px text-t-primary'>{selected.title}</h3>
                <p className='m-0 max-h-100px overflow-auto whitespace-pre-line text-12px leading-18px text-t-secondary'>
                  {selected.description}
                </p>
                <dl className='m-0 grid grid-cols-[auto_1fr] gap-x-12px gap-y-6px text-12px text-t-secondary'>
                  <dt>{t('common.visualization.kaggle.owner')}</dt>
                  <dd className='m-0 break-all'>{selected.owner}</dd>
                  <dt>{t('common.visualization.kaggle.license')}</dt>
                  <dd className='m-0'>{selected.license || t('common.visualization.kaggle.unknown')}</dd>
                  <dt>{t('common.visualization.kaggle.version')}</dt>
                  <dd className='m-0'>{selected.version ?? t('common.visualization.kaggle.unknown')}</dd>
                  <dt>{t('common.visualization.kaggle.updated')}</dt>
                  <dd className='m-0'>
                    {selected.updated
                      ? new Date(selected.updated).toLocaleDateString()
                      : t('common.visualization.kaggle.unknown')}
                  </dd>
                  <dt>{t('common.visualization.kaggle.size')}</dt>
                  <dd className='m-0'>
                    {selected.bytes == null ? t('common.visualization.kaggle.unknown') : formatBytes(selected.bytes)}
                  </dd>
                </dl>
                <div className='flex flex-col gap-6px text-12px text-t-secondary'>
                  {t('common.visualization.kaggle.files')}
                  <Select
                    aria-label={t('common.visualization.kaggle.files')}
                    value={file}
                    onChange={setFile}
                    placeholder={t('common.visualization.kaggle.selectFile')}
                  >
                    {files.map((candidate) => (
                      <Select.Option
                        key={candidate.name}
                        value={candidate.name}
                        disabled={
                          !/\.(csv|tsv|txt|json)$/i.test(candidate.name) || (candidate.bytes ?? 0) > 16 * 1024 ** 2
                        }
                      >
                        {candidate.name}
                        {candidate.bytes == null ? '' : ` (${formatBytes(candidate.bytes)})`}
                      </Select.Option>
                    ))}
                  </Select>
                </div>
                <p className='m-0 text-11px leading-18px text-t-tertiary'>
                  {t('common.visualization.kaggle.fileLimit')}
                </p>
                <Button type='primary' disabled={!file} loading={busy} onClick={() => void importFile()}>
                  {t('common.visualization.kaggle.import')}
                </Button>
                <Button
                  type='text'
                  size='small'
                  onClick={() =>
                    void ipcBridge.shell.openExternal
                      .invoke(`https://www.kaggle.com/datasets/${selected.ref}`)
                      .catch(errorMessage)
                  }
                >
                  {t('common.visualization.kaggle.openSource')}
                </Button>
              </div>
            ) : null}
          </div>
        </Spin>
      </div>
    </Modal>
  );
};

export default KaggleBrowser;
