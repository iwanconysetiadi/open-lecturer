import type { CapabilityStatus } from './capabilities';

/**
 * Canonical route paths for the academic cowork surface.
 *
 * Existing routes are still declared in `components/layout/Router.tsx`; the
 * values here must match them until Wave 1 migrates the router onto this
 * registry. New routes are added here first so navigation can reference them
 * without duplicating strings.
 */
export const ROUTE_PATHS = {
  home: '/home',
  projects: '/projects',
  projectDetail: '/projects/:id',
  research: '/research',
  teaching: '/teaching',
  writing: '/writing',
  review: '/review',
  scientificData: '/visualization',
  latex: '/latex',
  presentation: '/presentation',
  references: '/zotero',
  assistants: '/assistants',
  teams: '/team',
  teamDetail: '/team/:id',
  automation: '/scheduled',
  settings: '/settings',
} as const;

/** Page shown at app start, after login, and for the legacy `/home` address (the New Chat page). */
export const DEFAULT_LANDING_PATH = '/guid';

export type RouteId = keyof typeof ROUTE_PATHS;

/**
 * Single source of truth for what is actually reachable. Flip a value to
 * `partial`/`ready` only when the route has a working flow, so the sidebar
 * never exposes a placeholder.
 */
export const ROUTE_STATUS: Record<RouteId, CapabilityStatus> = {
  home: 'partial',
  projects: 'partial',
  projectDetail: 'partial',
  research: 'partial',
  teaching: 'partial',
  writing: 'partial',
  review: 'partial',
  scientificData: 'ready',
  latex: 'partial',
  presentation: 'partial',
  references: 'partial',
  assistants: 'ready',
  teams: 'partial',
  teamDetail: 'ready',
  automation: 'ready',
  settings: 'ready',
};

export function getRouteStatus(id: RouteId): CapabilityStatus {
  return ROUTE_STATUS[id];
}
