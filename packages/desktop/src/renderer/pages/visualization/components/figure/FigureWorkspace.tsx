import { Button, Dropdown, Menu } from '@arco-design/web-react';
import { Download } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import ChartPreview from '../../ChartPreview';
import { formatVariableLabel } from '../../columnMeta';
import type { LinearFit, PlotKind, ScientificDataset } from '../../dataUtils';
import type { StudioTab } from '../shell/WorkspaceTabs';

export type ExportFormat = 'svg' | 'png' | 'csv' | 'copy';

type FigureWorkspaceProps = {
  dataset: ScientificDataset;
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  showUncertainty: boolean;
  showFit: boolean;
  fits: Record<string, LinearFit | null>;
  uncertaintyAvailable: boolean;
  uncertaintyType: 'SD' | 'SE' | 'ERR' | null;
  chartRef: React.RefObject<HTMLDivElement | null>;
  onShowFitChange: (value: boolean) => void;
  onShowUncertaintyChange: (value: boolean) => void;
  onExport: (format: ExportFormat) => void;
  onOpenAssistant: () => void;
  onTab: (tab: StudioTab) => void;
};

/** Figure Studio: the canvas owns the workspace; tools sit on its edge. */
const FigureWorkspace: React.FC<FigureWorkspaceProps> = ({
  dataset,
  xColumn,
  yColumns,
  plotKind,
  showUncertainty,
  showFit,
  fits,
  uncertaintyAvailable,
  uncertaintyType,
  chartRef,
  onShowFitChange,
  onShowUncertaintyChange,
  onExport,
  onOpenAssistant,
  onTab,
}) => {
  const { t } = useTranslation();
  const plotLabel = t(`common.visualization.${plotKind}`);
  const seriesLabel = yColumns.length ? yColumns.join(', ') : t('common.visualization.inspector.none');

  return (
    <section data-studio='figure' className='flex min-w-0 flex-1 flex-col bg-base'>
      <div className='flex min-w-0 flex-wrap items-start justify-between gap-10px border-b border-border-2 px-16px py-10px'>
        <div className='min-w-0'>
          <div className='flex items-center gap-6px text-10px font-500 uppercase tracking-wide text-t-tertiary'>
            <span>{t('common.visualization.figureStudio')}</span>
            <span aria-hidden>·</span>
            <span className='tabular-nums'>{t('common.visualization.figure.label')}</span>
          </div>
          <h2 className='m-0 mt-3px truncate text-17px font-600 leading-24px text-t-primary' title={dataset.name}>
            {dataset.name}
          </h2>
          <div className='mt-1px flex min-w-0 flex-wrap items-center gap-x-7px gap-y-2px text-11px text-t-tertiary'>
            <span>{t('common.visualization.figure.meta', { kind: plotLabel, series: seriesLabel })}</span>
            <span aria-hidden>·</span>
            <span className='truncate' title={dataset.source}>
              {t('common.visualization.figure.provenance', {
                source: dataset.source,
                x: formatVariableLabel(xColumn),
                y: yColumns.map(formatVariableLabel).join(', ') || t('common.visualization.inspector.none'),
              })}
            </span>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-5px'>
          <Dropdown
            trigger='click'
            position='br'
            droplist={
              <Menu selectedKeys={[showFit ? 'linear' : 'none']}>
                <Menu.Item key='none' onClick={() => onShowFitChange(false)}>
                  {t('common.visualization.toolbar.fitNone')}
                </Menu.Item>
                <Menu.Item key='linear' onClick={() => onShowFitChange(true)}>
                  {t('common.visualization.toolbar.fitLinear')}
                </Menu.Item>
              </Menu>
            }
          >
            <Button
              size='small'
              type='text'
              disabled={plotKind === 'bar'}
              className={`!h-26px !text-12px ${showFit ? '!bg-2 !text-t-primary' : '!text-t-secondary'}`}
            >
              {t('common.visualization.toolbar.fit')}
              <span className='ml-5px font-400 text-t-tertiary'>
                {showFit ? t('common.visualization.toolbar.fitLinear') : t('common.visualization.toolbar.fitNone')}
              </span>
            </Button>
          </Dropdown>

          <Dropdown
            trigger='click'
            position='br'
            disabled={!uncertaintyAvailable}
            droplist={
              <Menu selectedKeys={[showUncertainty ? 'dataset' : 'none']}>
                <Menu.Item key='none' onClick={() => onShowUncertaintyChange(false)}>
                  {t('common.visualization.toolbar.errorNone')}
                </Menu.Item>
                <Menu.Item key='dataset' onClick={() => onShowUncertaintyChange(true)}>
                  {t('common.visualization.toolbar.errorDataset')}
                </Menu.Item>
              </Menu>
            }
          >
            <Button
              size='small'
              type='text'
              disabled={!uncertaintyAvailable}
              className={`!h-26px !text-12px ${showUncertainty && uncertaintyAvailable ? '!bg-2 !text-t-primary' : '!text-t-secondary'}`}
            >
              {t('common.visualization.toolbar.errorBars')}
              <span className='ml-5px font-400 text-t-tertiary'>
                {uncertaintyAvailable && uncertaintyType
                  ? `±${uncertaintyType}`
                  : t('common.visualization.toolbar.errorNone')}
              </span>
            </Button>
          </Dropdown>

          <span className='mx-1px h-16px w-1px bg-border-2' />

          <Button size='small' type='text' onClick={onOpenAssistant} className='!h-26px !text-12px !text-t-secondary'>
            {t('common.visualization.askGita')}
          </Button>

          <Dropdown
            trigger='click'
            position='br'
            droplist={
              <Menu>
                <Menu.Item key='svg' onClick={() => onExport('svg')}>
                  {t('common.visualization.toolbar.exportSvg')}
                </Menu.Item>
                <Menu.Item key='png' onClick={() => onExport('png')}>
                  {t('common.visualization.toolbar.exportPng')}
                </Menu.Item>
                <Menu.Item key='csv' onClick={() => onExport('csv')}>
                  {t('common.visualization.toolbar.exportCsv')}
                </Menu.Item>
                <Menu.Item key='copy' onClick={() => onExport('copy')}>
                  {t('common.visualization.toolbar.exportCopy')}
                </Menu.Item>
              </Menu>
            }
          >
            <Button size='small' icon={<Download />} className='!h-26px !text-12px'>
              {t('common.visualization.toolbar.export')}
            </Button>
          </Dropdown>
        </div>
      </div>

      <div data-studio='figure-canvas' className='flex min-h-0 flex-1 flex-col bg-1 p-10px'>
        <div
          ref={chartRef}
          className='flex min-h-300px flex-1 items-center justify-center rounded-5px border border-border-2 bg-base px-8px py-6px'
        >
          {yColumns.length ? (
            <ChartPreview
              dataset={dataset}
              xColumn={xColumn}
              yColumns={yColumns}
              kind={plotKind}
              showUncertainty={showUncertainty}
              showFit={showFit}
              fits={fits}
              xLabel={formatVariableLabel(xColumn)}
              yLabel={yColumns.map(formatVariableLabel).join(', ')}
              emptyLabel={t('common.visualization.chartNeedsNumeric')}
            />
          ) : (
            <p className='m-0 px-16px text-center text-12px text-t-tertiary'>
              {t('common.visualization.chooseSeries')}
            </p>
          )}
        </div>
      </div>

      <div className='flex shrink-0 flex-wrap items-center justify-between gap-8px border-t border-border-2 px-16px py-6px text-10px text-t-tertiary'>
        <span className='truncate' title={dataset.source}>
          {t('common.visualization.figureSource', { source: dataset.source })}
        </span>
        <Button
          type='text'
          size='mini'
          onClick={() => onTab('report')}
          className='!h-20px !px-0 !text-10px !text-t-tertiary'
        >
          {t('common.visualization.figure.label')} →
        </Button>
      </div>
    </section>
  );
};

export default FigureWorkspace;
