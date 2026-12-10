/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TChatConversation } from '@/common/config/storage';
import { FileText } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExplorerContainer } from '../explorer/ExplorerContainer';

/**
 * ChatLayout's right-sider content. The legacy per-conversation Workspace tree
 * (HTTP `getWorkspace` data source) has been removed — file browsing is now the
 * project-level Explorer host at the Layout level, gated on `project_id`.
 *
 * This sider only renders while `workspaceEnabled` (a workspace conversation
 * before its project_id backfill lands). Once the backfill arrives the
 * conversation is project-bound → `workspaceEnabled` is false and the Explorer
 * host takes over. The `project_id` branch is a defensive passthrough;
 * pure-chat (no workspace) conversations correctly show nothing here.
 */
const ChatSlider: React.FC<{
  conversation?: TChatConversation;
}> = ({ conversation }) => {
  const { t } = useTranslation();
  if (conversation?.project_id) {
    return <ExplorerContainer projectId={conversation.project_id} />;
  }
  return (
    <div className='flex h-full min-h-160px flex-col items-center justify-center px-24px text-center'>
      <span className='mb-10px flex h-34px w-34px items-center justify-center rounded-10px bg-fill-1 text-t-tertiary'>
        <FileText theme='outline' size={17} />
      </span>
      <span className='max-w-220px text-12px leading-18px text-t-tertiary'>
        {t('conversation.workspace.emptyWork')}
      </span>
    </div>
  );
};

export default ChatSlider;
