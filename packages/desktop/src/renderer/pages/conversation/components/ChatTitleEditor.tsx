import { Button, Input } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import styles from './ChatLayout/ChatLayout.module.css';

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
  hideTitle?: boolean;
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
  hideTitle,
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
    <div
      className={classNames('chat-workspace-header', styles.content, {
        [styles.withoutTitle]: hideTitle,
        [styles.titleBesideIcon]: !hideTitle && !hasIdentity,
      })}
    >
      <div
        className={classNames('chat-workspace-header__identity', styles.identity)}
        data-testid='chat-header-identity'
      >
        {leading}
        {hasIdentity && (
          <span className={styles.identityCopy} data-testid='chat-title-primary'>
            <span className={styles.name}>{identity}</span>
            {subtitle && (
              <span className={styles.role} title={subtitle}>
                {subtitle}
              </span>
            )}
          </span>
        )}
      </div>
      {!hideTitle && (
        <div className={styles.title} data-testid='chat-header-title'>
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
              className={styles.titleButton}
              title={typeof displayTitle === 'string' ? displayTitle : undefined}
              data-testid={hasIdentity ? 'chat-title-conversation' : 'chat-title-editor-trigger'}
              onClick={() => {
                if (canRenameTitle) setEditingTitle(true);
              }}
              style={{ cursor: canRenameTitle ? 'text' : 'default' }}
            >
              <span className={styles.titleText}>{displayTitle}</span>
            </Button>
          )}
        </div>
      )}
      <div className={styles.actions} data-testid='chat-header-actions'>
        {actions}
      </div>
    </div>
  );
};

export default ChatTitleEditor;
