import { ROUTE_PATHS, type NavigationGroup, type NavigationGroupId, type NavigationItem } from '@renderer/config';

export type TopMenuEntry =
  | { kind: 'link'; groupId: NavigationGroupId; item: NavigationItem }
  | { kind: 'menu'; groupId: NavigationGroupId; labelKey: string; items: readonly NavigationItem[] };

/** True when `pathname` is `path` itself or one of its child routes. */
export function isActivePath(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** Group that owns the current route, or null for ungrouped pages (settings, New Chat). */
export function resolveActiveGroup(groups: readonly NavigationGroup[], pathname: string): NavigationGroupId | null {
  const active = groups.find((group) => group.items.some((item) => isActivePath(pathname, ROUTE_PATHS[item.routeId])));
  return active?.id ?? null;
}

/** A one-item group is a direct link in the top menu bar; any other group opens a dropdown. */
export function buildTopMenuEntries(groups: readonly NavigationGroup[]): TopMenuEntry[] {
  return groups.map((group): TopMenuEntry => {
    if (group.items.length === 1) return { kind: 'link', groupId: group.id, item: group.items[0] };
    return { kind: 'menu', groupId: group.id, labelKey: group.labelKey, items: group.items };
  });
}
