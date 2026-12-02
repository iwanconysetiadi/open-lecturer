import { describe, expect, it } from 'vitest';
import settings from '@/renderer/services/i18n/locales/en-US/settings.json';
import { WORKSPACE_ACTIVITIES } from '@/renderer/pages/workspaces/workspaceActivities';

function resolvesInSettings(key: string): boolean {
  const parts = key.split('.');
  if (parts[0] !== 'settings') return false;
  let node: unknown = settings;
  for (const part of parts.slice(1)) {
    if (typeof node !== 'object' || node === null) return false;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string';
}

describe('workspace activities', () => {
  it('maps every activity to an assistant and translated copy', () => {
    for (const activities of Object.values(WORKSPACE_ACTIVITIES)) {
      const ids = new Set<string>();
      for (const activity of activities) {
        expect(ids.has(activity.id), `duplicate activity id: ${activity.id}`).toBe(false);
        ids.add(activity.id);
        expect(activity.assistantId.trim().length).toBeGreaterThan(0);
        expect(resolvesInSettings(activity.labelKey), `missing label: ${activity.labelKey}`).toBe(true);
        expect(resolvesInSettings(activity.exampleKey), `missing example: ${activity.exampleKey}`).toBe(true);
      }
    }
  });
});
