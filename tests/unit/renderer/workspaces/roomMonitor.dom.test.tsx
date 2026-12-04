/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ITeamRunAck, ITeamRunStateResponse, TTeam } from '@/common/types/team/teamTypes';

const mocks = vi.hoisted(() => ({
  globalMutate: vi.fn(),
  teamMutate: vi.fn(),
  runMutate: vi.fn(),
  otherMutate: vi.fn(),
  events: new Map<string, Set<(event: unknown) => void>>(),
}));
vi.mock('@/common', () => ({
  ipcBridge: {
    team: new Proxy(
      {},
      {
        get: (_target, name: string) => ({
          invoke: vi.fn(),
          on: (callback: (event: unknown) => void) => {
            const handlers = mocks.events.get(name) ?? new Set();
            handlers.add(callback);
            mocks.events.set(name, handlers);
            return () => handlers.delete(callback);
          },
        }),
      }
    ),
    realtime: { reconnected: { on: () => () => undefined } },
  },
}));
vi.mock('swr', () => ({
  default: (key: unknown) => ({
    data: undefined,
    error: undefined,
    isLoading: false,
    mutate:
      Array.isArray(key) && key[0] === 'room-team'
        ? mocks.teamMutate
        : Array.isArray(key) && key[0] === 'room-run'
          ? mocks.runMutate
          : mocks.otherMutate,
  }),
  useSWRConfig: () => ({ mutate: mocks.globalMutate }),
}));
vi.mock('@renderer/pages/conversation/hooks/useActiveLease', () => ({ useActiveLease: () => undefined }));
import { useRoomMonitor } from '@/renderer/pages/workspaces/AcademicRoom/useRoomMonitor';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.events.clear();
  mocks.globalMutate.mockResolvedValue(undefined);
});
afterEach(cleanup);
const emit = (name: string, value: unknown) => {
  for (const callback of mocks.events.get(name) ?? []) callback(value);
};

describe('room monitor', () => {
  it('seeds the actual acknowledged run immediately for the destination team', async () => {
    const { result } = renderHook(() => useRoomMonitor(undefined));
    const team = { id: 'team-1' } as TTeam;
    const ack = {
      message_id: 'message-1',
      run: { team_id: 'team-1', status: 'accepted', slot_work: [{ slot_id: 'leader', state: 'queued' }] },
    } as ITeamRunAck;
    await act(() => result.current.acceptRun(ack, team));
    expect(mocks.globalMutate).toHaveBeenCalledWith(
      ['room-run', 'team-1'],
      { active_run: ack.run, slot_work: ack.run.slot_work },
      { revalidate: false }
    );
    expect(mocks.globalMutate).toHaveBeenCalledWith(['room-team', 'team-1'], team, { revalidate: false });
  });

  it('does not report a successful send without a backend acknowledgement', async () => {
    const { result } = renderHook(() => useRoomMonitor('team-1'));
    await expect(result.current.acceptRun({} as ITeamRunAck, { id: 'team-1' } as TTeam)).rejects.toThrow();
    expect(mocks.globalMutate).not.toHaveBeenCalled();
  });

  it('updates a slot immediately and ignores events from another team', () => {
    const { result } = renderHook(() => useRoomMonitor('team-1'));
    act(() =>
      emit('agentStatusChanged', { team_id: 'other', slot_id: 'reader', status: 'active', last_message: 'wrong team' })
    );
    expect(result.current.lastMessages).toEqual({});
    act(() =>
      emit('agentStatusChanged', {
        team_id: 'team-1',
        slot_id: 'reader',
        status: 'active',
        last_message: 'Building the lecture outline',
      })
    );
    expect(result.current.lastMessages.reader).toBe('Building the lecture outline');
    act(() => emit('slotWorkChanged', { team_id: 'team-1', slot_work: { slot_id: 'reader', state: 'running' } }));
    const update = mocks.runMutate.mock.calls[0][0] as (snapshot: ITeamRunStateResponse) => ITeamRunStateResponse;
    expect(update({ active_run: null, slot_work: [] }).slot_work).toEqual([{ slot_id: 'reader', state: 'running' }]);
  });

  it('disconnects monitoring subscriptions when leaving the room', () => {
    const { unmount } = renderHook(() => useRoomMonitor('team-1'));
    expect(mocks.events.get('taskChanged')?.size).toBe(1);
    unmount();
    expect(mocks.events.get('taskChanged')?.size).toBe(0);
  });
});
