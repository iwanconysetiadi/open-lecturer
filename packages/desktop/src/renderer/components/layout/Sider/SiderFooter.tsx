/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '@arco-design/web-react';
import { ArrowCircleLeft, CloseOne, SettingTwo } from '@icon-park/react';
import { useNavigate } from 'react-router-dom';
import classNames from 'classnames';
import UserAvatar from '@renderer/pages/settings/UserSettings/UserAvatar';
import { formatUserName, resolveUserAvatar, useUserProfile } from '@renderer/pages/settings/UserSettings/userProfile';
import styles from './Sider.module.css';
import { iconColors } from '@renderer/styles/colors';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';

interface SiderFooterProps {
  isMobile: boolean;
  isSettings: boolean;
  collapsed?: boolean;
  siderTooltipProps: SiderTooltipProps;
  onSettingsClick: () => void;
  showLogout?: boolean;
  onLogoutClick?: () => void;
}

const SiderFooter: React.FC<SiderFooterProps> = ({
  isMobile,
  isSettings,
  collapsed = false,
  siderTooltipProps,
  onSettingsClick,
  showLogout = false,
  onLogoutClick,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useUserProfile();
  const userName = formatUserName(profile) || t('settings.user.anonymous');
  const userAvatar = resolveUserAvatar(profile);
  const openUserSettings = (event?: React.SyntheticEvent) => {
    event?.preventDefault();
    Promise.resolve(navigate('/settings/user')).catch((error) => {
      console.error('Navigation failed:', error);
    });
  };

  const settingsIcon = isSettings ? (
    <ArrowCircleLeft
      theme='outline'
      size='16'
      fill='currentColor'
      className='block leading-none'
      style={{ lineHeight: 0 }}
    />
  ) : (
    <SettingTwo
      theme='outline'
      size='16'
      fill='currentColor'
      className='block leading-none'
      style={{ lineHeight: 0 }}
    />
  );

  return (
    <div
      className='shrink-0 sider-footer mt-auto pt-8px pb-8px'
      style={{ borderTop: '1.5px solid var(--chrome-active-line, var(--color-border-3))' }}
    >
      <Tooltip {...siderTooltipProps} content={userName} position='right'>
        <div
          role='button'
          tabIndex={0}
          data-testid='sider-user'
          onClick={openUserSettings}
          onContextMenu={openUserSettings}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') openUserSettings(event);
          }}
          className={classNames(
            styles.navItem,
            'sider-footer-link group mb-2px flex items-center cursor-pointer transition-colors',
            collapsed
              ? 'w-40px h-40px mx-auto justify-center rd-10px'
              : 'h-40px min-w-0 justify-start gap-8px ps-10px pe-8px',
            isMobile && 'sider-footer-btn-mobile'
          )}
        >
          <span className='size-26px shrink-0 overflow-hidden rounded-full bg-fill-2'>
            <UserAvatar gender={userAvatar.gender} index={userAvatar.avatar} size={26} photo={profile.photo} />
          </span>
          <span className={classNames(styles.navLabel, 'collapsed-hidden truncate')}>{userName}</span>
        </div>
      </Tooltip>
      <div className={classNames('flex', collapsed ? 'flex-col gap-2px' : 'items-center gap-2px')}>
        <Tooltip {...siderTooltipProps} content={isSettings ? t('common.back') : t('common.settings')} position='right'>
          <div
            onClick={onSettingsClick}
            className={classNames(
              styles.navItem,
              'sider-footer-link group flex items-center cursor-pointer transition-colors',
              collapsed
                ? 'w-40px h-36px mx-auto justify-center rd-10px'
                : 'h-34px flex-1 min-w-0 justify-start gap-8px ps-10px pe-8px',
              isMobile && 'sider-footer-btn-mobile'
            )}
          >
            <span className='size-22px flex items-center justify-center shrink-0 text-t-secondary'>{settingsIcon}</span>
            <span className={classNames(styles.navLabel, 'collapsed-hidden truncate')}>
              {isSettings ? t('common.back') : t('common.settings')}
            </span>
          </div>
        </Tooltip>
        {showLogout && onLogoutClick && (
          <Tooltip {...siderTooltipProps} content={t('settings.googleLogout')} position='right'>
            <div
              onClick={onLogoutClick}
              className={classNames(
                'h-32px flex items-center rd-0.5rem cursor-pointer transition-colors hover:bg-[rgba(var(--primary-6),0.14)] active:bg-fill-2',
                collapsed ? 'w-full justify-center' : 'flex-1 min-w-0 justify-start gap-10px px-14px',
                isMobile && 'sider-footer-btn-mobile'
              )}
            >
              <span className='size-20px flex items-center justify-center shrink-0'>
                <CloseOne
                  theme='outline'
                  size='16'
                  fill={iconColors.primary}
                  className='block leading-none'
                  style={{ lineHeight: 0 }}
                />
              </span>
              <span className='collapsed-hidden text-t-primary text-14px font-[500] leading-24px truncate'>
                {t('settings.googleLogout')}
              </span>
            </div>
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export default SiderFooter;
