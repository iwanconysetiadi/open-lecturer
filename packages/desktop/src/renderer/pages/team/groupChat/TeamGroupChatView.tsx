/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button, Dropdown, Menu, Spin } from '@arco-design/web-react';
import { Down, Info, Right } from '@icon-park/react';
import UserAvatar from '@renderer/pages/settings/UserSettings/UserAvatar';
import { formatUserName, resolveUserAvatar, useUserProfile } from '@renderer/pages/settings/UserSettings/userProfile';
import { useTranslation } from 'react-i18next';
import type { ITeamMailboxMessage, ITeamRunAck, TTeam } from '@/common/types/team/teamTypes';
import { ACTIVITY_USER_IDENTITY, isBroadcastMessage } from '../activity/activityTypes';
import { formatActivityTime } from '../activity/activityTime';
import { useTeamActivityFeed } from '../activity/useTeamActivityFeed';
import TeamAgentIdentity from '../components/TeamAgentIdentity';
import AgentStatusBadge from '../components/AgentStatusBadge';
import { useTeamTabs } from '../hooks/TeamTabsContext';
import styles from './groupChat.module.css';
import GroupChatBubbleBody from './GroupChatBubbleBody';
import { withFamilyName } from '@renderer/pages/settings/AssistantSettings/assistantFamilyNames';
import { findMentionedMembers, type GroupChatMember } from './groupChatMentions';
import GroupChatComposer, { type GroupChatReplyTarget } from './GroupChatComposer';
import { GROUP_CHAT_REACTIONS, useGroupChatReactions } from './useGroupChatReactions';
import {
  buildGroupChatRows,
  hashString,
  isTeamFailureNotice,
  parseTaskAssignmentTitle,
  stripEchoedSystemNotices,
} from './groupChatRows';

type Props = {
  team: TTeam;
  onTeamRunAck?: (ack: ITeamRunAck) => void;
};

/** Distance from the bottom (px) within which the timeline keeps following new messages. */
const STICK_TO_BOTTOM_THRESHOLD = 120;

/** Sender id of the runtime's own notices (roster changes etc.). */
const TEAM_SYSTEM_SENDER = 'team_system';

const quotePreview = (message: ITeamMailboxMessage): string =>
  (message.content?.trim() ? message.content : (message.summary ?? '')).replace(/\s+/g, ' ').trim();

/**
 * Read-only group-chat timeline of a team: what members say to each other and to
 * the user (assignments, "got it", "done"), one bubble per mailbox message, like a
 * messaging-app group. Tool calls and task cards are intentionally not shown.
 */
const TeamGroupChatView: React.FC<Props> = ({ team, onTeamRunAck }) => {
  const { t, i18n } = useTranslation();
  const userProfile = useUserProfile();
  const userAvatar = resolveUserAvatar(userProfile);
  const { assistants, colorOf, statusMap } = useTeamTabs();
  const { messages, isLoading, isLoadingMore, hasMore, loadMore } = useTeamActivityFeed(
    team.id,
    true,
    'desc',
    'message'
  );
  const rows = useMemo(() => buildGroupChatRows(messages), [messages]);
  const { reactionsOf, toggle: toggleReaction } = useGroupChatReactions(team.id);
  const memberBySlot = useMemo(() => new Map(assistants.map((a) => [a.slot_id, a] as const)), [assistants]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const prevHeightRef = useRef<number | null>(null);
  const lastRowIdRef = useRef<string | undefined>(undefined);
  // Ids present when the timeline first rendered: only later arrivals get the pop-in.
  const initialIdsRef = useRef<Set<string> | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const [replyTarget, setReplyTarget] = useState<GroupChatReplyTarget | null>(null);

  const userDisplayName =
    formatUserName(userProfile) || t('team.activity.userIdentity', { defaultValue: 'User / external' });
  // Members who left the team vanish from the roster; their name survives in the removal notice.
  const departedNames = useMemo(() => {
    const names = new Map<string, string>();
    for (const row of rows) {
      if (row.kind !== 'message' || row.message.from_agent_id !== TEAM_SYSTEM_SENDER) continue;
      const found = /Teammate '(.+?)' was removed.*?slot_id=([\w-]+)/.exec(row.message.content ?? '');
      if (found) names.set(found[2], found[1]);
    }
    return names;
  }, [rows]);
  // Backup for departed members: remember the identity (name, avatar) of every roster member seen in this team.
  const rosterCacheKey = `team-member-identities-${team.id}`;
  const rememberedMembers = useMemo(() => {
    type Identity = { assistant_name: string; assistant_backend: string; icon?: string; conversation_id?: string };
    let cached: Record<string, Identity> = {};
    try {
      cached = JSON.parse(window.localStorage.getItem(rosterCacheKey) ?? '{}') as Record<string, Identity>;
    } catch {
      cached = {};
    }
    const next: Record<string, Identity> = { ...cached };
    for (const a of assistants) {
      next[a.slot_id] = {
        assistant_name: a.assistant_name,
        assistant_backend: a.assistant_backend,
        icon: a.icon,
        conversation_id: a.conversation_id,
      };
    }
    try {
      window.localStorage.setItem(rosterCacheKey, JSON.stringify(next));
    } catch {
      // Storage unavailable: the removal notice is still a source of names.
    }
    return next;
  }, [assistants, rosterCacheKey]);
  const chatMembers = useMemo<GroupChatMember[]>(
    () =>
      assistants.map((a) => ({ slot_id: a.slot_id, assistant_name: a.assistant_name, isLeader: a.role === 'leader' })),
    [assistants]
  );
  const nameOf = (slotId: string): string =>
    slotId === ACTIVITY_USER_IDENTITY
      ? userDisplayName
      : withFamilyName(
          memberBySlot.get(slotId)?.assistant_name ??
            departedNames.get(slotId) ??
            rememberedMembers[slotId]?.assistant_name ??
            slotId,
          'builtin'
        );

  if (!isLoading && initialIdsRef.current === null) {
    initialIdsRef.current = new Set(rows.map((row) => row.id));
  }

  // Members currently working: shown as a "typing…" bubble at the bottom.
  const typingMembers = assistants.filter((a) => statusMap.get(a.slot_id)?.status === 'active');

  // Follow the newest message while the reader is at the bottom; after loading
  // older pages keep the viewport where it was instead of jumping to the top.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const lastRow = rows.at(-1);
    const lastId = lastRow?.id;
    // Sending a message always brings the reader back to the bottom.
    if (lastId !== lastRowIdRef.current && lastRow?.kind === 'message' && lastRow.mine) {
      stickToBottomRef.current = true;
    }
    if (prevHeightRef.current !== null && lastId === lastRowIdRef.current) {
      el.scrollTop += el.scrollHeight - prevHeightRef.current;
    } else if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    if (lastId !== lastRowIdRef.current && !stickToBottomRef.current && lastRowIdRef.current !== undefined) {
      setUnseen((count) => count + 1);
    }
    prevHeightRef.current = null;
    lastRowIdRef.current = lastId;
  }, [rows]);

  useLayoutEffect(() => {
    if (isLoading) return;
    stickToBottomRef.current = true;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [isLoading]);

  // Content can grow without a new row (typing bubble, streamed text, images, pop-in
  // animation): keep following the bottom while the reader has not scrolled away.
  useEffect(() => {
    const el = scrollRef.current;
    const content = el?.firstElementChild;
    if (!el || !content || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (stickToBottomRef.current && prevHeightRef.current === null) el.scrollTop = el.scrollHeight;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [isLoading]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_TO_BOTTOM_THRESHOLD;
    stickToBottomRef.current = near;
    setAtBottom(near);
    if (near) setUnseen(0);
  };

  const jumpToLatest = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setUnseen(0);
  };

  /** Scrolls to the quoted message and flashes it. */
  const jumpToMessage = (id: string) => {
    const target = scrollRef.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(id)}"]`);
    if (!target) return;
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    target.classList.remove(styles.flash);
    // Force a reflow so the animation restarts when the same quote is clicked twice.
    void target.offsetWidth;
    target.classList.add(styles.flash);
    window.setTimeout(() => target.classList.remove(styles.flash), 1600);
  };

  const handleLoadEarlier = () => {
    prevHeightRef.current = scrollRef.current?.scrollHeight ?? null;
    loadMore();
  };

  /** Short, localized text for a runtime notice; unknown notices fall back to their first sentence. */
  const systemNoticeText = (content: string): string => {
    const removed = /^Teammate '(.+?)' was removed from the team/.exec(content);
    if (removed) {
      return t('team.chat.memberRemoved', {
        name: withFamilyName(removed[1], 'builtin'),
        defaultValue: '{{name}} left the chat',
      });
    }
    return content.split(/(?<=[.!?])\s/)[0] ?? content;
  };

  const formatDay = (timestamp: number): string =>
    new Date(timestamp).toLocaleDateString(i18n.language, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  /** "@Reva" in the recipient's colour; "@Everyone" for a broadcast. */
  const renderMention = (message: ITeamMailboxMessage): React.ReactNode => {
    const broadcast = isBroadcastMessage(message);
    const label = broadcast ? t('team.chat.everyone', { defaultValue: 'Everyone' }) : nameOf(message.to_agent_id);
    const color =
      broadcast || message.to_agent_id === ACTIVITY_USER_IDENTITY ? 'var(--primary)' : colorOf(message.to_agent_id);
    return (
      <span className='truncate text-12px font-600' style={{ color }} data-testid='team-group-chat-mention'>
        @{label}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className={`flex h-full items-center justify-center ${styles.wallpaper}`}>
        <Spin />
      </div>
    );
  }

  return (
    <div className={`flex h-full w-full flex-col ${styles.wallpaper}`} data-testid='team-group-chat-view'>
      <div className='relative min-h-0 flex-1'>
        <div ref={scrollRef} onScroll={handleScroll} className='h-full w-full overflow-y-auto'>
          <div className='mx-auto flex min-h-full w-full max-w-760px flex-col justify-end gap-4px px-16px py-20px'>
            {hasMore ? (
              <div className='mb-8px flex justify-center'>
                <Button size='small' shape='round' loading={isLoadingMore} onClick={handleLoadEarlier}>
                  {t('team.chat.loadEarlier', { defaultValue: 'Load earlier messages' })}
                </Button>
              </div>
            ) : null}

            {rows.length === 0 ? (
              <div className='py-60px text-center text-13px text-t-secondary' data-testid='team-group-chat-empty'>
                <div className='mb-8px text-32px'>💬</div>
                {t('team.chat.empty', { defaultValue: 'No conversation yet. Messages between members appear here.' })}
              </div>
            ) : null}

            {rows.map((row) => {
              if (row.kind === 'date') {
                return (
                  <div key={row.id} className='my-12px flex justify-center' data-testid='team-group-chat-date'>
                    <span
                      className={`${styles.datePill} rounded-full px-12px py-4px text-11px font-500 text-t-secondary`}
                    >
                      {formatDay(row.timestamp)}
                    </span>
                  </div>
                );
              }

              const { message, mine, showHeader, replyTo } = row;
              if (message.from_agent_id === TEAM_SYSTEM_SENDER) {
                return (
                  <div
                    key={row.id}
                    data-testid='team-group-chat-notice'
                    className='my-4px flex items-center gap-6px self-center rounded-full bg-fill-2 px-12px py-4px text-12px text-t-secondary'
                  >
                    <Info theme='outline' size='13' className='shrink-0' aria-hidden='true' />
                    <span className='min-w-0 truncate'>{systemNoticeText(message.content ?? '')}</span>
                  </div>
                );
              }
              const member = memberBySlot.get(message.from_agent_id) ?? rememberedMembers[message.from_agent_id];
              const color = mine ? 'var(--primary)' : colorOf(message.from_agent_id);
              const time = formatActivityTime(message.created_at);
              const rawBody = message.content?.trim() ? message.content : (message.summary ?? '');
              // The user's own @mentions show as labels above the bubble instead of inside the text.
              const mentionInfo = mine
                ? findMentionedMembers(rawBody, chatMembers)
                : { recipients: [], content: rawBody };
              const mentioned = mentionInfo.recipients;
              // A task assignment is long instructions for the assignee; the chat shows a short "on it!".
              const isAssignment = parseTaskAssignmentTitle(rawBody) !== null;
              const ackKey = `team.chat.taskAck${(hashString(message.id) % 3) + 1}`;
              const body = isAssignment
                ? t(ackKey, { defaultValue: 'On it!' })
                : isTeamFailureNotice(rawBody)
                  ? t('team.chat.agentError', { defaultValue: 'I ran into a problem!' })
                  : stripEchoedSystemNotices(mentioned.length > 0 ? mentionInfo.content : rawBody);
              const isNew = initialIdsRef.current !== null && !initialIdsRef.current.has(row.id);
              const memberStatus = statusMap.get(message.from_agent_id)?.status;

              return (
                <div
                  key={row.id}
                  data-testid='team-group-chat-message'
                  data-message-id={message.id}
                  data-mine={mine || undefined}
                  className={`flex items-end gap-10px ${mine ? 'flex-row-reverse' : ''} ${showHeader ? 'mt-10px' : ''} ${
                    isNew ? `${styles.arrive} ${mine ? styles.arriveMine : ''}` : ''
                  }`}
                >
                  <div className='flex w-40px shrink-0 justify-center self-start'>
                    {mine && showHeader ? (
                      <UserAvatar
                        gender={userAvatar.gender}
                        index={userAvatar.avatar}
                        size={40}
                        photo={userProfile.photo}
                        testId='team-group-chat-user-avatar'
                        className='rounded-full shadow-sm ring-2 ring-white'
                      />
                    ) : null}
                    {!mine && showHeader ? (
                      member ? (
                        <TeamAgentIdentity
                          assistant_name={member.assistant_name}
                          assistant_backend={member.assistant_backend}
                          icon={member.icon}
                          conversation_id={member.conversation_id}
                          className='!gap-0'
                          logoClassName='w-40px h-40px rounded-full object-cover ring-2 ring-white'
                          avatarClassName='w-40px h-40px rounded-full flex items-center justify-center text-20px bg-fill-2 shrink-0'
                          nameClassName='hidden'
                          avatarOverlay={memberStatus ? <AgentStatusBadge status={memberStatus} /> : null}
                        />
                      ) : (
                        <span
                          className='inline-flex h-40px w-40px items-center justify-center rounded-full text-15px font-600 text-white'
                          style={{ backgroundColor: color }}
                        >
                          {nameOf(message.from_agent_id).charAt(0).toUpperCase()}
                        </span>
                      )
                    ) : null}
                  </div>

                  <Dropdown
                    trigger='contextMenu'
                    position='bl'
                    droplist={
                      <Menu data-testid='team-group-chat-context-menu'>
                        <Menu.Item
                          key='reply'
                          data-testid='team-group-chat-reply'
                          onClick={() =>
                            setReplyTarget({
                              id: message.id,
                              slot_id: message.from_agent_id,
                              name: mine ? userDisplayName : nameOf(message.from_agent_id),
                              text: quotePreview(message),
                              color,
                              mine,
                            })
                          }
                        >
                          {t('team.chat.reply', { defaultValue: 'Reply' })}
                        </Menu.Item>
                        <Menu.Item key='copy' onClick={() => void navigator.clipboard?.writeText(body)}>
                          {t('team.chat.copy', { defaultValue: 'Copy' })}
                        </Menu.Item>
                      </Menu>
                    }
                  >
                    <div
                      className={`${styles.bubble} ${
                        showHeader ? (mine ? styles.tailRight : styles.tailLeft) : ''
                      } flex min-w-0 max-w-[78%] flex-col rounded-16px px-12px py-8px ${
                        showHeader ? (mine ? 'rounded-tr-4px' : 'rounded-tl-4px') : ''
                      }`}
                      style={{
                        background: mine
                          ? 'color-mix(in srgb, var(--primary) 16%, var(--bg-base))'
                          : `color-mix(in srgb, ${color} 10%, var(--bg-base))`,
                      }}
                    >
                      {showHeader && !mine ? (
                        <div className='mb-2px flex min-w-0 items-baseline gap-6px'>
                          <span className='truncate text-12px font-600' style={{ color }}>
                            {nameOf(message.from_agent_id)}
                          </span>
                          {message.to_agent_id !== ACTIVITY_USER_IDENTITY ? (
                            <>
                              <Right
                                theme='outline'
                                size='11'
                                className='shrink-0 text-t-secondary'
                                aria-hidden='true'
                              />
                              {renderMention(message)}
                            </>
                          ) : null}
                        </div>
                      ) : null}
                      {showHeader && mine && mentioned.length > 0 ? (
                        <div className='mb-2px flex min-w-0 flex-wrap gap-x-6px'>
                          {mentioned.map((member) => (
                            <span
                              key={member.slot_id}
                              className='truncate text-12px font-600'
                              style={{ color: colorOf(member.slot_id) }}
                              data-testid='team-group-chat-mention'
                            >
                              @{withFamilyName(member.assistant_name, 'builtin')}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {replyTo ? (
                        <div
                          role='button'
                          tabIndex={0}
                          className={styles.quote}
                          style={{ '--quote-color': colorOf(replyTo.from_agent_id) } as React.CSSProperties}
                          data-testid='team-group-chat-quote'
                          onClick={() => jumpToMessage(replyTo.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              jumpToMessage(replyTo.id);
                            }
                          }}
                        >
                          <span className={styles.quoteName}>{nameOf(replyTo.from_agent_id)}</span>
                          <span className={styles.quoteText}>{quotePreview(replyTo)}</span>
                        </div>
                      ) : null}
                      <GroupChatBubbleBody body={body} files={message.files ?? []} typewriter={isAssignment && isNew} />
                      {reactionsOf(message.id).length > 0 ? (
                        <div className='mt-6px flex flex-wrap gap-4px'>
                          {reactionsOf(message.id).map((emoji) => (
                            <Button
                              key={emoji}
                              size='mini'
                              className={styles.reactionChip}
                              data-testid='team-group-chat-reaction'
                              onClick={() => toggleReaction(message.id, emoji)}
                            >
                              {emoji}
                            </Button>
                          ))}
                        </div>
                      ) : null}
                      <div className={styles.reactPicker} data-testid='team-group-chat-react-picker'>
                        {GROUP_CHAT_REACTIONS.map((emoji) => (
                          <Button
                            key={emoji}
                            size='mini'
                            type='text'
                            className={styles.reactOption}
                            aria-label={`${t('team.chat.react', { defaultValue: 'React' })} ${emoji}`}
                            onClick={() => toggleReaction(message.id, emoji)}
                          >
                            {emoji}
                          </Button>
                        ))}
                      </div>
                      <span className='mt-2px flex items-center gap-4px self-end text-10px text-t-secondary'>
                        <span title={time.full}>{time.label}</span>
                        <span
                          aria-label={message.read ? 'read' : 'delivered'}
                          className='tracking--3px'
                          style={{ color: message.read ? '#34a0f4' : 'var(--text-secondary)' }}
                        >
                          {message.read ? '✓✓' : '✓'}
                        </span>
                      </span>
                    </div>
                  </Dropdown>
                </div>
              );
            })}

            {typingMembers.length > 0 ? (
              <div className='mt-10px flex items-center gap-10px' data-testid='team-group-chat-typing'>
                <span className='w-40px shrink-0' />
                <div
                  className={`${styles.bubble} flex items-center gap-8px rounded-16px rounded-tl-4px bg-fill-2 px-12px py-8px`}
                >
                  <span className='flex items-center gap-4px'>
                    <span className={styles.typingDot} />
                    <span className={styles.typingDot} />
                    <span className={styles.typingDot} />
                  </span>
                  <span className='text-11px text-t-secondary'>
                    {t('team.chat.typing', {
                      names: typingMembers.map((m) => withFamilyName(m.assistant_name, 'builtin')).join(', '),
                      defaultValue: '{{names}} is typing…',
                    })}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {!atBottom ? (
          <Button
            className={styles.jumpButton}
            shape='circle'
            type='primary'
            aria-label={t('team.chat.jumpLatest', { defaultValue: 'Jump to latest' })}
            data-testid='team-group-chat-jump'
            icon={<Down theme='outline' size='16' />}
            onClick={jumpToLatest}
          >
            {unseen > 0 ? <span className='ms-4px text-11px'>{unseen}</span> : null}
          </Button>
        ) : null}
      </div>
      <GroupChatComposer
        team_id={team.id}
        onTeamRunAck={onTeamRunAck}
        replyTarget={replyTarget}
        onClearReply={() => setReplyTarget(null)}
      />
    </div>
  );
};

export default TeamGroupChatView;
