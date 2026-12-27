/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@arco-design/web-react';
import classNames from 'classnames';
import OlModal from '@/renderer/components/base/OlModal';
import NoraAvatar from '@/renderer/pages/home/NoraAvatar';
import AssistantModelRow from './AssistantModelRow';
import { useAssistantModels } from './useAssistantModels';
import styles from './AssistantModels.module.css';

const AssistantModelList: React.FC = () => {
  const { t } = useTranslation();
  const { rows, engines, save, test } = useAssistantModels();

  return (
    <div className={styles.list}>
      <div className={classNames(styles.row, styles.head)}>
        <span>{t('settings.assistant.name')}</span>
        <span>{t('settings.modelPicker.provider')}</span>
        <span>{t('common.model')}</span>
        <span />
        <span>{t('settings.modelPicker.status')}</span>
      </div>
      {rows.map((row) => (
        <AssistantModelRow key={row.assistant.id} row={row} engines={engines} onSave={save} onTest={test} />
      ))}
    </div>
  );
};

/** Titlebar button opening the quick model picker for every assistant. */
const AssistantModels: React.FC<{ className?: string; iconSize: number }> = ({ className, iconSize }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const title = t('settings.modelPicker.title');
  // A portrait needs more room than a line icon to read as the same size
  const faceSize = iconSize + 7;

  return (
    <>
      <Button
        type='text'
        className={classNames(className, styles.trigger)}
        onClick={() => setOpen(true)}
        aria-label={title}
        title={title}
        icon={
          <span className={styles.nora} style={{ width: faceSize, height: faceSize }}>
            <NoraAvatar size={faceSize} />
          </span>
        }
      />
      {/* Built only when asked for, so nothing is fetched or mounted before that */}
      {open && (
        <OlModal
          visible
          onCancel={() => setOpen(false)}
          header={{
            title: (
              <span className={styles.title}>
                <span className={styles.nora} style={{ width: 36, height: 36 }}>
                  <NoraAvatar size={36} />
                </span>
                <span className='flex flex-col'>
                  <span>{title}</span>
                  <span className={styles.subtitle}>{t('settings.modelPicker.subtitle')}</span>
                </span>
              </span>
            ),
            showClose: true,
          }}
          footer={null}
          style={{ width: 'min(780px, 94vw)' }}
          contentStyle={{ maxHeight: '66vh', overflow: 'auto' }}
        >
          <AssistantModelList />
        </OlModal>
      )}
    </>
  );
};

export default AssistantModels;
