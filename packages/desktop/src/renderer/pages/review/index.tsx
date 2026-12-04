import { Button } from '@arco-design/web-react';
import { Inspection } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AcademicRoom from '@renderer/pages/workspaces/AcademicRoom';
import { setSelectedStudioProjectId } from '@renderer/pages/visualization/studioPersistence';
import FindingEditor from './FindingEditor';

/** The Analysis room reuses the existing activity maps and preserves saved findings. */
const AnalysisWorkspace: React.FC = () => {
  const { t } = useTranslation();
  const [findingsOpen, setFindingsOpen] = useState(false);

  if (findingsOpen) return <FindingEditor onBack={() => setFindingsOpen(false)} />;

  return (
    <AcademicRoom
      kind='analysis'
      actions={(projectId) => (
        <Button
          size='small'
          icon={<Inspection size={15} fill='currentColor' />}
          onClick={() => {
            setSelectedStudioProjectId(projectId ?? null);
            setFindingsOpen(true);
          }}
        >
          {t('authoring.review.findings')}
        </Button>
      )}
    />
  );
};

export default AnalysisWorkspace;
