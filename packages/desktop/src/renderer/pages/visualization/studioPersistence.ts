import type { StudioState } from './studioStore';

const PROJECT_KEY = 'studio-project-id';
const STATE_PREFIX = 'studio-state-v1:';

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function getSelectedStudioProjectId(): string | null {
  return storage()?.getItem(PROJECT_KEY) ?? null;
}

export function setSelectedStudioProjectId(projectId: string | null): void {
  const store = storage();
  if (!store) return;
  if (projectId) store.setItem(PROJECT_KEY, projectId);
  else store.removeItem(PROJECT_KEY);
}

export function studioStateKey(projectId: string | null): string {
  return `${STATE_PREFIX}${projectId ?? 'global'}`;
}

export function loadPersistedStudioState(projectId: string | null): Partial<StudioState> | null {
  const raw = storage()?.getItem(studioStateKey(projectId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Partial<StudioState>;
  } catch {
    return null;
  }
}

export function persistStudioState(projectId: string | null, state: StudioState): void {
  try {
    storage()?.setItem(studioStateKey(projectId), JSON.stringify(state));
  } catch {
    // Quota exceeded or storage unavailable; the in-memory store still works.
  }
}
