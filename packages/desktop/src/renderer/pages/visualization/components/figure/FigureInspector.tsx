import { Checkbox, Select } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { readVariableMeta } from '../../columnMeta';
import type { DataOperation, LinearFit, PlotKind, ScientificDataset } from '../../dataUtils';
import { SERIES_COLORS, seriesColor } from '../../seriesPalette';
import { InspectorField, InspectorSection, InspectorShell, MetaRow, SectionButton } from '../Inspector';

type UncertaintyType = 'SD' | 'SE' | 'ERR';

type FigureInspectorProps = {
  dataset: ScientificDataset;
  numericColumns: string[];
  selectableYColumns: string[];
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  showUncertainty: boolean;
  uncertaintyAvailable: boolean;
  uncertaintyType: UncertaintyType | null;
  showFit: boolean;
  fits: Record<string, LinearFit | null>;
  operations: DataOperation[];
  onXColumnChange: (column: string) => void;
  onToggleYColumn: (column: string, checked: boolean) => void;
  onPlotKindChange: (kind: PlotKind) => void;
  onShowFitChange: (value: boolean) => void;
  onShowUncertaintyChange: (value: boolean) => void;
  onOpenFit: () => void;
  onViewLineage: () => void;
};

const FigureInspector: React.FC<FigureInspectorProps> = ({
  dataset,
  numericColumns,
  selectableYColumns,
  xColumn,
  yColumns,
  plotKind,
  showUncertainty,
  uncertaintyAvailable,
  uncertaintyType,
  showFit,
  fits,
  operations,
  onXColumnChange,
  onToggleYColumn,
  onPlotKindChange,
  onShowFitChange,
  onShowUncertaintyChange,
  onOpenFit,
  onViewLineage,
}) => {
  const { t } = useTranslation();
  const xMeta = readVariableMeta(xColumn);
  const activeFits = yColumns
    .map((column) => ({ column, fit: fits[column] }))
    .filter((item): item is { column: string; fit: LinearFit } => Boolean(item.fit));
  const lastOperation = operations.at(-1);

  return (
    <InspectorShell
      eyebrow={t('common.visualization.inspector.eyebrow')}
      title={t('common.visualization.inspector.figure')}
    >
      <InspectorSection title={t('common.visualization.inspector.data')} defaultOpen>
        <InspectorField label={t('common.visualization.inspector.x')} hint={t('common.visualization.inspector.xRole')}>
          <Select
            size='small'
            value={xColumn}
            onChange={(value) => onXColumnChange(value)}
            aria-label={t('common.visualization.xAxis')}
          >
            {numericColumns.map((column) => (
              <Select.Option key={column} value={column}>
                {column}
              </Select.Option>
            ))}
          </Select>
          {xMeta.unit ? (
            <div className='mt-3px text-10px text-t-tertiary'>
              {xMeta.symbol ?? xMeta.name} · {xMeta.unit}
            </div>
          ) : null}
        </InspectorField>

        <InspectorField label={t('common.visualization.inspector.y')} hint={t('common.visualization.inspector.yRole')}>
          <div className='flex flex-col gap-2px'>
            {selectableYColumns.map((column, index) => {
              const meta = readVariableMeta(column);
              return (
                <Checkbox
                  key={column}
                  value={column}
                  checked={yColumns.includes(column)}
                  onChange={(checked) => onToggleYColumn(column, checked)}
                >
                  <span className='inline-flex min-w-0 items-center gap-6px text-12px text-t-primary'>
                    <span
                      className='inline-block h-6px w-6px shrink-0 rounded-full'
                      style={{ background: seriesColor(index) }}
                      aria-hidden
                    />
                    <span className='truncate'>{meta.symbol ?? meta.name}</span>
                    {meta.unit ? <span className='text-10px text-t-tertiary'>{meta.unit}</span> : null}
                  </span>
                </Checkbox>
              );
            })}
          </div>
        </InspectorField>
      </InspectorSection>

      <InspectorSection title={t('common.visualization.inspector.figure')} defaultOpen>
        <InspectorField label={t('common.visualization.inspector.type')}>
          <Select size='small' value={plotKind} onChange={(value) => onPlotKindChange(value as PlotKind)}>
            {(['line', 'scatter', 'bar'] as const).map((kind) => (
              <Select.Option key={kind} value={kind}>
                {t(`common.visualization.${kind}`)}
              </Select.Option>
            ))}
          </Select>
        </InspectorField>

        <InspectorField
          label={t('common.visualization.inspector.errorBars')}
          hint={
            uncertaintyAvailable && uncertaintyType
              ? t('common.visualization.inspector.errorAvailable', { type: uncertaintyType })
              : t('common.visualization.inspector.errorNone')
          }
        >
          <Select
            size='small'
            value={showUncertainty && uncertaintyAvailable ? 'dataset' : 'none'}
            onChange={(value) => onShowUncertaintyChange(value === 'dataset')}
            disabled={!uncertaintyAvailable}
            aria-label={t('common.visualization.inspector.errorBars')}
          >
            <Select.Option value='none'>{t('common.visualization.toolbar.errorNone')}</Select.Option>
            <Select.Option value='dataset'>{t('common.visualization.toolbar.errorDataset')}</Select.Option>
          </Select>
        </InspectorField>
      </InspectorSection>

      <InspectorSection title={t('common.visualization.inspector.axes')} defaultOpen>
        <MetaRow
          label={t('common.visualization.inspector.xScale')}
          value={t('common.visualization.inspector.linear')}
        />
        <MetaRow
          label={t('common.visualization.inspector.yScale')}
          value={t('common.visualization.inspector.linear')}
        />
      </InspectorSection>

      <InspectorSection title={t('common.visualization.inspector.analysis')} defaultOpen>
        <InspectorField label={t('common.visualization.inspector.fit')}>
          <Select
            size='small'
            value={showFit ? 'linear' : 'none'}
            onChange={(value) => onShowFitChange(value === 'linear')}
            disabled={plotKind === 'bar'}
            aria-label={t('common.visualization.inspector.fit')}
          >
            <Select.Option value='none'>{t('common.visualization.toolbar.fitNone')}</Select.Option>
            <Select.Option value='linear'>{t('common.visualization.toolbar.fitLinear')}</Select.Option>
          </Select>
        </InspectorField>
        {showFit && activeFits.length ? (
          <div className='mt-2px flex flex-col gap-3px rounded-4px bg-1 px-8px py-6px'>
            {activeFits.map(({ column, fit }) => (
              <div key={column} className='flex items-baseline justify-between gap-8px text-11px'>
                <span className='min-w-0 truncate text-t-secondary'>{column}</span>
                <span className='shrink-0 font-500 tabular-nums text-t-primary'>
                  {t('common.visualization.analysis.rSquared')} {fit.rSquared.toPrecision(4)}
                </span>
              </div>
            ))}
            <SectionButton onClick={onOpenFit}>{t('common.visualization.inspector.openFit')}</SectionButton>
          </div>
        ) : null}
      </InspectorSection>

      <InspectorSection title={t('common.visualization.inspector.style')}>
        <MetaRow
          label={t('common.visualization.inspector.palette')}
          value={t('common.visualization.inspector.paletteDefault')}
        />
        <div className='mt-4px flex items-center gap-4px'>
          {SERIES_COLORS.map((color) => (
            <span
              key={color}
              className='h-10px w-10px rounded-2px border border-border-2'
              style={{ background: color }}
            />
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title={t('common.visualization.inspector.source')} defaultOpen>
        <MetaRow label={t('common.visualization.inspector.source')} value={dataset.source} />
        <MetaRow
          label={t('common.visualization.report.rows')}
          value={t('common.visualization.dataset.rows', { count: dataset.rows.length })}
        />
        <MetaRow
          label={t('common.visualization.analysis.history')}
          value={t('common.visualization.inspector.transformations', { count: operations.length })}
        />
        {lastOperation ? (
          <MetaRow label={t('common.visualization.inspector.lastStep')} value={lastOperation.label} />
        ) : null}
        <div className='mt-4px text-11px leading-17px text-t-tertiary'>
          {operations.length ? null : t('common.visualization.inspector.usesSource')}
        </div>
        <div className='mt-4px'>
          <SectionButton onClick={onViewLineage}>{t('common.visualization.inspector.viewLineage')} →</SectionButton>
        </div>
      </InspectorSection>
    </InspectorShell>
  );
};

export default FigureInspector;
