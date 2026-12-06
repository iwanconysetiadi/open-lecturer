import { Down, Right } from '@icon-park/react';
import React, { useEffect, useRef } from 'react';
import styles from './HelpSettings.module.css';
import { HELP_ARTICLE_ICONS, HELP_CATEGORIES, type HelpArticle, type HelpTranslate } from './helpContent';

type HelpSidebarProps = {
  t: HelpTranslate;
  articles: HelpArticle[];
  selectedId?: string;
  query: string;
  matchIds: Set<string>;
  collapsed: Set<string>;
  onToggleCategory: (categoryId: string) => void;
  onOpenArticle: (articleId: string) => void;
};

const HelpSidebar: React.FC<HelpSidebarProps> = ({
  t,
  articles,
  selectedId,
  query,
  matchIds,
  collapsed,
  onToggleCategory,
  onOpenArticle,
}) => {
  const isSearching = query.trim().length > 0;
  const activeItemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId]);

  return (
    <nav className={styles.navPane} data-testid='help-sidebar' aria-label={t('settings.help.title')}>
      <div className={styles.navHeader}>
        <span className={styles.navHeaderLabel}>{t('settings.help.browseByArea')}</span>
        <span className={styles.navCount}>{articles.length}</span>
      </div>

      <div>
        {HELP_CATEGORIES.map((category) => {
          const categoryArticles = articles.filter(
            (item) => item.category === category.id && (!isSearching || matchIds.has(item.id))
          );
          if (categoryArticles.length === 0) return null;

          const isCollapsed = !isSearching && collapsed.has(category.id);

          return (
            <section key={category.id} className={styles.navSection}>
              <div
                role='button'
                tabIndex={0}
                aria-expanded={!isCollapsed}
                data-testid={`help-nav-category-${category.id}`}
                className={styles.navCategory}
                onClick={() => onToggleCategory(category.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onToggleCategory(category.id);
                  }
                }}
              >
                <span className={styles.navCategoryIcon}>
                  {React.cloneElement(
                    HELP_ARTICLE_ICONS[category.id] as React.ReactElement<{ theme?: string; size?: string | number }>,
                    { theme: 'outline', size: 14 }
                  )}
                </span>
                <span className={styles.navCategoryLabel}>{t(category.labelKey)}</span>
                <span className={styles.navCategoryCount}>{categoryArticles.length}</span>
                <span className={styles.navChevron}>{isCollapsed ? <Right size={12} /> : <Down size={12} />}</span>
              </div>

              {!isCollapsed ? (
                <ul className={styles.navList}>
                  {categoryArticles.map((item) => {
                    const index = articles.findIndex((candidate) => candidate.id === item.id) + 1;
                    const isActive = item.id === selectedId;
                    return (
                      <li key={item.id}>
                        <div
                          ref={isActive ? activeItemRef : undefined}
                          role='button'
                          tabIndex={0}
                          aria-current={isActive ? 'page' : undefined}
                          data-testid={`help-nav-${item.id}`}
                          className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                          onClick={() => onOpenArticle(item.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onOpenArticle(item.id);
                            }
                          }}
                        >
                          <span className={styles.navNumber}>{String(index).padStart(2, '0')}</span>
                          <span className={styles.navItemTitle}>{item.title}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </nav>
  );
};

export default HelpSidebar;
