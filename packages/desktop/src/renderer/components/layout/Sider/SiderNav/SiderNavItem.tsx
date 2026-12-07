import {
  Book,
  BookOne,
  ChartLine,
  ChartHistogram,
  CheckOne,
  EditName,
  Experiment,
  FileCode,
  FolderOpen,
  Home,
  Peoples,
  Pic,
  Robot,
  Setting,
  Slide,
  Time,
} from '@icon-park/react';
import { Tooltip } from '@arco-design/web-react';
import classNames from 'classnames';
import React from 'react';
import type { NavigationIconName } from '@renderer/config';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import styles from '../Sider.module.css';

const NAV_ICONS: Record<NavigationIconName, typeof Home> = {
  Home,
  FolderOpen,
  Experiment,
  BookOne,
  EditName,
  CheckOne,
  ChartLine,
  Pic,
  ChartHistogram,
  FileCode,
  Slide,
  Book,
  Robot,
  Peoples,
  Time,
  Setting,
};

export type SiderNavItemProps = {
  label: string;
  icon: NavigationIconName;
  isActive: boolean;
  isMobile: boolean;
  collapsed: boolean;
  siderTooltipProps: SiderTooltipProps;
  onClick: () => void;
};

const SiderNavItem: React.FC<SiderNavItemProps> = ({
  label,
  icon,
  isActive,
  isMobile,
  collapsed,
  siderTooltipProps,
  onClick,
}) => {
  const Icon = NAV_ICONS[icon];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };

  if (collapsed) {
    return (
      <div className={classNames('relative flex justify-center', styles.railPillHost)}>
        <div
          role='button'
          tabIndex={0}
          aria-current={isActive ? 'page' : undefined}
          aria-label={label}
          className={classNames(
            styles.navItem,
            'h-36px w-40px flex items-center justify-center cursor-pointer transition-colors rd-10px',
            isActive ? styles.railItemActive : 'text-t-primary hover:bg-fill-3 active:bg-fill-4'
          )}
          onClick={onClick}
          onKeyDown={handleKeyDown}
        >
          <Icon
            theme='outline'
            size='20'
            fill='currentColor'
            className='block leading-none shrink-0'
            style={{ lineHeight: 0 }}
          />
        </div>
        <span className={styles.railPill} aria-hidden='true'>
          {label}
        </span>
      </div>
    );
  }

  return (
    <Tooltip {...siderTooltipProps} content={label} position='right'>
      <div
        role='button'
        tabIndex={0}
        aria-current={isActive ? 'page' : undefined}
        className={classNames(
          styles.navItem,
          'box-border group h-34px w-full flex items-center justify-start gap-8px ps-10px pe-8px rd-0.5rem cursor-pointer shrink-0 transition-all text-t-primary',
          isMobile && 'sider-action-btn-mobile',
          isActive ? 'bg-fill-3' : 'hover:bg-fill-3 active:bg-fill-4'
        )}
        onClick={onClick}
        onKeyDown={handleKeyDown}
      >
        <span className='size-22px flex items-center justify-center shrink-0 text-t-primary'>
          <Icon
            theme='outline'
            size='16'
            fill='currentColor'
            className='block leading-none'
            style={{ lineHeight: 0 }}
          />
        </span>
        <span className={classNames(styles.navLabel, 'collapsed-hidden')}>{label}</span>
      </div>
    </Tooltip>
  );
};

export default SiderNavItem;
