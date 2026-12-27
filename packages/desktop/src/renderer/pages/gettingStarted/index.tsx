/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { Button, Message } from '@arco-design/web-react';
import AddPlatformModal from '@renderer/pages/settings/components/AddPlatformModal';
import ProviderSetupModal from './steps/ProviderSetupModal';
import type { WizardProvider } from './providers';
import classNames from 'classnames';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useManagedAgents } from '@/renderer/hooks/agent/useManagedAgents';
import { useProvidersQuery } from '@/renderer/hooks/agent/useModelProviderList';
import { DEFAULT_RECENT_WS_KEY, addRecentWorkspace } from '@renderer/components/workspace/recentWorkspaces';
import NoraAvatar from '@renderer/pages/home/NoraAvatar';
import AssistantStep from './steps/AssistantStep';
import ConnectStep, { countReadyProviders } from './steps/ConnectStep';
import FirstChatStep, { type ExamplePromptKey } from './steps/FirstChatStep';
import FolderStep from './steps/FolderStep';
import ProfileStep from './steps/ProfileStep';
import WelcomeStep from './steps/WelcomeStep';
import { STEP_COUNT, useGettingStartedState } from './useGettingStartedState';
import styles from './GettingStarted.module.css';

const STEP_KEYS = ['welcome', 'profile', 'connect', 'assistant', 'folder', 'chat'] as const;

const GettingStartedPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { step, goTo, skip, finish } = useGettingStartedState();
  const { agents, refreshCatalog } = useManagedAgents();
  const [message, messageContext] = Message.useMessage();
  const { data: savedProviders, mutate: refreshProviders } = useProvidersQuery();

  // Adding a model happens in a dialog on top of the wizard, so there is nothing to navigate back from.
  const [addPlatformModalCtrl, addPlatformModalContext] = AddPlatformModal.useModal({
    onSubmit(platform) {
      ipcBridge.mode.createProvider
        .invoke(platform)
        .then(() => {
          void refreshProviders();
          addPlatformModalCtrl.close();
        })
        .catch((error) => {
          console.error('Failed to save provider:', error);
          message.error(t('settings.saveModelConfigFailed'));
        });
    },
  });
  const [folder, setFolder] = useState('');
  const [setupProvider, setSetupProvider] = useState<WizardProvider | null>(null);
  const [promptKey, setPromptKey] = useState<ExamplePromptKey>('outline');

  // Coming back from Settings after installing a tool: re-check what is available.
  useEffect(() => {
    const onFocus = (): void => {
      void refreshCatalog();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshCatalog]);

  const pickFolder = useCallback(async () => {
    const picked = await ipcBridge.dialog.showOpen.invoke({ properties: ['openDirectory', 'createDirectory'] });
    if (picked?.[0]) {
      setFolder(picked[0]);
      addRecentWorkspace(picked[0], DEFAULT_RECENT_WS_KEY);
    }
  }, []);

  const leave = useCallback(
    (state?: { workspace?: string; prompt?: string }) => navigate('/guid', { replace: true, state }),
    [navigate]
  );

  const handleSkip = () => {
    skip();
    leave();
  };

  const handleSend = () => {
    finish();
    leave({ workspace: folder || undefined, prompt: t(`guid.gettingStarted.chat.prompts.${promptKey}`) });
  };

  // Remember which way the user is moving so the page slides in from the right side.
  const previousStep = useRef(step);
  const direction = step >= previousStep.current ? 'forward' : 'back';
  useEffect(() => {
    previousStep.current = step;
  }, [step]);

  const stepKey = STEP_KEYS[step] ?? STEP_KEYS[0];
  // The assistant step shows Nora large, as a conversation, instead of the small badge.
  const isAssistantStep = step === 3;
  const isLast = step === STEP_COUNT - 1;
  const ready = countReadyProviders(agents, savedProviders);

  return (
    <div className={styles.page} data-testid='getting-started'>
      <Button type='secondary' shape='round' size='small' className={styles.skip} onClick={handleSkip}>
        {t('guid.gettingStarted.skip')}
      </Button>

      <div className={styles.body}>
        <div className={styles.stage} data-direction={direction}>
          {step > 0 && (
            <div className={styles.hero}>
              {/* The avatar stays mounted between steps; only the words and the content slide. */}
              {!isAssistantStep && (
                <span className={styles.noraBadge}>
                  <NoraAvatar size={100} />
                </span>
              )}
              <div className={styles.heroText} key={stepKey}>
                {!isAssistantStep && (
                  <div className={styles.bubble}>{t(`guid.gettingStarted.steps.${stepKey}.nora`)}</div>
                )}
                <h1 className={styles.title}>{t(`guid.gettingStarted.steps.${stepKey}.title`)}</h1>
                <p className={styles.subtitle}>{t(`guid.gettingStarted.steps.${stepKey}.subtitle`)}</p>
              </div>
            </div>
          )}

          <div className={styles.content} key={`content-${stepKey}`}>
            {step === 0 && <WelcomeStep />}
            {step === 1 && <ProfileStep />}
            {step === 2 && (
              <>
                <ConnectStep
                  agents={agents}
                  onSetup={(provider) => {
                    // API-only services (no tool to install) go straight to the key dialog.
                    if (provider.backend === null && provider.apiKey) {
                      addPlatformModalCtrl.open({ initialPlatform: provider.apiKey.platform, deepLinkData: undefined });
                    } else {
                      setSetupProvider(provider);
                    }
                  }}
                  onAddModel={(platform) =>
                    addPlatformModalCtrl.open({ initialPlatform: platform, deepLinkData: undefined })
                  }
                />
                {ready === 0 && <p className={styles.hint}>{t('guid.gettingStarted.connect.noneReady')}</p>}
              </>
            )}
            {step === 3 && <AssistantStep />}
            {step === 4 && <FolderStep folder={folder} onPick={pickFolder} />}
            {step === 5 && <FirstChatStep selected={promptKey} onSelect={setPromptKey} onSend={handleSend} />}
          </div>
        </div>
      </div>

      {messageContext}
      {addPlatformModalContext}
      <ProviderSetupModal
        provider={setupProvider}
        onClose={(installed) => {
          setSetupProvider(null);
          if (installed) void refreshCatalog();
        }}
        onUseApiKey={(platform) => {
          setSetupProvider(null);
          addPlatformModalCtrl.open({ initialPlatform: platform, deepLinkData: undefined });
        }}
      />

      <div className={styles.footer}>
        <div className={styles.dots} aria-label={`${step + 1} / ${STEP_COUNT}`}>
          {STEP_KEYS.map((key, index) => (
            <i key={key} className={classNames(styles.dot, index === step && styles.dotActive)} />
          ))}
        </div>
        <div className={styles.actions}>
          {step > 0 && (
            <Button shape='round' size='large' onClick={() => goTo(step - 1)}>
              {t('guid.gettingStarted.back')}
            </Button>
          )}
          <Button
            type='primary'
            shape='round'
            size='large'
            className={styles.primary}
            onClick={isLast ? handleSend : () => goTo(step + 1)}
          >
            {isLast ? t('guid.gettingStarted.start') : t('guid.gettingStarted.next')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default GettingStartedPage;
