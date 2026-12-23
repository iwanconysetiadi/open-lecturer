import { describe, expect, it } from 'vitest';
import common from '@/renderer/services/i18n/locales/en-US/common.json';
import team from '@/renderer/services/i18n/locales/en-US/team.json';
import zotero from '@/renderer/services/i18n/locales/en-US/zotero.json';
import { isNavigable } from '@/renderer/config/capabilities';
import {
  getVisibleNavigationGroups,
  getVisibleNavigationItems,
  NAVIGATION_GROUPS,
  SETTINGS_NAV_ITEM,
} from '@/renderer/config/navigation';
import { DEFAULT_LANDING_PATH, getRouteStatus, ROUTE_PATHS, ROUTE_STATUS } from '@/renderer/config/routes';

const EN_MODULES: Record<string, unknown> = { common, team, zotero };

function resolvesInEnglish(key: string): boolean {
  const [module, ...rest] = key.split('.');
  let node: unknown = EN_MODULES[module];
  for (const part of rest) {
    if (typeof node !== 'object' || node === null) return false;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string';
}

describe('capability visibility', () => {
  it('exposes only ready and partial routes', () => {
    expect(isNavigable('ready')).toBe(true);
    expect(isNavigable('partial')).toBe(true);
    expect(isNavigable('planned')).toBe(false);
    expect(isNavigable('unavailable')).toBe(false);
  });
});

describe('navigation registry', () => {
  it('references only known route ids', () => {
    for (const group of NAVIGATION_GROUPS) {
      for (const item of group.items) {
        expect(ROUTE_PATHS[item.routeId]).toBeTruthy();
      }
    }
    expect(ROUTE_PATHS[SETTINGS_NAV_ITEM.routeId]).toBe(ROUTE_PATHS.settings);
  });

  it('keeps settings out of the collapsible groups', () => {
    const ids = NAVIGATION_GROUPS.flatMap((group) => group.items.map((item) => item.id));
    expect(ids).not.toContain('settings');
    expect(SETTINGS_NAV_ITEM.id).toBe('settings');
  });

  it('drops planned items and empty groups', () => {
    const visibleItems = getVisibleNavigationItems();
    const visibleIds = visibleItems.map((item) => item.id);

    for (const item of visibleItems) {
      expect(isNavigable(getRouteStatus(item.routeId))).toBe(true);
    }

    // Figure and the authoring studios are reachable now.
    expect(visibleIds).not.toContain('figure');
    expect(visibleIds).toContain('scientificData');
    expect(visibleIds).toContain('latex');
    expect(visibleIds).toContain('presentation');
    // Wave 2 pages are reachable and therefore visible.
    for (const id of ['projects', 'research', 'teaching', 'writing', 'review']) {
      expect(visibleIds).toContain(id);
    }

    expect(visibleIds).not.toContain('home');

    const groups = getVisibleNavigationGroups();
    for (const group of groups) {
      expect(group.items.length).toBeGreaterThan(0);
    }
    const groupIds = groups.map((group) => group.id);
    expect(groupIds).toContain('main');
    expect(groupIds).toContain('workspaces');
    expect(groupIds).toContain('studios');
    expect(groupIds).toContain('references');
    expect(groupIds).toContain('assistants');
    expect(groupIds).not.toContain('resources');
    expect(groupIds).toContain('collaboration');
  });

  it('lands on the New Chat page and keeps only Projects in the main group', () => {
    expect(DEFAULT_LANDING_PATH).toBe('/guid');
    const main = getVisibleNavigationGroups().find((group) => group.id === 'main');
    expect(main?.items.map((item) => item.id)).toEqual(['projects']);
  });

  it('shows References and Assistants as separate one-item entries', () => {
    const groups = getVisibleNavigationGroups();
    const references = groups.find((group) => group.id === 'references');
    const assistants = groups.find((group) => group.id === 'assistants');
    expect(references?.items.map((item) => item.id)).toEqual(['references']);
    expect(assistants?.items.map((item) => item.id)).toEqual(['assistants']);
    expect(assistants?.items[0].labelKey).toBe('common.navigation.assistants');
  });

  it('exposes every working studio and collaboration route', () => {
    expect(isNavigable(ROUTE_STATUS.scientificData)).toBe(true);
    // Figure was folded into scientific data; /figure is only a legacy redirect.
    expect('figure' in ROUTE_STATUS).toBe(false);
    expect(isNavigable(ROUTE_STATUS.latex)).toBe(true);
    expect(isNavigable(ROUTE_STATUS.presentation)).toBe(true);
    expect(isNavigable(ROUTE_STATUS.teams)).toBe(true);
  });

  it('resolves every navigation label key in English', () => {
    const keys: string[] = [];
    for (const group of NAVIGATION_GROUPS) {
      keys.push(group.labelKey);
      for (const item of group.items) keys.push(item.labelKey);
    }
    keys.push(SETTINGS_NAV_ITEM.labelKey);
    for (const key of keys) {
      expect(resolvesInEnglish(key), `missing i18n key: ${key}`).toBe(true);
    }
  });
});
