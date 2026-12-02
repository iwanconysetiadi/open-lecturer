import { Button, Empty, Pagination, Select, Tag } from '@arco-design/web-react';
import { Download, Undo } from '@icon-park/react';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { readVariableMeta } from '../../columnMeta';
import type { ColumnStatistics, DataOperation, ScientificDataset } from '../../dataUtils';
import { numericValue } from '../../dataUtils';
import { InspectorField, InspectorSection, InspectorShell, MetaRow, SectionButton } from '../Inspector';
import type { StudioTab } from '../shell/WorkspaceTabs';

type DataWorkspaceProps = {
  dataset: ScientificDataset;
  numericColumns: string[];
  statistics: ColumnStatistics[];
  selectedColumn: string;
  xColumn: string;
  yColumns: string[];
  operations: DataOperation[];
  dataPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onSelectColumn: (column: string) => void;
  onUndo: () => void;
  onExportCsv: () => void;
  onTab: (tab: StudioTab) => void;
  onViewLineage: () => void;
};

/** Scientific data table with a variable inspector; every numeric cell stays as stored. */
const DataWorkspace: React.FC<DataWorkspaceProps> = ({
  dataset,
  numericColumns,
  statistics,
  selectedColumn,
  xColumn,
  yColumns,
  operations,
  dataPage,
  pageSize,
  onPageChange,
  onSelectColumn,
  onUndo,
  onExportCsv,
  onTab,
  onViewLineage,
}) => {
  const { t } = useTranslation();
  const rowCount = dataset.rows.length;
  const visibleRows = dataset.rows.slice((dataPage - 1) * pageSize, dataPage * pageSize);
  const selectedStats = statistics.find((item) => item.column === selectedColumn);
  const selectedMeta = readVariableMeta(selectedColumn);
  const numeric = numericColumns.includes(selectedColumn);
  const distribution = useMemo(() => {
    const values = dataset.rows.map((row) => numericValue(row[selectedColumn])).filter(Number.isFinite);
    if (!values.length) return [];
    let minimum = values[0];
    let maximum = values[0];
    for (const value of values) {
      minimum = Math.min(minimum, value);
      maximum = Math.max(maximum, value);
    }
    const bins = Array<number>(12).fill(0);
    const scale = Math.max(Math.abs(minimum), Math.abs(maximum), 1);
    const span = maximum / scale - minimum / scale;
    for (const value of values) {
      const bin =
        span <= 0 ? 5 : Math.max(0, Math.min(11, Math.floor(((value / scale - minimum / scale) / span) * 12)));
      bins[bin] += 1;
    }
    const peak = Math.max(...bins);
    return bins.map((count) => count / peak);
  }, [dataset, selectedColumn]);
  const role =
    selectedColumn === xColumn
      ? t('common.visualization.inspector.independent')
      : yColumns.includes(selectedColumn)
        ? t('common.visualization.inspector.dependent')
        : t('common.visualization.inspector.none');

  return (
    <section data-studio='data' className='flex min-w-0 flex-1'>
      <div data-studio='data-canvas' className='flex min-w-0 flex-1 flex-col'>
        <div
          data-studio='workspace-toolbar'
          className='flex shrink-0 flex-wrap items-center justify-between gap-8px border-b border-border-2 px-14px py-8px'
        >
          <div className='flex min-w-0 flex-wrap items-center gap-8px'>
            <div data-studio='object-title'>
              <span>{t('common.visualization.dataPreview')}</span>
              <h2 className='m-0 truncate text-13px font-600 text-t-primary'>{dataset.name}</h2>
            </div>
            <Tag size='small'>
              {t('common.visualization.analysis.rowsRange', {
                start: rowCount ? (dataPage - 1) * pageSize + 1 : 0,
                end: Math.min(dataPage * pageSize, rowCount),
                total: rowCount,
              })}
            </Tag>
          </div>
          <div data-studio='context-actions' className='flex items-center gap-4px'>
            <Button size='mini' type='text' onClick={() => onTab('signal')}>
              {t('common.visualization.analysis.tabs.signal')}
            </Button>
            <Button size='mini' type='text' onClick={() => onTab('statistics')}>
              {t('common.visualization.analysis.tabs.statistics')}
            </Button>
            <Button size='mini' type='text' onClick={() => onTab('figure')}>
              {t('common.visualization.analysis.tabs.figure')}
            </Button>
            <Button size='mini' icon={<Download />} onClick={onExportCsv}>
              {t('common.visualization.analysis.exportCsv')}
            </Button>
          </div>
        </div>

        {rowCount ? (
          <div data-studio='table-scroll' className='min-h-0 flex-1 overflow-auto'>
            <table
              data-studio='table'
              className='w-full border-collapse text-left text-12px'
              style={{ minWidth: 48 + dataset.columns.length * 150 }}
            >
              <thead className='sticky top-0 z-1 bg-1 text-10px tracking-wide text-t-tertiary'>
                <tr>
                  <th className='w-48px whitespace-nowrap border-b border-border-2 px-12px py-6px text-right font-500'>
                    #
                  </th>
                  {dataset.columns.map((column) => (
                    <th
                      key={column}
                      scope='col'
                      data-selected={selectedColumn === column}
                      className='min-w-110px whitespace-nowrap border-b border-border-2 px-12px py-6px font-500'
                    >
                      <Button
                        type='text'
                        data-studio='column-heading'
                        aria-label={column}
                        aria-pressed={selectedColumn === column}
                        onClick={() => onSelectColumn(column)}
                      >
                        <span data-studio='column-name'>{column}</span>
                        <span data-studio='column-meta'>
                          {column === xColumn
                            ? t('common.visualization.inspector.xRole')
                            : yColumns.includes(column)
                              ? t('common.visualization.inspector.yRole')
                              : numericColumns.includes(column)
                                ? t('common.visualization.inspector.numeric')
                                : t('common.visualization.inspector.text')}
                        </span>
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, rowIndex) => (
                  <tr key={rowIndex} className='border-b border-border-2 last:border-b-0 hover:bg-1'>
                    <td className='px-12px py-5px text-right text-10px tabular-nums text-t-tertiary'>
                      {(dataPage - 1) * pageSize + rowIndex + 1}
                    </td>
                    {dataset.columns.map((column) => (
                      <td
                        key={column}
                        data-selected={selectedColumn === column}
                        className={`max-w-260px truncate px-12px py-5px ${
                          numericColumns.includes(column)
                            ? 'text-right tabular-nums text-t-secondary'
                            : 'text-t-secondary'
                        }`}
                        title={row[column]}
                      >
                        {row[column] || <span className='text-warning'>{t('common.visualization.missingCell')}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div data-studio='table-caption'>
              <span>{t('common.visualization.localOnly')}</span>
              <span>{t('common.visualization.dataset.variables', { count: dataset.columns.length })}</span>
            </div>
          </div>
        ) : (
          <div className='flex min-h-0 flex-1 items-center justify-center p-24px'>
            <Empty description={t('common.visualization.emptyDataset')} />
          </div>
        )}

        <div data-studio='history' className='shrink-0 border-t border-border-2'>
          <div className='flex items-center justify-between gap-8px px-14px py-5px'>
            <div className='flex min-w-0 items-center gap-7px text-11px'>
              <strong className='font-500 text-t-primary'>{t('common.visualization.analysis.history')}</strong>
              <span className='text-t-tertiary'>
                {t('common.visualization.inspector.transformations', { count: operations.length })}
              </span>
            </div>
            <Button size='mini' type='text' icon={<Undo />} disabled={!operations.length} onClick={onUndo}>
              {t('common.visualization.analysis.undo')}
            </Button>
          </div>
          {operations.length ? (
            <ol className='m-0 max-h-72px overflow-auto px-14px pb-6px'>
              {operations.map((operation, index) => (
                <li key={`${operation.timestamp}-${index}`} className='text-11px leading-17px text-t-secondary'>
                  <span className='mr-5px tabular-nums text-t-tertiary'>{index + 1}.</span>
                  {operation.label} — {operation.detail}
                </li>
              ))}
            </ol>
          ) : null}
        </div>

        {rowCount > pageSize ? (
          <div className='flex shrink-0 justify-end border-t border-border-2 px-14px py-6px'>
            <Pagination size='small' current={dataPage} pageSize={pageSize} total={rowCount} onChange={onPageChange} />
          </div>
        ) : null}
      </div>

      <InspectorShell eyebrow={t('common.visualization.inspector.eyebrow')} title={selectedColumn} width={288}>
        <InspectorSection title={t('common.visualization.project.variables')} defaultOpen>
          <InspectorField label={t('common.visualization.inspector.variable')}>
            <Select size='small' value={selectedColumn} onChange={(value) => onSelectColumn(value)}>
              {dataset.columns.map((column) => (
                <Select.Option key={column} value={column}>
                  {column}
                </Select.Option>
              ))}
            </Select>
          </InspectorField>
          <MetaRow
            label={t('common.visualization.inspector.type')}
            value={numeric ? t('common.visualization.inspector.numeric') : t('common.visualization.inspector.text')}
          />
          <MetaRow label={t('common.visualization.inspector.role')} value={role} />
          <MetaRow
            label={t('common.visualization.inspector.unit')}
            value={selectedMeta.unit ?? '—'}
            muted={!selectedMeta.unit}
          />
          {selectedMeta.symbol ? (
            <MetaRow label={t('common.visualization.inspector.symbol')} value={selectedMeta.symbol} />
          ) : null}
        </InspectorSection>

        {numeric && selectedStats ? (
          <InspectorSection title={t('common.visualization.analysis.statisticsTitle')} defaultOpen>
            <MetaRow label={t('common.visualization.analysis.validN')} value={selectedStats.n} />
            <MetaRow label={t('common.visualization.inspector.missing')} value={selectedStats.missing} />
            <MetaRow
              label={t('common.visualization.inspector.range')}
              value={
                selectedStats.minimum === null || selectedStats.maximum === null
                  ? '—'
                  : `${selectedStats.minimum.toPrecision(4)} – ${selectedStats.maximum.toPrecision(4)}`
              }
            />
            <MetaRow
              label={t('common.visualization.inspector.mean')}
              value={selectedStats.mean === null ? '—' : selectedStats.mean.toPrecision(4)}
            />
            <MetaRow
              label={t('common.visualization.inspector.sd')}
              value={selectedStats.standardDeviation === null ? '—' : selectedStats.standardDeviation.toPrecision(4)}
            />
            <p className='mb-0 mt-6px text-10px leading-15px text-t-tertiary'>
              {t('common.visualization.analysis.statisticsHint')}
            </p>
          </InspectorSection>
        ) : null}
        {numeric && distribution.length > 0 ? (
          <InspectorSection title={t('common.visualization.explore.smallMultiples')} defaultOpen>
            <figure data-studio='distribution'>
              <svg
                viewBox='0 0 240 64'
                role='img'
                aria-label={`${selectedColumn} · ${t('common.visualization.explore.smallMultiples')}`}
              >
                {distribution.map((height, index) => (
                  <rect key={index} x={index * 20 + 2} y={60 - height * 54} width='15' height={height * 54} rx='1' />
                ))}
                <path d='M0 61H240' />
              </svg>
              <figcaption>
                <span>{selectedStats?.minimum ?? '—'}</span>
                <span>{selectedColumn}</span>
                <span>{selectedStats?.maximum ?? '—'}</span>
              </figcaption>
            </figure>
          </InspectorSection>
        ) : null}
        <InspectorSection title={t('common.visualization.inspector.source')} defaultOpen>
          <p data-studio='source-name'>{dataset.source}</p>
          <MetaRow label={t('common.visualization.project.datasets')} value={dataset.name} />
          <MetaRow label={t('common.visualization.analysis.history')} value={operations.length} />
          <SectionButton onClick={onViewLineage}>{t('common.visualization.inspector.viewLineage')} →</SectionButton>
        </InspectorSection>
      </InspectorShell>
    </section>
  );
};

export default DataWorkspace;
