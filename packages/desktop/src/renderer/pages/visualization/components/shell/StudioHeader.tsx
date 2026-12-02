import { Button, Dropdown, Menu, Select, Tooltip } from '@arco-design/web-react';
import { ChartLine, Plus, Robot, Search } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ComputeRuntime } from '../../notebook';

type StudioHeaderProps = {
  datasetName: string;
  source: string;
  rowCount: number;
  columnCount: number;
  missingCount: number;
  runtime: ComputeRuntime;
  isImporting: boolean;
  assistantOpen: boolean;
  onRuntimeChange: (runtime: ComputeRuntime) => void;
  onUpload: () => void;
  onKaggle: () => void;
  onSample: () => void;
  onAskGita: () => void;
  onOpenCommand: () => void;
};

/** Compact application header: identity, dataset state, and global actions only. */
const StudioHeader: React.FC<StudioHeaderProps> = ({
  datasetName,
  source,
  rowCount,
  columnCount,
  missingCount,
  runtime,
  isImporting,
  assistantOpen,
  onRuntimeChange,
  onUpload,
  onKaggle,
  onSample,
  onAskGita,
  onOpenCommand,
}) => {
  const { t } = useTranslation();
  const clean = missingCount === 0;

  return (
    <header data-studio='header' className='shrink-0 border-b border-border-2 bg-base'>
      <div data-studio='header-main' className='flex h-48px min-w-0 items-center gap-9px px-14px'>
        <span className='flex h-24px w-24px shrink-0 items-center justify-center rounded-5px bg-2 text-t-secondary'>
          <ChartLine theme='outline' size='15' />
        </span>
        <h1 className='m-0 truncate text-15px font-600 tracking-tight text-t-primary'>
          {t('common.visualization.title')}
        </h1>
        <div data-studio='global-actions' className='ml-auto flex min-w-0 items-center gap-8px'>
          <Tooltip
            content={`${t('common.visualization.command.title')} · ${t('common.visualization.command.shortcut')}`}
          >
            <Button
              type='text'
              size='small'
              icon={<Search />}
              onClick={onOpenCommand}
              aria-label={t('common.visualization.command.title')}
              className='!px-7px'
            />
          </Tooltip>
          <div className='mx-1px hidden h-16px w-1px bg-border-2 sm:block' />
          <span className='hidden text-11px text-t-tertiary lg:inline'>
            {t('common.visualization.compute.runWith')}
          </span>
          <Select
            size='small'
            className='w-128px'
            value={runtime}
            onChange={(value: ComputeRuntime) => onRuntimeChange(value)}
            aria-label={t('common.visualization.compute.runWith')}
          >
            {(['local', 'jupyter', 'colab', 'kaggle'] as const).map((item) => (
              <Select.Option key={item} value={item}>
                {t(`common.visualization.compute.runtimes.${item}`)}
              </Select.Option>
            ))}
          </Select>
          <div className='mx-1px hidden h-16px w-1px bg-border-2 sm:block' />
          <Button
            size='small'
            icon={<Robot theme='outline' />}
            onClick={onAskGita}
            type={assistantOpen ? 'primary' : 'default'}
            disabled={!rowCount}
          >
            {t('common.visualization.askGita')}
          </Button>
          <Dropdown
            trigger='click'
            position='br'
            droplist={
              <Menu>
                <Menu.Item key='upload' onClick={onUpload}>
                  {t('common.visualization.addData.upload')}
                </Menu.Item>
                <Menu.Item key='kaggle' onClick={onKaggle}>
                  {t('common.visualization.addData.kaggle')}
                </Menu.Item>
                <Menu.Item key='sample' onClick={onSample}>
                  {t('common.visualization.addData.sample')}
                </Menu.Item>
              </Menu>
            }
          >
            <Button type='primary' size='small' icon={<Plus />} loading={isImporting}>
              {t('common.visualization.kaggle.addData')}
            </Button>
          </Dropdown>
        </div>
      </div>

      <div
        data-studio='dataset-strip'
        className='flex min-w-0 flex-wrap items-center gap-x-7px gap-y-2px border-t border-border-2 px-14px py-6px text-11px text-t-secondary'
      >
        <span className='max-w-320px truncate text-12px font-500 text-t-primary' title={datasetName}>
          {datasetName}
        </span>
        <span className='text-t-tertiary'>·</span>
        <span className='tabular-nums'>{t('common.visualization.dataset.rows', { count: rowCount })}</span>
        <span className='text-t-tertiary'>·</span>
        <span className='tabular-nums'>{t('common.visualization.dataset.variables', { count: columnCount })}</span>
        <span className='text-t-tertiary'>·</span>
        <span className='tabular-nums'>{t('common.visualization.dataset.missing', { count: missingCount })}</span>
        <span className='text-t-tertiary'>·</span>
        <span className='tabular-nums'>
          {t('common.visualization.dataset.values', { count: rowCount * columnCount })}
        </span>
        {clean ? (
          <span data-studio='quality' className='ml-3px inline-flex items-center gap-5px'>
            <span className='h-6px w-6px rounded-full bg-success' />
            <span className='text-t-secondary'>{t('common.visualization.dataset.clean')}</span>
          </span>
        ) : null}
        <span className='ml-auto hidden max-w-360px truncate text-t-tertiary xl:inline' title={source}>
          {source}
        </span>
      </div>
    </header>
  );
};

export default StudioHeader;
