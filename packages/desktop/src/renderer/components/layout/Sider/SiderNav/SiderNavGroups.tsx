import { Right } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getVisibleNavigationGroups, ROUTE_PATHS, type RouteId } from '@renderer/config';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import SiderNavItem from './SiderNavItem';
import styles from '../Sider.module.css';

const STORAGE_KEY = 'sider-nav-collapsed-groups';

export type SiderNavGroupsProps = {
  pathname: string;
  isMobile: boolean;
  /** True when the whole sidebar is icon-only. */
  collapsed: boolean;
  siderTooltipProps: SiderTooltipProps;
  onNavigate: (routeId: RouteId) => void;
};

function isActivePath(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

function readCollapsedGroups(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

/**
 * Sidebar groups driven by the navigation registry. Planned entries are already
 * filtered out by `getVisibleNavigationGroups`, so this never renders a dead
 * destination.
 */
const SiderNavGroups: React.FC<SiderNavGroupsProps> = ({
  pathname,
  isMobile,
  collapsed,
  siderTooltipProps,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(readCollapsedGroups);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collapsedGroups));
    } catch {
      // Storage may be unavailable (private mode); collapsing still works in memory.
    }
  }, [collapsedGroups]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  const groups = getVisibleNavigationGroups();
  if (groups.length === 0) return null;

  return (
    <div className='flex flex-col gap-2px'>
      {groups.map((group) => {
        const groupCollapsed = collapsedGroups[group.id] === true;
        const showItems = collapsed || !groupCollapsed;

        return (
          <div key={group.id} className='flex flex-col gap-1px'>
            {!collapsed ? (
              <div
                role='button'
                tabIndex={0}
                aria-expanded={!groupCollapsed}
                className={classNames(
                  'flex cursor-pointer select-none items-center justify-between px-10px hover:text-t-secondary',
                  styles.groupTitle
                )}
                onClick={() => toggleGroup(group.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleGroup(group.id);
                  }
                }}
              >
                <span className='truncate'>{t(group.labelKey)}</span>
                <Right
                  theme='outline'
                  size='12'
                  fill='currentColor'
                  className={classNames('shrink-0 transition-transform', groupCollapsed ? '' : 'rotate-90')}
                  style={{ lineHeight: 0 }}
                />
              </div>
            ) : null}

            {showItems
              ? group.items.map((item) => (
                  <SiderNavItem
                    key={item.id}
                    label={t(item.labelKey)}
                    icon={item.icon}
                    isActive={isActivePath(pathname, ROUTE_PATHS[item.routeId])}
                    isMobile={isMobile}
                    collapsed={collapsed}
                    siderTooltipProps={siderTooltipProps}
                    onClick={() => onNavigate(item.routeId)}
                  />
                ))
              : null}
          </div>
        );
      })}
    </div>
  );
};

export default SiderNavGroups;
