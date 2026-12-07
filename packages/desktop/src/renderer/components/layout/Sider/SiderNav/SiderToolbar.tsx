/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '@arco-design/web-react';
import { ListCheckbox, Plus } from '@icon-park/react';
import classNames from 'classnames';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import styles from '../Sider.module.css';

interface SiderToolbarProps {
  isMobile: boolean;
  isBatchMode: boolean;
  collapsed: boolean;
  siderTooltipProps: SiderTooltipProps;
  showBatchAction?: boolean;
  onNewChat: () => void;
  onToggleBatchMode: () => void;
}

const SiderToolbar: React.FC<SiderToolbarProps> = ({
  isMobile,
  isBatchMode,
  collapsed,
  siderTooltipProps,
  showBatchAction = true,
  onNewChat,
  onToggleBatchMode,
}) => {
  const { t } = useTranslation();

  if (collapsed) {
    return (
      <div className='shrink-0 flex flex-col items-center gap-2px w-full'>
        <Tooltip {...siderTooltipProps} content={t('conversation.welcome.newConversation')} position='right'>
          <div
            className={classNames(
              'h-36px w-40px mx-auto flex items-center justify-center cursor-pointer transition-colors text-t-primary rd-10px hover:bg-fill-3 active:bg-fill-4',
              styles.newChatTrigger
            )}
            onClick={onNewChat}
          >
            <Plus
              theme='outline'
              size='18'
              strokeWidth={3}
              fill='currentColor'
              className={classNames('block leading-none text-t-primary', styles.newChatIcon)}
              style={{ lineHeight: 0, color: 'var(--text-primary)' }}
            />
          </div>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className='shrink-0 flex items-center gap-8px'>
      <Tooltip {...siderTooltipProps} content={t('conversation.welcome.newConversation')} position='right'>
        <div
          className={classNames(
            styles.newChatTrigger,
            'h-36px flex-1 flex items-center justify-start gap-8px ps-10px pe-8px rd-8px cursor-pointer group transition-all bg-base border border-solid border-[var(--color-border-2)] text-t-primary hover:bg-fill-2 active:bg-fill-3',
            isMobile && 'sider-action-btn-mobile'
          )}
          onClick={onNewChat}
        >
          <span className='size-22px flex items-center justify-center shrink-0 text-t-secondary'>
            <Plus
              theme='outline'
              size='14'
              fill='currentColor'
              className={classNames('block leading-none', styles.newChatIcon)}
              style={{ lineHeight: 0 }}
            />
          </span>
          <span className={classNames(styles.navLabel, 'collapsed-hidden text-t-primary')}>
            {t('conversation.welcome.newConversation')}
          </span>
        </div>
      </Tooltip>
      {showBatchAction ? (
        <Tooltip
          {...siderTooltipProps}
          content={isBatchMode ? t('conversation.history.batchModeExit') : t('conversation.history.batchManage')}
          position='right'
        >
          <div
            className={classNames(
              'size-26px rd-6px flex items-center justify-center cursor-pointer shrink-0 transition-colors border border-solid border-transparent text-t-secondary hover:text-t-primary',
              isMobile && 'sider-action-icon-btn-mobile',
              {
                'hover:bg-fill-3': !isBatchMode,
                'bg-[rgba(var(--primary-6),0.12)] border-[rgba(var(--primary-6),0.24)] !text-primary': isBatchMode,
              }
            )}
            onClick={onToggleBatchMode}
          >
            <ListCheckbox theme='outline' size='14' className='block leading-none shrink-0' style={{ lineHeight: 0 }} />
          </div>
        </Tooltip>
      ) : null}
    </div>
  );
};

export default SiderToolbar;
