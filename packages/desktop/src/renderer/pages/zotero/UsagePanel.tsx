import { Alert, Button, Empty, Message, Modal, Select, Spin, Tag } from '@arco-design/web-react';
import { Copy, Refresh } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import { useCurrentProject } from '@renderer/pages/conversation/explorer/currentProjectStore';
import {
  getProjectCitations,
  getProjectSnippet,
  type ProjectCitations,
  type ProjectFileSnippet,
} from '@renderer/services/citations';

const STORAGE_KEY = 'references.usage.projectId';
const MAX_ROWS = 200;

const readStoredProject = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
};

const UsagePanel: React.FC = () => {
  const { t } = useTranslation();
  const currentProject = useCurrentProject();
  const { projects } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string>(readStoredProject);
  const [report, setReport] = useState<ProjectCitations | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [snippet, setSnippet] = useState<ProjectFileSnippet | null>(null);

  // A conversation's project wins over the remembered selection.
  useEffect(() => {
    if (currentProject) setProjectId(currentProject);
  }, [currentProject]);

  useEffect(() => {
    if (projectId) {
      try {
        localStorage.setItem(STORAGE_KEY, projectId);
      } catch {
        /* selection is not critical */
      }
      return;
    }
    if (projects.length > 0) setProjectId(projects[0].projectId);
  }, [projectId, projects]);

  const load = useCallback(async () => {
    if (!projectId) {
      setReport(null);
      return;
    }
    setLoading(true);
    setLoadError(false);
    try {
      setReport(await getProjectCitations(projectId));
    } catch (error) {
      console.error('Could not scan project citations:', error);
      setReport(null);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    if (!report) return null;
    return {
      cited: Object.keys(report.keys).length,
      missing: report.missing.length,
      unused: report.unused.length,
    };
  }, [report]);

  const copyLocation = useCallback(
    async (file: string, line: number) => {
      try {
        await navigator.clipboard.writeText(`${file}:${line}`);
        Message.success(t('zotero.usageCopied'));
      } catch (error) {
        console.error('Could not copy citation location:', error);
      }
    },
    [t]
  );

  const openLocation = useCallback(
    async (file: string, line: number) => {
      if (!projectId) return;
      try {
        setSnippet(await getProjectSnippet(projectId, file, line));
      } catch (error) {
        console.error('Could not load citation snippet:', error);
        Message.error(t('zotero.usageSnippetFailed'));
      }
    },
    [projectId, t]
  );

  const projectSelector = (
    <div className='flex flex-wrap items-center gap-12px'>
      <Select
        value={projectId || undefined}
        onChange={(value) => setProjectId(value)}
        className='min-w-260px'
        placeholder={t('zotero.usageProject')}
      >
        {projects.map((project) => (
          <Select.Option key={project.projectId} value={project.projectId}>
            {project.name}
          </Select.Option>
        ))}
      </Select>
      <Button
        className='ms-auto'
        icon={<Refresh />}
        onClick={() => void load()}
        loading={loading}
        disabled={!projectId}
      >
        {t('zotero.retry')}
      </Button>
    </div>
  );

  return (
    <div className='flex flex-col gap-20px'>
      {projectSelector}

      {!projectId ? (
        <Alert type='info' content={t('zotero.usageNoProject')} />
      ) : loadError ? (
        <Alert type='error' content={t('zotero.usageScanFailed')} />
      ) : (
        <Spin loading={loading} className='w-full'>
          {report && (
            <div className='flex flex-col gap-20px'>
              <div className='flex flex-wrap items-center gap-12px text-13px text-t-secondary'>
                <Tag color={summary && summary.missing > 0 ? 'orange' : 'green'}>
                  {t('zotero.usageSummary', {
                    cited: summary?.cited ?? 0,
                    missing: summary?.missing ?? 0,
                    unused: summary?.unused ?? 0,
                  })}
                </Tag>
                <span>
                  {t('zotero.usageFiles', {
                    files: report.filesScanned,
                    bib: report.bibFiles.length,
                  })}
                </span>
              </div>

              {report.missing.length === 0 && report.unused.length === 0 ? (
                <Empty description={t('zotero.usageEmpty')} />
              ) : (
                <>
                  <section className='flex flex-col gap-8px'>
                    <h3 className='m-0 text-14px font-600 text-t-primary'>
                      {t('zotero.usageMissingTitle')} · {report.missing.length}
                    </h3>
                    {report.missing.length === 0 ? (
                      <span className='text-12px text-t-tertiary'>—</span>
                    ) : (
                      report.missing.slice(0, MAX_ROWS).map((key) => {
                        const locations = report.keys[key] ?? [];
                        return (
                          <div
                            key={key}
                            className='flex flex-wrap items-center gap-8px rounded-6px border border-solid border-base px-12px py-8px'
                          >
                            <span className='font-500 text-t-primary'>{key}</span>
                            <span className='flex flex-wrap gap-4px'>
                              {locations.map((location) => (
                                <Button
                                  key={`${location.file}:${location.line}`}
                                  type='text'
                                  size='mini'
                                  onClick={() => void openLocation(location.file, location.line)}
                                >
                                  {location.file}:{location.line}
                                </Button>
                              ))}
                            </span>
                            <Button
                              className='ms-auto'
                              size='mini'
                              icon={<Copy />}
                              onClick={() => {
                                const first = locations[0];
                                if (first) void copyLocation(first.file, first.line);
                              }}
                            >
                              {t('zotero.usageCopyLocation')}
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </section>

                  <section className='flex flex-col gap-8px'>
                    <h3 className='m-0 text-14px font-600 text-t-primary'>
                      {t('zotero.usageUnusedTitle')} · {report.unused.length}
                    </h3>
                    {report.unused.length === 0 ? (
                      <span className='text-12px text-t-tertiary'>—</span>
                    ) : (
                      <div className='flex flex-wrap gap-6px'>
                        {report.unused.slice(0, MAX_ROWS).map((key) => (
                          <Tag key={key}>{key}</Tag>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          )}
        </Spin>
      )}

      <Modal
        visible={snippet !== null}
        footer={null}
        onCancel={() => setSnippet(null)}
        title={snippet ? `${snippet.file}:${snippet.targetLine}` : ''}
        style={{ width: 720 }}
      >
        {snippet && (
          <pre className='m-0 max-h-60vh overflow-auto text-12px leading-20px'>
            {snippet.lines.map((line) => (
              <div
                key={line.number}
                className={line.number === snippet.targetLine ? 'bg-fill-1 rounded-4px px-6px' : 'px-6px'}
              >
                <span className='me-10px inline-block w-40px text-right text-t-tertiary'>{line.number}</span>
                <span className='text-t-primary'>{line.text || ' '}</span>
              </div>
            ))}
          </pre>
        )}
      </Modal>
    </div>
  );
};

export default UsagePanel;
