/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import NoraAvatar from '@renderer/pages/home/NoraAvatar';
import styles from '../GettingStarted.module.css';

/** Nora introduces herself: a large portrait with her words as chat bubbles beside it. */
const AssistantStep: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className={styles.chatScene} data-testid='wizard-assistant-card'>
      <span className={styles.chatAvatar}>
        <NoraAvatar size={168} />
      </span>
      <div className={styles.chatThread}>
        <div className={styles.chatName}>
          Nora <span className={styles.chatRole}>{t('guid.gettingStarted.assistant.role')}</span>
        </div>
        <div className={styles.chatTyping} aria-hidden='true'>
          <span />
          <span />
          <span />
        </div>
        <div className={styles.chatBubble}>{t('guid.gettingStarted.assistant.quote')}</div>
      </div>
    </div>
  );
};

export default AssistantStep;
