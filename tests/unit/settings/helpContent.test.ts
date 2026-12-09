import { describe, expect, it } from 'vitest';
import generated from '@/renderer/pages/settings/HelpSettings/helpContent.generated.json';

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
});
