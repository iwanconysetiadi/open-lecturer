/** Shared Settings chrome uses the same header as Home and Projects. */
import { Button } from '@arco-design/web-react';
import classNames from 'classnames';
import React, { createContext, useContext, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import styles from './SettingsPageWrapper.module.css';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';

export const SettingsHeaderHostContext = createContext<{
  host: HTMLElement | null;
  icon?: React.ReactNode;
  setHasCustomHeader: React.Dispatch<React.SetStateAction<boolean>>;
} | null>(null);

export type SettingsPageTab = {
  key: string;
  label: string;
  count?: number;
};

type SettingsPageHeaderProps = {
  title: React.ReactNode;
  /** Overrides the icon provided by the settings host (used by standalone pages). */
  icon?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Extra header context rendered after the tabs (search fields, counts). */
  context?: React.ReactNode;
  tabs?: SettingsPageTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  sticky?: boolean;
  'data-testid'?: string;
};

const SettingsPageHeader: React.FC<SettingsPageHeaderProps> = ({
  title,
  icon,
  description,
  actions,
  context,
  tabs,
  activeTab,
  onTabChange,
  sticky = true,
  'data-testid': dataTestId,
}) => {
  const host = useContext(SettingsHeaderHostContext);
  const setHasCustomHeader = host?.setHasCustomHeader;
  useLayoutEffect(() => {
    setHasCustomHeader?.(true);
    return () => setHasCustomHeader?.(false);
  }, [setHasCustomHeader]);

  const header = (
    <div data-testid={dataTestId} className={classNames('bg-base', !host && sticky && 'sticky top-0 z-10')}>
      <WorkspaceHeader
        title={title}
        icon={icon ?? host?.icon}
        actions={actions}
        context={
          tabs?.length || context ? (
            <div className='flex min-w-0 items-center gap-12px'>
              {tabs?.length ? (
                <div role='tablist' className='flex min-w-0 items-center gap-4px overflow-x-auto'>
                  {tabs.map((tab) => (
                    <Button
                      key={tab.key}
                      type='text'
                      role='tab'
                      aria-selected={tab.key === activeTab}
                      aria-pressed={tab.key === activeTab}
                      data-testid={`settings-tab-${tab.key}`}
                      onClick={() => onTabChange?.(tab.key)}
                    >
                      {tab.label}
                      {typeof tab.count === 'number' && <span className={styles.tabCount}>{tab.count}</span>}
                    </Button>
                  ))}
                </div>
              ) : null}
              {context}
            </div>
          ) : undefined
        }
      />
      {description ? (
        <p className={styles.description}>
          <span className={styles.descriptionInner}>{description}</span>
        </p>
      ) : null}
    </div>
  );
  return host?.host ? createPortal(header, host.host) : header;
};

export default SettingsPageHeader;
