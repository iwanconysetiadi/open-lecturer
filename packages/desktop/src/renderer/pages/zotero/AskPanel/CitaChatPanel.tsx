import { Alert, Avatar, Button, Message, Spin } from '@arco-design/web-react';
import { BookOpen } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import ChatConversation from '@renderer/pages/conversation/components/ChatConversation';
import LecturerModelSelector from '@renderer/pages/conversation/platforms/lecturer/LecturerModelSelector';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import type { useCitaConversation } from './useCitaConversation';
import styles from './AskPanel.module.css';

type CitaChatPanelProps = React.PropsWithChildren<{
  chat: ReturnType<typeof useCitaConversation>;
  prompt: string;
  name: string;
  disabled?: boolean;
}>;

/** Embed the existing persisted Cita chat without navigating away from References. */
const CitaChatPanel: React.FC<CitaChatPanelProps> = ({ chat, prompt, name, disabled, children }) => {
  const { t } = useTranslation();
  const avatar = resolveAssistantAvatar(
    chat.assistant?.profile.avatar || chat.conversation?.assistant?.avatar || '/api/assistants/zotero-references/avatar'
  );
  const nameLabel = chat.assistant?.profile.name || chat.conversation?.assistant?.name || t('zotero.citaName');
  const start = async (): Promise<void> => {
    try {
      await chat.create(prompt, name.slice(0, 100));
    } catch (error) {
      console.error('Could not start References Cita chat:', error);
      Message.error(t('conversation.createFailed'));
    }
  };
  return (
    <div className={styles.chatPanel}>
      <div className={styles.chatHeader}>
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
            <span className={styles.assistantRole}>{t('zotero.citaRole')}</span>
          </div>
        </div>
        {chat.conversationId && (
          <Button size='mini' disabled={chat.creating || chat.restoring} onClick={chat.reset}>
            {t('conversation.welcome.newConversation')}
          </Button>
        )}
      </div>
      {chat.error && <Alert type='error' content={t('zotero.askChatUnavailable')} />}
      {chat.restoring ? (
        <Spin loading className='w-full py-20px' />
      ) : chat.conversation ? (
        <div className={styles.chatBody}>
          <ChatConversation conversation={chat.conversation} embedded />
        </div>
      ) : (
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
              {t('zotero.askSendToCita')}
            </Button>
            <span className='text-t-tertiary'>
              {t('zotero.askTokenEstimate', { count: Math.ceil(prompt.length / 4) })}
            </span>
            <span className='text-t-tertiary'>{t('zotero.askChatDisclosure')}</span>
          </div>
        )
      )}
    </div>
  );
};

export default CitaChatPanel;
