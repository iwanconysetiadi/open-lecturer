import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import ScientificFigure from '@renderer/pages/visualization/components/figure/ScientificFigure';
import { getFigureContext } from '@renderer/pages/visualization/components/figure/figureCatalog';
import { setStudioState, useStudioState } from '@renderer/pages/visualization/studioStore';

/**
 * Figure Studio reads the same shared dataset and figure definition as
 * Scientific Data, so switching routes never asks for a reimport.
 */
const FigureStudio: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const studio = useStudioState();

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
    <WorkspaceShell title={t('common.navigation.figure')} projectName={studio.dataset.name}>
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
