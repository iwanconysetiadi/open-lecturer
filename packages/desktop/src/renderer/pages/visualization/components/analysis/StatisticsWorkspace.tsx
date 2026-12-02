import React from 'react';
import { Button } from '@arco-design/web-react';
import { useTranslation } from 'react-i18next';
import type { ColumnStatistics } from '../../dataUtils';
import type { ScientificFigureSpec } from '@/common/adapter/ipcBridge';

type StatisticsWorkspaceProps = {
  statistics: ColumnStatistics[];
  onFigure?: (kind: string, test?: ScientificFigureSpec['statisticalTest']) => void;
};

const COLUMNS = [
  'variable',
  'validN',
  'missing',
  'nonNumeric',
  'mean',
  'standardDeviation',
  'standardError',
  'median',
  'minimum',
  'maximum',
] as const;

/** Descriptive statistics stays a dense, inspectable table rather than a card grid. */
const StatisticsWorkspace: React.FC<StatisticsWorkspaceProps> = ({ statistics, onFigure }) => {
  const { t } = useTranslation();

  return (
    <section className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <div className='shrink-0 border-b border-border-2 px-16px py-10px'>
        <h2 className='m-0 text-13px font-600 text-t-primary'>{t('common.visualization.analysis.statisticsTitle')}</h2>
        <p className='mb-0 mt-2px text-11px leading-17px text-t-tertiary'>
          {t('common.visualization.analysis.statisticsHint')}
        </p>
      </div>
      {onFigure ? (
        <div className='flex flex-wrap gap-6px border-b border-border-2 px-16px py-8px'>
          <Button size='small' onClick={() => onFigure('violinPoints', 'anova')}>
            {t('common.visualization.scientific.options.anova')}
          </Button>
          <Button size='small' onClick={() => onFigure('boxPoints', 'welch')}>
            {t('common.visualization.scientific.options.welch')}
          </Button>
          {['violinPoints', 'boxPoints', 'meanCi', 'histogramFit', 'correlationHeatmap', 'pair'].map((kind) => (
            <Button key={kind} size='small' onClick={() => onFigure(kind)}>
              {t(`common.visualization.scientific.plots.${kind}`)}
            </Button>
          ))}
        </div>
      ) : null}
      <div className='min-h-0 flex-1 overflow-auto'>
        <table className='w-full border-collapse text-left text-12px'>
          <thead className='sticky top-0 z-10 bg-1 text-10px uppercase tracking-wide text-t-tertiary'>
            <tr>
              {COLUMNS.map((key) => (
                <th
                  key={key}
                  className={`whitespace-nowrap border-b border-border-2 px-14px py-6px font-500 ${
                    key === 'variable' ? '' : 'text-right'
                  }`}
                >
                  {t(`common.visualization.analysis.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statistics.map((item) => (
              <tr key={item.column} className='border-b border-border-2 last:border-b-0 hover:bg-1'>
                <td className='px-14px py-6px font-500 text-t-primary'>{item.column}</td>
                <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>{item.n}</td>
                <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>{item.missing}</td>
                <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>{item.nonNumeric}</td>
                {[item.mean, item.standardDeviation, item.standardError, item.median, item.minimum, item.maximum].map(
                  (value, index) => (
                    <td key={index} className='px-14px py-6px text-right tabular-nums text-t-secondary'>
                      {value === null ? '—' : value.toPrecision(5)}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!statistics.length ? (
          <p className='px-16px py-24px text-12px text-t-tertiary'>
            {t('common.visualization.analysis.noNumericData')}
          </p>
        ) : null}
      </div>
    </section>
  );
};

export default StatisticsWorkspace;
