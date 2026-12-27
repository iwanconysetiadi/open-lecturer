/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Modal } from '@arco-design/web-react';
import type { TFunction } from 'i18next';
import { ipcBridge } from '@/common';

/** Ask whether the chat's files go too. Keeping them is the default. */
const askToDeleteFiles = (folder: string, t: TFunction): Promise<boolean> =>
  new Promise((resolve) => {
    Modal.confirm({
      title: t('conversation.history.deleteFilesTitle'),
      content: t('conversation.history.deleteFilesContent', { folder }),
      okText: t('conversation.history.deleteFilesToo'),
      cancelText: t('conversation.history.keepFiles'),
      okButtonProps: { status: 'danger' },
      autoFocus: false,
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
      style: { borderRadius: '12px' },
      alignCenter: true,
      getPopupContainer: () => document.body,
    });
  });

/** Folder whose files deleting this chat would affect, or null. */
export const findFilesAtRisk = async (conversationId: string): Promise<string | null> => {
  try {
    return await ipcBridge.conversation.filesAtRisk.invoke({ id: conversationId });
  } catch (error) {
    // The backend keeps chat files unless told otherwise, so deleting stays safe.
    console.warn('Failed to check the chat folder before deleting:', error);
    return null;
  }
};

/** Delete a chat, first asking about its files when it has any at risk. */
export async function removeConversationWithFiles(
  conversationId: string,
  t: TFunction,
  knownFolder?: string | null
): Promise<boolean> {
  const folder = knownFolder === undefined ? await findFilesAtRisk(conversationId) : knownFolder;
  if (!folder) return ipcBridge.conversation.remove.invoke({ id: conversationId });
  const delete_files = await askToDeleteFiles(folder, t);
  return ipcBridge.conversation.remove.invoke({ id: conversationId, delete_files });
}
