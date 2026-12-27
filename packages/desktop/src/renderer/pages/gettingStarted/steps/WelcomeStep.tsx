/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Radio } from '@arco-design/web-react';
import { Check, ArrowRightUp } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import appLogo from '@renderer/assets/logos/brand/app.png';
import { openExternalUrl } from '@/renderer/utils/platform';
import { changeLanguage } from '@/renderer/services/i18n';
import styles from '../GettingStarted.module.css';

declare const __APP_VERSION__: string | undefined;

const ICS_URL = 'https://its.id/ics';

/** Languages offered on first launch; the names stay in their own language. */
const LANGUAGES = [
  { code: 'id-ID', name: 'Bahasa Indonesia', region: 'Indonesia' },
  { code: 'en-US', name: 'English', region: 'United States' },
] as const;

const WelcomeStep: React.FC = () => {
  const { t, i18n } = useTranslation();
  const current = i18n.language === 'en-US' ? 'en-US' : 'id-ID';

  const pick = (code: string): void => {
    changeLanguage(code).catch((error: Error) => {
      console.error('Failed to change language:', error);
    });
  };

  return (
    <>
      <div className={styles.welcome} data-testid='wizard-welcome'>
        <div className={styles.welcomeIntro}>
          <span className={styles.welcomeLogo}>
            <img src={appLogo} alt='Open Lecturer' draggable={false} />
          </span>
          <div className={styles.welcomeEyebrow}>{t('guid.gettingStarted.welcome.eyebrow')}</div>
          <h1 className={styles.welcomeTitle}>Open Lecturer</h1>
          <p className={styles.welcomeSubtitle}>{t('guid.gettingStarted.welcome.subtitle')}</p>
        </div>

        <div className={styles.welcomeDivider} aria-hidden='true' />

        <div className={styles.welcomeLanguage}>
          <div className={styles.languageTitle}>{t('guid.gettingStarted.welcome.languageTitle')}</div>
          <div className={styles.languageHint}>{t('guid.gettingStarted.welcome.languageHint')}</div>
          <Radio.Group value={current} onChange={pick} className={styles.languageList}>
            {LANGUAGES.map((language) => (
              <Radio key={language.code} value={language.code} className={styles.languageRadio}>
                {({ checked }: { checked: boolean }) => (
                  <div
                    className={classNames(styles.languageCard, checked && styles.languageCardActive)}
                    data-testid={`wizard-language-${language.code}`}
                  >
                    <div className={styles.languageText}>
                      <span className={styles.languageName}>{language.name}</span>
                      <span className={styles.languageRegion}>{language.region}</span>
                    </div>
                    <span className={styles.languageCheck}>{checked && <Check theme='filled' size='14' />}</span>
                  </div>
                )}
              </Radio>
            ))}
          </Radio.Group>
        </div>
      </div>
      <div className={styles.welcomeCredits} data-testid='wizard-credits'>
        <span className={styles.creditsBy}>
          {t('guid.gettingStarted.welcome.credits')}{' '}
          <Button
            type='text'
            shape='round'
            size='small'
            className={styles.creditsChip}
            data-testid='wizard-credits-link'
            onClick={() => void openExternalUrl(ICS_URL).catch(console.error)}
          >
            <span className={styles.creditsBrand}>ICS</span>
            <ArrowRightUp theme='outline' size='14' strokeWidth={4} fill='#fff' />
          </Button>
        </span>
        <span className={styles.creditsDivider} aria-hidden='true' />
        <span className={styles.creditsYear}>© {new Date().getFullYear()}</span>
        {typeof __APP_VERSION__ !== 'undefined' && (
          <span className={styles.creditsVersion} data-testid='wizard-version'>
            V{__APP_VERSION__.split('.').slice(0, 2).join('.')}
          </span>
        )}
      </div>
    </>
  );
};

export default WelcomeStep;
