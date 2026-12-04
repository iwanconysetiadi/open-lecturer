import { Alert, Button, Empty, Image, Input, Message, Modal, Select, Spin, Tag } from '@arco-design/web-react';
import { Code, FilePdf, FileText, FolderOpen, Ppt, Refresh, Search } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { IWorkspaceFlatFile } from '@/common/adapter/ipcBridge';
import { projectFileRef } from '@/common/types/chatFile';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import PptViewer from '@renderer/pages/conversation/Preview/components/viewers/PptViewer';
import PDFViewer from '@renderer/pages/conversation/Preview/components/viewers/PDFViewer';
import OfficeWatchViewer from '@renderer/pages/conversation/Preview/components/viewers/OfficeWatchViewer';

export type ProjectSourceFile = IWorkspaceFlatFile & {
  peId: string;
  rootName: string;
  rootPath: string;
};

type ProjectSourceBrowserProps = {
  projectId: string | null;
  onProjectChange: (projectId: string | undefined) => void;
  importExtensions: string[];
  onImport: (file: ProjectSourceFile, content: string) => void | Promise<void>;
  showProjectSelector?: boolean;
  disabled?: boolean;
};

const TEXT_EXTENSIONS = new Set([
  'tex',
  'bib',
  'sty',
  'cls',
  'md',
  'txt',
  'json',
  'csv',
  'tsv',
  'yaml',
  'yml',
  'py',
  'rs',
  'ts',
  'js',
]);
const MAX_TEXT_BYTES = 2 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']);

function extension(file: ProjectSourceFile): string {
  return file.name.split('.').pop()?.toLowerCase() ?? '';
}

function identity(file: ProjectSourceFile): string {
  return `${file.peId}:${file.relativePath}`;
}

/** Browse all available project roots and import copies without changing source files. */
export default function ProjectSourceBrowser({
  projectId,
  onProjectChange,
  importExtensions,
  onImport,
  showProjectSelector = true,
  disabled = false,
}: ProjectSourceBrowserProps) {
  const { t } = useTranslation();
  const { projects, isLoading: projectsLoading } = useSidebarProjects();
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ProjectSourceFile | null>(null);
  const [importing, setImporting] = useState(false);
  const {
    data: detail,
    error: projectError,
    isLoading: projectLoading,
    mutate: refreshProject,
  } = useSWR(visible && projectId ? ['studio-source-project', projectId] : null, () =>
    ipcBridge.project.get.invoke({ project_id: projectId! })
  );
  const roots = detail?.explorer?.entries.filter((entry) => entry.runtime_status === 'available') ?? [];
  const rootsKey = roots.map((root) => `${root.pe_id}:${root.display_path}`).join('|');
  const {
    data: files = [],
    error: filesError,
    isLoading: filesLoading,
    mutate: refreshFiles,
  } = useSWR<ProjectSourceFile[]>(
    visible && detail && projectId ? ['studio-project-sources', projectId, rootsKey] : null,
    async () =>
      (
        await Promise.all(
          roots.map(async (root) => {
            const entries = await ipcBridge.fs.listWorkspaceFiles.invoke({
              root: root.display_path,
            });
            if (!Array.isArray(entries)) throw new Error(t('studio.sources.loadFailed'));
            return entries.map((file) => ({
              name: file.name,
              relativePath: file.relativePath,
              fullPath: file.fullPath,
              peId: root.pe_id,
              rootName: root.display_name || root.display_path,
              rootPath: root.display_path,
            }));
          })
        )
      )
        .flat()
        .sort((a, b) => a.relativePath.localeCompare(b.relativePath))
  );
  const ext = selected ? extension(selected) : '';
  const {
    data: content,
    error: readError,
    isLoading: reading,
  } = useSWR(
    visible && selected && (TEXT_EXTENSIONS.has(ext) || IMAGE_EXTENSIONS.has(ext))
      ? ['studio-source-text', projectId, identity(selected)]
      : null,
    async () => {
      const file = projectFileRef(selected!.peId, selected!.relativePath);
      const metadata = await ipcBridge.fs.getContentMetadata.invoke({ file });
      if (!Number.isFinite(metadata.size) || metadata.size > MAX_TEXT_BYTES)
        throw new Error(t('studio.sources.tooLarge'));
      const image = IMAGE_EXTENSIONS.has(ext);
      const text = await ipcBridge.fs.readContent.invoke({
        file,
        encoding: image ? 'dataurl' : 'utf8',
      });
      if (image) {
        if (typeof text !== 'string' || !text.startsWith('data:image/'))
          throw new Error(t('studio.sources.readFailed'));
        return text;
      }
      if (typeof text !== 'string' || text.includes('\0') || new TextEncoder().encode(text).length > MAX_TEXT_BYTES) {
        throw new Error(t('studio.sources.readFailed'));
      }
      return text;
    }
  );
  const canImport =
    selected &&
    !reading &&
    !readError &&
    importExtensions.includes(ext) &&
    (ext === 'pptx' || typeof content === 'string');
  const filtered = files.filter((file) =>
    `${file.relativePath} ${file.rootName}`.toLowerCase().includes(search.toLowerCase())
  );
  const confirmImport = () => {
    if (!selected || !canImport) return;
    const file = selected;
    const text = content ?? '';
    Modal.confirm({
      title: t('studio.sources.importTitle'),
      content: t('studio.sources.importConfirm', { name: file.name }),
      okText: t('common.import'),
      cancelText: t('common.cancel'),
      onOk: async () => {
        setImporting(true);
        try {
          await onImport(file, text);
          setVisible(false);
          Message.success(t('studio.sources.imported', { name: file.name }));
        } catch (error) {
          Message.error(error instanceof Error ? error.message : t('studio.sources.readFailed'));
        } finally {
          setImporting(false);
        }
      },
    });
  };

  return (
    <>
      <Button disabled={disabled} icon={<FolderOpen size={16} />} onClick={() => setVisible(true)}>
        {t('studio.sources.title')}
      </Button>
      <Modal
        title={t('studio.sources.title')}
        visible={visible}
        style={{ width: 'min(1120px, 94vw)' }}
        unmountOnExit
        closable={!importing}
        maskClosable={!importing}
        onCancel={() => {
          if (!importing) setVisible(false);
        }}
        footer={
          <div className='flex items-center justify-between gap-12px'>
            <span className='text-12px text-t-secondary'>{t('studio.sources.copyHint')}</span>
            <div className='flex gap-8px'>
              <Button disabled={importing} onClick={() => setVisible(false)}>
                {t('common.close')}
              </Button>
              <Button type='primary' loading={importing} disabled={!canImport} onClick={confirmImport}>
                {t('common.import')}
              </Button>
            </div>
          </div>
        }
      >
        <div className='mb-12px flex items-center gap-8px'>
          {showProjectSelector ? (
            <Select
              allowClear
              showSearch
              className='min-w-0 flex-1'
              value={projectId ?? undefined}
              loading={projectsLoading}
              disabled={importing}
              placeholder={t('workspace.entry.noProject')}
              aria-label={t('workspace.entry.projectLabel')}
              options={projects.map((project) => ({ value: project.projectId, label: project.name }))}
              onChange={(value: string | undefined) => {
                setSelected(null);
                setSearch('');
                onProjectChange(value);
              }}
            />
          ) : null}
          <Tag>{t('studio.sources.count', { count: files.length })}</Tag>
          <Button
            aria-label={t('common.refresh')}
            icon={<Refresh size={16} />}
            disabled={importing}
            onClick={() => {
              void refreshProject();
              void refreshFiles();
            }}
          />
        </div>
        {!projectId ? (
          <Empty description={t('studio.sources.selectProject')} />
        ) : (
          <>
            {projectError || filesError ? (
              <Alert type='error' className='mb-12px' content={t('studio.sources.loadFailed')} />
            ) : null}
            {detail?.explorer?.entries.some((root) => root.runtime_status !== 'available') ? (
              <Alert type='warning' className='mb-12px' content={t('studio.sources.unavailableRoots')} />
            ) : null}
            <div className='flex h-[min(60vh,600px)] min-h-240px overflow-hidden rounded-12px border border-[var(--bg-3)]'>
              <section className='flex w-1/3 min-w-200px flex-col border-r border-[var(--bg-3)]'>
                <div className='p-8px'>
                  <Input
                    allowClear
                    prefix={<Search size={14} />}
                    value={search}
                    onChange={setSearch}
                    placeholder={t('studio.sources.search')}
                  />
                </div>
                <div className='min-h-0 flex-1 overflow-auto p-6px'>
                  {projectLoading || filesLoading ? (
                    <Spin />
                  ) : filtered.length === 0 ? (
                    <Empty description={t('studio.sources.empty')} />
                  ) : (
                    filtered.map((file) => (
                      <Button
                        key={identity(file)}
                        type={selected && identity(selected) === identity(file) ? 'secondary' : 'text'}
                        long
                        disabled={importing}
                        className='!h-auto !justify-start !py-10px !px-8px'
                        onClick={() => setSelected(file)}
                      >
                        <span className='flex min-w-0 items-center gap-10px text-left'>
                          <span
                            className={
                              extension(file) === 'pdf'
                                ? 'text-t-error'
                                : extension(file) === 'pptx'
                                  ? 'text-warning'
                                  : 'text-primary'
                            }
                          >
                            {extension(file) === 'pdf' ? (
                              <FilePdf size={22} />
                            ) : extension(file) === 'pptx' ? (
                              <Ppt size={22} />
                            ) : extension(file) === 'tex' ? (
                              <Code size={22} />
                            ) : (
                              <FileText size={22} />
                            )}
                          </span>
                          <span className='min-w-0'>
                            <span className='block truncate text-13px font-500'>{file.name}</span>
                            <span
                              className='block truncate text-11px text-t-secondary'
                              title={`${file.rootName} / ${file.relativePath}`}
                            >
                              {file.rootName} / {file.relativePath}
                            </span>
                          </span>
                        </span>
                      </Button>
                    ))
                  )}
                </div>
              </section>
              <section className='flex min-w-0 flex-1 flex-col bg-1'>
                {selected ? (
                  <div className='shrink-0 truncate border-b border-[var(--bg-3)] px-12px py-8px text-12px font-500'>
                    {selected.relativePath}
                  </div>
                ) : null}
                <div className='min-h-0 flex-1 overflow-auto'>
                  {!selected ? (
                    <Empty className='mt-48px' description={t('studio.sources.selectFile')} />
                  ) : reading ? (
                    <Spin className='m-16px' />
                  ) : readError ? (
                    <Alert type='error' content={readError.message} />
                  ) : ext === 'pptx' ? (
                    <PptViewer
                      key={identity(selected)}
                      fileRef={projectFileRef(selected.peId, selected.relativePath)}
                    />
                  ) : ext === 'pdf' ? (
                    <PDFViewer
                      key={identity(selected)}
                      fileRef={projectFileRef(selected.peId, selected.relativePath)}
                      hideToolbar
                    />
                  ) : ['docx', 'xlsx', 'xls'].includes(ext) ? (
                    <OfficeWatchViewer
                      key={identity(selected)}
                      docType={ext === 'docx' ? 'word' : 'excel'}
                      fileRef={projectFileRef(selected.peId, selected.relativePath)}
                    />
                  ) : typeof content === 'string' && IMAGE_EXTENSIONS.has(ext) ? (
                    <div className='p-16px'>
                      <Image src={content} alt={selected.name} className='max-w-full' />
                    </div>
                  ) : typeof content === 'string' && TEXT_EXTENSIONS.has(ext) ? (
                    <pre className='m-0 whitespace-pre-wrap break-words p-16px font-mono text-12px leading-relaxed text-t-primary'>
                      {content}
                    </pre>
                  ) : (
                    <Empty className='mt-48px' description={t('studio.sources.unsupported')} />
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
