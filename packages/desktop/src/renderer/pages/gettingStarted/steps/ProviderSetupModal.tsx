/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Message, Modal } from '@arco-design/web-react';
import { Copy, Key, LinkOne } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { resolveAgentLogo, useAgentLogos } from '@/renderer/utils/model/agentLogo';
import { openExternalUrl } from '@/renderer/utils/platform';
import type { WizardProvider } from '../providers';
import styles from '../GettingStarted.module.css';

type ProviderSetupModalProps = {
  provider: WizardProvider | null;
  /** Close the dialog; `check` asks the wizard to re-check what is installed. */
  onClose: (check: boolean) => void;
  /** Hand over to the add-model dialog with this platform preset. */
  onUseApiKey: (platform: string) => void;
};

const SUPPORT_URL = 'https://www.threads.com/@openlecturer';
const WEBSITE_URL = 'https://openlecturer.site';

const isWindows = (): boolean => typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);

/**
 * A plain step-by-step guide to get one tool running, shown on top of the wizard.
 * Nothing is installed from here: people follow the steps, come back, and the wizard re-checks.
 */
const ProviderSetupModal: React.FC<ProviderSetupModalProps> = ({ provider, onClose, onUseApiKey }) => {
  const { t } = useTranslation();
  const logos = useAgentLogos();
  const [message, messageContext] = Message.useMessage();

  const logo = provider?.backend ? resolveAgentLogo(logos, { backend: provider.backend }) : null;
  const name = provider?.name ?? '';
  const command = isWindows() ? provider?.windowsInstall : undefined;

  const copyCommand = (text: string): void => {
    navigator.clipboard
      .writeText(text)
      .then(() => message.success(t('guid.gettingStarted.setup.copied')))
      .catch(console.error);
  };

  const openPage = (): void => {
    if (provider?.installUrl) void openExternalUrl(provider.installUrl).catch(console.error);
  };

  const steps: Array<{ key: string; title: string; body?: string; extra?: React.ReactNode }> = [];
  if (command) {
    steps.push({
      key: 'open',
      title: t('guid.gettingStarted.setup.stepOpenTitle'),
      body: t('guid.gettingStarted.setup.stepOpenBody'),
    });
  }
  steps.push({
    key: 'install',
    title: t('guid.gettingStarted.setup.stepInstallTitle', { name }),
    body: command ? t('guid.gettingStarted.setup.stepInstallCommand') : t('guid.gettingStarted.setup.stepInstallPage'),
    extra: command ? (
      <div className={styles.setupCommandRow} data-testid='wizard-setup-command'>
        <code className={styles.setupCommandText}>{command}</code>
        <Button
          size='small'
          shape='round'
          icon={<Copy theme='outline' size='14' />}
          className={styles.setupCopy}
          onClick={() => copyCommand(command)}
          data-testid='wizard-setup-copy'
        >
          {t('guid.gettingStarted.setup.copy')}
        </Button>
      </div>
    ) : undefined,
  });
  steps.push(
    {
      key: 'signin',
      title: t('guid.gettingStarted.setup.stepSignInTitle'),
      body: t('guid.gettingStarted.setup.stepSignInBody', { name }),
    },
    {
      key: 'back',
      title: t('guid.gettingStarted.setup.stepBackTitle'),
      body: t('guid.gettingStarted.setup.stepBackBody'),
    }
  );

  return (
    <>
      {messageContext}
      <Modal
        visible={provider !== null}
        footer={null}
        title={null}
        onCancel={() => onClose(true)}
        className={styles.setupModal}
        style={{ width: 'min(520px, calc(100vw - 32px))' }}
        unmountOnExit
      >
        {provider && (
          <div className={styles.setup} data-testid='wizard-setup'>
            <div className={classNames(styles.logoTile, styles.setupLogo)} aria-hidden='true'>
              {logo ? <img src={logo} alt='' className={styles.logoImage} draggable={false} /> : provider.name[0]}
            </div>
            <h2 className={styles.setupTitle}>{t('guid.gettingStarted.setup.title', { name })}</h2>
            <p className={styles.setupIntro}>{t('guid.gettingStarted.setup.intro', { name })}</p>

            <ol className={styles.guideSteps}>
              {steps.map((step, index) => (
                <li key={step.key} className={styles.guideStep}>
                  <span className={styles.guideNumber}>{index + 1}</span>
                  <div className={styles.guideText}>
                    <div className={styles.guideTitle}>{step.title}</div>
                    {step.body && <div className={styles.guideBody}>{step.body}</div>}
                    {step.extra}
                  </div>
                </li>
              ))}
            </ol>

            {provider.installUrl && (
              <Button
                long
                size='large'
                shape='round'
                className={styles.setupSecondary}
                icon={<LinkOne theme='outline' size='18' />}
                onClick={openPage}
                data-testid='wizard-setup-official'
              >
                {t('guid.gettingStarted.setup.openPage', { name })}
              </Button>
            )}

            <Button
              long
              size='large'
              shape='round'
              type='primary'
              className={classNames(styles.setupPrimary, styles.setupDoneButton)}
              onClick={() => onClose(true)}
              data-testid='wizard-setup-check'
            >
              {t('guid.gettingStarted.setup.check')}
            </Button>

            {provider.apiKey && (
              <>
                <div className={styles.setupOr}>
                  <span>{t('guid.gettingStarted.setup.or')}</span>
                </div>
                <Button
                  long
                  size='large'
                  shape='round'
                  className={styles.setupSecondary}
                  icon={<Key theme='outline' size='18' />}
                  onClick={() => onUseApiKey(provider.apiKey?.platform ?? '')}
                  data-testid='wizard-setup-api-key'
                >
                  {t('guid.gettingStarted.setup.useApiKey')}
                </Button>
                <p className={styles.setupHint}>{t('guid.gettingStarted.setup.apiKeyHint')}</p>
              </>
            )}

            <div className={styles.setupSupport}>
              <span>{t('guid.gettingStarted.setup.support')}</span>
              <Button
                type='text'
                size='mini'
                className={styles.setupSupportLink}
                onClick={() => void openExternalUrl(SUPPORT_URL).catch(console.error)}
                data-testid='wizard-setup-support'
              >
                Threads @openlecturer
              </Button>
              <span aria-hidden='true'>·</span>
              <Button
                type='text'
                size='mini'
                className={styles.setupSupportLink}
                onClick={() => void openExternalUrl(WEBSITE_URL).catch(console.error)}
                data-testid='wizard-setup-website'
              >
                openlecturer.site
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

export default ProviderSetupModal;
