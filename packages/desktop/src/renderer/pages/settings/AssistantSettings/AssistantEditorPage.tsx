import type { AssistantEditorViewModel, AssistantListItem } from './types';
import { Button } from '@arco-design/web-react';
import { ArrowLeft, Robot } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import AssistantEditorSections from './AssistantEditorSections';

type AssistantEditorPageProps = {
  editor: AssistantEditorViewModel;
  activeAssistant: AssistantListItem | null;
  onBack: () => void;
};

const AssistantEditorPage: React.FC<AssistantEditorPageProps> = ({ editor, activeAssistant, onBack }) => {
  const { t } = useTranslation();
  const { isCreating, actions, profile } = editor;
  const canDelete = !isCreating && activeAssistant?.source === 'user';
  const canSave = isCreating || Boolean(activeAssistant);

  return (
    <div data-testid='assistant-editor-page' className='flex h-full min-h-0 flex-col overflow-hidden bg-transparent'>
      <div data-testid='assistant-editor-bar'>
        <WorkspaceHeader
          title={
            profile.name.trim() ||
            (isCreating
              ? t('settings.createAssistant', { defaultValue: 'Create Assistant' })
              : t('settings.editAssistant', { defaultValue: 'Assistant Details' }))
          }
          icon={<Robot theme='outline' size={18} />}
          context={
            <Button
              type='text'
              icon={<ArrowLeft size={16} />}
              onClick={onBack}
              data-testid='btn-back-assistant-editor'
              className='!flex !items-center !gap-4px !text-t-primary'
            >
              {t('settings.assistantBackToList', { defaultValue: 'All assistants' })}
            </Button>
          }
          actions={
            <>
              {canDelete && (
                <Button
                  status='danger'
                  style={{ backgroundColor: 'rgb(var(--danger-1))' }}
                  onClick={actions.requestDelete}
                  data-testid='btn-delete-assistant'
                >
                  {t('common.delete', { defaultValue: 'Delete' })}
                </Button>
              )}
              <Button onClick={onBack} data-testid='btn-cancel-assistant-editor'>
                {t('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
              <Button type='primary' onClick={actions.save} data-testid='btn-save-assistant' disabled={!canSave}>
                {isCreating
                  ? t('common.create', { defaultValue: 'Create' })
                  : t('common.save', { defaultValue: 'Save' })}
              </Button>
            </>
          }
        />
      </div>

      <div
        data-testid='assistant-editor-body'
        data-editor-popup-root
        className='relative min-h-0 flex-1 overflow-auto px-16px py-24px md:px-32px md:py-32px'
      >
        <div className='mx-auto w-full max-w-760px'>
          <AssistantEditorSections editor={editor} activeAssistant={activeAssistant} />
        </div>
      </div>
    </div>
  );
};

export default AssistantEditorPage;
