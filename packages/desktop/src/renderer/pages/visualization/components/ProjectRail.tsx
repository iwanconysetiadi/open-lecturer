import { Button } from '@arco-design/web-react';
import { ChartLine, Table } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { readVariableMeta } from '../columnMeta';
import type { PlotKind, ScientificDataset } from '../dataUtils';
import type { StudioTab } from './shell/WorkspaceTabs';

type ProjectRailProps = {
  dataset: ScientificDataset;
  numericColumns: string[];
  selectedColumn: string | null;
  activeTab: StudioTab;
  fitActive: boolean;
  plotKind: PlotKind;
  transformationCount: number;
  onSelectVariable: (column: string) => void;
  onTab: (tab: StudioTab) => void;
};

const RailSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section data-studio='rail-section' className='border-b border-border-2 py-8px last:border-b-0'>
    <div className='px-12px pb-3px text-10px font-600 uppercase tracking-wide text-t-tertiary'>{title}</div>
    {children}
  </section>
);

const RailItem: React.FC<{
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  hint?: string;
  indent?: boolean;
}> = ({ active = false, onClick, children, hint, indent = false }) => (
  <Button
    type='text'
    onClick={onClick}
    aria-current={active ? 'true' : undefined}
    data-studio='rail-item'
    className={`!flex !h-25px !w-full !items-center !justify-between !gap-8px !rounded-0 !px-12px !text-12px ${
      active ? '!bg-2 !font-500 !text-t-primary' : '!text-t-secondary hover:!text-t-primary'
    } ${indent ? '!pl-22px' : ''}`}
  >
    <span className='min-w-0 truncate'>{children}</span>
    {hint ? <span className='shrink-0 text-10px font-400 text-t-tertiary'>{hint}</span> : null}
  </Button>
);

/** Compact scientific object navigator. Visible only where dataset orientation matters. */
const ProjectRail: React.FC<ProjectRailProps> = ({
  dataset,
  numericColumns,
  selectedColumn,
  activeTab,
  fitActive,
  plotKind,
  transformationCount,
  onSelectVariable,
  onTab,
}) => {
  const { t } = useTranslation();

  return (
    <aside
      data-studio='rail'
      className='flex w-200px shrink-0 flex-col border-r border-border-2 bg-base'
      aria-label={t('common.visualization.project.title')}
    >
      <div className='flex h-32px shrink-0 items-center gap-6px border-b border-border-2 px-12px'>
        <Table theme='outline' size='12' className='text-t-tertiary' />
        <span className='text-10px font-600 uppercase tracking-wide text-t-tertiary'>
          {t('common.visualization.project.title')}
        </span>
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto'>
        <RailSection title={t('common.visualization.project.datasets')}>
          <RailItem active onClick={() => onTab('data')} hint={`${dataset.rows.length}`}>
            <span className='inline-flex min-w-0 items-center gap-6px'>
              <Table theme='outline' size='12' className='shrink-0 text-t-tertiary' />
              <span className='truncate'>{dataset.name}</span>
            </span>
          </RailItem>
        </RailSection>

        <RailSection title={t('common.visualization.project.variables')}>
          {dataset.columns.map((column) => {
            const { symbol } = readVariableMeta(column);
            const numeric = numericColumns.includes(column);
            return (
              <RailItem
                key={column}
                active={selectedColumn === column}
                onClick={() => onSelectVariable(column)}
                hint={symbol ?? undefined}
                indent
              >
                <span className='inline-flex items-center gap-6px'>
                  <span className={`inline-block h-4px w-4px rounded-full ${numeric ? 'bg-4' : 'bg-3'}`} aria-hidden />
                  {column}
                </span>
              </RailItem>
            );
          })}
        </RailSection>

        <RailSection title={t('common.visualization.project.analyses')}>
          <RailItem active={activeTab === 'statistics'} onClick={() => onTab('statistics')}>
            {t('common.visualization.project.descriptive')}
          </RailItem>
          <RailItem
            active={activeTab === 'fit'}
            onClick={() => onTab('fit')}
            hint={fitActive ? t('common.visualization.report.on') : t('common.visualization.report.off')}
          >
            {t('common.visualization.project.linearFit')}
          </RailItem>
        </RailSection>

        <RailSection title={t('common.visualization.project.figures')}>
          <RailItem
            active={activeTab === 'figure'}
            onClick={() => onTab('figure')}
            hint={t(`common.visualization.${plotKind}`)}
          >
            <span className='inline-flex items-center gap-6px'>
              <ChartLine theme='outline' size='12' />
              {t('common.visualization.figure.label')}
            </span>
          </RailItem>
        </RailSection>
      </div>
      <div className='shrink-0 border-t border-border-2 px-12px py-6px text-10px text-t-tertiary'>
        {transformationCount
          ? t('common.visualization.inspector.transformations', { count: transformationCount })
          : t('common.visualization.inspector.usesSource')}
      </div>
    </aside>
  );
};

export default ProjectRail;
