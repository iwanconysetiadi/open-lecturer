import { Right } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getVisibleNavigationGroups, ROUTE_PATHS, type NavigationGroup, type RouteId } from '@renderer/config';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import SiderNavItem from './SiderNavItem';
import styles from '../Sider.module.css';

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

/** Group that owns the current route, or null for ungrouped pages. */
export function resolveActiveGroup(groups: readonly NavigationGroup[], pathname: string): string | null {
  const active = groups.find((group) => group.items.some((item) => isActivePath(pathname, ROUTE_PATHS[item.routeId])));
  return active?.id ?? null;
}

/**
 * Sidebar groups driven by the navigation registry. Planned entries are already
 * filtered out by `getVisibleNavigationGroups`, so this never renders a dead
 * destination.
 *
 * The wide sidebar behaves as an accordion: one group is open at a time, and the
 * group that owns the current route opens automatically. The icon-only rail
 * ignores the accordion and shows every destination.
 */
const SiderNavGroups: React.FC<SiderNavGroupsProps> = ({
  pathname,
  isMobile,
  collapsed,
  siderTooltipProps,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const groups = useMemo(() => getVisibleNavigationGroups(), []);

  const activeGroupId = useMemo(() => resolveActiveGroup(groups, pathname), [groups, pathname]);

  const [openGroupId, setOpenGroupId] = useState<string | null>(() => activeGroupId ?? groups[0]?.id ?? null);

  // Navigating into another group opens it; a manual collapse of the active
  // group is respected until the next navigation.
  useEffect(() => {
    if (activeGroupId) setOpenGroupId(activeGroupId);
  }, [activeGroupId]);

  const toggleGroup = (id: string) => {
    setOpenGroupId((previous) => (previous === id ? null : id));
  };

  if (groups.length === 0) return null;

  return (
    <div className='flex flex-col gap-2px'>
      {groups.map((group, index) => {
        const groupOpen = openGroupId === group.id;
        const showItems = collapsed || groupOpen;
        const hasActiveItem = activeGroupId === group.id;

        return (
          <React.Fragment key={group.id}>
            {collapsed && index > 0 ? <div className={styles.railDivider} aria-hidden='true' /> : null}
            <div className={classNames('flex flex-col', collapsed ? 'gap-4px' : 'gap-1px')}>
              {!collapsed ? (
                <div
                  role='button'
                  tabIndex={0}
                  aria-expanded={groupOpen}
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
                  <span className={classNames('truncate', hasActiveItem && !groupOpen && 'text-primary')}>
                    {t(group.labelKey)}
                  </span>
                  <span className='flex shrink-0 items-center gap-4px'>
                    {hasActiveItem && !groupOpen ? (
                      <span className='size-4px rd-full bg-primary' aria-hidden='true' />
                    ) : null}
                    <Right
                      theme='outline'
                      size='12'
                      fill='currentColor'
                      className={classNames('shrink-0 transition-transform', groupOpen ? 'rotate-90' : '')}
                      style={{ lineHeight: 0 }}
                    />
                  </span>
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
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default SiderNavGroups;
