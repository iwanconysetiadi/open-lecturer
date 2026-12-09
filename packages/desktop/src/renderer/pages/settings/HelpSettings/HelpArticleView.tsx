import { Button } from '@arco-design/web-react';
import { ArrowLeft, ArrowRight, Copy } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import HelpMarkdown from './HelpMarkdown';
import styles from './HelpSettings.module.css';
import { type HelpArticle, type HelpCategory, type HelpTranslate } from './helpContent';

type HelpArticleViewProps = {
  article: HelpArticle;
  category?: HelpCategory;
  t: HelpTranslate;
  previous?: HelpArticle;
  next?: HelpArticle;
  related?: HelpArticle[];
  onBackHome: () => void;
  onOpenPage: () => void;
  onCopyLink: () => void;
  onCopySectionLink: (sectionId: string) => void;
  onOpenArticle: (articleId: string) => void;
};

const HelpArticleView: React.FC<HelpArticleViewProps> = ({
  article,
  category,
  t,
  previous,
  next,
  related = [],
  onBackHome,
  onOpenPage,
  onCopyLink,
  onCopySectionLink,
  onOpenArticle,
}) => {
  const overviewSection = article.sections[0]?.title === '' ? article.sections[0] : undefined;

  return (
    <article id={overviewSection?.id} className={styles.article} data-testid='help-article'>
      <nav className={styles.breadcrumb} aria-label='Breadcrumb'>
        <span
          role='button'
          tabIndex={0}
          className={styles.breadcrumbButton}
          onClick={onBackHome}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onBackHome();
            }
          }}
        >
          {t('settings.help.title')}
        </span>
        {category ? (
          <>
            <span className='text-t-quaternary'>/</span>
            <span>{t(category.labelKey)}</span>
          </>
        ) : null}
        <span className='text-t-quaternary'>/</span>
        <span className={styles.breadcrumbCurrent}>{article.title}</span>
      </nav>

      <div className={styles.eyebrow}>{category ? t(category.labelKey) : null}</div>
      <h1 className={styles.title}>{article.title}</h1>
      <p className={styles.summary}>{article.summary}</p>

      <div className={styles.actions}>
        {article.route ? (
          <Button
            type='primary'
            size='small'
            className={styles.actionButton}
            onClick={onOpenPage}
            data-testid='help-open-page'
          >
            {t('settings.help.openPage')}
          </Button>
        ) : null}
        <Button
          type='text'
          size='small'
          icon={<Copy size={14} />}
          className={styles.actionButton}
          onClick={onCopyLink}
          data-testid='help-copy-link'
        >
          {t('settings.help.copyLink')}
        </Button>
      </div>

      <div className={styles.prose}>
        {article.sections.map((section, index) => {
          const isOverview = index === 0 && section.title === '';
          return (
            <section
              key={section.id}
              id={isOverview ? undefined : section.id}
              data-help-section
              className={styles.section}
            >
              {!isOverview ? (
                <div className={styles.sectionHeader}>
                  <h2 className={styles.h2}>{section.title}</h2>
                  <Button
                    type='text'
                    size='mini'
                    className={styles.sectionLink}
                    icon={<Copy size={12} />}
                    aria-label={t('settings.help.copySectionLink')}
                    title={t('settings.help.copySectionLink')}
                    data-testid={`help-copy-section-${section.id}`}
                    onClick={() => onCopySectionLink(section.id)}
                  />
                </div>
              ) : null}
              <HelpMarkdown markdown={section.markdown} t={t} />
            </section>
          );
        })}
      </div>

      {related.length > 0 ? (
        <section className={styles.related} data-testid='help-related'>
          <h2 className={styles.relatedTitle}>{t('settings.help.related')}</h2>
          <div className={styles.relatedList}>
            {related.map((item) => (
              <Button
                key={item.id}
                type='outline'
                size='small'
                className={styles.relatedItem}
                data-testid={`help-related-${item.id}`}
                onClick={() => onOpenArticle(item.id)}
              >
                {item.title}
              </Button>
            ))}
          </div>
        </section>
      ) : null}

      <div className={styles.footerNav}>
        {previous ? (
          <div
            role='button'
            tabIndex={0}
            className={styles.footerLink}
            data-testid='help-prev'
            onClick={() => onOpenArticle(previous.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onOpenArticle(previous.id);
              }
            }}
          >
            <ArrowLeft size={14} className={styles.footerArrow} />
            <div className='min-w-0'>
              <div className={styles.footerMeta}>{t('settings.help.previous')}</div>
              <div className={styles.footerTitle}>{previous.title}</div>
            </div>
          </div>
        ) : (
          <span className={styles.footerSpacer} />
        )}
        {next ? (
          <div
            role='button'
            tabIndex={0}
            className={classNames(styles.footerLink, styles.footerLinkNext)}
            data-testid='help-next'
            onClick={() => onOpenArticle(next.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onOpenArticle(next.id);
              }
            }}
          >
            <div className='min-w-0'>
              <div className={styles.footerMeta}>{t('settings.help.next')}</div>
              <div className={styles.footerTitle}>{next.title}</div>
            </div>
            <ArrowRight size={14} className={styles.footerArrow} />
          </div>
        ) : (
          <span className={styles.footerSpacer} />
        )}
      </div>
    </article>
  );
};

export default HelpArticleView;
