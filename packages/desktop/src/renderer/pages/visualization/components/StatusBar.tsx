import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ComputeRuntime } from '../notebook';

type StatusBarProps = {
  datasetName: string;
  rowCount: number;
  columnCount: number;
  transformationCount: number;
  runtime: ComputeRuntime;
};

/** Desktop-application status strip: context on the left, execution state on the right. */
const StatusBar: React.FC<StatusBarProps> = ({ datasetName, rowCount, columnCount, transformationCount, runtime }) => {
  const { t } = useTranslation();

  return (
    <footer
      data-studio='status'
      className='flex h-23px shrink-0 items-center justify-between gap-12px border-t border-border-2 bg-base px-12px text-10px text-t-tertiary'
    >
      <div className='flex min-w-0 items-center gap-6px'>
        <span className='max-w-280px truncate text-t-secondary' title={datasetName}>
          {datasetName}
        </span>
        <span aria-hidden>·</span>
        <span className='tabular-nums'>{t('common.visualization.dataset.rows', { count: rowCount })}</span>
        <span aria-hidden>·</span>
        <span className='tabular-nums'>{t('common.visualization.dataset.variables', { count: columnCount })}</span>
        <span aria-hidden>·</span>
        <span className='tabular-nums'>
          {t('common.visualization.inspector.transformations', { count: transformationCount })}
        </span>
      </div>
      <div className='flex shrink-0 items-center gap-6px'>
        <span className='text-t-secondary'>{t(`common.visualization.compute.runtimes.${runtime}`)}</span>
        <span className='inline-block h-5px w-5px rounded-full bg-success' aria-hidden />
        <span>{t('common.visualization.status.ready')}</span>
      </div>
    </footer>
  );
};

export default StatusBar;
