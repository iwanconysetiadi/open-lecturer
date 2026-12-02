import { Button } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

export type StudioTab = 'data' | 'explore' | 'statistics' | 'fit' | 'signal' | 'figure' | 'notebook' | 'report';

export const STUDIO_TABS: StudioTab[] = [
  'data',
  'explore',
  'statistics',
  'fit',
  'signal',
  'figure',
  'notebook',
  'report',
];

type WorkspaceTabsProps = {
  activeTab: StudioTab;
  onChange: (tab: StudioTab) => void;
};

/** Deliberate workspace switcher: text emphasis and a thin underline, no pills. */
const WorkspaceTabs: React.FC<WorkspaceTabsProps> = ({ activeTab, onChange }) => {
  const { t } = useTranslation();

  return (
    <nav
      data-studio='tabs'
      className='flex h-36px shrink-0 items-stretch gap-1px overflow-x-auto border-b border-border-2 bg-base px-8px'
      role='tablist'
      aria-label={t('common.visualization.analysis.workspaceTabs')}
    >
      {STUDIO_TABS.map((tab) => {
        const active = tab === activeTab;
        return (
          <Button
            key={tab}
            role='tab'
            aria-selected={active}
            type='text'
            onClick={() => onChange(tab)}
            className={`!h-36px !shrink-0 !rounded-0 !px-11px !text-13px !font-500 ${
              active ? '!text-t-primary' : '!text-t-secondary hover:!text-t-primary'
            }`}
          >
            {t(`common.visualization.analysis.tabs.${tab}`)}
          </Button>
        );
      })}
    </nav>
  );
};

export default WorkspaceTabs;
