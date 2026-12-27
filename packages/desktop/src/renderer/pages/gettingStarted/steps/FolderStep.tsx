/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button } from '@arco-design/web-react';
import { FolderOpen } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../GettingStarted.module.css';

type FolderStepProps = { folder: string; onPick: () => void };

const FolderStep: React.FC<FolderStepProps> = ({ folder, onPick }) => {
  const { t } = useTranslation();
  return (
    <div className={styles.folderCard} data-testid='wizard-folder-card'>
      <div className={styles.folderIcon} aria-hidden='true'>
        <FolderOpen theme='outline' size='34' />
      </div>
      <div className={styles.folderPath}>{folder || t('guid.gettingStarted.folder.empty')}</div>
      <Button shape='round' type={folder ? 'secondary' : 'primary'} onClick={onPick}>
        {folder ? t('guid.gettingStarted.folder.change') : t('guid.gettingStarted.folder.pick')}
      </Button>
    </div>
  );
};

export default FolderStep;
