import { Button } from '@arco-design/web-react';
import { Copy, MessageOne } from '@icon-park/react';
import React, { useEffect, useState } from 'react';
import styles from './HelpSettings.module.css';
import { type HelpArticle, type HelpArticleSection, type HelpCategory, type HelpTranslate } from './helpContent';

type HelpArticleAsideProps = {
  sections: HelpArticleSection[];
  t: HelpTranslate;
  category?: HelpCategory;
  route?: string;
  onCopyLink: () => void;
  onActiveSectionChange?: (sectionId: string) => void;
};

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

export const HelpArticleAside: React.FC<HelpArticleAsideProps> = ({
  sections,
  t,
  category,
  route,
  onCopyLink,
  onActiveSectionChange,
}) => {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? '');

  useEffect(() => {
    setActiveId(sections[0]?.id ?? '');

    const sectionElements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (sectionElements.length === 0) return;

    let frame = 0;
    const compute = () => {
      frame = 0;
      const tops = sectionElements.map((element) => ({
        id: element.id,
        top: element.getBoundingClientRect().top,
      }));
      // jsdom reports 0 for every rect; keep the first section active there.
      if (tops.every((entry) => entry.top === 0)) {
        setActiveId(sectionElements[0].id);
        return;
      }
      const offset = 96;
      let current = sectionElements[0].id;
      for (const entry of tops) {
        if (entry.top <= offset) current = entry.id;
      }
      setActiveId(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };

    const container = document.querySelector('.settings-page-wrapper');
    const target: HTMLElement | Window = container instanceof HTMLElement ? container : window;
    target.addEventListener('scroll', onScroll, { passive: true });
    compute();

    return () => {
      target.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  useEffect(() => {
    if (activeId) onActiveSectionChange?.(activeId);
  }, [activeId, onActiveSectionChange]);

  return (
    <nav className={styles.tocPane} data-testid='help-toc' aria-label={t('settings.help.onThisPage')}>
      <div className={styles.tocLabel}>{t('settings.help.onThisPage')}</div>
      <ul className={styles.tocList}>
        {sections.map((section) => {
          const isActive = section.id === activeId;
          return (
            <li key={section.id}>
              <div
                role='button'
                tabIndex={0}
                aria-current={isActive ? 'location' : undefined}
                className={`${styles.tocItem} ${isActive ? styles.tocItemActive : ''}`}
                onClick={() => scrollToSection(section.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    scrollToSection(section.id);
                  }
                }}
              >
                {section.title || t('settings.help.overview')}
              </div>
            </li>
          );
        })}
      </ul>

      <div className={styles.pageInfo}>
        {category ? (
          <div className={styles.pageInfoRow}>
            <div className={styles.pageInfoLabel}>{t('settings.help.categoryLabel')}</div>
            <div className={styles.pageInfoValue}>{t(category.labelKey)}</div>
          </div>
        ) : null}
        {route ? (
          <div className={styles.pageInfoRow}>
            <div className={styles.pageInfoLabel}>{t('settings.help.documentedPage')}</div>
            <div className={styles.pageInfoValue}>
              <code className={`${styles.code} ${styles.pageInfoPath}`}>{route}</code>
            </div>
          </div>
        ) : null}
        <Button type='text' size='mini' icon={<Copy size={12} />} className={styles.copyLink} onClick={onCopyLink}>
          {t('settings.help.copyLink')}
        </Button>
      </div>
    </nav>
  );
};

type HelpHomeAsideProps = {
  t: HelpTranslate;
  articles: HelpArticle[];
  onOpenArticle: (articleId: string) => void;
  onAsk: () => void;
};

const QUICK_IDS = ['overview', 'setup', 'providers', 'agents', 'skills', 'limitations'];

export const HelpHomeAside: React.FC<HelpHomeAsideProps> = ({ t, articles, onOpenArticle, onAsk }) => (
  <nav className={styles.tocPane} data-testid='help-home-aside' aria-label={t('settings.help.quickLinks')}>
    <div className={styles.tocLabel}>{t('settings.help.quickLinks')}</div>
    <ul className={styles.quickLinks}>
      {QUICK_IDS.map((id) => {
        const article = articles.find((item) => item.id === id);
        if (!article) return null;
        return (
          <li key={id}>
            <div
              role='button'
              tabIndex={0}
              className={styles.quickLinkItem}
              onClick={() => onOpenArticle(id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpenArticle(id);
                }
              }}
            >
              {article.title}
            </div>
          </li>
        );
      })}
    </ul>

    <div className={styles.helpBox}>
      <p className={styles.helpBoxText}>{t('settings.help.stillStuck')}</p>
      <Button type='text' size='mini' icon={<MessageOne size={12} />} onClick={onAsk}>
        {t('settings.help.askNora')}
      </Button>
    </div>
  </nav>
);
