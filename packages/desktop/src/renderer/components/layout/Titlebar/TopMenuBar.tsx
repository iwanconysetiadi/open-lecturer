import React, { useMemo } from 'react';
import classNames from 'classnames';
import { Button, Dropdown, Menu } from '@arco-design/web-react';
import { HamburgerButton } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import { getVisibleNavigationGroups, ROUTE_PATHS, type NavigationItem, type RouteId } from '@renderer/config';
import { NAV_ICONS } from '../navIcons';
import { buildTopMenuEntries, isActivePath, resolveActiveGroup } from './topMenuEntries';

type TopMenuBarProps = {
  pathname: string;
  isMobile: boolean;
  onNavigate: (routeId: RouteId) => void;
};

/**
 * Top navigation of the app, driven by the same registry the sidebar used to render.
 * Desktop: one entry per group (dropdown, or a direct link for a one-item group).
 * Mobile: a single menu button listing every group.
 */
const TopMenuBar: React.FC<TopMenuBarProps> = ({ pathname, isMobile, onNavigate }) => {
  const { t } = useTranslation();
  const groups = useMemo(() => getVisibleNavigationGroups(), []);
  const entries = useMemo(() => buildTopMenuEntries(groups), [groups]);
  const activeGroupId = resolveActiveGroup(groups, pathname);

  const itemRoute = (items: readonly NavigationItem[], key: string): RouteId | undefined =>
    items.find((item) => item.id === key)?.routeId;

  const renderItems = (items: readonly NavigationItem[]) =>
    items.map((item) => {
      const Icon = NAV_ICONS[item.icon];
      return (
        <Menu.Item key={item.id}>
          <span className='flex items-center gap-8px'>
            <Icon theme='outline' size='16' fill='currentColor' className='block leading-none' />
            {t(item.labelKey)}
          </span>
        </Menu.Item>
      );
    });

  const activeItemKeys = (items: readonly NavigationItem[]) =>
    items.filter((item) => isActivePath(pathname, ROUTE_PATHS[item.routeId])).map((item) => item.id);

  if (isMobile) {
    const allItems = groups.flatMap((group) => group.items);
    return (
      <div className='app-titlebar__topmenu'>
        <Dropdown
          trigger='click'
          position='bl'
          droplist={
            <Menu
              className='app-topmenu-droplist'
              selectedKeys={activeItemKeys(allItems)}
              onClickMenuItem={(key) => {
                const routeId = itemRoute(allItems, key);
                if (routeId) onNavigate(routeId);
              }}
            >
              {groups.map((group) => (
                <Menu.ItemGroup key={group.id} title={t(group.labelKey)}>
                  {renderItems(group.items)}
                </Menu.ItemGroup>
              ))}
            </Menu>
          }
        >
          <Button
            type='text'
            className='app-titlebar__topmenu-button'
            aria-label={t('common.navigation.menu')}
            icon={<HamburgerButton theme='outline' size='18' fill='currentColor' />}
          />
        </Dropdown>
      </div>
    );
  }

  return (
    <nav className='app-titlebar__topmenu'>
      {entries.map((entry) => {
        const active = activeGroupId === entry.groupId;
        const className = classNames('app-titlebar__topmenu-button', active && 'app-titlebar__topmenu-button--active');

        if (entry.kind === 'link') {
          return (
            <Button
              key={entry.groupId}
              type='text'
              className={className}
              data-active={active ? 'true' : 'false'}
              onClick={() => onNavigate(entry.item.routeId)}
            >
              {t(entry.item.labelKey)}
            </Button>
          );
        }

        return (
          <Dropdown
            key={entry.groupId}
            trigger='click'
            position='bl'
            droplist={
              <Menu
                className='app-topmenu-droplist'
                selectedKeys={activeItemKeys(entry.items)}
                onClickMenuItem={(key) => {
                  const routeId = itemRoute(entry.items, key);
                  if (routeId) onNavigate(routeId);
                }}
              >
                {renderItems(entry.items)}
              </Menu>
            }
          >
            <Button type='text' className={className} data-active={active ? 'true' : 'false'}>
              {t(entry.labelKey)}
            </Button>
          </Dropdown>
        );
      })}
    </nav>
  );
};

export default TopMenuBar;
