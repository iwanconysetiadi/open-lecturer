import routes from './helpRoutes.generated.json';

const ROUTE_TO_ARTICLE = routes as Record<string, string>;
const ROUTES_BY_LENGTH = Object.entries(ROUTE_TO_ARTICLE).toSorted(([left], [right]) => right.length - left.length);

/**
 * Resolve the Help article that documents a route. Exact matches win, then the
 * longest route prefix, so nested pages such as `/projects/42` or
 * `/settings/skills/detail/x` still reach their guide.
 */
export function findHelpArticleIdForPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/u, '') || '/';
  if (clean === '/settings/help' || clean.startsWith('/settings/help/')) return null;
  if (clean === '/settings') return 'settings-overview';

  const exact = ROUTE_TO_ARTICLE[clean];
  if (exact) return exact;

  const prefix = ROUTES_BY_LENGTH.find(([route]) => route !== '/' && clean.startsWith(`${route}/`));
  return prefix?.[1] ?? null;
}
