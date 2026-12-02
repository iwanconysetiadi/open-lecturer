import { isNavigable } from './capabilities';
import { getRouteStatus, type RouteId } from './routes';

export type NavigationGroupId = 'main' | 'workspaces' | 'studios' | 'resources' | 'collaboration';

/** Icons the shell maps to `@icon-park/react` components. */
export type NavigationIconName =
  | 'Home'
  | 'FolderOpen'
  | 'Experiment'
  | 'BookOne'
  | 'EditName'
  | 'CheckOne'
  | 'ChartLine'
  | 'Pic'
  | 'FileCode'
  | 'Slide'
  | 'Book'
  | 'Robot'
  | 'Peoples'
  | 'Time'
  | 'Setting';

export type NavigationItem = {
  id: string;
  group: NavigationGroupId;
  /** i18n key; resolved by the shell, never rendered raw. */
  labelKey: string;
  /** Icon name mapped to a component by the shell. */
  icon: NavigationIconName;
  routeId: RouteId;
};

export type NavigationGroup = {
  id: NavigationGroupId;
  labelKey: string;
  items: readonly NavigationItem[];
};

/**
 * Sidebar contract from the academic cowork plan. Groups collapse; Settings
 * stays at the bottom and is exported separately.
 *
 * Items whose route is not navigable yet are filtered out by
 * {@link getVisibleNavigationGroups}, so planned studios stay hidden until they
 * have a working flow.
 */
export const NAVIGATION_GROUPS: readonly NavigationGroup[] = [
  {
    id: 'main',
    labelKey: 'common.navigation.groups.main',
    items: [
      { id: 'home', group: 'main', labelKey: 'common.navigation.home', icon: 'Home', routeId: 'home' },
      {
        id: 'projects',
        group: 'main',
        labelKey: 'common.navigation.projects',
        icon: 'FolderOpen',
        routeId: 'projects',
      },
    ],
  },
  {
    id: 'workspaces',
    labelKey: 'common.navigation.groups.workspaces',
    items: [
      {
        id: 'research',
        group: 'workspaces',
        labelKey: 'common.navigation.research',
        icon: 'Experiment',
        routeId: 'research',
      },
      {
        id: 'teaching',
        group: 'workspaces',
        labelKey: 'common.navigation.teaching',
        icon: 'BookOne',
        routeId: 'teaching',
      },
      {
        id: 'writing',
        group: 'workspaces',
        labelKey: 'common.navigation.writing',
        icon: 'EditName',
        routeId: 'writing',
      },
      { id: 'review', group: 'workspaces', labelKey: 'common.navigation.review', icon: 'CheckOne', routeId: 'review' },
    ],
  },
  {
    id: 'studios',
    labelKey: 'common.navigation.groups.studios',
    items: [
      {
        id: 'scientificData',
        group: 'studios',
        labelKey: 'common.visualization.title',
        icon: 'ChartLine',
        routeId: 'scientificData',
      },
      { id: 'figure', group: 'studios', labelKey: 'common.navigation.figure', icon: 'Pic', routeId: 'figure' },
      { id: 'latex', group: 'studios', labelKey: 'common.navigation.latex', icon: 'FileCode', routeId: 'latex' },
      {
        id: 'presentation',
        group: 'studios',
        labelKey: 'common.navigation.presentation',
        icon: 'Slide',
        routeId: 'presentation',
      },
    ],
  },
  {
    id: 'resources',
    labelKey: 'common.navigation.groups.resources',
    items: [
      { id: 'references', group: 'resources', labelKey: 'zotero.library', icon: 'Book', routeId: 'references' },
      {
        id: 'assistants',
        group: 'resources',
        labelKey: 'common.navigation.assistantsSkills',
        icon: 'Robot',
        routeId: 'assistants',
      },
    ],
  },
  {
    id: 'collaboration',
    labelKey: 'common.navigation.groups.collaboration',
    items: [
      { id: 'teams', group: 'collaboration', labelKey: 'team.sider.title', icon: 'Peoples', routeId: 'teams' },
      {
        id: 'automation',
        group: 'collaboration',
        labelKey: 'common.navigation.automation',
        icon: 'Time',
        routeId: 'automation',
      },
    ],
  },
];

/** Settings is rendered in the sidebar footer, not inside a collapsible group. */
export const SETTINGS_NAV_ITEM: Omit<NavigationItem, 'group'> = {
  id: 'settings',
  labelKey: 'common.settings',
  icon: 'Setting',
  routeId: 'settings',
};

/** Items the shell may render right now (status `ready` or `partial`). */
export function getVisibleNavigationItems(): NavigationItem[] {
  return NAVIGATION_GROUPS.flatMap((group) => group.items).filter((item) => isNavigable(getRouteStatus(item.routeId)));
}

/** Groups reduced to their visible items; empty groups are dropped. */
export function getVisibleNavigationGroups(): NavigationGroup[] {
  const visible: NavigationGroup[] = [];
  for (const group of NAVIGATION_GROUPS) {
    const items = group.items.filter((item) => isNavigable(getRouteStatus(item.routeId)));
    if (items.length > 0) visible.push({ id: group.id, labelKey: group.labelKey, items });
  }
  return visible;
}
