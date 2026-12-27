import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ITeamMailboxMessage, TTeam } from '@/common/types/team/teamTypes';

const feedState = vi.hoisted(() => ({
  value: {
    messages: [] as ITeamMailboxMessage[],
    tasks: [],
    isLoading: false,
    isLoadingMore: false,
    hasMore: false,
    loadMore: vi.fn(),
    error: null,
  },
}));
const statusState = vi.hoisted(() => ({ value: new Map<string, { slot_id: string; status: string }>() }));

vi.mock('@/renderer/pages/team/activity/useTeamActivityFeed', () => ({
  useTeamActivityFeed: () => feedState.value,
}));
vi.mock('@/renderer/pages/team/hooks/TeamTabsContext', () => ({
  useTeamTabs: () => ({
    assistants: [
      { slot_id: 'lead', assistant_name: 'Nora', assistant_backend: 'x', conversation_id: 'c1' },
      { slot_id: 'risa', assistant_name: 'Risa', assistant_backend: 'x', conversation_id: 'c2' },
    ],
    colorOf: () => '#3b6fe0',
    statusMap: statusState.value,
  }),
}));
vi.mock('@/renderer/pages/team/components/TeamAgentIdentity', () => ({
  default: ({ assistant_name }: { assistant_name: string }) => <span data-testid='avatar'>{assistant_name}</span>,
}));
vi.mock('@/renderer/pages/team/groupChat/GroupChatComposer', () => ({
  default: () => <div data-testid='composer' />,
}));
vi.mock('@/renderer/components/Markdown', () => ({
  default: ({ children }: { children: string }) => <div data-testid='markdown'>{children}</div>,
}));
vi.mock('@/renderer/pages/team/activity/useIsClamped', () => ({
  clampStyle: () => ({}),
  useIsClamped: () => false,
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, options?: { defaultValue?: string; names?: string }) =>
      (options?.defaultValue ?? _key).replace('{{names}}', options?.names ?? ''),
    i18n: { language: 'en-US' },
  }),
}));

import TeamGroupChatView from '@/renderer/pages/team/groupChat/TeamGroupChatView';

const team = { id: 't1', name: 'Team' } as TTeam;
const at = new Date(2026, 5, 10, 9, 0, 0).getTime();
const msg = (o: Partial<ITeamMailboxMessage> & Pick<ITeamMailboxMessage, 'id'>): ITeamMailboxMessage => ({
  team_id: 't1',
  from_agent_id: 'lead',
  to_agent_id: 'risa',
  msg_type: 'message',
  content: 'hi',
  files: [],
  read: false,
  created_at: at,
  ...o,
});

describe('TeamGroupChatView', () => {
  beforeEach(() => {
    localStorage.clear();
    statusState.value = new Map();
    feedState.value = { ...feedState.value, messages: [], isLoading: false, hasMore: false };
  });

  it('shows an empty state when there is no conversation', () => {
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('team-group-chat-empty')).toBeInTheDocument();
  });

  it('renders assignment, acknowledgement and completion as bubbles in order', () => {
    feedState.value = {
      ...feedState.value,
      messages: [
        msg({
          id: '3',
          from_agent_id: 'risa',
          to_agent_id: 'lead',
          content: 'Done: chapter 2',
          created_at: at + 120000,
        }),
        msg({ id: '1', content: 'Please draft chapter 2' }),
        msg({
          id: '2',
          from_agent_id: 'risa',
          to_agent_id: 'lead',
          content: 'Got it',
          created_at: at + 60000,
          read: true,
        }),
      ],
    };
    render(<TeamGroupChatView team={team} />);
    const bubbles = screen.getAllByTestId('team-group-chat-message');
    expect(bubbles.map((el) => el.textContent)).toEqual([
      expect.stringContaining('Please draft chapter 2'),
      expect.stringContaining('Got it'),
      expect.stringContaining('Done: chapter 2'),
    ]);
    expect(bubbles[1]).toHaveTextContent('✓✓');
    expect(bubbles[0]).not.toHaveTextContent('✓✓');
  });

  it('quotes the message being answered above the reply', () => {
    feedState.value = {
      ...feedState.value,
      messages: [
        msg({ id: '1', from_agent_id: 'lead', to_agent_id: 'risa', content: 'Please draft chapter 2' }),
        msg({ id: '2', from_agent_id: 'risa', to_agent_id: 'lead', content: 'Got it', created_at: at + 60000 }),
      ],
    };
    render(<TeamGroupChatView team={team} />);
    const quotes = screen.getAllByTestId('team-group-chat-quote');
    expect(quotes).toHaveLength(1);
    expect(quotes[0]).toHaveTextContent('Nora');
    expect(quotes[0]).toHaveTextContent('Please draft chapter 2');
  });

  it('renders the message text as markdown and lists attachments as chips', () => {
    feedState.value = {
      ...feedState.value,
      messages: [msg({ id: '1', content: 'Fixed `\\par` in ch03', files: ['D:/work/ch03-arch.tex', 'notes.pdf'] })],
    };
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('markdown')).toHaveTextContent('Fixed');
    const files = screen.getByTestId('team-group-chat-files');
    expect(files).toHaveTextContent('ch03-arch.tex');
    expect(files).toHaveTextContent('notes.pdf');
  });

  it('toggles an emoji reaction on a message and remembers it', () => {
    feedState.value = { ...feedState.value, messages: [msg({ id: '1' })] };
    const { unmount } = render(<TeamGroupChatView team={team} />);
    expect(screen.queryByTestId('team-group-chat-reaction')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('React 🎉'));
    expect(screen.getByTestId('team-group-chat-reaction')).toHaveTextContent('🎉');

    unmount();
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('team-group-chat-reaction')).toHaveTextContent('🎉');

    fireEvent.click(screen.getByTestId('team-group-chat-reaction'));
    expect(screen.queryByTestId('team-group-chat-reaction')).not.toBeInTheDocument();
  });

  it('renders the message box under the timeline', () => {
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('composer')).toBeInTheDocument();
  });

  it('right-aligns user messages', () => {
    feedState.value = { ...feedState.value, messages: [msg({ id: '1', from_agent_id: 'user', to_agent_id: 'lead' })] };
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('team-group-chat-message')).toHaveAttribute('data-mine', 'true');
    expect(screen.getByTestId('team-group-chat-user-avatar')).toBeInTheDocument();
  });

  it('shows a typing bubble for members that are working', () => {
    statusState.value = new Map([['risa', { slot_id: 'risa', status: 'active' }]]);
    render(<TeamGroupChatView team={team} />);
    expect(screen.getByTestId('team-group-chat-typing')).toHaveTextContent('Risa Kencana is typing…');
  });
});
