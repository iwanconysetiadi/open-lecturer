/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WorkspaceGroupedHistory from '@renderer/pages/conversation/GroupedHistory';

const history = vi.hoisted(() => ({
  timelineSections: [] as unknown[],
  collapsedSections: new Set<string>(),
  toggleSection: vi.fn(),
  conversations: [] as unknown[],
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key}:${options.count}`),
  }),
}));
vi.mock('react-router-dom', () => ({ useParams: () => ({}), useNavigate: () => vi.fn() }));
vi.mock('@/renderer/pages/cron', () => ({
  useCronJobsMap: () => ({ getJobStatus: () => 'none', markAsRead: vi.fn(), setActiveConversation: vi.fn() }),
}));
vi.mock('@renderer/pages/conversation/GroupedHistory/hooks/useConversations', () => ({
  useConversations: () => ({
    conversations: history.conversations,
    isConversationGenerating: () => false,
    isConversationWaitingConfirmation: () => false,
    hasCompletionUnread: () => false,
    isManualUnread: () => false,
    markManualUnread: vi.fn(),
    clearManualUnread: vi.fn(),
    expandedWorkspaces: [],
    pinnedConversations: [],
    timelineSections: history.timelineSections,
    handleToggleWorkspace: vi.fn(),
    collapsedSections: history.collapsedSections,
    toggleSection: history.toggleSection,
  }),
}));
vi.mock('@renderer/pages/conversation/GroupedHistory/hooks/useConversationActions', () => ({
  useConversationActions: () => ({
    dropdownVisibleId: null,
    renameModalVisible: false,
    renameModalName: '',
    archiveProjectTarget: null,
  }),
}));
vi.mock('@/renderer/components/base/OlModal', () => ({ default: () => null }));
vi.mock('@renderer/pages/conversation/GroupedHistory/hooks/useDragAndDrop', () => ({
  useDragAndDrop: () => ({ sensors: [], handleDragEnd: vi.fn(), isDragEnabled: false }),
}));
vi.mock('@renderer/pages/conversation/GroupedHistory/ConversationRow', () => ({
  default: ({ conversation, batchMode }: { conversation: { id: string }; batchMode: boolean }) => (
    <div data-testid={`row-${conversation.id}`} data-selectable={String(batchMode)} />
  ),
}));
vi.mock('@renderer/pages/conversation/components/WorkspaceCollapse', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const looseChat = { id: 'c1', name: 'Chat', extra: {} };
const projectChat = { id: 'p1', name: 'In project', extra: { workspace: '/p', custom_workspace: true } };
const chatSection = { timeline: 'today', items: [{ type: 'conversation', conversation: looseChat }] };
const projectSection = {
  timeline: 'today',
  items: [{ type: 'workspace', workspaceGroup: { workspace: '/p', display_name: 'P', conversations: [projectChat] } }],
};

/** The section header row that carries the given title. */
const header = (title: string) => screen.getByText(title).closest('.sider-section-label') as HTMLElement;

describe('sidebar chat management button', () => {
  beforeEach(() => {
    history.timelineSections = [projectSection, chatSection];
    history.conversations = [looseChat, projectChat];
    history.collapsedSections = new Set();
    history.toggleSection.mockClear();
  });

  it('sits in the Chats header and starts batch mode', () => {
    const onBatchModeChange = vi.fn();
    render(<WorkspaceGroupedHistory onBatchModeChange={onBatchModeChange} />);

    const button = screen.getByRole('button', { name: 'conversation.history.batchManage' });
    expect(header('conversation.history.conversationsSection').contains(button)).toBe(true);

    fireEvent.click(button);
    expect(onBatchModeChange).toHaveBeenCalledWith(true);
    expect(history.toggleSection).not.toHaveBeenCalled();
  });

  it('opens a collapsed Chats section, so there are rows to pick', () => {
    history.collapsedSections = new Set(['conversations']);
    render(<WorkspaceGroupedHistory onBatchModeChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'conversation.history.batchManage' }));
    expect(history.toggleSection).toHaveBeenCalledWith('conversations');
  });

  it('leaves batch mode from the same place', () => {
    const onBatchModeChange = vi.fn();
    render(<WorkspaceGroupedHistory batchMode onBatchModeChange={onBatchModeChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'conversation.history.batchModeExit' }));
    expect(onBatchModeChange).toHaveBeenCalledWith(false);
  });

  it('offers to archive only once something is picked', () => {
    render(<WorkspaceGroupedHistory batchMode onBatchModeChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'conversation.history.batchArchive' })).toBeDisabled();
  });

  it('shows the selection card under the Chats header, next to what it picks', () => {
    render(<WorkspaceGroupedHistory batchMode onBatchModeChange={vi.fn()} />);

    const card = screen.getByText('conversation.history.selectedCount:0');
    const follows = (earlier: Element) => earlier.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(follows(header('conversation.history.conversationsSection'))).toBeTruthy();
    expect(follows(screen.getByTestId('row-p1'))).toBeTruthy();
  });

  it('picks only chats that belong to no project', () => {
    render(<WorkspaceGroupedHistory batchMode onBatchModeChange={vi.fn()} />);

    expect(screen.getByTestId('row-c1')).toHaveAttribute('data-selectable', 'true');
    expect(screen.getByTestId('row-p1')).toHaveAttribute('data-selectable', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'conversation.history.selectAll' }));
    expect(screen.getByText('conversation.history.selectedCount:1')).toBeInTheDocument();
  });

  it('offers nothing to manage when every chat belongs to a project', () => {
    history.timelineSections = [projectSection];
    history.conversations = [projectChat];
    render(<WorkspaceGroupedHistory onBatchModeChange={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'conversation.history.batchManage' })).not.toBeInTheDocument();
  });
});
