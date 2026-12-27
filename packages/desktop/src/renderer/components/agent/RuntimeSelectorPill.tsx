/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button } from '@arco-design/web-react';
import React from 'react';

type RuntimeSelectorPillProps = Omit<
  React.ComponentPropsWithoutRef<typeof Button>,
  'children' | 'loading' | 'className' | 'disabled' | 'onClick' | 'shape' | 'size' | 'style'
> & {
  testId?: string;
  className: string;
  label?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
};

export const RuntimeSelectorLoadingIndicator: React.FC = () => (
  <span
    data-testid='runtime-selector-loading-indicator'
    className='flex h-14px w-14px shrink-0 items-center justify-center leading-none text-t-secondary'
    aria-hidden='true'
  >
    <span
      data-testid='runtime-selector-loading-spinner'
      className='block h-12px w-12px animate-spin rounded-full'
      style={{
        border: '1.5px solid currentColor',
        borderRightColor: 'transparent',
      }}
    />
  </span>
);

const RuntimeSelectorPill = React.forwardRef<React.ElementRef<typeof Button>, RuntimeSelectorPillProps>(
  (
    { testId, className, label, leading, trailing, loading = false, disabled = false, onClick, style, ...buttonProps },
    ref
  ) => (
    <Button
      {...buttonProps}
      ref={ref}
      data-testid={testId}
      className={className}
      shape='round'
      size='small'
      disabled={disabled}
      onClick={onClick}
      style={style}
    >
      <span className='flex items-center gap-6px min-w-0 leading-none'>
        {leading}
        {/* `truncate` clips overflow, so the line must be tall enough for descenders such as "y". */}
        {label && <span className='block min-w-0 truncate leading-18px'>{label}</span>}
        {loading ? <RuntimeSelectorLoadingIndicator /> : trailing}
      </span>
    </Button>
  )
);

RuntimeSelectorPill.displayName = 'RuntimeSelectorPill';

export default RuntimeSelectorPill;
