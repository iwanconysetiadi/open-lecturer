import { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { ipcBridge } from '@/common';
import { useActiveLease } from '@renderer/pages/conversation/hooks/useActiveLease';
import { normalizeTeamStatus } from '@/common/adapter/teamMapper';
import type {
  ITeamActivityPage,
  ITeamRunAck,
  ITeamRunStateResponse,
  ITeamTaskItem,
  TTeam,
} from '@/common/types/team/teamTypes';

/** Observes existing team APIs and events without starting or changing execution. */
export function useRoomMonitor(teamId: string | undefined) {
  const { mutate } = useSWRConfig();
  useActiveLease({ type: 'team', id: teamId });
  const [messages, setMessages] = useState<{ teamId: string; bySlot: Record<string, string> }>();
  const polling = { refreshInterval: 5000, revalidateOnFocus: true };
  const team = useSWR<TTeam>(
    teamId ? ['room-team', teamId] : null,
    () => ipcBridge.team.get.invoke({ id: teamId! }),
    polling
  );
  const tasks = useSWR<ITeamTaskItem[]>(
    teamId ? ['room-tasks', teamId] : null,
    () => ipcBridge.team.listTasks.invoke({ team_id: teamId! }),
    polling
  );
  const run = useSWR<ITeamRunStateResponse>(
    teamId ? ['room-run', teamId] : null,
    () => ipcBridge.team.getRunState.invoke({ team_id: teamId! }),
    polling
  );
  const activity = useSWR<ITeamActivityPage>(
    teamId ? ['room-activity', teamId] : null,
    () => ipcBridge.team.listActivity.invoke({ team_id: teamId!, limit: 12, direction: 'desc', kind: 'all' }),
    polling
  );

  useEffect(() => {
    if (!teamId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = (event: { team_id: string }) => {
      if (event.team_id !== teamId || timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        void Promise.allSettled([team.mutate(), tasks.mutate(), run.mutate(), activity.mutate()]);
      }, 150);
    };
    const unsubs = [
      ipcBridge.team.agentStatusChanged.on((event) => {
        if (event.team_id !== teamId) return;
        if (event.last_message)
          setMessages((previous) => ({
            teamId,
            bySlot: { ...(previous?.teamId === teamId ? previous.bySlot : {}), [event.slot_id]: event.last_message! },
          }));
        void team.mutate(
          (previous) =>
            previous
              ? {
                  ...previous,
                  assistants: previous.assistants.map((member) =>
                    member.slot_id === event.slot_id ? { ...member, status: normalizeTeamStatus(event.status) } : member
                  ),
                }
              : previous,
          { revalidate: false }
        );
        refresh(event);
      }),
      ipcBridge.team.slotWorkChanged.on((event) => {
        if (event.team_id !== teamId) return;
        void run.mutate(
          (previous) => ({
            active_run: previous?.active_run ?? null,
            slot_work: [
              ...(previous?.slot_work ?? []).filter((work) => work.slot_id !== event.slot_work.slot_id),
              event.slot_work,
            ],
          }),
          { revalidate: false }
        );
        refresh(event);
      }),
      ipcBridge.team.runAccepted.on(refresh),
      ipcBridge.team.runStarted.on(refresh),
      ipcBridge.team.runUpdated.on(refresh),
      ipcBridge.team.runCompleted.on(refresh),
      ipcBridge.team.runCancelled.on(refresh),
      ipcBridge.team.runFailed.on(refresh),
      ipcBridge.team.taskChanged.on(refresh),
      ipcBridge.team.mailboxChanged.on(refresh),
      ipcBridge.team.sessionChanged.on(refresh),
      ipcBridge.team.agentSpawned.on(refresh),
      ipcBridge.team.agentRemoved.on(refresh),
      ipcBridge.team.sessionStatusChanged.on(refresh),
      ipcBridge.realtime.reconnected.on(() => refresh({ team_id: teamId })),
    ];
    return () => {
      if (timer) clearTimeout(timer);
      unsubs.forEach((unsubscribe) => unsubscribe());
    };
  }, [teamId, team.mutate, tasks.mutate, run.mutate, activity.mutate]);

  const acceptRun = async (ack: ITeamRunAck, createdTeam: TTeam) => {
    if (ack?.run?.team_id !== createdTeam.id || !ack.message_id) throw new Error('ROOM_BRIEF_UNACKNOWLEDGED');
    await Promise.all([
      mutate(['room-team', createdTeam.id], createdTeam, { revalidate: false }),
      mutate(
        ['room-run', createdTeam.id],
        { active_run: ack.run, slot_work: ack.run.slot_work },
        { revalidate: false }
      ),
    ]);
    void Promise.allSettled([mutate(['room-tasks', createdTeam.id]), mutate(['room-activity', createdTeam.id])]);
  };
  return {
    team: team.data,
    tasks: tasks.data ?? [],
    run: run.data,
    activity: activity.data?.items ?? [],
    lastMessages: messages && messages.teamId === teamId ? messages.bySlot : {},
    loading: Boolean(teamId) && (team.isLoading || run.isLoading),
    error: team.error || run.error || tasks.error || activity.error,
    acceptRun,
  };
}
