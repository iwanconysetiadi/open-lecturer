/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { Message } from '@arco-design/web-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { buildSkillImportNotice, getSkillImportErrorMessage } from './skillImportMessages';

type UseSkillImportOptions = {
  /** Called after at least one skill was imported. */
  onImported?: () => void;
  /** Called when an import attempt failed without importing anything. */
  onFailed?: () => void;
};

/**
 * Shared manual skill import flow (folder/zip picker, import, user feedback).
 * Used by the Skills page header and the Assistant & Skills page header so both
 * entry points behave the same.
 */
export const useSkillImport = ({ onImported, onFailed }: UseSkillImportOptions = {}) => {
  const { t } = useTranslation();

  const importSkillPath = useCallback(
    async (skillPath: string) => {
      try {
        const result = await ipcBridge.fs.importSkills.invoke({ skill_path: skillPath });
        const notice = buildSkillImportNotice(result, t);
        if (notice.type === 'error') {
          Message.error(notice.message);
        } else if (notice.type === 'warning') {
          Message.warning(notice.message);
        } else {
          Message.success(notice.message);
        }

        if (notice.importedNames.length > 0) {
          onImported?.();
        } else if (notice.type !== 'success') {
          onFailed?.();
        }
      } catch (error) {
        console.error('Failed to import skill:', error);
        Message.error(getSkillImportErrorMessage(error, t));
      }
    },
    [onFailed, onImported, t]
  );

  const pickAndImport = useCallback(async () => {
    try {
      const result = await ipcBridge.dialog.showOpen.invoke({
        properties: ['openFile', 'openDirectory'],
        filters: [{ name: 'Skill folders or zip archives', extensions: ['zip'] }],
      });
      if (result && result.length > 0) {
        await importSkillPath(result[0]);
      }
    } catch (error) {
      console.error('Failed to open directory dialog:', error);
    }
  }, [importSkillPath]);

  return { importSkillPath, pickAndImport };
};
