import React from 'react';
import { Button } from '@arco-design/web-react';
import { useTranslation } from 'react-i18next';
import type { LinearFit } from '../../dataUtils';

type FitWorkspaceProps = {
  xColumn: string;
  yColumns: string[];
  fits: Record<string, LinearFit | null>;
  onFigure?: () => void;
};

/** Fit workspace: one model per selected series, with the values the canvas overlays. */
const FitWorkspace: React.FC<FitWorkspaceProps> = ({ xColumn, yColumns, fits, onFigure }) => {
  const { t } = useTranslation();
  const columns = ['variable', 'validN', 'slope', 'intercept', 'rSquared', 'residualStandardError'] as const;

  return (
    <section className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <div className='shrink-0 border-b border-border-2 px-16px py-10px'>
        <h2 className='m-0 text-13px font-600 text-t-primary'>{t('common.visualization.analysis.linearFitTitle')}</h2>
        <p className='mb-0 mt-2px text-11px leading-17px text-t-tertiary'>
          {t('common.visualization.analysis.linearFitHint', { x: xColumn })}
        </p>
      </div>
      {onFigure ? (
        <div className='px-16px py-8px'>
          <Button size='small' onClick={onFigure}>
            {t('common.visualization.scientific.openModel')}
          </Button>
        </div>
      ) : null}
      <div className='min-h-0 flex-1 overflow-auto'>
        <table className='w-full border-collapse text-left text-12px'>
          <thead className='sticky top-0 z-10 bg-1 text-10px uppercase tracking-wide text-t-tertiary'>
            <tr>
              {columns.map((key) => (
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
            {yColumns.map((column) => {
              const fit = fits[column];
              return (
                <tr key={column} className='border-b border-border-2 last:border-b-0 hover:bg-1'>
                  <td className='px-14px py-6px font-500 text-t-primary'>{column}</td>
                  <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>{fit?.n ?? '—'}</td>
                  <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>
                    {fit?.slope.toPrecision(5) ?? '—'}
                  </td>
                  <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>
                    {fit?.intercept.toPrecision(5) ?? '—'}
                  </td>
                  <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>
                    {fit?.rSquared.toPrecision(5) ?? '—'}
                  </td>
                  <td className='px-14px py-6px text-right tabular-nums text-t-secondary'>
                    {fit?.residualStandardError?.toPrecision(5) ?? '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!yColumns.length ? (
          <p className='px-16px py-24px text-12px text-t-tertiary'>{t('common.visualization.chooseSeries')}</p>
        ) : null}
      </div>
      <div className='shrink-0 border-t border-border-2 bg-1 px-16px py-7px text-10px leading-16px text-t-tertiary'>
        {t('common.visualization.analysis.fitDisclosure')}
      </div>
    </section>
  );
};

export default FitWorkspace;
