import { Button } from '@arco-design/web-react';
import { ArrowRight } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import ChartPreview from '../../ChartPreview';
import { formatVariableLabel } from '../../columnMeta';
import type { ColumnStatistics, ScientificDataset } from '../../dataUtils';

type ExploreWorkspaceProps = {
  dataset: ScientificDataset;
  numericColumns: string[];
  statistics: ColumnStatistics[];
  xColumn: string;
  onOpenFigure: () => void;
};

/** Fast, read-only overview built from the same summaries and figure engine as the rest of Studio. */
const ExploreWorkspace: React.FC<ExploreWorkspaceProps> = ({
  dataset,
  numericColumns,
  statistics,
  xColumn,
  onOpenFigure,
}) => {
  const { t } = useTranslation();
  const rowCount = dataset.rows.length;
  const previewColumns = numericColumns
    .filter((column) => column !== xColumn && !/_((sd)|(se)|(err))$/i.test(column))
    .slice(0, 3);

  return (
    <section className='flex min-w-0 flex-1 flex-col overflow-auto'>
      <div className='flex shrink-0 flex-wrap items-start justify-between gap-10px border-b border-border-2 px-16px py-10px'>
        <div className='min-w-0'>
          <h2 className='m-0 text-13px font-600 text-t-primary'>{t('common.visualization.explore.title')}</h2>
          <p className='mb-0 mt-2px max-w-680px text-11px leading-17px text-t-tertiary'>
            {t('common.visualization.explore.hint')}
          </p>
        </div>
        <Button size='small' type='text' onClick={onOpenFigure}>
          {t('common.visualization.explore.openFigure')}
          <ArrowRight theme='outline' size='12' className='ml-4px' />
        </Button>
      </div>

      <div className='grid min-h-0 flex-1 grid-cols-1 gap-0 xl:grid-cols-[340px_minmax(0,1fr)]'>
        <div className='min-w-0 border-b border-border-2 xl:border-b-0 xl:border-r'>
          <div className='flex items-center justify-between px-14px py-7px'>
            <h3 className='m-0 text-10px font-600 uppercase tracking-wide text-t-tertiary'>
              {t('common.visualization.explore.variables')}
            </h3>
            <span className='text-10px text-t-tertiary'>{t('common.visualization.explore.completeness')}</span>
          </div>
          <table className='w-full border-collapse text-left text-11px'>
            <thead className='bg-1 text-10px text-t-tertiary'>
              <tr>
                <th className='border-y border-border-2 px-14px py-5px font-500'>
                  {t('common.visualization.inspector.variable')}
                </th>
                <th className='border-y border-border-2 px-8px py-5px text-right font-500'>
                  {t('common.visualization.inspector.validN')}
                </th>
                <th className='border-y border-border-2 px-8px py-5px text-right font-500'>
                  {t('common.visualization.inspector.missing')}
                </th>
                <th className='border-y border-border-2 px-14px py-5px font-500'>
                  {t('common.visualization.inspector.mean')}
                </th>
              </tr>
            </thead>
            <tbody>
              {statistics.map((item) => {
                const missingShare = rowCount ? Math.round(((rowCount - item.n) / rowCount) * 100) : 0;
                return (
                  <tr key={item.column} className='border-b border-border-2 last:border-b-0 hover:bg-1'>
                    <td className='max-w-150px truncate px-14px py-5px font-500 text-t-primary' title={item.column}>
                      <span className='inline-flex items-center gap-5px'>
                        <span className='inline-block h-4px w-4px rounded-full bg-primary' aria-hidden />
                        {item.column}
                      </span>
                    </td>
                    <td className='px-8px py-5px text-right tabular-nums text-t-secondary'>{item.n}</td>
                    <td className='px-8px py-5px text-right tabular-nums text-t-secondary'>{item.missing}</td>
                    <td className='px-14px py-5px'>
                      <div className='flex items-center gap-7px'>
                        <span className='w-56px truncate text-right tabular-nums text-t-secondary'>
                          {item.mean === null ? '—' : item.mean.toPrecision(4)}
                        </span>
                        <span className='h-3px flex-1 overflow-hidden rounded-full bg-2' aria-hidden>
                          <span
                            className={`block h-full ${missingShare ? 'bg-warning' : 'bg-success'}`}
                            style={{ width: `${100 - missingShare}%` }}
                          />
                        </span>
                        <span className='w-42px text-right text-9px tabular-nums text-t-tertiary'>
                          {missingShare
                            ? t('common.visualization.explore.missingShare', { count: item.missing })
                            : t('common.visualization.explore.complete')}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!statistics.length ? (
            <p className='px-14px py-16px text-11px text-t-tertiary'>
              {t('common.visualization.analysis.noNumericData')}
            </p>
          ) : null}
        </div>

        <div className='min-w-0 p-12px'>
          <div className='mb-8px flex flex-wrap items-baseline justify-between gap-6px'>
            <h3 className='m-0 text-10px font-600 uppercase tracking-wide text-t-tertiary'>
              {t('common.visualization.explore.smallMultiples')}
            </h3>
            <span className='text-10px text-t-tertiary'>{t('common.visualization.explore.smallMultiplesHint')}</span>
          </div>
          {previewColumns.length ? (
            <div className='grid grid-cols-1 gap-10px lg:grid-cols-2 2xl:grid-cols-3'>
              {previewColumns.map((column) => (
                <article key={column} className='min-w-0 overflow-hidden rounded-5px border border-border-2 bg-base'>
                  <div className='flex items-baseline justify-between gap-6px border-b border-border-2 px-10px py-5px'>
                    <span className='truncate text-11px font-500 text-t-primary'>{column}</span>
                    <span className='shrink-0 text-9px text-t-tertiary'>
                      {t('common.visualization.explore.versus')} {formatVariableLabel(xColumn)}
                    </span>
                  </div>
                  <div className='h-168px px-4px py-4px'>
                    <ChartPreview
                      dataset={dataset}
                      xColumn={xColumn}
                      yColumns={[column]}
                      kind='scatter'
                      showUncertainty={false}
                      showFit={false}
                      fits={{}}
                      xLabel={formatVariableLabel(xColumn)}
                      yLabel={formatVariableLabel(column)}
                      emptyLabel={t('common.visualization.chartNeedsNumeric')}
                      compact
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className='m-0 rounded-5px border border-border-2 bg-base px-12px py-16px text-11px text-t-tertiary'>
              {t('common.visualization.explore.noNumeric')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default ExploreWorkspace;
