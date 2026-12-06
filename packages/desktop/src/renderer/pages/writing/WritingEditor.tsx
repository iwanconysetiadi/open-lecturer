import { Button, Empty, Input, Select, Tabs } from '@arco-design/web-react';
import { ArrowLeft, BookOpen, Copy, Delete, Download, EditName, ListView, Plus, PreviewOpen } from '@icon-park/react';
import { langs } from '@uiw/codemirror-extensions-langs';
import CodeMirror from '@uiw/react-codemirror';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import workspaceStyles from '@renderer/components/workspace/AuthoringWorkspace.module.css';
import { useThemeContext } from '@renderer/hooks/context/ThemeContext';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { getZoteroReferences, getZoteroStatus, type ZoteroReference } from '@renderer/services/zotero';
import {
  createDocument,
  documentToLatex,
  loadDocuments,
  outlineFromMarkdown,
  saveDocuments,
  wordCount,
  type WritingDocument,
} from './documentStore';
import MarkdownPreview from './MarkdownPreview';

const WritingEditor: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t } = useTranslation();
  const { theme } = useThemeContext();
  const { projects } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [documents, setDocuments] = useState<WritingDocument[]>(() => loadDocuments(projectId));
  const [selectedId, setSelectedId] = useState<string>(() => documents[0]?.id ?? '');
  const [referenceQuery, setReferenceQuery] = useState('');
  const [zoteroConnected, setZoteroConnected] = useState(false);
  const [references, setReferences] = useState<ZoteroReference[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    saveDocuments(projectId, documents);
  }, [documents, projectId]);

  useEffect(() => {
    if (!documents.some((document) => document.id === selectedId)) {
      setSelectedId(documents[0]?.id ?? '');
    }
  }, [documents, selectedId]);

  useEffect(() => {
    void (async () => {
      try {
        const status = await getZoteroStatus();
        if (!status.connected) {
          setZoteroConnected(false);
          setReferences([]);
          return;
        }
        const loaded = await getZoteroReferences({ limit: 100 });
        setZoteroConnected(true);
        setReferences(loaded.items);
      } catch {
        setZoteroConnected(false);
        setReferences([]);
      }
    })();
  }, []);

  const selected = documents.find((document) => document.id === selectedId) ?? documents[0];
  const outline = useMemo(() => outlineFromMarkdown(selected?.markdown ?? ''), [selected?.markdown]);
  const filteredReferences = useMemo(() => {
    const query = referenceQuery.trim().toLowerCase();
    if (!query) return references;
    return references.filter((reference) =>
      `${reference.title} ${reference.creators.join(' ')} ${reference.year ?? ''}`.toLowerCase().includes(query)
    );
  }, [referenceQuery, references]);

  const changeProject = (value: string | undefined) => {
    const next = value ?? null;
    saveDocuments(projectId, documents);
    setSelectedStudioProjectId(next);
    setProjectId(next);
    const nextDocuments = loadDocuments(next);
    setDocuments(nextDocuments);
    setSelectedId(nextDocuments[0]?.id ?? '');
  };

  const updateDocument = (id: string, patch: Partial<WritingDocument>) => {
    setDocuments((current) =>
      current.map((document) => (document.id === id ? { ...document, ...patch, updatedAt: Date.now() } : document))
    );
  };

  const addDocument = () => {
    const document = createDocument();
    setDocuments((current) => [document, ...current]);
    setSelectedId(document.id);
  };

  const removeDocument = (id: string) => {
    setDocuments((current) => current.filter((document) => document.id !== id));
  };

  const exportMarkdown = () => {
    if (!selected) return;
    const blob = new Blob([selected.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${(selected.title || 'document').replace(/[\\/:*?"<>|]+/g, '-')}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyLatex = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(documentToLatex(selected));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const insertCitation = (reference: ZoteroReference) => {
    if (!selected) return;
    updateDocument(selected.id, {
      markdown: `${selected.markdown.replace(/\s*$/, '')}\n\n[@${reference.key}]`,
      references: selected.references.includes(reference.key)
        ? selected.references
        : [...selected.references, reference.key],
    });
  };

  return (
    <WorkspaceShell
      className={workspaceStyles.workspace}
      contentClassName='!overflow-hidden'
      title={t('common.navigation.writing')}
      icon={<EditName size={18} />}
      actions={
        <div className='flex flex-wrap items-center gap-8px'>
          <Button icon={<ArrowLeft size={15} fill='currentColor' />} onClick={onBack}>
            {t('workspace.room.roomView')}
          </Button>
          <Select
            className='w-200px'
            allowClear
            placeholder={t('workspace.entry.projectLabel')}
            value={projectId ?? undefined}
            onChange={changeProject}
            options={projects.map((project) => ({ label: project.name, value: project.projectId }))}
          />
          <Button type='primary' icon={<Plus theme='outline' size='14' />} onClick={addDocument}>
            {t('authoring.writing.newDocument')}
          </Button>
        </div>
      }
    >
      <div className={workspaceStyles.panels}>
        <section className='flex w-220px shrink-0 flex-col border-r border-[var(--bg-3)]'>
          <div className='px-12px py-8px text-12px font-600 text-t-secondary'>{t('authoring.writing.documents')}</div>
          <div className='flex-1 overflow-auto px-8px pb-8px'>
            {documents.length === 0 ? (
              <Empty description={t('authoring.writing.noDocuments')} />
            ) : (
              documents.map((document) => (
                <div
                  key={document.id}
                  role='button'
                  tabIndex={0}
                  aria-current={document.id === selected?.id ? 'true' : undefined}
                  className={`mb-4px flex cursor-pointer items-center justify-between gap-6px rounded-8px border px-8px py-6px ${
                    document.id === selected?.id ? 'border-primary bg-1' : 'border-transparent hover:bg-1'
                  }`}
                  onClick={() => setSelectedId(document.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedId(document.id);
                    }
                  }}
                >
                  <span className='min-w-0 truncate text-12px font-500 text-t-primary'>
                    {document.title || t('conversation.historySearch.untitled')}
                  </span>
                  <Button
                    size='mini'
                    type='text'
                    onClick={(event) => {
                      event.stopPropagation();
                      removeDocument(document.id);
                    }}
                  >
                    <Delete theme='outline' size='12' />
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className='flex min-w-0 flex-1 flex-col'>
          {selected ? (
            <>
              <div className='flex flex-wrap items-center gap-8px border-b border-[var(--bg-3)] px-12px py-8px'>
                <Input
                  className='min-w-200px flex-1'
                  value={selected.title}
                  onChange={(value) => updateDocument(selected.id, { title: value })}
                  placeholder={t('authoring.writing.documentTitle')}
                />
                <span className='shrink-0 text-12px text-t-tertiary'>
                  {t('authoring.writing.wordCount', { count: wordCount(selected.markdown) })}
                </span>
                <Button size='small' icon={<Download theme='outline' size='12' />} onClick={exportMarkdown}>
                  {t('common.download')}
                </Button>
                <Button size='small' icon={<Copy theme='outline' size='12' />} onClick={() => void copyLatex()}>
                  {copied ? t('common.copySuccess') : t('authoring.writing.copyLatex')}
                </Button>
              </div>
              <div className='min-h-0 flex-1 overflow-hidden'>
                <CodeMirror
                  value={selected.markdown}
                  onChange={(value) => updateDocument(selected.id, { markdown: value })}
                  extensions={[langs.markdown()]}
                  theme={theme === 'dark' ? 'dark' : 'light'}
                  height='100%'
                  basicSetup={{ lineNumbers: true, foldGutter: true }}
                />
              </div>
            </>
          ) : (
            <div className='flex flex-1 items-center justify-center p-16px'>
              <Empty description={t('authoring.writing.noDocuments')} />
            </div>
          )}
        </section>

        <section className='flex w-380px shrink-0 flex-col border-l border-[var(--bg-3)]'>
          <Tabs className='h-full' defaultActiveTab='preview'>
            <Tabs.TabPane
              key='preview'
              title={
                <span className={workspaceStyles.tabLabel}>
                  <PreviewOpen size={15} />
                  {t('authoring.writing.preview')}
                </span>
              }
            >
              <div className='h-full overflow-auto'>
                <MarkdownPreview markdown={selected?.markdown ?? ''} emptyLabel={t('authoring.writing.emptyPreview')} />
              </div>
            </Tabs.TabPane>
            <Tabs.TabPane
              key='outline'
              title={
                <span className={workspaceStyles.tabLabel}>
                  <ListView size={15} />
                  {t('authoring.writing.outline')}
                </span>
              }
            >
              <div className='h-full overflow-auto p-12px'>
                {outline.length === 0 ? (
                  <div className='text-12px text-t-tertiary'>{t('authoring.writing.emptyPreview')}</div>
                ) : (
                  outline.map((entry, index) => (
                    <div
                      key={`${entry.text}-${index}`}
                      className='py-2px text-13px text-t-primary'
                      style={{ paddingLeft: (entry.level - 1) * 12 }}
                    >
                      {entry.text}
                    </div>
                  ))
                )}
              </div>
            </Tabs.TabPane>
            <Tabs.TabPane
              key='references'
              title={
                <span className={workspaceStyles.tabLabel}>
                  <BookOpen size={15} />
                  {t('authoring.writing.references')}
                </span>
              }
            >
              <div className='flex h-full flex-col gap-8px p-12px'>
                <Input
                  value={referenceQuery}
                  onChange={setReferenceQuery}
                  placeholder={t('authoring.writing.references')}
                />
                {!zoteroConnected ? (
                  <div className='text-12px text-t-tertiary'>{t('authoring.writing.zoteroHint')}</div>
                ) : filteredReferences.length === 0 ? (
                  <Empty description={t('authoring.writing.noReferences')} />
                ) : (
                  <div className='min-h-0 flex-1 overflow-auto'>
                    {filteredReferences.map((reference) => (
                      <div key={reference.key} className='mb-6px rounded-8px border border-[var(--bg-3)] p-8px'>
                        <div className='truncate text-12px font-500 text-t-primary'>{reference.title}</div>
                        <div className='mt-2px truncate text-11px text-t-secondary'>
                          {reference.creators.join(', ')}
                          {reference.year ? ` · ${reference.year}` : ''}
                        </div>
                        <Button className='mt-6px' size='mini' onClick={() => insertCitation(reference)}>
                          {t('authoring.writing.insertCitation')}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Tabs.TabPane>
          </Tabs>
        </section>
      </div>
    </WorkspaceShell>
  );
};

export default WritingEditor;
