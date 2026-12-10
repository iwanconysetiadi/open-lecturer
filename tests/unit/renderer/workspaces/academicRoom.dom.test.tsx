/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { academicActivities } from '@/renderer/pages/settings/SkillsSettings/academicActivities';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  create: vi.fn(),
  prefill: vi.fn(),
  send: vi.fn(),
  acceptRun: vi.fn(),
  ensure: vi.fn(),
  run: undefined as { active_run: { status: string }; slot_work: { slot_id: string; state: string }[] } | undefined,
  catalog: [] as { id: string; name: string; description: string }[],
  team: undefined as
    | { id: string; assistants: { assistant_id: string; slot_id: string; conversation_id: string; status: string }[] }
    | undefined,
  tasks: [] as { id: string; owner: string; subject: string; status: string }[],
}));
vi.mock('@arco-design/web-react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@arco-design/web-react')>();
  return { ...actual, Message: { success: vi.fn(), error: vi.fn() } };
});
vi.mock('@/common', () => ({
  ipcBridge: {
    team: {
      sendMessage: { invoke: (...args: unknown[]) => mocks.send(...args) },
      ensureSession: { invoke: (...args: unknown[]) => mocks.ensure(...args) },
      get: { invoke: () => Promise.resolve(mocks.team) },
    },
  },
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en-US' } }) }));
vi.mock('swr', () => ({
  default: (key: unknown) => ({
    data:
      key === 'assistants/catalog'
        ? mocks.catalog
        : Array.isArray(key) && key[0] === 'room-team'
          ? mocks.team
          : Array.isArray(key) && key[0] === 'room-tasks'
            ? mocks.tasks
            : undefined,
    isLoading: false,
  }),
}));
vi.mock('@renderer/components/workspace/WorkspaceShell', () => ({
  WorkspaceHeader: ({
    title,
    context,
    actions,
  }: {
    title: string;
    context?: React.ReactNode;
    actions?: React.ReactNode;
  }) => (
    <header>
      {title}
      {context}
      {actions}
    </header>
  ),
  WorkspaceShell: ({ children, header }: { children: React.ReactNode; header?: React.ReactNode }) => (
    <div>
      {header}
      {children}
    </div>
  ),
}));
vi.mock('@renderer/hooks/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
vi.mock('@renderer/hooks/workspace/useSidebarProjects', () => ({ useSidebarProjects: () => ({ projects: [] }) }));
vi.mock('@renderer/pages/home/createActivityTeam', () => ({
  NORA_ASSISTANT_ID: 'open-lecturer-assistant',
  createActivityTeam: (...args: unknown[]) => mocks.create(...args),
}));
vi.mock('@renderer/hooks/chat/useSendBoxDraft', () => ({
  requestConversationSendBoxPrefill: (...args: unknown[]) => mocks.prefill(...args),
}));
vi.mock('@renderer/pages/settings/AssistantSettings/AssistantAvatar', () => ({ default: () => <span /> }));
vi.mock('@renderer/pages/conversation/utils/conversationCreateError', () => ({
  getConversationCreateErrorMessage: () => 'error',
}));
vi.mock('@/renderer/pages/workspaces/AcademicRoom/useRoomMonitor', () => ({
  useRoomMonitor: () => ({
    team: mocks.team,
    tasks: mocks.tasks,
    run: mocks.run,
    activity: [],
    lastMessages: {},
    loading: false,
    error: undefined,
    acceptRun: mocks.acceptRun,
  }),
}));
import AcademicRoom from '@/renderer/pages/workspaces/AcademicRoom';
import { readRoomSelection } from '@/renderer/pages/workspaces/AcademicRoom/roomStorage';
import { roomLayout } from '@/renderer/pages/workspaces/AcademicRoom/roomLayout';

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.team = undefined;
  mocks.run = undefined;
  mocks.acceptRun.mockResolvedValue(undefined);
  mocks.ensure.mockResolvedValue(undefined);
  mocks.tasks = [];
  mocks.send.mockResolvedValue({ team_run_id: 'run-1' });
  mocks.catalog = [
    ...new Set(academicActivities.flatMap((activity) => activity.steps.map((step) => step.assistantId))),
  ].map((id) => ({ id, name: id, description: 'Specialist: responsibilities' }));
  mocks.create.mockResolvedValue({
    id: 'team-1',
    assistants: [{ role: 'leader', conversation_id: 'nora-conversation' }],
  });
});
afterEach(cleanup);

describe('academic rooms', () => {
  it('restores the last teaching context and its submitted brief after returning to the page', () => {
    const activity = academicActivities.filter((item) => item.category === 'teaching')[1];
    localStorage.setItem(
      'academic-room:teaching:selection',
      JSON.stringify({ activityId: activity.id, projectId: 'course-1' })
    );
    localStorage.setItem(
      `academic-room:teaching:course-1:${activity.id}`,
      JSON.stringify({
        brief: 'Prepare optics lesson',
        submittedBrief: 'Prepare optics lesson',
        submittedAt: Date.now(),
        teamId: 'teaching-team',
      })
    );
    mocks.run = { active_run: { status: 'running' }, slot_work: [] };
    render(<AcademicRoom kind='teaching' />);
    expect(screen.getByRole('textbox', { name: 'workspace.room.brief' })).toHaveValue('Prepare optics lesson');
    expect(screen.getByText('workspace.room.monitorTitle')).toBeInTheDocument();
    expect(screen.getByText('workspace.room.submittedBrief')).toBeInTheDocument();
    expect(screen.getAllByText('workspace.room.runStatus.running').length).toBeGreaterThan(0);
  });

  it('recovers a previously submitted room before selection persistence was introduced', () => {
    const activity = academicActivities.find((item) => item.category === 'teaching')!;
    localStorage.setItem(
      `academic-room:teaching:unassigned:${activity.id}`,
      JSON.stringify({ brief: 'Already sent', teamId: 'saved-team' })
    );
    expect(readRoomSelection('teaching')).toEqual({ activityId: activity.id, projectId: undefined });
    localStorage.setItem(
      `academic-room:research:unassigned:other`,
      JSON.stringify({ teamId: 'unrelated', submittedAt: 99999999999999 })
    );
    expect(readRoomSelection('teaching').activityId).toBe(activity.id);
  });

  it('runs a brief on Enter and leaves Shift+Enter available for a new line', async () => {
    render(<AcademicRoom kind='research' />);
    const brief = screen.getByRole('textbox', { name: 'workspace.room.brief' });
    fireEvent.change(brief, { target: { value: 'Compare sensor methods' } });
    fireEvent.keyDown(brief, { key: 'Enter', shiftKey: true });
    expect(mocks.send).not.toHaveBeenCalled();
    fireEvent.keyDown(brief, { key: 'Enter', isComposing: true });
    expect(mocks.send).not.toHaveBeenCalled();
    fireEvent.keyDown(brief, { key: 'Enter' });
    fireEvent.keyDown(brief, { key: 'Enter' });
    await waitFor(() =>
      expect(mocks.send).toHaveBeenCalledWith({
        team_id: 'team-1',
        input: expect.stringContaining('Compare sensor methods'),
      })
    );
    expect(mocks.prefill).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(mocks.send.mock.calls[0][0].input).toContain('settings.skillsHub.activityMap.outputBrief');
  });

  it('runs through the existing team when the Run brief button is pressed', async () => {
    const activity = academicActivities.find((item) => item.category === 'research')!;
    mocks.team = { id: 'existing-team', assistants: [] };
    localStorage.setItem(
      `academic-room:research:unassigned:${activity.id}`,
      JSON.stringify({ brief: 'Review results', teamId: 'existing-team' })
    );
    render(<AcademicRoom kind='research' />);
    fireEvent.click(screen.getByRole('button', { name: 'workspace.room.runBrief' }));
    await waitFor(() =>
      expect(mocks.send).toHaveBeenCalledWith({
        team_id: 'existing-team',
        input: expect.stringContaining('Review results'),
      })
    );
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('shows the connected session task and reopens the same team', () => {
    const activity = academicActivities.find((item) => item.category === 'research')!;
    const id = activity.steps[1].assistantId;
    mocks.team = {
      id: 'existing-team',
      assistants: [{ assistant_id: id, slot_id: 'slot-1', conversation_id: 'reader-1', status: 'active' }],
    };
    mocks.tasks = [
      { id: 'task-1', owner: 'slot-1', subject: 'Extract evidence from supplied papers', status: 'in_progress' },
    ];
    localStorage.setItem(
      `academic-room:research:unassigned:${activity.id}`,
      JSON.stringify({ brief: 'Research objective', teamId: 'existing-team' })
    );
    render(<AcademicRoom kind='research' />);
    expect(screen.getAllByText('Extract evidence from supplied papers')).toHaveLength(2);
    expect(screen.getAllByText('workspace.room.status.running').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'workspace.room.openSession' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/team/existing-team');
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('requires a brief and hands it to the existing team composer without executing it', async () => {
    render(<AcademicRoom kind='research' />);
    const open = screen.getByRole('button', { name: 'workspace.room.openSession' });
    expect(open).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'workspace.room.brief' }), {
      target: { value: 'Review fiber sensing evidence' },
    });
    fireEvent.click(open);
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/team/team-1'));
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        assistantIds: [
          ...new Set(
            academicActivities
              .find((activity) => activity.category === 'research')!
              .steps.map((step) => step.assistantId)
          ),
        ],
        userId: 'user-1',
      })
    );
    expect(mocks.prefill).toHaveBeenCalledWith(
      'nora-conversation',
      expect.stringContaining('Review fiber sensing evidence')
    );
    expect(mocks.prefill.mock.calls[0][1]).toContain('settings.skillsHub.activityMap.outputBrief');
  });

  it('restores teaching drafts and includes invited assistants in the created team', async () => {
    const activity = academicActivities.find((item) => item.category === 'teaching')!;
    localStorage.setItem(
      `academic-room:teaching:unassigned:${activity.id}`,
      JSON.stringify({ brief: 'Prepare optics laboratory', extraIds: ['research-reader', 'research-reader'] })
    );
    render(<AcademicRoom kind='teaching' />);
    expect(screen.getByRole('textbox', { name: 'workspace.room.brief' })).toHaveValue('Prepare optics laboratory');
    fireEvent.click(screen.getByRole('button', { name: 'workspace.room.openSession' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalled());
    const ids = mocks.create.mock.calls[0][0].assistantIds as string[];
    expect(ids.filter((id) => id === 'research-reader')).toHaveLength(1);
    for (const step of activity.steps) expect(ids).toContain(step.assistantId);
  });

  it('blocks session creation if a required specialist is missing', () => {
    const activity = academicActivities.find((item) => item.category === 'research')!;
    localStorage.setItem(
      `academic-room:research:unassigned:${activity.id}`,
      JSON.stringify({ brief: 'Research objective' })
    );
    mocks.catalog = [];
    render(<AcademicRoom kind='research' />);
    expect(screen.getByRole('button', { name: 'workspace.room.openSession' })).toBeDisabled();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});

describe('room seating', () => {
  it.each([1, 4, 8, 15, 20])('places %i members in unique seats outside the central brief', (count) => {
    const layout = roomLayout(count);
    expect(layout.seats).toHaveLength(count);
    expect(new Set(layout.seats.map((seat) => `${seat.gridColumn}:${seat.gridRow}`)).size).toBe(count);
    for (const seat of layout.seats) {
      expect(
        seat.gridColumn === 1 ||
          seat.gridColumn === layout.columns ||
          seat.gridRow === 1 ||
          seat.gridRow === layout.rows
      ).toBe(true);
    }
  });
  it('balances four members above, beside, and below the brief', () => {
    expect(roomLayout(4).seats).toEqual([
      { gridColumn: 2, gridRow: 1 },
      { gridColumn: 3, gridRow: 2 },
      { gridColumn: 2, gridRow: 3 },
      { gridColumn: 1, gridRow: 2 },
    ]);
  });
});
