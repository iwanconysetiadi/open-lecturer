import { Button } from '@arco-design/web-react';
import { MessageOne } from '@icon-park/react';
import React from 'react';
import styles from './HelpSettings.module.css';
import { HELP_CATEGORIES, type HelpArticle, type HelpTranslate } from './helpContent';

type HelpHomeViewProps = {
  t: HelpTranslate;
  articles: HelpArticle[];
  onOpenArticle: (articleId: string) => void;
  onAsk: () => void;
};

const QUICK_LINK_IDS = ['setup', 'first-conversation', 'latex', 'troubleshooting'];

const HelpHomeView: React.FC<HelpHomeViewProps> = ({ t, articles, onOpenArticle, onAsk }) => {
  const quickLinks = QUICK_LINK_IDS.map((id) => articles.find((item) => item.id === id)).filter(
    (item): item is HelpArticle => Boolean(item)
  );

  return (
    <div className={styles.home} data-testid='help-home'>
      <h1 className={styles.homeTitle}>{t('settings.help.homeTitle')}</h1>
      <p className={styles.homeDescription}>{t('settings.help.description')}</p>

      <div className={styles.homeQuickLinks}>
        {quickLinks.map((item) => (
          <Button
            key={item.id}
            size='small'
            type='outline'
            className={styles.quickLink}
            onClick={() => onOpenArticle(item.id)}
          >
            {item.title}
          </Button>
        ))}
        <Button size='small' type='text' icon={<MessageOne size={14} />} className={styles.quickLink} onClick={onAsk}>
          {t('settings.help.askNora')}
        </Button>
      </div>

      {HELP_CATEGORIES.map((category) => {
        const categoryArticles = articles.filter((item) => item.category === category.id);
        if (categoryArticles.length === 0) return null;
        return (
          <section key={category.id} className={styles.homeSection}>
            <h2 className={styles.homeSectionTitle}>
              {t(category.labelKey)}
              <span className='ms-6px text-11px font-400 text-t-tertiary'>{categoryArticles.length}</span>
            </h2>
            <ul className={styles.homeList}>
              {categoryArticles.map((item) => {
                const index = articles.findIndex((candidate) => candidate.id === item.id) + 1;
                return (
                  <li key={item.id}>
                    <div
                      role='button'
                      tabIndex={0}
                      data-testid={`help-home-article-${item.id}`}
                      className={styles.homeLink}
                      onClick={() => onOpenArticle(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onOpenArticle(item.id);
                        }
                      }}
                    >
                      <span className={styles.homeLinkNumber}>{String(index).padStart(2, '0')}</span>
                      <span>{item.title}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <div className={styles.homeNote}>
        <div>{t('settings.help.limitationsNote')}</div>
        <Button type='text' size='mini' className='!h-6 !px-0 !text-12px' onClick={() => onOpenArticle('limitations')}>
          {t('settings.help.readArticle')}
        </Button>
      </div>
    </div>
  );
};

export default HelpHomeView;
