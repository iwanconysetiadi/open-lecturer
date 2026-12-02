import { Button, Empty } from '@arco-design/web-react';
import { Delete, Refresh } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DataOperation, ScientificDataset } from '../../dataUtils';
import { removeDuplicateRows } from '../../dataUtils';

type SignalWorkspaceProps = {
  dataset: ScientificDataset;
  yColumns: string[];
  operations: DataOperation[];
  onSmooth: (column: string) => void;
  onRemoveDuplicates: () => void;
  onFigure?: (kind: string) => void;
};

/** Reversible, recorded signal transforms. Source values are never overwritten. */
const SignalWorkspace: React.FC<SignalWorkspaceProps> = ({
  dataset,
  yColumns,
  operations,
  onSmooth,
  onRemoveDuplicates,
  onFigure,
}) => {
  const { t } = useTranslation();
  const duplicateCount = dataset.rows.length - removeDuplicateRows(dataset).rows.length;

  return (
    <section className='flex min-h-0 min-w-0 flex-1 flex-col overflow-auto'>
      <div className='shrink-0 border-b border-border-2 px-16px py-10px'>
        <h2 className='m-0 text-13px font-600 text-t-primary'>{t('common.visualization.analysis.signalTitle')}</h2>
        <p className='mb-0 mt-2px max-w-760px text-11px leading-17px text-t-tertiary'>
          {t('common.visualization.analysis.signalHint')}
        </p>
      </div>
      {onFigure ? (
        <div className='flex flex-wrap gap-6px border-b border-border-2 px-16px py-8px'>
          {['fft', 'psd', 'spectrogram', 'peaks', 'autocorrelation', 'crossCorrelation', 'bode'].map((kind) => (
            <Button key={kind} size='small' onClick={() => onFigure(kind)}>
              {t(`common.visualization.scientific.plots.${kind}`)}
            </Button>
          ))}
        </div>
      ) : null}

      <div className='border-b border-border-2 px-16px py-10px'>
        <h3 className='m-0 mb-6px text-10px font-600 uppercase tracking-wide text-t-tertiary'>
          {t('common.visualization.analysis.signalTitle')}
        </h3>
        <div className='flex flex-wrap gap-6px'>
          {yColumns.map((column) => (
            <Button key={column} size='small' icon={<Refresh />} onClick={() => onSmooth(column)}>
              {t('common.visualization.analysis.smoothSeries', { column })}
            </Button>
          ))}
          <Button
            size='small'
            icon={<Delete theme='outline' />}
            disabled={!duplicateCount}
            onClick={onRemoveDuplicates}
          >
            {t('common.visualization.analysis.removeDuplicates')}
            {duplicateCount ? <span className='ml-5px text-t-tertiary'>{duplicateCount}</span> : null}
          </Button>
        </div>
      </div>

      <div className='min-h-0 flex-1 px-16px py-10px'>
        <h3 className='m-0 mb-6px text-10px font-600 uppercase tracking-wide text-t-tertiary'>
          {t('common.visualization.analysis.history')}
        </h3>
        {operations.length ? (
          <ol className='m-0 flex flex-col gap-4px'>
            {operations.map((operation, index) => (
              <li
                key={`${operation.timestamp}-${index}`}
                className='flex items-baseline gap-8px text-11px text-t-secondary'
              >
                <span className='w-16px shrink-0 text-right tabular-nums text-t-tertiary'>{index + 1}</span>
                <span className='font-500 text-t-primary'>{operation.label}</span>
                <span className='min-w-0 truncate text-t-tertiary'>{operation.detail}</span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty description={t('common.visualization.analysis.noTransformations')} />
        )}
      </div>

      <div className='shrink-0 border-t border-border-2 bg-1 px-16px py-7px text-10px leading-16px text-t-tertiary'>
        {t('common.visualization.analysis.transformationDisclosure')}
      </div>
    </section>
  );
};

export default SignalWorkspace;
