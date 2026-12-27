/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ITeamMailboxMessage } from '@/common/types/team/teamTypes';
import {
  ACTIVITY_BROADCAST_TARGET,
  ACTIVITY_USER_IDENTITY,
  isBroadcastMessage,
  isSystemMessageType,
} from '../activity/activityTypes';

/** Consecutive messages from the same sender to the same target within this window share one header. */
export const GROUP_CHAT_HEADER_WINDOW_MS = 5 * 60 * 1000;

export type GroupChatRow =
  | { kind: 'date'; id: string; timestamp: number }
  | {
      kind: 'message';
      id: string;
      message: ITeamMailboxMessage;
      /** Sent by the user / an external identity: rendered on the right. */
      mine: boolean;
      /** First bubble of a run: shows the sender name, avatar and target. */
      showHeader: boolean;
      /** The message this one answers (quoted above the bubble), when one can be inferred. */
      replyTo?: ITeamMailboxMessage;
    };

const dayKey = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/**
 * Infers which earlier message `message` answers: the latest message the
 * addressee sent back to the sender (or to the whole team). Broadcasts answer
 * nothing, and nothing is quoted when there is no earlier message to answer.
 */
export const findReplyTarget = (
  message: ITeamMailboxMessage,
  earlier: ReadonlyArray<ITeamMailboxMessage>
): ITeamMailboxMessage | undefined => {
  if (isBroadcastMessage(message)) return undefined;
  for (let index = earlier.length - 1; index >= 0; index--) {
    const candidate = earlier[index];
    if (candidate.from_agent_id !== message.to_agent_id) continue;
    if (candidate.to_agent_id === message.from_agent_id || isBroadcastMessage(candidate)) return candidate;
  }
  return undefined;
};

/** Copies of one user message delivered to several members arrive within this window. */
const TEAM_WIDE_SEND_WINDOW_MS = 10_000;

const collapseTeamWideSends = (sorted: ReadonlyArray<ITeamMailboxMessage>): ITeamMailboxMessage[] => {
  const result: ITeamMailboxMessage[] = [];
  const consumed = new Set<string>();
  for (const [index, message] of sorted.entries()) {
    if (consumed.has(message.id)) continue;
    if (message.from_agent_id !== ACTIVITY_USER_IDENTITY || isBroadcastMessage(message)) {
      result.push(message);
      continue;
    }
    const targets = new Set([message.to_agent_id]);
    const copies: ITeamMailboxMessage[] = [];
    for (const later of sorted.slice(index + 1)) {
      if (later.created_at - message.created_at > TEAM_WIDE_SEND_WINDOW_MS) break;
      if (
        later.from_agent_id === message.from_agent_id &&
        later.content === message.content &&
        !targets.has(later.to_agent_id) &&
        !isBroadcastMessage(later)
      ) {
        targets.add(later.to_agent_id);
        copies.push(later);
      }
    }
    if (copies.length === 0) {
      result.push(message);
      continue;
    }
    for (const copy of copies) consumed.add(copy.id);
    result.push({ ...message, to_agent_id: ACTIVITY_BROADCAST_TARGET });
  }
  return result;
};

/**
 * Turns the mailbox feed into chat rows, oldest first: system noise (idle /
 * shutdown notifications) is dropped, a date separator opens every new day, and
 * runs of messages from one sender to one target collapse under a single header.
 */
export const buildGroupChatRows = (messages: ReadonlyArray<ITeamMailboxMessage>): GroupChatRow[] => {
  const deliveries = messages
    .filter((message) => !isSystemMessageType(message.msg_type))
    .toSorted((a, b) => (a.created_at !== b.created_at ? a.created_at - b.created_at : a.id < b.id ? -1 : 1));

  // One message sent to the whole team is delivered as one mailbox message per member;
  // show it once, addressed to everyone.
  const sorted = collapseTeamWideSends(deliveries);

  const rows: GroupChatRow[] = [];
  let previous: ITeamMailboxMessage | undefined;
  for (const [index, message] of sorted.entries()) {
    const newDay = !previous || dayKey(previous.created_at) !== dayKey(message.created_at);
    if (newDay) rows.push({ kind: 'date', id: `date-${dayKey(message.created_at)}`, timestamp: message.created_at });
    const continuesRun =
      !newDay &&
      previous !== undefined &&
      previous.from_agent_id === message.from_agent_id &&
      previous.to_agent_id === message.to_agent_id &&
      message.created_at - previous.created_at <= GROUP_CHAT_HEADER_WINDOW_MS;
    const mine = message.from_agent_id === ACTIVITY_USER_IDENTITY;
    rows.push({
      kind: 'message',
      id: message.id,
      message,
      mine,
      showHeader: !continuesRun,
      // The user's own messages are never auto-quoted; they quote only via an explicit Reply.
      replyTo: mine ? undefined : findReplyTarget(message, sorted.slice(0, index)),
    });
    previous = message;
  }
  return rows;
};

/**
 * Agents sometimes paste the runtime's roster notice ("Teammate 'X' was removed from the
 * team (slot_id=…). Call team_members …") into their reply. The notice already shows as its
 * own chat line, so the pasted paragraph is dropped from the bubble.
 */
export const stripEchoedSystemNotices = (body: string): string => {
  const kept = body
    .split(/\n{2,}/)
    .filter((paragraph) => !/^\s*Teammate '.+?' was removed from the team\b/.test(paragraph));
  return kept.join('\n\n').trim();
};

/** Runtime failure notices the team writes on a member's behalf (retry limit hit, runtime failed to start). */
export const isTeamFailureNotice = (body: string): boolean =>
  /^\s*Teammate \S+ (could not process|failed to start)\b/.test(body);

/** Title of a task-assignment notice ("📋 Task assigned to you (#id): Title" + details), or null. */
export const parseTaskAssignmentTitle = (body: string): string | null => {
  const found = /^\s*(?:📋\s*)?Task assigned to you \(#[^)]*\):\s*(.+)/.exec(body);
  return found ? found[1].trim() : null;
};

/** Small stable non-negative hash, to pick one of several phrases per message. */
export const hashString = (value: string): number => {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return hash;
};
