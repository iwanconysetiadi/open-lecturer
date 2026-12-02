import { Select } from '@arco-design/web-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import ScientificFigure from '@renderer/pages/visualization/components/figure/ScientificFigure';
import { getFigureContext } from '@renderer/pages/visualization/components/figure/figureCatalog';
import {
  getSelectedStudioProjectId,
  loadPersistedStudioState,
  persistStudioState,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { createDefaultStudioState, setStudioState, useStudioState } from '@renderer/pages/visualization/studioStore';

/**
 * Figure Studio reads the same shared dataset and figure definition as
 * Scientific Data, so switching routes never asks for a reimport. The selected
 * project namespaces the persisted state.
 */
const FigureStudio: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects } = useSidebarProjects();
  const studio = useStudioState();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());

  useEffect(() => {
    persistStudioState(projectId, studio);
  }, [projectId, studio]);

  const changeProject = (value: string | undefined) => {
    const next = value ?? null;
    persistStudioState(projectId, studio);
    setSelectedStudioProjectId(next);
    setProjectId(next);
    const persisted = loadPersistedStudioState(next);
    setStudioState(persisted ?? createDefaultStudioState());
  };

  const askAssistant = () => {
    const prompt = [
      'Help me refine this scientific figure in Open Lecturer Figure Studio.',
      `Dataset: ${studio.dataset.name} (${studio.dataset.rows.length} rows x ${studio.dataset.columns.length} columns).`,
      `Figure specification: ${JSON.stringify(getFigureContext(studio.figureSpec))}.`,
      t('common.visualization.assistantReviewPrompt'),
    ].join('\n\n');
    void navigate('/guid', {
      state: { selectedAssistantId: 'scientific-plotting', prefillPrompt: prompt },
    });
  };

  return (
    <WorkspaceShell
      title={t('common.navigation.figure')}
      projectName={studio.dataset.name}
      actions={
        <Select
          className='w-220px'
          allowClear
          placeholder={t('workspace.entry.projectLabel')}
          value={projectId ?? undefined}
          onChange={changeProject}
          options={projects.map((project) => ({ label: project.name, value: project.projectId }))}
        />
      }
    >
      <div className='h-full min-h-0'>
        <ScientificFigure
          dataset={studio.dataset}
          spec={studio.figureSpec}
          onChange={(figureSpec) => setStudioState({ figureSpec })}
          onAssistant={askAssistant}
        />
      </div>
    </WorkspaceShell>
  );
};

export default FigureStudio;
