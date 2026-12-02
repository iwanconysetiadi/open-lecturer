/**
 * Capability status for navigation and route registries.
 *
 * `planned` and `unavailable` entries are intentionally hidden from navigation:
 * the academic cowork plan forbids dead destinations. An entry becomes visible
 * once its route has a working flow (`partial` or `ready`).
 */
export type CapabilityStatus = 'ready' | 'partial' | 'planned' | 'unavailable';

const NAVIGABLE_STATUSES: ReadonlySet<CapabilityStatus> = new Set<CapabilityStatus>(['ready', 'partial']);

/** Whether a route with this status may be exposed in navigation. */
export function isNavigable(status: CapabilityStatus): boolean {
  return NAVIGABLE_STATUSES.has(status);
}
