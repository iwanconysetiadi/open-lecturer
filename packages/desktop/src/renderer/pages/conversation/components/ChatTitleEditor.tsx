import { Button, Input } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

type ChatTitleEditorProps = {
  editingTitle: boolean;
  titleDraft: string;
  setTitleDraft: (value: string) => void;
  setEditingTitle: (value: boolean) => void;
  renameLoading: boolean;
  canRenameTitle: boolean;
  submitTitleRename: () => Promise<void>;
  titleAreaMaxWidth: number;
  title: React.ReactNode;
  conversation_id?: string;
  leading?: React.ReactNode;
  subtitle?: string;
  identity?: string;
  actions?: React.ReactNode;
};

/** Keeps assistant identity, editable title, and model in separate header columns. */
const ChatTitleEditor: React.FC<ChatTitleEditorProps> = ({
  editingTitle,
  titleDraft,
  setTitleDraft,
  setEditingTitle,
  renameLoading,
  canRenameTitle,
  submitTitleRename,
  title,
  leading,
  subtitle,
  identity,
  actions,
}) => {
  const { t } = useTranslation();
  const isTitleBlank = typeof title === 'string' && title.trim() === '';
  const displayTitle = isTitleBlank ? t('conversation.historySearch.untitled') : title;
  const hasIdentity = Boolean(identity?.trim());

  return (
    <div className='chat-workspace-header'>
      <div className='chat-workspace-header__identity' data-testid='chat-header-identity'>
        {leading}
        {hasIdentity && (
          <span className='chat-workspace-header__identity-copy' data-testid='chat-title-primary'>
            <span>{identity}</span>
            {subtitle && (
              <>
                <span aria-hidden='true'>·</span>
                <span className='chat-workspace-header__role'>{subtitle}</span>
              </>
            )}
          </span>
        )}
      </div>
      <div className='chat-workspace-header__title' data-testid='chat-header-title'>
        {editingTitle && canRenameTitle ? (
          <Input
            autoFocus
            value={titleDraft}
            disabled={renameLoading}
            maxLength={120}
            onChange={setTitleDraft}
            onFocus={(event) => event.target.select()}
            onPressEnter={() => void submitTitleRename()}
            onBlur={() => void submitTitleRename()}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setTitleDraft(typeof title === 'string' ? title : '');
                setEditingTitle(false);
              }
            }}
            placeholder={t('conversation.history.renamePlaceholder')}
          />
        ) : (
          <Button
            type='text'
            className='chat-workspace-header__title-button'
            data-testid={hasIdentity ? 'chat-title-conversation' : 'chat-title-editor-trigger'}
            onClick={() => {
              if (canRenameTitle) setEditingTitle(true);
            }}
            style={{ cursor: canRenameTitle ? 'text' : 'default' }}
          >
            {displayTitle}
          </Button>
        )}
      </div>
      <div className='chat-layout-header__actions chat-workspace-header__actions' data-testid='chat-header-actions'>
        {actions}
      </div>
    </div>
  );
};

export default ChatTitleEditor;
