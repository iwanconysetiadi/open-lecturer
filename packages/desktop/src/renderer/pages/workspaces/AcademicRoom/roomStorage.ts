export type RoomSelection = { activityId?: string; projectId?: string };

/** Restores only the explicit room selection, never infers a team from its name. */
export function readRoomSelection(kind: string): RoomSelection {
  try {
    const raw = localStorage.getItem(`academic-room:${kind}:selection`);
    if (raw) {
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === 'object') {
        const saved = value as Record<string, unknown>;
        if (typeof saved.activityId === 'string')
          return {
            activityId: saved.activityId,
            projectId: typeof saved.projectId === 'string' ? saved.projectId : undefined,
          };
      }
    }
    const prefix = `academic-room:${kind}:`;
    let latest: { key: string; time: number } | undefined;
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix) || key.endsWith(':selection')) continue;
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
        if (!saved || typeof saved.teamId !== 'string') continue;
        const time = typeof saved.submittedAt === 'number' ? saved.submittedAt : 0;
        if (!latest || time > latest.time) latest = { key, time };
      } catch {
        /* Ignore malformed legacy drafts. */
      }
    }
    if (!latest) return {};
    const parts = latest.key.slice(prefix.length).split(':');
    return { activityId: parts.pop(), projectId: parts[0] === 'unassigned' ? undefined : parts.join(':') };
  } catch {
    return {};
  }
}

/** Writes UI state without interrupting the session when browser storage is unavailable. */
export function saveRoomState(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Persistence is optional. */
  }
}
