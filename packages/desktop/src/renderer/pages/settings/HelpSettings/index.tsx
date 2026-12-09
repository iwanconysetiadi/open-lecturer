import { Button, Input, Message, Select } from '@arco-design/web-react';
import { DoubleLeft, List, MessageOne, Search } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import SettingsPageWrapper from '../components/SettingsPageWrapper';
import SettingsPageHeader from '../components/SettingsPageHeader';
import { HelpArticleAside, HelpHomeAside } from './HelpAside';
import HelpArticleView from './HelpArticleView';
import HelpHomeView from './HelpHomeView';
import HelpSidebar from './HelpSidebar';
import styles from './HelpSettings.module.css';
import { getHelpArticles, getHelpVersion, HELP_CATEGORIES, type HelpArticle } from './helpContent';

const NAV_COLLAPSED_KEY = 'help.navCollapsed';
const SUGGESTED_IDS = ['overview', 'setup', 'troubleshooting'];

function matchesQuery(article: HelpArticle, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = `${article.title} ${article.summary} ${article.searchText}`.toLowerCase();
  return haystack.includes(needle);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Keep section deep links inside the hash route used by HashRouter. */
function withSectionLink(href: string, sectionId: string): string {
  const [base, hash = ''] = href.split('#');
  if (!hash) {
    const url = new URL(href);
    url.searchParams.set('section', sectionId);
    return url.toString();
  }
  const [pathPart, query = ''] = hash.split('?');
  const params = new URLSearchParams(query);
  params.set('section', sectionId);
  return `${base}#${pathPart}?${params.toString()}`;
}

const Highlight: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const pattern = new RegExp(`(${escapeRegExp(needle)})`, 'ig');
  return (
    <>
      {text.split(pattern).map((part, index) =>
        part.toLowerCase() === needle.toLowerCase() ? (
          <mark key={index} className={styles.mark}>
            {part}
          </mark>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        )
      )}
    </>
  );
};

const HelpSettings: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { articleId } = useParams<{ articleId?: string }>();
  const [searchParams] = useSearchParams();
  const sectionParam = searchParams.get('section');
  const version = getHelpVersion();
  const [query, setQuery] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [activeResult, setActiveResult] = useState(0);
  const [navCollapsed, setNavCollapsed] = useState(() => {
    try {
      return localStorage.getItem(NAV_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [activeSectionId, setActiveSectionId] = useState<string>();
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const articles = useMemo(() => getHelpArticles(i18n.language), [i18n.language]);

  const selected = useMemo(
    () => (articleId ? articles.find((item) => item.id === articleId) : undefined),
    [articleId, articles]
  );
  const category = useMemo(
    () => (selected ? HELP_CATEGORIES.find((item) => item.id === selected.category) : undefined),
    [selected]
  );

  const matchIds = useMemo(
    () => new Set(articles.filter((item) => matchesQuery(item, query)).map((item) => item.id)),
    [articles, query]
  );

  const results = useMemo(
    () => (query.trim() ? articles.filter((item) => matchIds.has(item.id)) : []),
    [articles, matchIds, query]
  );

  const relatedArticles = useMemo(
    () =>
      selected
        ? selected.related
            .map((id) => articles.find((article) => article.id === id))
            .filter((article): article is HelpArticle => Boolean(article))
        : [],
    [articles, selected]
  );

  const suggestedArticles = useMemo(
    () => SUGGESTED_IDS.map((id) => articles.find((article) => article.id === id)).filter(Boolean) as HelpArticle[],
    [articles]
  );

  const selectedIndex = selected ? articles.findIndex((item) => item.id === selected.id) : -1;
  const previousArticle = selectedIndex > 0 ? articles[selectedIndex - 1] : undefined;
  const nextArticle =
    selectedIndex >= 0 && selectedIndex < articles.length - 1 ? articles[selectedIndex + 1] : undefined;

  const isSearching = query.trim().length > 0;
  const showToc = !isSearching;

  useEffect(() => {
    setActiveResult(0);
  }, [query]);

  useEffect(() => {
    setActiveSectionId(selected?.sections[0]?.id);
  }, [selected]);

  useEffect(() => {
    if (!selected || !sectionParam) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(sectionParam)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [sectionParam, selected]);

  useEffect(() => {
    const focusSearch = () => {
      const input = searchWrapRef.current?.querySelector('input');
      input?.focus();
      input?.select();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        focusSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openArticle = useCallback(
    (id: string) => {
      setQuery('');
      navigate(`/settings/help/${id}`);
    },
    [navigate]
  );

  const backHome = useCallback(() => {
    setQuery('');
    navigate('/settings/help');
  }, [navigate]);

  const activeSection = selected?.sections.find((section) => section.id === activeSectionId);

  const askNora = useCallback(() => {
    const context = selected
      ? [
          category ? t(category.labelKey) : '',
          selected.title,
          selected.summary,
          activeSection?.title ?? '',
          selected.searchText.slice(0, 1500),
        ]
          .filter(Boolean)
          .join('\n')
      : t('settings.help.description');
    navigate('/guid', {
      state: { prefillPrompt: `${t('settings.help.askNoraPrompt')}\n\n${context}` },
    });
  }, [activeSection?.title, category, navigate, selected, t]);

  const copyLink = useCallback(() => {
    const clipboard = navigator.clipboard;
    if (!clipboard) {
      Message.error(t('common.failed'));
      return;
    }
    clipboard
      .writeText(window.location.href)
      .then(() => Message.success(t('settings.help.linkCopied')))
      .catch(() => Message.error(t('common.failed')));
  }, [t]);

  const copySectionLink = useCallback(
    (sectionId: string) => {
      const clipboard = navigator.clipboard;
      if (!clipboard) {
        Message.error(t('common.failed'));
        return;
      }
      clipboard
        .writeText(withSectionLink(window.location.href, sectionId))
        .then(() => Message.success(t('settings.help.sectionLinkCopied')))
        .catch(() => Message.error(t('common.failed')));
    },
    [t]
  );

  const askNoraWithQuery = useCallback(
    (searchQuery: string) => {
      const context = [t('settings.help.searchResults', { query: searchQuery }), t('settings.help.noResults')].join(
        '\n'
      );
      navigate('/guid', { state: { prefillPrompt: `${t('settings.help.askNoraPrompt')}\n\n${context}` } });
    },
    [navigate, t]
  );

  const toggleCategory = useCallback((categoryId: string) => {
    setCollapsedCategories((current) => {
      const updated = new Set(current);
      if (updated.has(categoryId)) updated.delete(categoryId);
      else updated.add(categoryId);
      return updated;
    });
  }, []);

  const toggleNav = useCallback(() => {
    setNavCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(NAV_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  const onSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setQuery('');
      return;
    }
    if (!isSearching) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveResult((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveResult((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = results[activeResult] ?? results[0];
      if (target) openArticle(target.id);
    }
  };

  const shortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

  return (
    <SettingsPageWrapper contentClassName='max-w-none md:max-w-none'>
      <SettingsPageHeader
        data-testid='help-topbar'
        title={t('settings.help.title')}
        context={
          <>
            <span className={styles.navToggle}>
              <div
                role='button'
                tabIndex={0}
                className={styles.iconButton}
                aria-label={navCollapsed ? t('settings.help.showNavigation') : t('settings.help.hideNavigation')}
                title={navCollapsed ? t('settings.help.showNavigation') : t('settings.help.hideNavigation')}
                data-testid='help-nav-toggle'
                onClick={toggleNav}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleNav();
                  }
                }}
              >
                {navCollapsed ? <List theme='outline' size={16} /> : <DoubleLeft theme='outline' size={16} />}
              </div>
            </span>

            <div className={styles.headerSearch} ref={searchWrapRef}>
              <Input
                allowClear
                prefix={<Search size={15} />}
                suffix={<span className={styles.kbd}>{shortcut}</span>}
                placeholder={t('settings.help.searchPlaceholder')}
                aria-label={t('settings.help.searchPlaceholder')}
                value={query}
                onChange={setQuery}
                onKeyDown={onSearchKeyDown}
                data-testid='help-search'
              />
            </div>

            <span className={styles.headerMeta}>
              {t('settings.help.articleCount', { total: articles.length })} ·{' '}
              {t('settings.help.versionLabel', { version })}
            </span>
          </>
        }
        actions={
          <Button
            type='text'
            size='small'
            icon={<MessageOne size={14} />}
            className={styles.askNora}
            onClick={askNora}
            data-testid='help-ask-nora'
          >
            <span className='hidden sm:inline'>{t('settings.help.askNora')}</span>
          </Button>
        }
      />
      <div className={styles.workspace} data-testid='help-workspace'>
        <div
          className={styles.layout}
          data-nav={String(!navCollapsed)}
          data-toc={String(showToc)}
          data-testid='help-layout'
        >
          {!navCollapsed ? (
            <HelpSidebar
              t={t}
              articles={articles}
              selectedId={selected?.id}
              query={query}
              matchIds={matchIds}
              collapsed={collapsedCategories}
              onToggleCategory={toggleCategory}
              onOpenArticle={openArticle}
            />
          ) : null}

          <main className={styles.articlePane}>
            <div className={styles.mobilePicker}>
              <Select
                className='w-full'
                value={selected?.id}
                placeholder={t('settings.help.jumpToArticle')}
                aria-label={t('settings.help.jumpToArticle')}
                onChange={(value) => openArticle(value as string)}
                data-testid='help-mobile-select'
              >
                {HELP_CATEGORIES.map((item) => (
                  <Select.OptGroup key={item.id} label={t(item.labelKey)}>
                    {articles
                      .filter((article) => article.category === item.id)
                      .map((article) => (
                        <Select.Option key={article.id} value={article.id}>
                          {article.title}
                        </Select.Option>
                      ))}
                  </Select.OptGroup>
                ))}
              </Select>
            </div>

            {isSearching ? (
              <section data-testid='help-results'>
                <h1 className={styles.resultsHeader}>{t('settings.help.searchResults', { query: query.trim() })}</h1>
                <p className={styles.resultsMeta}>{t('settings.help.matchCount', { total: results.length })}</p>
                {results.length === 0 ? (
                  <div className={styles.emptyState} data-testid='help-empty'>
                    <Search size={18} />
                    <span>{t('settings.help.noResults')}</span>
                    <div className={styles.emptySuggestions}>
                      <span className={styles.emptyHint}>{t('settings.help.tryInstead')}</span>
                      <div className={styles.emptyActions}>
                        {suggestedArticles.map((article) => (
                          <Button
                            key={article.id}
                            size='small'
                            type='outline'
                            data-testid={`help-suggestion-${article.id}`}
                            onClick={() => openArticle(article.id)}
                          >
                            {article.title}
                          </Button>
                        ))}
                        <Button
                          size='small'
                          type='text'
                          icon={<MessageOne size={14} />}
                          data-testid='help-ask-about-query'
                          onClick={() => askNoraWithQuery(query.trim())}
                        >
                          {t('settings.help.askNora')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={styles.resultsList}>
                    {results.map((article, index) => {
                      const articleCategory = HELP_CATEGORIES.find((item) => item.id === article.category);
                      return (
                        <div
                          key={article.id}
                          role='button'
                          tabIndex={0}
                          data-testid={`help-result-${article.id}`}
                          data-help-result-active={index === activeResult ? 'true' : undefined}
                          className={`${styles.result} ${index === activeResult ? styles.resultActive : ''}`}
                          onClick={() => openArticle(article.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              openArticle(article.id);
                            }
                          }}
                        >
                          <div className={styles.resultCategory}>
                            {articleCategory ? <Highlight text={t(articleCategory.labelKey)} query={query} /> : null}
                          </div>
                          <div className={styles.resultTitle}>
                            <Highlight text={article.title} query={query} />
                          </div>
                          <div className={styles.resultSummary}>
                            <Highlight text={article.summary} query={query} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : selected ? (
              <HelpArticleView
                article={selected}
                category={category}
                t={t}
                previous={previousArticle}
                next={nextArticle}
                related={relatedArticles}
                onBackHome={backHome}
                onOpenPage={() => {
                  if (selected.route) navigate(selected.route);
                }}
                onCopyLink={copyLink}
                onCopySectionLink={copySectionLink}
                onOpenArticle={openArticle}
              />
            ) : (
              <HelpHomeView t={t} articles={articles} onOpenArticle={openArticle} onAsk={askNora} />
            )}
          </main>

          {selected ? (
            <HelpArticleAside
              sections={selected.sections}
              t={t}
              category={category}
              route={selected.route}
              onCopyLink={copyLink}
              onActiveSectionChange={setActiveSectionId}
            />
          ) : !isSearching ? (
            <HelpHomeAside t={t} articles={articles} onOpenArticle={openArticle} onAsk={askNora} />
          ) : null}
        </div>
      </div>
    </SettingsPageWrapper>
  );
};

export default HelpSettings;
