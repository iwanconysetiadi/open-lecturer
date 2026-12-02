import { Button, Message } from '@arco-design/web-react';
import { Code, Copy } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ColumnStatistics, DataOperation, LinearFit, PlotKind, ScientificDataset } from '../../dataUtils';
import type { ComputeRuntime } from '../../notebook';

type ReportWorkspaceProps = {
  dataset: ScientificDataset;
  statistics: ColumnStatistics[];
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  showFit: boolean;
  showUncertainty: boolean;
  fits: Record<string, LinearFit | null>;
  operations: DataOperation[];
  runtime: ComputeRuntime;
  onOpenFigure: () => void;
  onOpenNotebook: () => void;
};

const number = (value: number | null): string => (value === null ? '—' : value.toPrecision(4));

/** Read-only report assembled from artifacts already present in Studio; nothing is recomputed. */
const ReportWorkspace: React.FC<ReportWorkspaceProps> = ({
  dataset,
  statistics,
  xColumn,
  yColumns,
  plotKind,
  showFit,
  showUncertainty,
  fits,
  operations,
  runtime,
  onOpenFigure,
  onOpenNotebook,
}) => {
  const { t } = useTranslation();
  const plotLabel = t(`common.visualization.${plotKind}`);
  const runtimeLabel = t(`common.visualization.compute.runtimes.${runtime}`);
  const missing =
    dataset.rows.length * dataset.columns.length -
    dataset.rows.reduce(
      (total, row) => total + dataset.columns.filter((column) => row[column].trim() !== '').length,
      0
    );

  const buildMarkdown = (): string => {
    const lines = [
      `# ${dataset.name}`,
      '',
      `## ${t('common.visualization.report.dataset')}`,
      `- ${t('common.visualization.report.source')}: ${dataset.source}`,
      `- ${t('common.visualization.report.rows')}: ${dataset.rows.length}`,
      `- ${t('common.visualization.report.variables')}: ${dataset.columns.length}`,
      `- ${t('common.visualization.report.missing')}: ${missing}`,
      '',
      `## ${t('common.visualization.report.preprocessing')}`,
      ...(operations.length
        ? operations.map((operation, index) => `${index + 1}. ${operation.label} — ${operation.detail}`)
        : [t('common.visualization.report.noTransformations')]),
      '',
      `## ${t('common.visualization.report.statistics')}`,
      `| ${t('common.visualization.analysis.variable')} | ${t('common.visualization.analysis.validN')} | ${t('common.visualization.analysis.mean')} | ${t('common.visualization.analysis.standardDeviation')} | ${t('common.visualization.analysis.median')} |`,
      '| --- | ---: | ---: | ---: | ---: |',
      ...statistics.map(
        (item) =>
          `| ${item.column} | ${item.n} | ${number(item.mean)} | ${number(item.standardDeviation)} | ${number(item.median)} |`
      ),
      '',
      `## ${t('common.visualization.report.fit')}`,
      ...(yColumns.length
        ? yColumns.map((column) => {
            const fit = fits[column];
            return fit
              ? `- ${column}: y = ${fit.slope.toPrecision(5)}x + ${fit.intercept.toPrecision(5)}, R² = ${fit.rSquared.toPrecision(5)}, n = ${fit.n}`
              : `- ${column}: —`;
          })
        : [t('common.visualization.report.noFit')]),
      '',
      `## ${t('common.visualization.report.figure')}`,
      `- ${t('common.visualization.report.figureSpec', { kind: plotLabel, x: xColumn, series: yColumns.join(', ') || '—' })}`,
      `- ${t('common.visualization.report.errorBars')}: ${showUncertainty ? t('common.visualization.report.on') : t('common.visualization.report.off')}`,
      `- ${t('common.visualization.report.fit')}: ${showFit ? t('common.visualization.report.on') : t('common.visualization.report.off')}`,
      '',
      `## ${t('common.visualization.report.reproducibility')}`,
      `- ${t('common.visualization.report.runtime')}: ${runtimeLabel}`,
      `- ${t('common.visualization.report.transformations')}: ${operations.length}`,
      `- ${t('common.visualization.report.notebook')}: ${t('common.visualization.report.available')}`,
      '',
      `> ${t('common.visualization.report.warning')}`,
    ];
    return lines.join('\n');
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      Message.success(t('common.visualization.report.copied'));
    } catch {
      Message.error(t('common.visualization.report.copyFailed'));
    }
  };

  return (
    <section className='flex min-h-0 min-w-0 flex-1 flex-col'>
      <div className='flex shrink-0 flex-wrap items-start justify-between gap-10px border-b border-border-2 px-16px py-10px'>
        <div className='min-w-0'>
          <h2 className='m-0 text-13px font-600 text-t-primary'>{t('common.visualization.report.title')}</h2>
          <p className='mb-0 mt-2px max-w-760px text-11px leading-17px text-t-tertiary'>
            {t('common.visualization.report.hint')}
          </p>
        </div>
        <div className='flex flex-wrap items-center gap-6px'>
          <Button size='small' icon={<Code />} onClick={onOpenNotebook}>
            {t('common.visualization.report.notebook')}
          </Button>
          <Button size='small' icon={<Copy />} onClick={() => void copyReport()}>
            {t('common.visualization.report.copy')}
          </Button>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-auto'>
        <div className='mx-auto flex w-full max-w-820px flex-col gap-18px px-20px py-16px'>
          <ReportSection title={t('common.visualization.report.dataset')}>
            <MetaLine label={t('common.visualization.report.source')} value={dataset.source} />
            <MetaLine label={t('common.visualization.report.rows')} value={String(dataset.rows.length)} />
            <MetaLine label={t('common.visualization.report.variables')} value={String(dataset.columns.length)} />
            <MetaLine label={t('common.visualization.report.missing')} value={String(missing)} />
            <p className='mb-0 mt-6px text-10px leading-16px text-t-tertiary'>
              {t('common.visualization.report.valuesPreserved')}
            </p>
          </ReportSection>

          <ReportSection title={t('common.visualization.report.preprocessing')}>
            {operations.length ? (
              <ol className='m-0 flex flex-col gap-3px'>
                {operations.map((operation, index) => (
                  <li key={`${operation.timestamp}-${index}`} className='text-11px leading-18px text-t-secondary'>
                    <span className='mr-6px tabular-nums text-t-tertiary'>{index + 1}.</span>
                    {operation.label} — {operation.detail}
                  </li>
                ))}
              </ol>
            ) : (
              <p className='m-0 text-11px text-t-tertiary'>{t('common.visualization.report.noTransformations')}</p>
            )}
          </ReportSection>

          <ReportSection title={t('common.visualization.report.statistics')}>
            <table className='w-full border-collapse text-left text-11px'>
              <thead className='text-10px uppercase tracking-wide text-t-tertiary'>
                <tr>
                  {['variable', 'validN', 'mean', 'standardDeviation', 'median', 'minimum', 'maximum'].map((key) => (
                    <th
                      key={key}
                      className={`border-b border-border-2 py-4px font-500 ${key === 'variable' ? 'pr-12px' : 'px-8px text-right'}`}
                    >
                      {t(`common.visualization.analysis.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {statistics.map((item) => (
                  <tr key={item.column} className='border-b border-border-2 last:border-b-0'>
                    <td className='py-4px pr-12px font-500 text-t-primary'>{item.column}</td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>{item.n}</td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>{number(item.mean)}</td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>
                      {number(item.standardDeviation)}
                    </td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>{number(item.median)}</td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>{number(item.minimum)}</td>
                    <td className='px-8px py-4px text-right tabular-nums text-t-secondary'>{number(item.maximum)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ReportSection>

          <ReportSection title={t('common.visualization.report.fit')}>
            {yColumns.length ? (
              <div className='flex flex-col gap-4px'>
                {yColumns.map((column) => {
                  const fit = fits[column];
                  return (
                    <div key={column} className='flex items-baseline justify-between gap-8px text-11px'>
                      <span className='min-w-0 truncate font-500 text-t-primary'>{column}</span>
                      <span className='shrink-0 tabular-nums text-t-secondary'>
                        {fit
                          ? `y = ${fit.slope.toPrecision(4)}x + ${fit.intercept.toPrecision(4)} · R² ${fit.rSquared.toPrecision(4)}`
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className='m-0 text-11px text-t-tertiary'>{t('common.visualization.report.noFit')}</p>
            )}
            <p className='mb-0 mt-6px text-10px leading-16px text-t-tertiary'>
              {t('common.visualization.report.warning')}
            </p>
          </ReportSection>

          <ReportSection title={t('common.visualization.report.figure')}>
            <MetaLine
              label={t('common.visualization.report.figure')}
              value={t('common.visualization.report.figureSpec', {
                kind: plotLabel,
                x: xColumn,
                series: yColumns.join(', ') || '—',
              })}
            />
            <MetaLine
              label={t('common.visualization.report.errorBars')}
              value={showUncertainty ? t('common.visualization.report.on') : t('common.visualization.report.off')}
            />
            <MetaLine
              label={t('common.visualization.report.fit')}
              value={showFit ? t('common.visualization.report.on') : t('common.visualization.report.off')}
            />
            <Button size='mini' type='text' className='!mt-4px !px-0 !text-11px' onClick={onOpenFigure}>
              {t('common.visualization.figure.openStudio')} →
            </Button>
          </ReportSection>

          <ReportSection title={t('common.visualization.report.reproducibility')}>
            <MetaLine label={t('common.visualization.report.runtime')} value={runtimeLabel} />
            <MetaLine label={t('common.visualization.report.transformations')} value={String(operations.length)} />
            <MetaLine
              label={t('common.visualization.report.notebook')}
              value={t('common.visualization.report.available')}
            />
            <MetaLine label={t('common.visualization.report.source')} value={dataset.source} />
          </ReportSection>
        </div>
      </div>
    </section>
  );
};

const ReportSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h3 className='m-0 mb-6px border-b border-border-2 pb-4px text-10px font-600 uppercase tracking-wide text-t-tertiary'>
      {title}
    </h3>
    {children}
  </section>
);

const MetaLine: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className='flex items-baseline justify-between gap-12px py-2px text-11px'>
    <span className='shrink-0 text-t-tertiary'>{label}</span>
    <span className='min-w-0 truncate text-right font-500 text-t-primary' title={value}>
      {value}
    </span>
  </div>
);

export default ReportWorkspace;
