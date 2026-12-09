/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const { navigateMock, paramsMock, writeTextMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  paramsMock: vi.fn<() => { articleId?: string }>(() => ({})),
  writeTextMock: vi.fn(() => Promise.resolve()),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useParams: () => paramsMock(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en-US' },
    t: (key: string, options?: Record<string, unknown>) => {
      const templates: Record<string, string> = {
        'settings.help.articleCount': '{{total}} articles',
        'settings.help.matchCount': '{{total}} matches',
        'settings.help.searchResults': 'Results for "{{query}}"',
        'settings.help.overview': 'Overview',
        'settings.help.callouts.important': 'Important',
      };
      return (templates[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_match, name: string) => String(options?.[name] ?? ''));
    },
  }),
}));

vi.mock('@arco-design/web-react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@arco-design/web-react')>();
  return {
    ...actual,
    Message: {
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
      info: vi.fn(),
    },
  };
});

vi.mock('@/renderer/pages/settings/components/SettingsPageWrapper', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div data-testid='settings-page-wrapper'>{children}</div>,
}));

import HelpSettings from '@/renderer/pages/settings/HelpSettings';
import { getHelpArticles } from '@/renderer/pages/settings/HelpSettings/helpContent';

describe('HelpSettings', () => {
  const articles = getHelpArticles('en-US');

  beforeEach(() => {
    vi.clearAllMocks();
    paramsMock.mockReturnValue({});
    localStorage.clear();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  it('renders the wiki home and a sidebar entry for every article', () => {
    render(<HelpSettings />);

    expect(screen.getByTestId('help-home')).toBeInTheDocument();
    expect(screen.getByTestId('help-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('help-home-aside')).toBeInTheDocument();

    for (const article of articles) {
      expect(screen.getByTestId(`help-nav-${article.id}`)).toBeInTheDocument();
    }
  });

  it('filters the tree and shows search results for a query', () => {
    render(<HelpSettings />);

    fireEvent.change(screen.getByTestId('help-search'), { target: { value: 'latex' } });

    expect(screen.getByTestId('help-results')).toBeInTheDocument();
    const result = screen.getByTestId('help-result-latex');
    expect(result).toBeInTheDocument();
    expect(result.querySelector('mark')).toBeInTheDocument();
    expect(screen.queryByTestId('help-nav-teams')).not.toBeInTheDocument();
    expect(screen.queryByTestId('help-home')).not.toBeInTheDocument();
  });

  it('opens the active search result with the keyboard', () => {
    render(<HelpSettings />);

    const search = screen.getByTestId('help-search');
    fireEvent.change(search, { target: { value: 'preset platforms' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(navigateMock).toHaveBeenCalledWith('/settings/help/providers');
  });

  it('collapses and expands the documentation pane', () => {
    render(<HelpSettings />);

    expect(screen.getByTestId('help-sidebar')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('help-nav-toggle'));
    expect(screen.queryByTestId('help-sidebar')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('help-nav-toggle'));
    expect(screen.getByTestId('help-sidebar')).toBeInTheDocument();
  });

  it('shows an empty state when search has no matches', () => {
    render(<HelpSettings />);

    fireEvent.change(screen.getByTestId('help-search'), { target: { value: 'nothing-matches-this' } });

    expect(screen.getByTestId('help-empty')).toBeInTheDocument();
    expect(screen.getByTestId('help-suggestion-overview')).toBeInTheDocument();
    expect(screen.getByTestId('help-ask-about-query')).toBeInTheDocument();
  });

  it('renders related articles and section links on an article', () => {
    paramsMock.mockReturnValue({ articleId: 'latex' });
    const { container } = render(<HelpSettings />);

    expect(screen.getByTestId('help-related')).toBeInTheDocument();
    expect(screen.getByTestId('help-related-presentation')).toBeInTheDocument();
    expect(container.querySelector('[data-testid^="help-copy-section-"]')).not.toBeNull();
  });

  it('opens an article from the sidebar', () => {
    render(<HelpSettings />);

    fireEvent.click(screen.getByTestId('help-nav-overview'));

    expect(navigateMock).toHaveBeenCalledWith('/settings/help/overview');
  });

  it('collapses and expands a sidebar category', () => {
    render(<HelpSettings />);

    expect(screen.getByTestId('help-nav-overview')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('help-nav-category-start'));
    expect(screen.queryByTestId('help-nav-overview')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('help-nav-category-start'));
    expect(screen.getByTestId('help-nav-overview')).toBeInTheDocument();
  });

  it('renders a deep-linked article with its Markdown content and table of contents', () => {
    paramsMock.mockReturnValue({ articleId: 'latex' });
    render(<HelpSettings />);

    expect(screen.getByTestId('help-article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'LaTeX Studio' })).toBeInTheDocument();
    expect(screen.getByTestId('help-toc')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('help-open-page'));
    expect(navigateMock).toHaveBeenCalledWith('/latex');
  });

  it('renders ordered procedures as numbered steps', () => {
    paramsMock.mockReturnValue({ articleId: 'providers' });
    render(<HelpSettings />);

    expect(screen.getByRole('heading', { level: 2, name: 'Add a provider' })).toBeInTheDocument();
    expect(screen.getByText('Choose Add Model, then Add manually.')).toBeInTheDocument();
  });

  it('renders MkDocs admonitions as Help callouts', () => {
    paramsMock.mockReturnValue({ articleId: 'templates' });
    render(<HelpSettings />);

    expect(screen.getByText('Important')).toBeInTheDocument();
    expect(screen.getByText(/The template registry is injected into a team leader's context/)).toBeInTheDocument();
  });

  it('copies a link to the current article', () => {
    paramsMock.mockReturnValue({ articleId: 'latex' });
    render(<HelpSettings />);

    fireEvent.click(screen.getByTestId('help-copy-link'));

    expect(writeTextMock).toHaveBeenCalledWith(window.location.href);
  });

  it('opens a help request with Nora in a new task', () => {
    paramsMock.mockReturnValue({ articleId: 'latex' });
    render(<HelpSettings />);

    fireEvent.click(screen.getByTestId('help-ask-nora'));

    expect(navigateMock).toHaveBeenCalledWith(
      '/guid',
      expect.objectContaining({ state: expect.objectContaining({ prefillPrompt: expect.any(String) }) })
    );
  });

  it('falls back to the home view when the deep link is unknown', () => {
    paramsMock.mockReturnValue({ articleId: 'does-not-exist' });
    render(<HelpSettings />);

    expect(screen.getByTestId('help-home')).toBeInTheDocument();
  });
});
