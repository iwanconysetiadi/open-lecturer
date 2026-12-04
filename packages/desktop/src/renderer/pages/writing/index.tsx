import { Button } from '@arco-design/web-react';
import { EditName } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AcademicRoom from '@renderer/pages/workspaces/AcademicRoom';
import { setSelectedStudioProjectId } from '@renderer/pages/visualization/studioPersistence';
import WritingEditor from './WritingEditor';

/** Writing starts in the shared team room, with the manuscript editor one action away. */
const WritingWorkspace: React.FC = () => {
  const { t } = useTranslation();
  const [editorOpen, setEditorOpen] = useState(false);

  if (editorOpen) return <WritingEditor onBack={() => setEditorOpen(false)} />;

  return (
    <AcademicRoom
      kind='writing'
      actions={(projectId) => (
        <Button
          size='small'
          icon={<EditName size={15} fill='currentColor' />}
          onClick={() => {
            setSelectedStudioProjectId(projectId ?? null);
            setEditorOpen(true);
          }}
        >
          {t('workspace.room.openWritingEditor')}
        </Button>
      )}
    />
  );
};

export default WritingWorkspace;
