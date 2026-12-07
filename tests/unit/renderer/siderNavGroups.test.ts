import { describe, expect, it } from 'vitest';
import type { NavigationGroup } from '@renderer/config';
import { resolveActiveGroup } from '@renderer/components/layout/Sider/SiderNav/SiderNavGroups';

const groups = [
  {
    id: 'main',
    labelKey: 'main',
    items: [
      { id: 'home', group: 'main', labelKey: 'home', icon: 'Home', routeId: 'home' },
      { id: 'projects', group: 'main', labelKey: 'projects', icon: 'FolderOpen', routeId: 'projects' },
    ],
  },
  {
    id: 'studios',
    labelKey: 'studios',
    items: [{ id: 'latex', group: 'studios', labelKey: 'latex', icon: 'FileCode', routeId: 'latex' }],
  },
] as NavigationGroup[];

describe('resolveActiveGroup', () => {
  it('matches an exact route', () => {
    expect(resolveActiveGroup(groups, '/latex')).toBe('studios');
  });

  it('matches nested routes by prefix', () => {
    expect(resolveActiveGroup(groups, '/projects/project-1')).toBe('main');
  });

  it('returns null for pages outside the grouped navigation', () => {
    expect(resolveActiveGroup(groups, '/conversation/abc')).toBeNull();
  });
});
