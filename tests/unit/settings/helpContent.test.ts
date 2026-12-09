import { describe, expect, it } from 'vitest';
import generated from '@/renderer/pages/settings/HelpSettings/helpContent.generated.json';
import { ROUTE_PATHS } from '@/renderer/config/routes';

type GeneratedArticle = {
  id: string;
  order: number;
  category: string;
  route?: string;
  title: string;
  summary: string;
  sections: Array<{ title: string; markdown: string }>;
  searchText: string;
};

type GeneratedBundle = {
  defaultLocale: string;
  locales: Record<string, { articles: GeneratedArticle[] }>;
};

const bundle = generated as unknown as GeneratedBundle;
const CATEGORIES = new Set([
  'start',
  'workspaces',
  'studios',
  'references',
  'collaboration',
  'settings',
  'tutorials',
  'support',
]);

/** Routes declared directly in the router rather than the navigation registry. */
const ROUTER_ONLY_ROUTES = new Set(['/guid']);

/** Settings pages are nested under a single sidebar route, so list them explicitly. */
const SETTINGS_PAGE_ROUTES = new Set([
  '/settings/agent',
  '/settings/model',
  '/settings/skills',
  '/settings/tools',
  '/settings/templates',
  '/settings/appearance',
  '/settings/help',
]);

const APPLICATION_ROUTES = new Set<string>([
  ...Object.values(ROUTE_PATHS),
  ...ROUTER_ONLY_ROUTES,
  ...SETTINGS_PAGE_ROUTES,
]);

describe('generated help content', () => {
  it('contains the English and Indonesian bundles', () => {
    expect(bundle.defaultLocale).toBe('en');
    expect(Object.keys(bundle.locales).toSorted()).toEqual(['en', 'id']);
    expect(bundle.locales.en.articles).toHaveLength(40);
    expect(bundle.locales.id.articles).toHaveLength(40);
  });

  it('keeps article metadata and order valid', () => {
    for (const [locale, { articles }] of Object.entries(bundle.locales)) {
      const ids = new Set<string>();
      const orders = new Set<number>();

      for (const article of articles) {
        expect(article.id, `${locale} id`).toBeTruthy();
        expect(article.title, `${locale}/${article.id} title`).toBeTruthy();
        expect(article.summary, `${locale}/${article.id} summary`).toBeTruthy();
        expect(CATEGORIES.has(article.category), `${locale}/${article.id} category`).toBe(true);
        expect(Number.isFinite(article.order), `${locale}/${article.id} order`).toBe(true);
        expect(article.searchText, `${locale}/${article.id} searchText`).toBeTruthy();
        expect(ids.has(article.id), `${locale} duplicate id ${article.id}`).toBe(false);
        expect(orders.has(article.order), `${locale} duplicate order ${article.order}`).toBe(false);
        ids.add(article.id);
        orders.add(article.order);
      }

      expect([...orders].toSorted((left, right) => left - right)).toEqual(
        Array.from({ length: articles.length }, (_, index) => index + 1)
      );
    }
  });

  it('splits every article into readable sections', () => {
    for (const [locale, { articles }] of Object.entries(bundle.locales)) {
      for (const article of articles) {
        expect(article.sections.length, `${locale}/${article.id}`).toBeGreaterThan(0);
        for (const section of article.sections) {
          expect(section.markdown.trim(), `${locale}/${article.id}/${section.title}`).toBeTruthy();
        }
      }
    }
  });

  it('keeps Markdown syntax out of the search text', () => {
    for (const { articles } of Object.values(bundle.locales)) {
      for (const article of articles) {
        expect(article.searchText).not.toMatch(/^##\s/m);
        expect(article.searchText).not.toContain('```');
        expect(article.searchText).not.toContain('!!!');
      }
    }
  });

  it('points every documented page at a real application route', () => {
    for (const [locale, { articles }] of Object.entries(bundle.locales)) {
      for (const article of articles) {
        if (!article.route) continue;
        expect(APPLICATION_ROUTES.has(article.route), `${locale}/${article.id} route ${article.route}`).toBe(true);
      }
    }
  });

  it('keeps article ids, order, and routes identical across locales', () => {
    const byLocale = Object.entries(bundle.locales).map(([locale, { articles }]) => ({
      locale,
      articles: articles.map((article) => ({
        id: article.id,
        order: article.order,
        route: article.route ?? null,
      })),
    }));
    const [reference, ...rest] = byLocale;
    for (const candidate of rest) {
      expect(candidate.articles, `${candidate.locale} vs ${reference.locale}`).toEqual(reference.articles);
    }
  });
});
