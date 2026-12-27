import { describe, expect, it } from 'vitest';
import type { ITeamMailboxMessage } from '@/common/types/team/teamTypes';
import {
  buildGroupChatRows,
  stripEchoedSystemNotices,
  isTeamFailureNotice,
  parseTaskAssignmentTitle,
} from '@/renderer/pages/team/groupChat/groupChatRows';

const MIN = 60 * 1000;
const base = new Date(2026, 5, 10, 9, 0, 0).getTime();

const msg = (overrides: Partial<ITeamMailboxMessage> & Pick<ITeamMailboxMessage, 'id'>): ITeamMailboxMessage => ({
  team_id: 't1',
  from_agent_id: 'lead',
  to_agent_id: 'risa',
  msg_type: 'message',
  content: 'hello',
  files: [],
  read: true,
  created_at: base,
  ...overrides,
});

describe('buildGroupChatRows', () => {
  it('orders oldest first and opens with a date separator', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'b', created_at: base + MIN, from_agent_id: 'risa', to_agent_id: 'lead', content: 'got it' }),
      msg({ id: 'a', created_at: base, content: 'please draft chapter 2' }),
    ]);
    expect(rows.map((row) => row.kind)).toEqual(['date', 'message', 'message']);
    expect(rows.filter((row) => row.kind === 'message').map((row) => row.id)).toEqual(['a', 'b']);
  });

  it('drops idle and shutdown system notifications', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'a' }),
      msg({ id: 'idle', msg_type: 'idle_notification', created_at: base + MIN }),
      msg({ id: 'bye', msg_type: 'shutdown_request', created_at: base + 2 * MIN }),
    ]);
    expect(rows.filter((row) => row.kind === 'message')).toHaveLength(1);
  });

  it('collapses a run from one sender to one target under a single header', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'a' }),
      msg({ id: 'b', created_at: base + MIN }),
      msg({ id: 'c', created_at: base + 2 * MIN, to_agent_id: 'theo' }),
      msg({ id: 'd', created_at: base + 20 * MIN }),
    ]);
    const headers = rows.filter((row) => row.kind === 'message').map((row) => row.kind === 'message' && row.showHeader);
    expect(headers).toEqual([true, false, true, true]);
  });

  it('marks user messages as mine and starts a new day with a new separator', () => {
    const nextDay = base + 24 * 60 * MIN;
    const rows = buildGroupChatRows([
      msg({ id: 'a', from_agent_id: 'user', to_agent_id: 'lead' }),
      msg({ id: 'b', created_at: nextDay }),
    ]);
    expect(rows.map((row) => row.kind)).toEqual(['date', 'message', 'date', 'message']);
    const first = rows[1];
    expect(first.kind === 'message' && first.mine).toBe(true);
    const second = rows[3];
    expect(second.kind === 'message' && second.showHeader).toBe(true);
  });
});

describe('reply targets', () => {
  const replyOf = (rows: ReturnType<typeof buildGroupChatRows>, id: string) => {
    const row = rows.find((candidate) => candidate.kind === 'message' && candidate.id === id);
    return row?.kind === 'message' ? row.replyTo?.id : undefined;
  };

  it('quotes the latest message the addressee sent back', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'ask', from_agent_id: 'reva', to_agent_id: 'tera', created_at: base }),
      msg({ id: 'answer', from_agent_id: 'tera', to_agent_id: 'reva', created_at: base + MIN }),
      msg({ id: 'thanks', from_agent_id: 'reva', to_agent_id: 'tera', created_at: base + 2 * MIN }),
    ]);
    expect(replyOf(rows, 'ask')).toBeUndefined();
    expect(replyOf(rows, 'answer')).toBe('ask');
    expect(replyOf(rows, 'thanks')).toBe('answer');
  });

  it('answers a team broadcast and ignores messages between other members', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'announce', from_agent_id: 'lead', to_agent_id: '*', created_at: base }),
      msg({ id: 'aside', from_agent_id: 'theo', to_agent_id: 'risa', created_at: base + MIN }),
      msg({ id: 'ack', from_agent_id: 'risa', to_agent_id: 'lead', created_at: base + 2 * MIN }),
    ]);
    expect(replyOf(rows, 'ack')).toBe('announce');
  });

  it('does not quote anything for a broadcast', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'first', from_agent_id: 'risa', to_agent_id: 'lead', created_at: base }),
      msg({ id: 'all', from_agent_id: 'lead', to_agent_id: '*', created_at: base + MIN }),
    ]);
    expect(replyOf(rows, 'all')).toBeUndefined();
  });

  it("never auto-quotes the user's own messages", () => {
    const rows = buildGroupChatRows([
      msg({ id: 'answer', from_agent_id: 'risa', to_agent_id: 'user', created_at: base }),
      msg({ id: 'mine', from_agent_id: 'user', to_agent_id: 'risa', created_at: base + MIN }),
    ]);
    expect(replyOf(rows, 'mine')).toBeUndefined();
  });
});

describe('stripEchoedSystemNotices', () => {
  it('drops a pasted roster notice and keeps the rest of the reply', () => {
    const body = [
      'Permintaan shutdown sudah dikirim.',
      "Teammate 'Risa' was removed from the team (slot_id=abc). Call team_members to get the latest roster.",
      'Tim sudah dibubarkan.',
    ].join('\n\n');
    expect(stripEchoedSystemNotices(body)).toBe('Permintaan shutdown sudah dikirim.\n\nTim sudah dibubarkan.');
  });

  it('leaves ordinary text untouched', () => {
    expect(stripEchoedSystemNotices('Halo\n\nApa kabar?')).toBe('Halo\n\nApa kabar?');
  });
});

describe('team-wide sends', () => {
  it('shows one user message delivered to every member once, addressed to everyone', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'a', from_agent_id: 'user', to_agent_id: 'lead', content: 'rapat', created_at: base }),
      msg({ id: 'b', from_agent_id: 'user', to_agent_id: 'risa', content: 'rapat', created_at: base + 500 }),
    ]);
    const messages = rows.filter((row) => row.kind === 'message');
    expect(messages).toHaveLength(1);
    expect(messages[0].kind === 'message' && messages[0].message.to_agent_id).toBe('*');
  });

  it('keeps a message to a single member as it is', () => {
    const rows = buildGroupChatRows([
      msg({ id: 'a', from_agent_id: 'user', to_agent_id: 'risa', content: 'rapat', created_at: base }),
    ]);
    const only = rows.find((row) => row.kind === 'message');
    expect(only?.kind === 'message' && only.message.to_agent_id).toBe('risa');
  });
});

describe('isTeamFailureNotice', () => {
  it('recognises the runtime failure notices', () => {
    expect(isTeamFailureNotice('Teammate abc could not process 1 queued message(s) after 3 delivery attempts.')).toBe(
      true
    );
    expect(isTeamFailureNotice('Teammate abc failed to start its runtime. Error: boom')).toBe(true);
  });

  it('ignores ordinary messages', () => {
    expect(isTeamFailureNotice('Teammate yang baik hati')).toBe(false);
  });
});

describe('parseTaskAssignmentTitle', () => {
  it('reads the title from an assignment notice', () => {
    expect(parseTaskAssignmentTitle('📋 Task assigned to you (#01a2): Pantun kuantum Lita\n\nBuat SATU pantun')).toBe(
      'Pantun kuantum Lita'
    );
  });

  it('returns null for other text', () => {
    expect(parseTaskAssignmentTitle('Tugas untukmu')).toBeNull();
  });
});
