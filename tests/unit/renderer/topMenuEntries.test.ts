import { describe, expect, it } from 'vitest';
import type { NavigationGroup } from '@renderer/config';
import {
  buildTopMenuEntries,
  isActivePath,
  resolveActiveGroup,
} from '@renderer/components/layout/Titlebar/topMenuEntries';

const groups = [
  {
    id: 'main',
    labelKey: 'main',
    items: [{ id: 'projects', group: 'main', labelKey: 'projects', icon: 'FolderOpen', routeId: 'projects' }],
  },
  {
    id: 'workspaces',
    labelKey: 'workspaces',
    items: [
      { id: 'research', group: 'workspaces', labelKey: 'research', icon: 'Experiment', routeId: 'research' },
      { id: 'teaching', group: 'workspaces', labelKey: 'teaching', icon: 'BookOne', routeId: 'teaching' },
    ],
  },
] as NavigationGroup[];

describe('buildTopMenuEntries', () => {
  it('turns a one-item group into a direct link and a larger group into a menu', () => {
    const entries = buildTopMenuEntries(groups);
    expect(entries[0]).toMatchObject({ kind: 'link', groupId: 'main' });
    expect(entries[0].kind === 'link' && entries[0].item.id).toBe('projects');
    expect(entries[1]).toMatchObject({ kind: 'menu', groupId: 'workspaces', labelKey: 'workspaces' });
    expect(entries[1].kind === 'menu' && entries[1].items).toHaveLength(2);
  });
});

describe('resolveActiveGroup', () => {
  it('finds the group that owns the route, including nested routes', () => {
    expect(resolveActiveGroup(groups, '/research')).toBe('workspaces');
    expect(resolveActiveGroup(groups, '/projects/abc')).toBe('main');
  });

  it('returns null for settings and unknown routes', () => {
    expect(resolveActiveGroup(groups, '/settings/agent')).toBeNull();
    expect(resolveActiveGroup(groups, '/guid')).toBeNull();
  });
});

describe('isActivePath', () => {
  it('matches the path itself and children but not look-alike prefixes', () => {
    expect(isActivePath('/projects', '/projects')).toBe(true);
    expect(isActivePath('/projects/abc', '/projects')).toBe(true);
    expect(isActivePath('/projects2', '/projects')).toBe(false);
  });
});
