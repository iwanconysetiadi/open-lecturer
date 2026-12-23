import type { AssistantEditorViewModel, AssistantListItem } from './types';
import { Button } from '@arco-design/web-react';
import { ArrowLeft, FileText, Message, Robot, SettingTwo, User } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import AssistantEditorSections, { type AssistantEditorSection } from './AssistantEditorSections';
import styles from './editor/EditorSections.module.css';

type AssistantEditorPageProps = {
  editor: AssistantEditorViewModel;
  activeAssistant: AssistantListItem | null;
  onBack: () => void;
};

const AssistantEditorPage: React.FC<AssistantEditorPageProps> = ({ editor, activeAssistant, onBack }) => {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState<AssistantEditorSection>('identity');
  const navigation = [
    { id: 'identity', label: t('settings.assistantIdentitySection', { defaultValue: 'Identity' }), icon: User },
    {
      id: 'prompts',
      label: t('settings.assistantPrompt', { defaultValue: 'Prompt' }),
      icon: Message,
    },
    { id: 'engine', label: t('settings.assistantEngineSection', { defaultValue: 'Engine' }), icon: Robot },
    {
      id: 'defaults',
      label: t('settings.assistantDefaultConfigSection', { defaultValue: 'Default Configuration' }),
      icon: SettingTwo,
    },
    { id: 'rules', label: t('settings.assistantRules', { defaultValue: 'Rules' }), icon: FileText },
  ] as const;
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
        />
      </div>

      <div className='flex min-h-0 flex-1 justify-center px-12px py-12px md:px-24px md:py-24px'>
        <div className={styles.editorFrame}>
          <nav className={styles.navigation} aria-label={t('settings.assistants')}>
            {navigation.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                type='text'
                aria-pressed={activeSection === id}
                onClick={() => setActiveSection(id)}
                icon={<Icon theme='outline' size={16} />}
                className={styles.navigationButton}
              >
                {label}
              </Button>
            ))}
          </nav>

          <div data-testid='assistant-editor-body' data-editor-popup-root className={styles.editorBody}>
            <AssistantEditorSections editor={editor} activeAssistant={activeAssistant} activeSection={activeSection} />
          </div>

          <div className={styles.footer}>
            {canDelete && (
              <Button type='text' status='danger' onClick={actions.requestDelete} data-testid='btn-delete-assistant'>
                {t('common.delete', { defaultValue: 'Delete' })}
              </Button>
            )}
            <div className='ms-auto flex flex-wrap items-center justify-end gap-8px'>
              <Button onClick={onBack} data-testid='btn-cancel-assistant-editor'>
                {t('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
              <Button type='primary' onClick={actions.save} data-testid='btn-save-assistant' disabled={!canSave}>
                {isCreating
                  ? t('common.create', { defaultValue: 'Create' })
                  : t('common.save', { defaultValue: 'Save' })}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssistantEditorPage;
