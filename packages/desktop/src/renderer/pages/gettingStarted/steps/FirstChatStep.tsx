/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button } from '@arco-design/web-react';
import { ArrowUp } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../GettingStarted.module.css';

export const EXAMPLE_PROMPT_KEYS = ['outline', 'questions', 'review'] as const;
export type ExamplePromptKey = (typeof EXAMPLE_PROMPT_KEYS)[number];

type FirstChatStepProps = { selected: ExamplePromptKey; onSelect: (key: ExamplePromptKey) => void; onSend: () => void };

const FirstChatStep: React.FC<FirstChatStepProps> = ({ selected, onSelect, onSend }) => {
  const { t } = useTranslation();
  return (
    <div className={styles.chatWrap}>
      <div className={styles.composer} data-testid='wizard-composer'>
        <div className={styles.composerText}>{t(`guid.gettingStarted.chat.prompts.${selected}`)}</div>
        <div className={styles.composerBar}>
          <span />
          <Button
            type='primary'
            shape='circle'
            className={styles.sendButton}
            icon={<ArrowUp size='16' />}
            aria-label={t('guid.gettingStarted.chat.send')}
            onClick={onSend}
          />
        </div>
      </div>
      <div className={styles.examples}>
        {EXAMPLE_PROMPT_KEYS.map((key) => (
          <Button
            key={key}
            size='small'
            shape='round'
            className={classNames(styles.example, key === selected && styles.exampleActive)}
            onClick={() => onSelect(key)}
          >
            {t(`guid.gettingStarted.chat.labels.${key}`)}
          </Button>
        ))}
      </div>
    </div>
  );
};

export default FirstChatStep;
