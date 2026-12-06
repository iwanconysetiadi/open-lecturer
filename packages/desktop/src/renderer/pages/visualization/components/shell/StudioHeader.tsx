import { Button, Dropdown, Menu, Select, Tooltip } from '@arco-design/web-react';
import { ChartLine, Plus, Robot, Search } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import type { ComputeRuntime } from '../../notebook';
import styles from '../../ScientificDataStudio.module.css';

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
    <WorkspaceHeader
      title={t('common.visualization.title')}
      icon={<ChartLine size={18} />}
      context={
        <div
          className={`${styles.datasetPill} flex h-28px min-w-0 items-center gap-7px rounded-full border border-solid px-10px text-11px text-t-secondary`}
        >
          <span
            className='max-w-240px truncate text-12px font-500 text-t-primary'
            title={source ? `${datasetName} — ${source}` : datasetName}
          >
            {datasetName}
          </span>
          <span className='text-t-tertiary' aria-hidden='true'>
            ·
          </span>
          <span className='whitespace-nowrap tabular-nums'>
            {t('common.visualization.dataset.rows', { count: rowCount })}
          </span>
          <span className='text-t-tertiary' aria-hidden='true'>
            ·
          </span>
          <span className='whitespace-nowrap tabular-nums'>
            {t('common.visualization.dataset.variables', { count: columnCount })}
          </span>
          <span className='text-t-tertiary' aria-hidden='true'>
            ·
          </span>
          <span className='whitespace-nowrap tabular-nums'>
            {t('common.visualization.dataset.missing', { count: missingCount })}
          </span>
          {clean ? (
            <span className='ml-3px inline-flex items-center gap-5px whitespace-nowrap'>
              <span className='h-6px w-6px rounded-full bg-success' />
              <span>{t('common.visualization.dataset.clean')}</span>
            </span>
          ) : null}
        </div>
      }
      actions={
        <>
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
        </>
      }
    />
  );
};

export default StudioHeader;
