import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TTeam } from '@/common/types/team/teamTypes';
import TeamSiderSection from '@/renderer/components/layout/Sider/TeamSiderSection';

const fixtures = vi.hoisted(() => ({
  runningTeamIds: new Set(['running-team']),
  teamBadgeCounts: new Map<string, number>(),
  refreshTeams: vi.fn(),
  removeTeam: vi.fn(),
  navigate: vi.fn(),
  globalMutate: vi.fn(),
  empty: false,
}));

const teams: TTeam[] = [
  {
    id: 'running-team',
    user_id: 'user-1',
    name: 'Running team',
    workspace: '/tmp/running',
    workspace_mode: 'shared',
    leader_assistant_id: 'running-lead',
    assistants: [],
    created_at: 1,
    updated_at: 1,
  },
  {
    id: 'idle-team',
    user_id: 'user-1',
    name: 'Idle team',
    workspace: '/tmp/idle',
    workspace_mode: 'shared',
    leader_assistant_id: 'idle-lead',
    assistants: [
      {
        slot_id: 's2',
        conversation_id: 'c-s2',
        role: 'teammate',
        assistant_backend: 'claude',
        assistant_id: 'idle-mate',
        assistant_name: 'Lita',
        status: 'idle',
        context_reset: { supported: false },
      },
      {
        slot_id: 's1',
        conversation_id: 'c-s1',
        role: 'leader',
        assistant_backend: 'claude',
        assistant_id: 'idle-lead',
        assistant_name: 'Nora',
        status: 'idle',
        context_reset: { supported: false },
      },
    ] as TTeam['assistants'],
    created_at: 1,
    updated_at: 1,
  },
];

vi.mock('@renderer/hooks/assistant/useAssistantList', () => ({
  useAssistantList: () => ({
    assistants: [
      { id: 'idle-lead', avatar: 'https://avatars.test/nora.png' },
      { id: 'idle-mate', avatar: 'https://avatars.test/lita.png' },
    ],
  }),
}));

vi.mock('@renderer/pages/team/hooks/useTeamList', () => ({
  useTeamList: () => ({
    teams: fixtures.empty ? [] : teams,
    isLoading: false,
    mutate: fixtures.refreshTeams,
    removeTeam: fixtures.removeTeam,
  }),
}));

vi.mock('@renderer/pages/team/hooks/useSiderTeamBadges', () => ({
  useSiderTeamBadges: () => fixtures.teamBadgeCounts,
}));

vi.mock('@renderer/components/layout/Sider/useSiderTeamRunning', () => ({
  useSiderTeamRunning: () => (team_id: string) => fixtures.runningTeamIds.has(team_id),
}));

vi.mock('@renderer/components/layout/Sider/SiderItem', async () => {
  const ReactModule = await vi.importActual<typeof import('react')>('react');
  return {
    default: ({ icon, name, pinned }: { icon: React.ReactNode; name: string; pinned?: boolean }) =>
      ReactModule.createElement(
        'div',
        {
          'data-testid': `sider-item-${name}`,
          'data-pinned': String(Boolean(pinned)),
        },
        icon
      ),
  };
});

vi.mock('@renderer/pages/team/components/TeamCreateModal', () => ({ default: () => null }));
vi.mock('@renderer/utils/ui/siderTooltip', () => ({ cleanupSiderTooltips: vi.fn() }));
vi.mock('@renderer/utils/ui/focus', () => ({ blurActiveElement: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => fixtures.navigate }));
vi.mock('swr', () => ({ useSWRConfig: () => ({ mutate: fixtures.globalMutate }) }));
vi.mock('@/common', () => ({
  ipcBridge: {
    team: {
      renameTeam: { invoke: vi.fn() },
    },
  },
}));

vi.mock('@arco-design/web-react', async () => {
  const ReactModule = await vi.importActual<typeof import('react')>('react');
  const actual = await vi.importActual<typeof import('@arco-design/web-react')>('@arco-design/web-react');
  const Modal = ({ children }: { children?: React.ReactNode }) => ReactModule.createElement('div', null, children);
  Modal.confirm = vi.fn();

  return {
    ...actual,
    Input: () => null,
    Message: { success: vi.fn(), error: vi.fn() },
    Modal,
    Spin: ({ size }: { size?: number }) =>
      ReactModule.createElement('span', { 'data-testid': 'spin', 'data-size': String(size) }),
    Tooltip: ({ children, content }: { children?: React.ReactNode; content?: React.ReactNode }) =>
      ReactModule.createElement('div', { 'data-tooltip': typeof content === 'string' ? content : '' }, children),
  };
});

vi.mock('@icon-park/react', async () => {
  const ReactModule = await vi.importActual<typeof import('react')>('react');
  const icon = (name: string) =>
    function MockIcon(props: Record<string, unknown>) {
      return ReactModule.createElement('span', { ...props, 'data-mock-icon': name });
    };

  return {
    FolderClose: icon('FolderClose'),
    EditOne: icon('EditOne'),
    Peoples: icon('Peoples'),
    Plus: icon('Plus'),
    Pushpin: icon('Pushpin'),
    Right: icon('Right'),
    Down: icon('Down'),
  };
});

const renderSection = (collapsed: boolean) =>
  render(<TeamSiderSection collapsed={collapsed} pathname='/guid' siderTooltipProps={{}} />);

describe('TeamSiderSection running state', () => {
  beforeEach(() => {
    localStorage.clear();
    fixtures.empty = false;
    fixtures.runningTeamIds.clear();
    fixtures.runningTeamIds.add('running-team');
    fixtures.teamBadgeCounts.clear();
    localStorage.setItem('team-pinned-ids', JSON.stringify(['running-team', 'idle-team']));
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows a spinner for a running team in the expanded section', () => {
    localStorage.setItem('team-section-expanded', 'true');
    renderSection(false);

    const spinnerSlot = screen.getByTestId('team-spinner-running-team');
    expect(within(spinnerSlot).getByTestId('spin')).toHaveAttribute('data-size', '16');
    expect(screen.queryByTestId('team-icon-running-team')).not.toBeInTheDocument();
    expect(screen.getByTestId('sider-item-Running team')).toHaveAttribute('data-pinned', 'false');
  });

  it('marks an idle team with two member avatars, leader first', () => {
    localStorage.setItem('team-section-expanded', 'true');
    renderSection(false);

    const avatars = within(screen.getByTestId('team-avatars-idle-team')).getAllByRole('img');
    expect(avatars.map((image) => image.getAttribute('src'))).toEqual([
      'https://avatars.test/nora.png',
      'https://avatars.test/lita.png',
    ]);
    expect(screen.queryByTestId('team-spinner-idle-team')).not.toBeInTheDocument();
    expect(screen.getByTestId('sider-item-Idle team')).toHaveAttribute('data-pinned', 'true');
  });

  it('keeps an unpinned idle team unpinned', () => {
    localStorage.setItem('team-section-expanded', 'true');
    localStorage.setItem('team-pinned-ids', JSON.stringify(['running-team']));
    renderSection(false);

    expect(screen.getByTestId('sider-item-Idle team')).toHaveAttribute('data-pinned', 'false');
  });

  it('opens and closes the team list in collapsed mode', () => {
    renderSection(true);

    const header = screen.getByRole('button', { name: 'team.sider.title' });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Idle team' })).not.toBeInTheDocument();

    fireEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    const team = screen.getByRole('button', { name: 'Idle team' });
    // An avatar pair alone does not say which team it is: hovering it names the team.
    expect(team.closest('[data-tooltip]')).toHaveAttribute('data-tooltip', 'Idle team');
    expect(within(team).getAllByRole('img')).toHaveLength(2);
    fireEvent.click(team);
    expect(fixtures.navigate).toHaveBeenCalledWith('/team/idle-team');

    fireEvent.click(header);
    expect(screen.queryByRole('button', { name: 'Idle team' })).not.toBeInTheDocument();
  });

  it('keeps the Teams header and shows an empty message when there are no teams', () => {
    fixtures.empty = true;
    renderSection(false);

    expect(screen.getByTestId('team-section-toggle')).toBeInTheDocument();
    expect(screen.getByText('team.sider.empty')).toBeInTheDocument();
  });
});
