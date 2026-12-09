import { Book, BookOne, FileCode, FolderOpen, Help, Info, Peoples, Setting } from '@icon-park/react';
import React from 'react';
import generated from './helpContent.generated.json';

export type HelpCategoryId =
  | 'start'
  | 'workspaces'
  | 'studios'
  | 'references'
  | 'collaboration'
  | 'settings'
  | 'tutorials'
  | 'support';

export type HelpCalloutKind = 'note' | 'tip' | 'important' | 'warning';

export type HelpCategory = {
  id: HelpCategoryId;
  labelKey: string;
  icon: React.ReactElement;
};

export type HelpArticleSection = {
  id: string;
  title: string;
  markdown: string;
};

export type HelpArticle = {
  id: string;
  order: number;
  category: HelpCategoryId;
  route?: string;
  title: string;
  summary: string;
  keywords: string[];
  related: string[];
  sections: HelpArticleSection[];
  searchText: string;
};

export type HelpTranslate = (key: string, options?: Record<string, unknown>) => string;

type GeneratedArticle = Omit<HelpArticle, 'sections'> & {
  sections: Array<{ title: string; markdown: string }>;
};

type GeneratedBundle = {
  version: string;
  defaultLocale: string;
  locales: Record<string, { articles: GeneratedArticle[] }>;
};

const BUNDLE = generated as unknown as GeneratedBundle;

/** App version the bundled guides were generated for. */
export function getHelpVersion(): string {
  return BUNDLE.version;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: 'start', labelKey: 'settings.help.categories.start', icon: <Help /> },
  { id: 'workspaces', labelKey: 'settings.help.categories.workspaces', icon: <FolderOpen /> },
  { id: 'studios', labelKey: 'settings.help.categories.studios', icon: <FileCode /> },
  { id: 'references', labelKey: 'settings.help.categories.references', icon: <Book /> },
  { id: 'collaboration', labelKey: 'settings.help.categories.collaboration', icon: <Peoples /> },
  { id: 'settings', labelKey: 'settings.help.categories.settings', icon: <Setting /> },
  { id: 'tutorials', labelKey: 'settings.help.categories.tutorials', icon: <BookOne /> },
  { id: 'support', labelKey: 'settings.help.categories.support', icon: <Info /> },
];

const withSectionIds = (article: GeneratedArticle): HelpArticle => ({
  ...article,
  sections: article.sections.map((section, index) => ({
    ...section,
    id: `${article.id}-section-${index}`,
  })),
});

/**
 * Load Help articles for an app locale (for example `id-ID`).
 * Missing translations fall back to the default locale article by article.
 */
export function getHelpArticles(locale: string): HelpArticle[] {
  const language = locale.split('-')[0];
  const localized = BUNDLE.locales[language]?.articles ?? [];
  const fallback = BUNDLE.locales[BUNDLE.defaultLocale]?.articles ?? [];
  const byId = new Map(fallback.map((article) => [article.id, article]));

  for (const article of localized) {
    byId.set(article.id, article);
  }

  return [...byId.values()].toSorted((left, right) => left.order - right.order).map(withSectionIds);
}

/** Icon lookup for article cards and detail headers. */
export const HELP_ARTICLE_ICONS: Record<HelpCategoryId, React.ReactElement> = {
  start: <Help />,
  workspaces: <FolderOpen />,
  studios: <FileCode />,
  references: <Book />,
  collaboration: <Peoples />,
  settings: <Setting />,
  tutorials: <BookOne />,
  support: <Info />,
};
