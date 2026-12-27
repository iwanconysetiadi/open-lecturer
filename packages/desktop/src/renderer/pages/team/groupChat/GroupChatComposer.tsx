/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Mentions, Message } from '@arco-design/web-react';
import { ArrowUp, Close } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import type { ITeamRunAck } from '@/common/types/team/teamTypes';
import { useTeamTabs } from '../hooks/TeamTabsContext';
import { resolveGroupChatSend, type GroupChatMember } from './groupChatMentions';
import styles from './groupChat.module.css';

/** The message the next send answers (picked from a bubble's context menu). */
export type GroupChatReplyTarget = {
  id: string;
  slot_id: string;
  name: string;
  text: string;
  color: string;
  mine: boolean;
};

type Props = {
  team_id: string;
  onTeamRunAck?: (ack: ITeamRunAck) => void;
  replyTarget?: GroupChatReplyTarget | null;
  onClearReply?: () => void;
};

/**
 * Message box of the group-chat view. Plain text goes to the leader; `@Name`
 * (picked from the popup that opens on "@") addresses that member directly.
 */
const GroupChatComposer: React.FC<Props> = ({ team_id, onTeamRunAck, replyTarget, onClearReply }) => {
  const { t } = useTranslation();
  const { assistants } = useTeamTabs();
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (replyTarget) wrapperRef.current?.querySelector('textarea')?.focus();
  }, [replyTarget]);

  const members = useMemo<GroupChatMember[]>(
    () =>
      assistants.map((assistant) => ({
        slot_id: assistant.slot_id,
        assistant_name: assistant.assistant_name,
        isLeader: assistant.role === 'leader',
      })),
    [assistants]
  );
  const mentionOptions = useMemo(
    () => members.map((member) => ({ value: member.assistant_name, label: member.assistant_name })),
    [members]
  );

  // The @ suggestion list is open while the text ends in "@partial" and some member still matches it.
  const trailingMention = /(?:^|\s)@(\S*)$/.exec(value);
  const isMentionMenuOpen =
    trailingMention !== null &&
    mentionOptions.some((option) => option.value.toLowerCase().includes(trailingMention[1].toLowerCase()));

  const resolved = resolveGroupChatSend(value, members);
  // A reply with no @mention goes to the member being answered, not to the leader.
  const replyMember =
    replyTarget && !replyTarget.mine ? members.find((m) => m.slot_id === replyTarget.slot_id) : undefined;
  const mentionsAnyone = /(?:^|\s)@\S/.test(value);
  // No @mention and no reply means the whole team: the leader first, then every other member.
  const everyone = members.toSorted((a, b) => Number(b.isLeader) - Number(a.isLeader));
  const recipients = mentionsAnyone ? resolved.recipients : replyMember ? [replyMember] : everyone;
  const content = resolved.content;
  const canSend = !sending && content.length > 0 && recipients.length > 0;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    // The wire format has no reply field, so the answered message travels as a quote.
    // The @mentions stay in the text so the chat (and the agents) can see who was addressed.
    const text = value.trim();
    const outgoing = replyTarget ? `> ${replyTarget.name}: ${replyTarget.text.slice(0, 200)}\n\n${text}` : text;
    try {
      for (const recipient of recipients) {
        const ack = recipient.isLeader
          ? await ipcBridge.team.sendMessage.invoke({ team_id, input: outgoing, files: [] })
          : await ipcBridge.team.sendMessageToAgent.invoke({
              team_id,
              slot_id: recipient.slot_id,
              input: outgoing,
              files: [],
            });
        onTeamRunAck?.(ack);
      }
      setValue('');
      onClearReply?.();
    } catch (error) {
      console.error('Failed to send group chat message:', error);
      Message.error(t('team.chat.sendFailed', { defaultValue: 'Could not send the message.' }));
    } finally {
      setSending(false);
    }
  };

  return (
    <div ref={wrapperRef} className='shrink-0 px-16px pb-16px pt-4px'>
      {replyTarget ? (
        <div
          className={`${styles.replyBar} mx-auto mb-6px flex w-full max-w-760px items-center gap-8px`}
          style={{ '--quote-color': replyTarget.color } as React.CSSProperties}
          data-testid='team-group-chat-reply-bar'
        >
          <div className='min-w-0 flex-1'>
            <div className={styles.quoteName}>
              {t('team.chat.replyingTo', { name: replyTarget.name, defaultValue: 'Replying to {{name}}' })}
            </div>
            <div className={styles.quoteText}>{replyTarget.text}</div>
          </div>
          <Button
            type='text'
            shape='circle'
            size='mini'
            aria-label={t('team.chat.cancelReply', { defaultValue: 'Cancel reply' })}
            data-testid='team-group-chat-reply-cancel'
            icon={<Close theme='outline' size='14' />}
            onClick={onClearReply}
          />
        </div>
      ) : null}
      <div className={`${styles.composer} mx-auto flex w-full max-w-760px items-end gap-8px`}>
        <Mentions
          className={styles.composerInput}
          value={value}
          options={mentionOptions}
          position='tl'
          autoSize={{ minRows: 1, maxRows: 6 }}
          placeholder={t('team.chat.placeholder', { defaultValue: 'Message the team… type @ to mention a member' })}
          data-testid='team-group-chat-input'
          onChange={setValue}
          onPressEnter={(event) => {
            // Enter confirms an open @ suggestion; otherwise it sends. Arco's Mentions always calls
            // preventDefault on Enter, so `defaultPrevented` cannot tell the two cases apart.
            if (event.shiftKey || event.nativeEvent.isComposing || isMentionMenuOpen) return;
            event.preventDefault();
            void send();
          }}
        />
        <Button
          shape='circle'
          type='primary'
          loading={sending}
          disabled={!canSend}
          className={styles.composerSend}
          aria-label={t('common.send', { defaultValue: 'Send' })}
          data-testid='team-group-chat-send'
          icon={<ArrowUp theme='outline' size='16' strokeWidth={4} />}
          onClick={() => void send()}
        />
      </div>
    </div>
  );
};

export default GroupChatComposer;
