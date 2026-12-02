import { Button, Input } from '@arco-design/web-react';
import { CloseSmall, Robot } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatVariableLabel } from '../columnMeta';
import type { ScientificDataset } from '../dataUtils';

type AssistantPanelProps = {
  dataset: ScientificDataset;
  xColumn: string;
  yColumns: string[];
  showUncertainty: boolean;
  showFit: boolean;
  onClose: () => void;
  onSubmit: (focus?: string) => void;
};

const SUGGESTIONS = ['improve', 'axes', 'fit', 'publication', 'trend'] as const;

/** Contextual Gita panel: keeps the figure visible and hands off with context already attached. */
const AssistantPanel: React.FC<AssistantPanelProps> = ({
  dataset,
  xColumn,
  yColumns,
  showUncertainty,
  showFit,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const contextLine = t('common.visualization.assistantPanel.plot', {
    series: yColumns.map(formatVariableLabel).join(', ') || '—',
    x: formatVariableLabel(xColumn) || '—',
  });

  return (
    <aside
      className='flex w-332px shrink-0 flex-col border-l border-border-2 bg-base'
      aria-label={t('common.visualization.assistantPanel.role')}
    >
      <div className='flex shrink-0 items-center gap-8px border-b border-border-2 px-12px py-8px'>
        <span className='flex h-24px w-24px items-center justify-center rounded-5px bg-1 text-t-secondary'>
          <Robot theme='outline' size='14' />
        </span>
        <div className='min-w-0 flex-1'>
          <div className='truncate text-12px font-600 text-t-primary'>{t('common.visualization.askGita')}</div>
          <div className='truncate text-10px text-t-tertiary'>{t('common.visualization.assistantPanel.role')}</div>
        </div>
        <Button
          type='text'
          size='mini'
          icon={<CloseSmall />}
          onClick={onClose}
          aria-label={t('common.visualization.assistantPanel.close')}
        />
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto px-12px py-10px'>
        <div className='rounded-5px border border-border-2 bg-1 px-9px py-7px'>
          <div className='mb-4px text-9px font-600 uppercase tracking-wide text-t-tertiary'>
            {t('common.visualization.assistantPanel.context')}
          </div>
          <div className='truncate text-11px font-500 text-t-primary' title={dataset.name}>
            {dataset.name}
          </div>
          <div className='mt-2px truncate text-10px text-t-secondary' title={contextLine}>
            {contextLine}
          </div>
          <div className='mt-1px text-10px text-t-tertiary'>
            {showUncertainty
              ? t('common.visualization.assistantPanel.errorOn')
              : t('common.visualization.assistantPanel.errorOff')}
            <span aria-hidden> · </span>
            {showFit ? t('common.visualization.assistantPanel.fitOn') : t('common.visualization.assistantPanel.fitOff')}
          </div>
        </div>

        <div className='mt-10px flex flex-col gap-3px'>
          {SUGGESTIONS.map((key) => (
            <Button
              key={key}
              type='text'
              long
              onClick={() => setDraft(t(`common.visualization.assistantPanel.suggestions.${key}`))}
              className='!h-26px !justify-start !px-8px !text-left !text-11px !text-t-secondary hover:!bg-1 hover:!text-t-primary'
            >
              {t(`common.visualization.assistantPanel.suggestions.${key}`)}
            </Button>
          ))}
        </div>

        <Input.TextArea
          className='mt-10px'
          value={draft}
          onChange={(value) => setDraft(value)}
          placeholder={t('common.visualization.assistantPanel.placeholder')}
          autoSize={{ minRows: 3, maxRows: 6 }}
          aria-label={t('common.visualization.assistantPanel.placeholder')}
        />

        <Button
          type='primary'
          long
          className='mt-8px'
          onClick={() => onSubmit(draft.trim() || undefined)}
          disabled={!dataset.rows.length}
        >
          {t('common.visualization.assistantPanel.handoff')}
        </Button>

        <p className='mb-0 mt-10px text-10px leading-16px text-t-tertiary'>
          {t('common.visualization.assistantDescription')}
        </p>
      </div>
    </aside>
  );
};

export default AssistantPanel;
