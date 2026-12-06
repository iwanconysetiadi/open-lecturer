import { Alert, Button, Empty, Input, Radio, Spin } from '@arco-design/web-react';
import { Close, FileText, Plus, Search } from '@icon-park/react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { projectFileRef } from '@/common/types/chatFile';
import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import {
  assetKind,
  bibliographyKeys,
  documentStructure,
  fileIdentity,
  fileName,
  normalizedPath,
} from '../../components/studio/documentModel';
import styles from '../../components/studio/Studio.module.css';

export type InspectorTab = 'document' | 'citations' | 'assets';
type Props = {
  source: string;
  files: ProjectSourceFile[];
  activeTab: InspectorTab;
  compileRoot: ProjectSourceFile | null;
  canEdit: boolean;
  onTab: (tab: InspectorTab) => void;
  onClose: () => void;
  onJump: (line: number) => void;
  onInsert: (text: string) => void;
};

export default function DocumentInspector({
  source,
  files,
  activeTab,
  compileRoot,
  canEdit,
  onTab,
  onClose,
  onJump,
  onInsert,
}: Props) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const structure = useMemo(() => documentStructure(source), [source]);
  const bibFiles = files.filter((file) => assetKind(file) === 'references');
  const { data: bibliography, isLoading } = useSWR(
    activeTab === 'citations' && bibFiles.length ? ['latex-bibliography', bibFiles.map(fileIdentity).join('|')] : null,
    async () => {
      const reads = await Promise.allSettled(
        bibFiles.map(async (file) => {
          const ref = projectFileRef(file.peId, file.relativePath);
          const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file: ref });
          if (metadata.size > 2 * 1024 * 1024) throw new Error('Bibliography exceeds preview size limit');
          const content = await ipcBridge.fs.readContent.invoke({ file: ref, encoding: 'utf8' });
          return bibliographyKeys(content).map((key) => ({ key, file }));
        })
      );
      return {
        entries: reads.flatMap((read) => (read.status === 'fulfilled' ? read.value : [])),
        failed: reads.some((read) => read.status === 'rejected'),
      };
    }
  );
  const insertFigure = (file: ProjectSourceFile) => {
    if (!compileRoot || compileRoot.peId !== file.peId) return;
    const from = normalizedPath(compileRoot.relativePath).split('/').slice(0, -1);
    const to = normalizedPath(file.relativePath).split('/');
    while (from.length && to.length && from[0] === to[0]) {
      from.shift();
      to.shift();
    }
    const relative = [...from.map(() => '..'), ...to].join('/');
    const label = fileName(file)
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-');
    onInsert(
      `\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=\\linewidth]{\\detokenize{${relative}}}\n  \\caption{}\n  \\label{fig:${label}}\n\\end{figure}\n`
    );
  };
  const minLevel = structure.outline.length ? Math.min(...structure.outline.map((item) => item.level)) : 0;
  return (
    <aside className={styles.inspector}>
      <div className={styles.paneHeader}>
        <Radio.Group
          size='small'
          type='button'
          value={activeTab}
          onChange={onTab}
          aria-label={t('studio.latex.ui.inspector')}
        >
          <Radio value='document'>{t('studio.latex.document')}</Radio>
          <Radio value='citations'>{t('studio.latex.ui.citations')}</Radio>
          <Radio value='assets'>{t('studio.latex.ui.resources')}</Radio>
        </Radio.Group>
        <Button type='text' size='mini' icon={<Close size={14} />} aria-label={t('common.close')} onClick={onClose} />
      </div>
      <div className={styles.scrollPane}>
        {activeTab === 'document' ? (
          <>
            <h3 className={styles.inspectorHeading}>{t('studio.latex.ui.outline')}</h3>
            {structure.outline.length ? (
              structure.outline.map((item, index) => (
                <Button
                  key={`${index}:${item.line}`}
                  type='text'
                  long
                  className={styles.outlineRow}
                  style={{ paddingInlineStart: 12 + (item.level - minLevel) * 10 }}
                  onClick={() => onJump(item.line)}
                  title={item.title}
                >
                  <FileText size={13} />
                  <span className='truncate'>{item.title}</span>
                  <span className={styles.count}>{item.line}</span>
                </Button>
              ))
            ) : (
              <p className={styles.inspectorHint}>{t('studio.latex.ui.noOutline')}</p>
            )}
            <h3 className={styles.inspectorHeading}>
              {t('studio.latex.ui.labels')}
              <span className={styles.count}>{structure.labels.length}</span>
            </h3>
            {structure.labels.map((item, index) => (
              <Button
                key={`${index}:${item.title}`}
                type='text'
                long
                className={styles.outlineRow}
                onClick={() => onJump(item.line)}
              >
                <code className='truncate'>{item.title}</code>
              </Button>
            ))}
            <h3 className={styles.inspectorHeading}>
              {t('studio.latex.ui.citedInDocument')}
              <span className={styles.count}>{structure.citations.length}</span>
            </h3>
            {structure.citations.map((key) => (
              <div key={key} className={styles.citationKey}>
                {key}
              </div>
            ))}
          </>
        ) : activeTab === 'citations' ? (
          <>
            <div className='p-10px'>
              <Input
                size='small'
                prefix={<Search size={14} />}
                value={query}
                onChange={setQuery}
                allowClear
                aria-label={t('studio.latex.ui.searchCitations')}
                placeholder={t('studio.latex.ui.searchCitations')}
              />
            </div>
            <p className={styles.inspectorHint}>{t('studio.latex.ui.bibliographyHint')}</p>
            {bibliography?.failed ? (
              <Alert type='warning' className='mx-10px mb-8px' content={t('studio.sources.readFailed')} />
            ) : null}
            {isLoading ? (
              <div className='p-16px text-center'>
                <Spin />
              </div>
            ) : bibliography?.entries.length ? (
              bibliography.entries
                .filter((entry) => entry.key.toLowerCase().includes(query.toLowerCase()))
                .map(({ key, file }) => (
                  <div className={styles.resourceRow} key={`${fileIdentity(file)}:${key}`}>
                    <div className='min-w-0 flex-1'>
                      <code className={styles.resourceName}>{key}</code>
                      <span className={styles.resourcePath} title={file.relativePath}>
                        {fileName(file)}
                      </span>
                    </div>
                    <Button
                      type='text'
                      size='mini'
                      icon={<Plus size={14} />}
                      disabled={!canEdit || /[{}%\\\r\n]/.test(key)}
                      aria-label={t('studio.latex.ui.insertCitation', { key })}
                      onClick={() => onInsert(`\\cite{${key}}`)}
                    />
                  </div>
                ))
            ) : (
              <Empty description={t('studio.latex.ui.noCitations')} />
            )}
          </>
        ) : (
          <>
            {(['figures', 'tables', 'data', 'references', 'templates'] as const).map((kind) => {
              const resources = files.filter((file) => assetKind(file) === kind);
              return (
                <section key={kind}>
                  <h3 className={styles.inspectorHeading}>
                    {t(`studio.latex.assets.${kind}`)}
                    <span className={styles.count}>{resources.length}</span>
                  </h3>
                  {resources.map((file) => (
                    <div key={fileIdentity(file)} className={styles.resourceRow}>
                      <div className='min-w-0 flex-1'>
                        <span className={styles.resourceName} title={file.relativePath}>
                          {fileName(file)}
                        </span>
                        <span className={styles.resourcePath} title={file.relativePath}>
                          {normalizedPath(file.relativePath)}
                        </span>
                      </div>
                      {kind === 'figures' &&
                      !/[{}%\r\n]/.test(file.relativePath) &&
                      /\.(pdf|png|jpe?g|eps)$/i.test(file.name) ? (
                        <Button
                          type='text'
                          size='mini'
                          icon={<Plus size={14} />}
                          disabled={!canEdit || !compileRoot || compileRoot.peId !== file.peId}
                          aria-label={t('studio.latex.ui.insertFigure', { file: fileName(file) })}
                          onClick={() => insertFigure(file)}
                        />
                      ) : null}
                    </div>
                  ))}
                </section>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
}
