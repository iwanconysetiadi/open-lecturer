import { Alert, Avatar, Button, Message, Spin } from '@arco-design/web-react';
import { BookOpen, Left } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import ChatConversation from '@renderer/pages/conversation/components/ChatConversation';
import LecturerModelSelector from '@renderer/pages/conversation/platforms/lecturer/LecturerModelSelector';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import type { useReferencesConversation } from './useReferencesConversation';
import styles from './AskPanel.module.css';

type ReferencesChatPanelProps = React.PropsWithChildren<{
  chat: ReturnType<typeof useReferencesConversation>;
  prompt: string;
  name: string;
  disabled?: boolean;
  assistantId?: string;
  fallbackName?: string;
  fallbackRole?: string;
  startLabel?: string;
  showSetup?: boolean;
  onBack?: () => void;
  backLabel?: string;
  emptyMessage?: string;
  errorMessage?: string;
  onSynthesize?: () => void;
  synthesizeLabel?: string;
  synthesizeLoading?: boolean;
  synthesizeDisabled?: boolean;
}>;

/** Embed a persisted References assistant chat without navigating away from the page. */
const ReferencesChatPanel: React.FC<ReferencesChatPanelProps> = ({
  chat,
  prompt,
  name,
  disabled,
  assistantId = chat.assistantId,
  fallbackName = '',
  fallbackRole = '',
  startLabel,
  showSetup = true,
  onBack,
  backLabel,
  emptyMessage,
  errorMessage,
  onSynthesize,
  synthesizeLabel,
  synthesizeLoading,
  synthesizeDisabled,
  children,
}) => {
  const { t } = useTranslation();
  const avatar = resolveAssistantAvatar(
    chat.assistant?.profile.avatar || chat.conversation?.assistant?.avatar || `/api/assistants/${assistantId}/avatar`
  );
  const nameLabel = chat.assistant?.profile.name || chat.conversation?.assistant?.name || fallbackName;
  const roleLabel = fallbackRole;
  const start = async (): Promise<void> => {
    try {
      await chat.create(prompt, name.slice(0, 100));
    } catch (error) {
      console.error('Could not start References assistant chat:', error);
      Message.error(t('conversation.createFailed'));
    }
  };
  return (
    <div className={styles.chatPanel}>
      <div className={styles.chatHeader}>
        <div className='flex min-w-0 items-center gap-6px'>
          {onBack && (
            <Button size='mini' type='text' icon={<Left size={14} />} onClick={onBack}>
              {backLabel}
            </Button>
          )}
          <div className={styles.assistantIdentity}>
            <Avatar size={36} className={styles.assistantAvatar}>
              {avatar.kind === 'image' ? (
                <img src={avatar.value} alt={nameLabel} />
              ) : avatar.kind === 'emoji' ? (
                avatar.value
              ) : (
                <BookOpen size={20} />
              )}
            </Avatar>
            <div className={styles.assistantDescription}>
              <span className={styles.assistantName}>{nameLabel}</span>
              {roleLabel && <span className={styles.assistantRole}>{roleLabel}</span>}
            </div>
          </div>
        </div>
        {showSetup && chat.conversationId && (
          <div className='flex items-center gap-6px'>
            {onSynthesize && (
              <Button
                size='mini'
                type='primary'
                loading={synthesizeLoading}
                disabled={synthesizeDisabled}
                onClick={onSynthesize}
              >
                {synthesizeLabel}
              </Button>
            )}
            <Button size='mini' disabled={chat.creating || chat.restoring} onClick={chat.reset}>
              {t('conversation.welcome.newConversation')}
            </Button>
          </div>
        )}
      </div>
      {chat.error && <Alert type='error' content={errorMessage || t('zotero.askChatUnavailable')} />}
      {chat.restoring ? (
        <Spin loading className='w-full py-20px' />
      ) : chat.conversation ? (
        <div className={styles.chatBody}>
          <ChatConversation conversation={chat.conversation} embedded />
        </div>
      ) : showSetup ? (
        !chat.conversationId && (
          <div className={styles.setup}>
            {children}
            {chat.assistant && !chat.assistant.state.enabled && (
              <Button
                size='small'
                onClick={() => void chat.enable().catch(() => Message.error(t('zotero.askChatUnavailable')))}
              >
                {t('zotero.askEnableCita')}
              </Button>
            )}
            {chat.backend === 'open-lecturer' && <LecturerModelSelector selection={chat.modelSelection} />}
            <Button
              size='small'
              type='primary'
              long
              loading={chat.creating}
              disabled={
                disabled ||
                !prompt.trim() ||
                chat.loadingAssistant ||
                !chat.assistant?.state.enabled ||
                Boolean(chat.error) ||
                (chat.backend === 'open-lecturer' && !chat.modelSelection.current_model)
              }
              onClick={() => void start()}
            >
              {startLabel || t('zotero.askSendToCita')}
            </Button>
            <span className='text-t-tertiary'>
              {t('zotero.askTokenEstimate', { count: Math.ceil(prompt.length / 4) })}
            </span>
            <span className='text-t-tertiary'>{t('zotero.askChatDisclosure')}</span>
          </div>
        )
      ) : chat.conversationId ? (
        <Spin loading className='w-full py-20px' />
      ) : (
        <Alert type='info' content={emptyMessage || t('zotero.askChatUnavailable')} />
      )}
    </div>
  );
};

export default ReferencesChatPanel;
