/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Tooltip } from '@arco-design/web-react';
import { Down, Up } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { getSiderTooltipProps } from '@renderer/utils/ui/siderTooltip';

type MoreChipProps = {
  /** How many rows the short list leaves out; the chip disappears at zero. */
  hidden: number;
  expanded: boolean;
  onToggle: () => void;
  /** Narrow form for the collapsed sidebar. */
  compact?: boolean;
};

/** Small pill under a shortened sidebar list that shows the rest, or shortens it again. */
const MoreChip: React.FC<MoreChipProps> = ({ hidden, expanded, onToggle, compact = false }) => {
  const { t } = useTranslation();
  if (hidden <= 0) return null;

  const label = expanded ? t('common.collapse') : `${t('common.more')} (${hidden})`;
  const Chevron = expanded ? Up : Down;

  return (
    <div className={classNames('flex shrink-0 justify-center', compact ? 'py-2px' : 'px-12px py-4px')}>
      <Tooltip {...getSiderTooltipProps(compact)} content={label} position='right'>
        <Button
          type='text'
          size='mini'
          aria-label={label}
          aria-expanded={expanded}
          className={classNames(
            '!flex !h-24px items-center !justify-center !rounded-full !border !border-solid !border-[var(--workspace-line)] !bg-base !text-11px !font-600 !text-t-secondary shadow-[var(--workspace-shadow)] transition-colors hover:!border-primary-6 hover:!text-primary-6',
            compact ? '!w-40px !min-w-40px !p-0' : '!px-12px'
          )}
          onClick={onToggle}
        >
          <span className='flex items-center gap-4px'>
            {compact ? expanded ? null : `+${hidden}` : <span>{expanded ? label : t('common.more')}</span>}
            {!compact && !expanded && (
              <span className='rounded-full bg-primary-1 px-5px text-10px leading-14px text-primary-6'>{hidden}</span>
            )}
            {(!compact || expanded) && <Chevron theme='outline' size={12} />}
          </span>
        </Button>
      </Tooltip>
    </div>
  );
};

export default MoreChip;
