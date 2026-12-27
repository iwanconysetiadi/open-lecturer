/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@arco-design/web-react';
import styles from '../../../SettingsControls.module.css';

type FontSizeStepperProps = {
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  resetLabel: string;
  onChange: (next: number) => void;
};

/** Integer-px font size stepper: − [value] + ↺ */
const FontSizeStepper: React.FC<FontSizeStepperProps> = ({
  value,
  min,
  max,
  step,
  defaultValue,
  resetLabel,
  onChange,
}) => {
  const { t } = useTranslation();
  // Defensive bound only; the parent already clamps via clampFontSize before persisting.
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className='flex items-center gap-10px ms-auto'>
      <div className={styles.capsule}>
        <Button
          size='mini'
          type='secondary'
          shape='circle'
          aria-label={t('settings.fontSizeDecrease')}
          className={styles.step}
          onClick={() => onChange(clamp(value - step))}
          disabled={value <= min}
        >
          −
        </Button>
        <span className={styles.value}>{value}</span>
        <Button
          size='mini'
          type='secondary'
          shape='circle'
          aria-label={t('settings.fontSizeIncrease')}
          className={styles.step}
          onClick={() => onChange(clamp(value + step))}
          disabled={value >= max}
        >
          +
        </Button>
      </div>
      <Button
        size='small'
        type='text'
        className={styles.reset}
        onClick={() => onChange(defaultValue)}
        disabled={value === defaultValue}
      >
        {resetLabel}
      </Button>
    </div>
  );
};

export default FontSizeStepper;
