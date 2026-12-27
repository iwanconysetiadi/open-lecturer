/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Tooltip } from '@arco-design/web-react';
import { Plus } from '@icon-park/react';
import classNames from 'classnames';
import NoraAvatar from '@renderer/pages/home/NoraAvatar';
import UserAvatar from '@renderer/pages/settings/UserSettings/UserAvatar';
import { formatUserName, resolveUserAvatar, useUserProfile } from '@renderer/pages/settings/UserSettings/userProfile';
import { getSiderTooltipProps, type SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import styles from '../Sider.module.css';

/** A name, so it reads the same in every language. */
const NORA_NAME = 'Nora';

interface SiderToolbarProps {
  isMobile: boolean;
  collapsed: boolean;
  siderTooltipProps: SiderTooltipProps;
  onNewChat: () => void;
  onAskNora: () => void;
  onOpenUser: () => void;
}

const SiderToolbar: React.FC<SiderToolbarProps> = ({
  isMobile,
  collapsed,
  siderTooltipProps,
  onNewChat,
  onAskNora,
  onOpenUser,
}) => {
  const { t } = useTranslation();
  const profile = useUserProfile();
  const userName = formatUserName(profile) || t('settings.user.anonymous');
  const userAvatar = resolveUserAvatar(profile);

  if (collapsed) {
    return (
      <div className='shrink-0 flex flex-col items-center gap-2px w-full mt-8px'>
        <Tooltip {...siderTooltipProps} content={t('conversation.welcome.newConversation')} position='right'>
          <div
            className={classNames(
              'size-28px mx-auto my-4px flex items-center justify-center cursor-pointer transition-colors',
              styles.newChatPill,
              styles.newChatTrigger
            )}
            onClick={onNewChat}
          >
            <Plus
              theme='outline'
              size='14'
              fill='currentColor'
              className={classNames('block leading-none', styles.newChatIcon)}
              style={{ lineHeight: 0 }}
            />
          </div>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className='shrink-0 flex items-center gap-6px mt-12px'>
      <Tooltip {...siderTooltipProps} content={t('conversation.welcome.newConversation')} position='right'>
        <div
          className={classNames(
            styles.newChatTrigger,
            styles.newChatPill,
            'h-34px min-w-0 flex items-center justify-center gap-4px ps-10px pe-12px cursor-pointer group transition-colors',
            isMobile && 'sider-action-btn-mobile'
          )}
          onClick={onNewChat}
        >
          <span className='size-18px flex items-center justify-center shrink-0'>
            <Plus
              theme='outline'
              size='16'
              fill='currentColor'
              className={classNames('block leading-none', styles.newChatIcon)}
              style={{ lineHeight: 0 }}
            />
          </span>
          <span className={classNames(styles.navLabel, 'collapsed-hidden truncate !font-600')}>
            {t('conversation.welcome.newConversation')}
          </span>
        </div>
      </Tooltip>
      <div className={classNames('ms-auto shrink-0 flex items-center gap-2px', styles.faces)} data-testid='sider-faces'>
        <Tooltip {...getSiderTooltipProps(true)} content={userName} position='bottom'>
          <Button
            type='text'
            shape='circle'
            aria-label={userName}
            className={classNames('shrink-0 !size-28px !min-w-0 !p-0', styles.face)}
            onClick={onOpenUser}
          >
            <span className='block size-28px overflow-hidden rounded-full bg-fill-2 line-height-0'>
              <UserAvatar gender={userAvatar.gender} index={userAvatar.avatar} size={28} photo={profile.photo} />
            </span>
          </Button>
        </Tooltip>
        <span aria-hidden='true' className={styles.facesDivider} />
        <Tooltip {...getSiderTooltipProps(true)} content={NORA_NAME} position='bottom'>
          <Button
            type='text'
            shape='circle'
            aria-label={NORA_NAME}
            className={classNames('shrink-0 !size-28px !min-w-0 !p-0', styles.face)}
            onClick={onAskNora}
          >
            <span className='block size-28px overflow-hidden rounded-full line-height-0'>
              <NoraAvatar size={28} />
            </span>
          </Button>
        </Tooltip>
      </div>
    </div>
  );
};

export default SiderToolbar;
