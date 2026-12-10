/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { type FileChangeItem } from '@/renderer/components/base/FileChangesPanel';
import { usePreviewLauncher } from '@/renderer/hooks/file/usePreviewLauncher';
import { extractContentFromDiff, parseDiff, type FileChangeInfo } from '@/renderer/utils/file/diffUtils';
import { getFileTypeInfo } from '@/renderer/utils/file/fileType';
import classNames from 'classnames';
import { Button } from '@arco-design/web-react';
import { ChartLine, Code, Connection, FilePdf, FileText, Ppt, TableFile } from '@icon-park/react';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './MessageFileChanges.module.css';
import type { WriteFileResult } from './types';

export { parseDiff, type FileChangeInfo } from '@/renderer/utils/file/diffUtils';

export interface MessageFileChangesProps {
  writeFileChanges?: WriteFileResult[];
  className?: string;
  diffsChanges?: FileChangeInfo[];
}

const MessageFileChanges: React.FC<MessageFileChangesProps> = ({
  writeFileChanges = [],
  diffsChanges = [],
  className,
}) => {
  const { t } = useTranslation();
  const { launchPreview } = usePreviewLauncher();

  const fileChanges = useMemo(() => {
    return Array.from(new Map(diffsChanges.map((fileInfo) => [fileInfo.fullPath, fileInfo])).values()).concat(
      writeFileChanges.flatMap((change) => {
        if (!change.file_diff) {
          return [];
        }
        return [parseDiff(change.file_diff, change.file_name)];
      })
    );
  }, [diffsChanges, writeFileChanges]);

  const handleFileClick = useCallback(
    (file: FileChangeItem) => {
      const fileInfo = fileChanges.find((candidate) => candidate.fullPath === file.fullPath);
      if (!fileInfo) return;

      const { contentType, editable, language } = getFileTypeInfo(fileInfo.file_name);

      void launchPreview({
        relativePath: fileInfo.fullPath,
        file_name: fileInfo.file_name,
        contentType,
        editable,
        language,
        fallbackContent: editable ? extractContentFromDiff(fileInfo.diff) : undefined,
        diffContent: fileInfo.diff,
      });
    },
    [fileChanges, launchPreview]
  );

  const handleDiffClick = useCallback(
    (file: FileChangeItem) => {
      const fileInfo = fileChanges.find((candidate) => candidate.fullPath === file.fullPath);
      if (!fileInfo) return;

      void launchPreview({
        file_name: fileInfo.file_name,
        contentType: 'diff',
        editable: false,
        language: 'diff',
        diffContent: fileInfo.diff,
      });
    },
    [fileChanges, launchPreview]
  );

  if (fileChanges.length === 0) {
    return null;
  }

  const updatedLabel =
    fileChanges.length === 1
      ? t('conversation.workspace.updatedFile', { defaultValue: '1 file updated' })
      : t('conversation.workspace.updatedFiles', {
          count: fileChanges.length,
          defaultValue: '{{count}} files updated',
        });

  return (
    <section className={classNames(styles.root, className)} aria-label={updatedLabel}>
      <div className={styles.header}>
        <span className={styles.headerLabel}>{updatedLabel}</span>
      </div>
      <div className={styles.list}>
        {fileChanges.map((file) => {
          const type = getFileTypeInfo(file.file_name).contentType;
          const kind = /\.(mmd|mermaid|drawio)$/i.test(file.file_name)
            ? 'diagram'
            : type === 'ppt'
              ? 'presentation'
              : type === 'excel'
                ? 'spreadsheet'
                : type === 'csv'
                  ? 'dataset'
                  : type === 'image'
                    ? 'figure'
                    : type === 'pdf'
                      ? 'pdf'
                      : type === 'code'
                        ? file.file_name.endsWith('.ipynb')
                          ? 'notebook'
                          : 'code'
                        : 'document';
          const Icon =
            kind === 'presentation'
              ? Ppt
              : kind === 'spreadsheet' || kind === 'dataset'
                ? TableFile
                : kind === 'figure'
                  ? ChartLine
                  : kind === 'pdf'
                    ? FilePdf
                    : kind === 'code' || kind === 'notebook'
                      ? Code
                      : kind === 'diagram'
                        ? Connection
                        : FileText;
          const displayPath = file.fullPath || file.file_name;
          return (
            <div key={file.fullPath} className={styles.row} data-testid={`artifact-file-${kind}`}>
              <span className={styles.icon} data-kind={kind} aria-hidden='true'>
                <Icon theme='outline' size={17} />
              </span>
              <div className={styles.copy}>
                <div className={styles.kind}>{t(`conversation.workspace.${kind}`)}</div>
                <div className={styles.name} title={displayPath}>
                  {displayPath}
                </div>
              </div>
              {file.insertions > 0 || file.deletions > 0 ? (
                <span className={styles.diffStat} aria-label={`+${file.insertions} −${file.deletions}`}>
                  <span className={styles.additions}>+{file.insertions}</span>
                  <span className={styles.deletions}>−{file.deletions}</span>
                </span>
              ) : null}
              <div className={styles.actions}>
                <Button type='text' size='mini' className={styles.previewAction} onClick={() => handleFileClick(file)}>
                  {t('conversation.workspace.openFile', { defaultValue: 'Open file' })}
                </Button>
                <Button type='text' size='mini' className={styles.reviewAction} onClick={() => handleDiffClick(file)}>
                  {t('conversation.workspace.viewDiff', { defaultValue: 'View diff' })}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default React.memo(MessageFileChanges);
