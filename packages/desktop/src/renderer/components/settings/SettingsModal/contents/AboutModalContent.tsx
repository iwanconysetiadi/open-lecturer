/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Typography, Button, Switch, Message } from '@arco-design/web-react';
import { Brain, ChartLine, FileText } from '@icon-park/react';
import appLogo from '@/renderer/assets/logos/brand/app.png';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { useSettingsViewMode } from '../settingsViewContext';
import { isElectronDesktop } from '@/renderer/utils/platform';
import { ipcBridge } from '@/common';
import { getIncludePrerelease, runUpdateCheck } from '@/renderer/components/settings/checkForUpdatesShared';
import { UPDATE_AVAILABLE_EVENT } from '@/renderer/components/settings/useUpdateNotificationController';
import { IS_DISCONTINUED_BUILD } from '@/renderer/utils/discontinuedBuild';
import { OPEN_MIGRATION_DIALOG_EVENT } from '@/renderer/components/settings/UpdateMigrationDialog';
import {
  getUpdateReadyState,
  setUpdateReadyState,
  subscribeUpdateReadyState,
  type UpdateReadyState,
} from '@/renderer/components/settings/updateReadyState';

// __APP_VERSION__ is injected by electron.vite.config.ts `define:` from the
// repo-root package.json. The previous `import packageJson from
// '../../../../../../package.json'` resolved to packages/desktop/package.json
// which is a workspace placeholder permanently pinned at "0.0.0".
declare const __APP_VERSION__: string;

const AboutModalContent: React.FC = () => {
  const { t } = useTranslation();
  const viewMode = useSettingsViewMode();
  const isPageMode = viewMode === 'page';
  const isElectron = isElectronDesktop();

  const [includePrerelease, setIncludePrerelease] = useState(false);
  const [updateReadyState, setLocalUpdateReadyState] = useState<UpdateReadyState>(() => getUpdateReadyState());
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('update.includePrerelease');
    setIncludePrerelease(saved === 'true');
  }, []);

  useEffect(() => subscribeUpdateReadyState(setLocalUpdateReadyState), []);

  const handlePrereleaseChange = (val: boolean) => {
    setIncludePrerelease(val);
    localStorage.setItem('update.includePrerelease', String(val));
  };

  const checkUpdate = async () => {
    // Discontinued build: guide to the External website instead of any in-app
    // version detection. Dead-branched out of normal builds by the flag.
    if (IS_DISCONTINUED_BUILD) {
      window.dispatchEvent(new CustomEvent(OPEN_MIGRATION_DIALOG_EVENT));
      return;
    }

    if (updateReadyState.ready) {
      if (updateReadyState.preparing) return;
      if (updateReadyState.filePath) {
        void ipcBridge.shell.openFile.invoke(updateReadyState.filePath);
        return;
      }
      setUpdateReadyState({ ...updateReadyState, preparing: true });
      void ipcBridge.autoUpdate.quitAndInstall.invoke().catch(() => {
        Message.error(t('update.errors.prepareInstallFailed'));
        setUpdateReadyState({ ...updateReadyState, preparing: false });
      });
      return;
    }

    if (checking) return;
    setChecking(true);
    try {
      const outcome = await runUpdateCheck({
        includePrerelease: getIncludePrerelease(),
        fallbackVersion: __APP_VERSION__,
        checkFailedLabel: t('update.checkFailed'),
      });
      if (outcome.kind === 'available') {
        // Only reveal the bottom-right card once an update is confirmed; hand
        // over the already-fetched outcome so the card skips the checking flash.
        window.dispatchEvent(new CustomEvent(UPDATE_AVAILABLE_EVENT, { detail: outcome }));
      } else if (outcome.kind === 'upToDate') {
        Message.info(t('update.alreadyLatest'));
      } else {
        Message.error(outcome.message || t('update.checkFailed'));
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className={classNames(
        'w-full min-w-0 mx-auto text-t-primary',
        isPageMode ? 'max-w-900px py-24px' : 'max-w-700px p-16px'
      )}
    >
      <header className='flex items-center flex-wrap gap-20px pb-28px border-b border-solid border-3'>
        <img src={appLogo} alt='' className='w-80px h-80px object-contain shrink-0' />
        <div className='flex-1 min-w-180px'>
          <div className='text-12px text-t-secondary mb-6px'>{t('settings.about')}</div>
          <Typography.Title heading={3} className='!m-0 !text-15px !font-600'>
            Open Lecturer
          </Typography.Title>
          <p className='text-14px leading-24px text-t-secondary mt-8px mb-0'>
            {t('settings.aboutWorkspace.description')}
          </p>
        </div>
        <span className='text-12px font-500 px-10px py-5px rounded-8px bg-fill-2'>v{__APP_VERSION__}</span>
      </header>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-20px py-28px'>
        {[
          {
            label: t('settings.skillsHub.assistantSkills.categories.research'),
            description: t('settings.aboutWorkspace.research'),
            icon: Brain,
          },
          {
            label: t('settings.skillsHub.assistantSkills.categories.teaching'),
            description: t('settings.aboutWorkspace.teaching'),
            icon: FileText,
          },
          {
            label: t('settings.skillsHub.assistantSkills.categories.workspace'),
            description: t('settings.aboutWorkspace.workspace'),
            icon: ChartLine,
          },
        ].map(({ label, description, icon: Icon }) => (
          <section key={label} className='min-w-0'>
            <Icon theme='outline' size='22' className='text-primary mb-12px' />
            <h3 className='text-15px font-600 m-0 mb-6px'>{label}</h3>
            <p className='text-13px leading-22px text-t-secondary m-0'>{description}</p>
          </section>
        ))}
      </div>
      {isElectron && (
        <section className='rounded-12px bg-fill-2 p-20px flex flex-wrap items-center gap-20px'>
          <div className='flex-1 min-w-160px'>
            <h3 className='text-14px font-600 m-0 mb-8px'>{t('settings.checkForUpdates')}</h3>
            <label className='flex items-center gap-12px text-12px text-t-secondary'>
              <Switch
                aria-label={t('settings.includePrereleaseUpdates')}
                size='small'
                checked={includePrerelease}
                onChange={handlePrereleaseChange}
              />
              {t('settings.includePrereleaseUpdates')}
            </label>
          </div>
          <Button
            type='primary'
            loading={checking || updateReadyState.preparing}
            disabled={updateReadyState.preparing}
            onClick={() => void checkUpdate()}
          >
            {updateReadyState.preparing
              ? t('update.preparingInstall')
              : updateReadyState.ready
                ? t('settings.updateReadyInstall', { version: updateReadyState.version })
                : checking
                  ? t('settings.checkingForUpdates')
                  : t('settings.checkForUpdates')}
          </Button>
        </section>
      )}
      <footer className='flex flex-wrap justify-between gap-8px text-12px text-t-secondary mt-28px pt-16px border-t border-solid border-3'>
        <span>{t('common.developerCredit', { name: 'Iwan C. Setiadi' })}</span>
        <span>{t('common.copyrightYear', { year: 2026 })}</span>
      </footer>
    </div>
  );
};

export default AboutModalContent;
