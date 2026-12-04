import { Button, Empty, Input, Select, Tag } from '@arco-design/web-react';
import { ArrowLeft, ChartHistogram, Delete, MessageOne, Plus } from '@icon-park/react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import workspaceStyles from '@renderer/components/workspace/AuthoringWorkspace.module.css';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { loadDocuments } from '@renderer/pages/writing/documentStore';
import MarkdownPreview from '@renderer/pages/writing/MarkdownPreview';
import {
  createFinding,
  loadFindings,
  saveFindings,
  type ReviewFinding,
  type ReviewSeverity,
  type ReviewStatus,
} from './reviewStore';

const PASTED_SOURCE = 'pasted';

const FindingEditor: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [documents, setDocuments] = useState(() => loadDocuments(projectId));
  const [findings, setFindings] = useState<ReviewFinding[]>(() => loadFindings(projectId));
  const [selectedFindingId, setSelectedFindingId] = useState<string>(() => findings[0]?.id ?? '');
  const [sourceId, setSourceId] = useState<string>(() => documents[0]?.id ?? PASTED_SOURCE);
  const [pastedText, setPastedText] = useState('');

  useEffect(() => {
    saveFindings(projectId, findings);
  }, [findings, projectId]);

  useEffect(() => {
    if (!findings.some((finding) => finding.id === selectedFindingId)) {
      setSelectedFindingId(findings[0]?.id ?? '');
    }
  }, [findings, selectedFindingId]);

  const selectedFinding = findings.find((finding) => finding.id === selectedFindingId) ?? findings[0];
  const selectedDocument = documents.find((document) => document.id === sourceId);
  const sourceLabel = selectedDocument?.title || t('authoring.review.pastedSource');
  const sourceText = sourceId === PASTED_SOURCE ? pastedText : (selectedDocument?.markdown ?? '');

  const sourceOptions = useMemo(
    () => [
      ...documents.map((document) => ({
        label: document.title || t('conversation.historySearch.untitled'),
        value: document.id,
      })),
      { label: t('authoring.review.pastedText'), value: PASTED_SOURCE },
    ],
    [documents, t]
  );

  const changeProject = (value: string | undefined) => {
    const next = value ?? null;
    saveFindings(projectId, findings);
    setSelectedStudioProjectId(next);
    setProjectId(next);
    setFindings(loadFindings(next));
    setDocuments(loadDocuments(next));
    setSelectedFindingId('');
    setSourceId(PASTED_SOURCE);
    setPastedText('');
  };

  const updateFinding = (id: string, patch: Partial<ReviewFinding>) => {
    setFindings((current) => current.map((finding) => (finding.id === id ? { ...finding, ...patch } : finding)));
  };

  const addFinding = () => {
    const finding = createFinding(sourceId);
    setFindings((current) => [finding, ...current]);
    setSelectedFindingId(finding.id);
  };

  const removeFinding = (id: string) => {
    setFindings((current) => current.filter((finding) => finding.id !== id));
  };

  const discuss = () => {
    const findingsText = findings
      .map(
        (finding, index) =>
          `${index + 1}. [${finding.severity}/${finding.status}] ${finding.location || '—'}: ${finding.evidence || '—'} → ${finding.suggestion || '—'}`
      )
      .join('\n');
    const prompt = [
      `Help me review this document and its findings.`,
      `Document: ${sourceLabel}`,
      findingsText ? `Current findings:\n${findingsText}` : '',
      sourceText ? `Source excerpt:\n${sourceText.slice(0, 4000)}` : '',
      t('common.visualization.assistantReviewPrompt'),
    ]
      .filter(Boolean)
      .join('\n\n');
    void navigate('/guid', {
      state: { selectedAssistantId: 'reviewer-response', prefillPrompt: prompt },
    });
  };

  return (
    <WorkspaceShell
      className={workspaceStyles.workspace}
      contentClassName='!overflow-hidden'
      title={t('authoring.review.findings')}
      icon={<ChartHistogram size={18} />}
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
          <Button type='primary' icon={<Plus theme='outline' size='14' />} onClick={addFinding}>
            {t('authoring.review.addFinding')}
          </Button>
        </div>
      }
    >
      <div className={workspaceStyles.panels}>
        <section className='flex w-260px shrink-0 flex-col border-r border-[var(--bg-3)]'>
          <div className='flex flex-col gap-8px p-12px'>
            <div className='text-12px font-600 text-t-secondary'>{t('authoring.review.document')}</div>
            <Select value={sourceId} onChange={(value) => setSourceId(value as string)} options={sourceOptions} />
            {sourceId === PASTED_SOURCE ? (
              <Input.TextArea
                value={pastedText}
                onChange={setPastedText}
                placeholder={t('authoring.review.pastePlaceholder')}
                autoSize={{ minRows: 4, maxRows: 8 }}
              />
            ) : null}
          </div>

          <div className='flex items-center justify-between px-12px py-6px text-12px font-600 text-t-secondary'>
            <span>{t('authoring.review.findings')}</span>
          </div>
          <div className='flex-1 overflow-auto px-8px pb-8px'>
            {findings.length === 0 ? (
              <Empty description={t('authoring.review.noFindings')} />
            ) : (
              findings.map((finding) => (
                <div
                  key={finding.id}
                  role='button'
                  tabIndex={0}
                  aria-current={finding.id === selectedFinding?.id ? 'true' : undefined}
                  className={`mb-4px cursor-pointer rounded-8px border px-8px py-6px ${
                    finding.id === selectedFinding?.id ? 'border-primary bg-1' : 'border-transparent hover:bg-1'
                  }`}
                  onClick={() => setSelectedFindingId(finding.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedFindingId(finding.id);
                    }
                  }}
                >
                  <div className='flex items-center justify-between gap-6px'>
                    <Tag
                      size='small'
                      color={finding.severity === 'error' ? 'red' : finding.severity === 'warning' ? 'orange' : 'blue'}
                    >
                      {t(`authoring.review.${finding.severity}`)}
                    </Tag>
                    <Tag size='small' color={finding.status === 'resolved' ? 'green' : 'gray'}>
                      {t(`authoring.review.${finding.status}`)}
                    </Tag>
                  </div>
                  <div className='mt-4px truncate text-12px text-t-primary'>
                    {finding.location || t('conversation.historySearch.untitled')}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className='flex min-w-0 flex-1 flex-col gap-8px overflow-auto p-12px'>
          {selectedFinding ? (
            <>
              <div className='grid gap-8px' style={{ gridTemplateColumns: '160px 160px minmax(0, 1fr)' }}>
                <div>
                  <div className='mb-4px text-12px text-t-secondary'>{t('authoring.review.severity')}</div>
                  <Select
                    value={selectedFinding.severity}
                    onChange={(value) => updateFinding(selectedFinding.id, { severity: value as ReviewSeverity })}
                    options={[
                      { label: t('authoring.review.info'), value: 'info' },
                      { label: t('authoring.review.warning'), value: 'warning' },
                      { label: t('authoring.review.error'), value: 'error' },
                    ]}
                  />
                </div>
                <div>
                  <div className='mb-4px text-12px text-t-secondary'>{t('authoring.review.status')}</div>
                  <Select
                    value={selectedFinding.status}
                    onChange={(value) => updateFinding(selectedFinding.id, { status: value as ReviewStatus })}
                    options={[
                      { label: t('authoring.review.open'), value: 'open' },
                      { label: t('authoring.review.resolved'), value: 'resolved' },
                    ]}
                  />
                </div>
                <div>
                  <div className='mb-4px text-12px text-t-secondary'>{t('authoring.review.location')}</div>
                  <Input
                    value={selectedFinding.location}
                    onChange={(value) => updateFinding(selectedFinding.id, { location: value })}
                    placeholder={t('authoring.review.location')}
                  />
                </div>
              </div>

              <div>
                <div className='mb-4px text-12px text-t-secondary'>{t('authoring.review.evidence')}</div>
                <Input.TextArea
                  value={selectedFinding.evidence}
                  onChange={(value) => updateFinding(selectedFinding.id, { evidence: value })}
                  placeholder={t('authoring.review.evidence')}
                  autoSize={{ minRows: 4, maxRows: 10 }}
                />
              </div>

              <div>
                <div className='mb-4px text-12px text-t-secondary'>{t('authoring.review.suggestion')}</div>
                <Input.TextArea
                  value={selectedFinding.suggestion}
                  onChange={(value) => updateFinding(selectedFinding.id, { suggestion: value })}
                  placeholder={t('authoring.review.suggestion')}
                  autoSize={{ minRows: 4, maxRows: 10 }}
                />
              </div>

              <div className='flex items-center gap-8px'>
                <Button type='primary' icon={<MessageOne theme='outline' size='14' />} onClick={discuss}>
                  {t('authoring.review.discuss')}
                </Button>
                <Button
                  status='danger'
                  icon={<Delete theme='outline' size='14' />}
                  onClick={() => removeFinding(selectedFinding.id)}
                >
                  {t('common.delete')}
                </Button>
              </div>
            </>
          ) : (
            <div className='flex flex-1 items-center justify-center'>
              <Empty description={t('authoring.review.noFindings')} />
            </div>
          )}
        </section>

        <section className='flex w-380px shrink-0 flex-col border-l border-[var(--bg-3)]'>
          <div className='px-12px py-8px text-12px font-600 text-t-secondary'>{sourceLabel}</div>
          <div className='min-h-0 flex-1 overflow-auto'>
            <MarkdownPreview markdown={sourceText} emptyLabel={t('authoring.review.emptyDocument')} />
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
};

export default FindingEditor;
