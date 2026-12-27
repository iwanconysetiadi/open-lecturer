/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Modal } from '@arco-design/web-react';
import { CheckOne, Help, Key, Lightning, Plus, Terminal } from '@icon-park/react';
import classNames from 'classnames';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ManagedAgent } from '@/renderer/utils/model/agentTypes';
import { useProvidersQuery } from '@/renderer/hooks/agent/useModelProviderList';
import type { IProvider } from '@/common/config/storage';
import { resolveAgentLogo, useAgentLogos, type AgentLogoMap } from '@/renderer/utils/model/agentLogo';
import { WIZARD_PROVIDERS, type WizardProvider } from '../providers';
import styles from '../GettingStarted.module.css';

type ConnectStepProps = {
  agents: ManagedAgent[];
  /** Set up this tool right here (install it, or add its API key). */
  onSetup: (provider: WizardProvider) => void;
  onAddModel: (platform?: string) => void;
};

const isReady = (agents: ManagedAgent[], provider: WizardProvider, providers: IProvider[] = []): boolean => {
  // Ready either through the installed tool or through a saved API key for the same service.
  const hasTool =
    provider.backend !== null &&
    agents.some((agent) => agent.backend === provider.backend && agent.installed && agent.status !== 'missing');
  if (hasTool) return true;
  if (!provider.apiKey) return false;
  const { host } = provider.apiKey;
  return providers.some((saved) => saved.base_url?.includes(host) && Boolean(saved.api_key));
};

/** Number of providers that are ready to use right now. */
export const countReadyProviders = (agents: ManagedAgent[], providers: IProvider[] = []): number =>
  WIZARD_PROVIDERS.filter((provider) => isReady(agents, provider, providers)).length;

/** Vercel has no agent in the catalog, so its mark is drawn inline. */
const VercelMark: React.FC = () => (
  <svg width='20' height='20' viewBox='0 0 76 65' fill='currentColor' aria-hidden='true'>
    <path d='M37.5274 0L75.0548 65H0L37.5274 0Z' />
  </svg>
);

/** The tool's real brand logo from the backend catalog; a lettered tile only as a last resort. */
const ProviderLogo: React.FC<{ provider: WizardProvider; logos: AgentLogoMap }> = ({ provider, logos }) => {
  const url = provider.backend ? resolveAgentLogo(logos, { backend: provider.backend }) : null;
  return (
    <div className={styles.logoTile} aria-hidden='true'>
      {url ? (
        <img src={url} alt='' className={styles.logoImage} draggable={false} />
      ) : provider.id === 'vercel' ? (
        <VercelMark />
      ) : (
        <span style={{ color: provider.color }}>{provider.name[0]}</span>
      )}
    </div>
  );
};

const ConnectStep: React.FC<ConnectStepProps> = ({ agents, onSetup, onAddModel }) => {
  const { t } = useTranslation();
  const logos = useAgentLogos();
  const { data: savedProviders } = useProvidersQuery();
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <>
      <div className={styles.grid} data-testid='wizard-connect-grid'>
        {WIZARD_PROVIDERS.map((provider) => {
          const ready = isReady(agents, provider, savedProviders);
          return (
            <div key={provider.id} className={classNames(styles.card, ready && styles.cardReady)}>
              <ProviderLogo provider={provider} logos={logos} />
              <div className={styles.cardName}>{provider.name}</div>
              <div className={styles.cardVendor}>{t(`guid.gettingStarted.providers.${provider.vendorKey}`)}</div>
              <div className={styles.cardFoot}>
                {ready ? (
                  <span className={classNames(styles.chip, styles.chipReady)}>
                    <CheckOne theme='filled' size='13' />
                    {t('guid.gettingStarted.connect.ready')}
                  </span>
                ) : (
                  <Button size='mini' shape='round' className={styles.chipButton} onClick={() => onSetup(provider)}>
                    {t('guid.gettingStarted.connect.install')}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
        <div className={classNames(styles.card, styles.cardAdd)}>
          <div className={classNames(styles.logoTile, styles.addTile)} aria-hidden='true'>
            <Plus theme='outline' size='22' strokeWidth={3} />
          </div>
          <div className={styles.cardName}>{t('guid.gettingStarted.connect.addModelHint')}</div>
          <div className={styles.cardFoot}>
            <Button size='mini' shape='round' className={styles.addButton} onClick={() => onAddModel()}>
              {t('guid.gettingStarted.connect.addModel')}
            </Button>
          </div>
        </div>
      </div>
      <div className={styles.helpWrap}>
        <Button
          shape='round'
          className={styles.helpToggle}
          onClick={() => setHelpOpen(true)}
          data-testid='wizard-connect-help-toggle'
        >
          <span className={styles.helpToggleIcon}>
            <Help theme='filled' size='15' fill='#ffffff' />
          </span>
          <span>{t('guid.gettingStarted.connect.help.toggle')}</span>
        </Button>
        <Modal
          visible={helpOpen}
          title={t('guid.gettingStarted.connect.help.toggle')}
          footer={null}
          onCancel={() => setHelpOpen(false)}
          className={styles.helpModal}
          style={{ width: 'min(760px, calc(100vw - 32px))' }}
          unmountOnExit
        >
          <div className={styles.helpPanel} data-testid='wizard-connect-help'>
            {(
              [
                ['cli', <Terminal key='cli' theme='outline' size='20' strokeWidth={3} fill='#ffffff' />],
                ['api', <Key key='api' theme='outline' size='20' strokeWidth={3} fill='#ffffff' />],
                ['why', <Lightning key='why' theme='outline' size='20' strokeWidth={3} fill='#ffffff' />],
              ] as const
            ).map(([key, icon]) => (
              <div key={key} className={styles.helpItem}>
                <span className={styles.helpIcon}>{icon}</span>
                <div className={styles.helpTitle}>{t(`guid.gettingStarted.connect.help.${key}Title`)}</div>
                <p className={styles.helpBody}>{t(`guid.gettingStarted.connect.help.${key}Body`)}</p>
              </div>
            ))}
            <p className={styles.helpStatus}>{t('guid.gettingStarted.connect.help.status')}</p>
          </div>
        </Modal>
      </div>
    </>
  );
};

export default ConnectStep;
