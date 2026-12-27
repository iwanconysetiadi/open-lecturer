import siderStyles from '@renderer/components/layout/Sider/Sider.module.css';
import styles from './SettingsPageWrapper.module.css';
import { isElectronDesktop, resolveExtensionAssetUrl } from '@/renderer/utils/platform';
import { type IExtensionSettingsTab } from '@/common/adapter/ipcBridge';
import { useExtI18n } from '@/renderer/hooks/system/useExtI18n';
import { useExtensionSettingsTabs } from '@/renderer/hooks/system/useExtensionSettingsTabs';
import {
  Cat,
  Communication,
  Computer,
  Earth,
  Inbox,
  Info,
  Help,
  Lightning,
  User,
  LinkCloud,
  Puzzle,
  Speed,
  System,
  Toolkit,
  FileText,
} from '@icon-park/react';
import classNames from 'classnames';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';

/** Builtin settings tab IDs in display order (must match router paths). */
export const BUILTIN_TAB_IDS = [
  'agent',
  'model',
  'skills',
  'tools',
  'templates',
  'appearance',
  'webui',
  'pet',
  'system',
  'archived',
  'user',
  'help',
  'about',
] as const;

/**
 * Legacy anchor IDs that have been merged into other tabs.
 * When an extension anchors to one of these, it is redirected to the new host.
 * This keeps older extensions working without requiring them to update.
 */
export const LEGACY_ANCHOR_REMAP: Record<string, string> = {
  'skills-hub': 'skills',
  capabilities: 'skills',
  display: 'appearance',
};

/**
 * Group headers displayed above specific builtin tabs.
 * The header is rendered once, immediately before the first item whose id matches.
 * Extension tabs anchored between these builtins inherit the enclosing group visually.
 */
const GROUP_HEADER_BEFORE: Record<string, string> = {
  agent: 'settings.groupAiCore',
  appearance: 'settings.groupApp',
  archived: 'settings.archived.title',
  user: 'settings.groupAbout',
};

type SiderItem = {
  id: string;
  label: string;
  icon: React.ReactElement;
  isImageIcon?: boolean;
  /** Route path segment — for builtins: `/settings/{path}`, for extensions: `/settings/ext/{id}` */
  path: string;
};

const SettingsSider: React.FC<{ collapsed?: boolean; tooltipEnabled?: boolean }> = ({ collapsed = false }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isDesktop = isElectronDesktop();

  const extensionTabs = useExtensionSettingsTabs();
  const { resolveExtTabName } = useExtI18n();

  const { menus, groupHeaderAt } = useMemo(() => {
    // Build builtin items
    const builtinMap: Record<string, SiderItem> = {
      model: { id: 'model', label: t('settings.model'), icon: <LinkCloud />, path: 'model' },
      agent: {
        id: 'agent',
        label: t('settings.agents', { defaultValue: 'Agents' }),
        icon: <Speed />,
        path: 'agent',
      },
      skills: {
        id: 'skills',
        label: t('settings.skills', { defaultValue: 'Skills' }),
        icon: <Lightning />,
        path: 'skills',
      },
      tools: {
        id: 'tools',
        label: t('settings.tools', { defaultValue: 'Tools' }),
        icon: <Toolkit />,
        path: 'tools',
      },
      templates: { id: 'templates', label: t('settings.templates.title'), icon: <FileText />, path: 'templates' },
      appearance: { id: 'appearance', label: t('settings.appearancePanel'), icon: <Computer />, path: 'appearance' },
      webui: {
        id: 'webui',
        label: t('settings.webui'),
        icon: isDesktop ? <Earth /> : <Communication />,
        path: 'webui',
      },
      pet: { id: 'pet', label: t('pet.desktopPet'), icon: <Cat />, path: 'pet' },
      system: { id: 'system', label: t('settings.system'), icon: <System />, path: 'system' },
      archived: {
        id: 'archived',
        label: t('workspace.projects.conversation'),
        icon: <Inbox />,
        path: 'archived',
      },
      about: { id: 'about', label: t('settings.about'), icon: <Info />, path: 'about' },
      user: { id: 'user', label: t('settings.user.title'), icon: <User />, path: 'user' },
      help: { id: 'help', label: t('settings.help.title'), icon: <Help />, path: 'help' },
    };

    // Start with ordered builtin IDs, hiding desktop-only tabs in browser mode
    const result: SiderItem[] = BUILTIN_TAB_IDS.filter((id) => isDesktop || id !== 'pet').map((id) => builtinMap[id]);

    // Extension tabs with position anchoring
    const beforeMap = new Map<string, IExtensionSettingsTab[]>();
    const afterMap = new Map<string, IExtensionSettingsTab[]>();
    const unanchored: IExtensionSettingsTab[] = [];

    for (const tab of extensionTabs) {
      if (!tab.position) {
        unanchored.push(tab);
        continue;
      }
      const { relativeTo: rawAnchor, placement } = tab.position;
      const anchor = LEGACY_ANCHOR_REMAP[rawAnchor] ?? rawAnchor;
      if (!result.some((item) => item.id === anchor)) {
        unanchored.push(tab);
        continue;
      }
      const map = placement === 'before' ? beforeMap : afterMap;
      let list = map.get(anchor);
      if (!list) {
        list = [];
        map.set(anchor, list);
      }
      list.push(tab);
    }

    // Helper to create SiderItem from extension tab
    const toSiderItem = (tab: IExtensionSettingsTab): SiderItem => {
      const resolvedIcon = resolveExtensionAssetUrl(tab.icon) || tab.icon;
      return {
        id: tab.id,
        label: resolveExtTabName(tab),
        icon: resolvedIcon ? <img src={resolvedIcon} alt='' className='w-full h-full object-contain' /> : <Puzzle />,
        isImageIcon: Boolean(resolvedIcon),
        path: `ext/${tab.id}`,
      };
    };

    // Insert anchored tabs (reverse iteration to preserve indices)
    for (let i = result.length - 1; i >= 0; i--) {
      const builtinId = result[i].id;
      const afters = afterMap.get(builtinId);
      if (afters) {
        result.splice(i + 1, 0, ...afters.map(toSiderItem));
      }
      const befores = beforeMap.get(builtinId);
      if (befores) {
        result.splice(i, 0, ...befores.map(toSiderItem));
      }
    }

    // Append unanchored before "system"
    if (unanchored.length > 0) {
      const systemIdx = result.findIndex((item) => item.id === 'system');
      const insertIdx = systemIdx >= 0 ? systemIdx : result.length;
      result.splice(insertIdx, 0, ...unanchored.map(toSiderItem));
    }

    // Compute group header render positions.
    //
    // A header must appear before the first *visible* item of its group, which may
    // be an extension tab anchored with placement='before' to the group's first
    // builtin — not the builtin itself. Otherwise such an extension would render
    // above the header and visually belong to the previous group.
    const headerAt = new Map<number, string>();
    for (const [builtinId, headerKey] of Object.entries(GROUP_HEADER_BEFORE)) {
      const builtinIdx = result.findIndex((item) => item.id === builtinId);
      if (builtinIdx < 0) continue;
      const beforeCount = beforeMap.get(builtinId)?.length ?? 0;
      headerAt.set(builtinIdx - beforeCount, headerKey);
    }

    return { menus: result, groupHeaderAt: headerAt };
  }, [t, isDesktop, extensionTabs, resolveExtTabName]);

  return (
    <div
      className={classNames(
        styles.sider,
        'h-full settings-sider flex flex-col',
        collapsed ? 'gap-4px overflow-visible' : 'gap-2px overflow-y-auto overflow-x-hidden',
        {
          'settings-sider--collapsed': collapsed,
        }
      )}
    >
      {menus.map((item, index) => {
        const isSelected = pathname.includes(item.path);
        const groupHeaderKey = groupHeaderAt.get(index);
        const groupHeader =
          groupHeaderKey && !collapsed ? (
            <div
              className={classNames(
                siderStyles.groupTitle,
                'settings-sider__group-header px-10px mt-8px flex items-center select-none'
              )}
            >
              {t(groupHeaderKey)}
            </div>
          ) : null;
        return (
          <React.Fragment key={item.id}>
            {collapsed && groupHeaderKey && index > 0 ? (
              <div className={siderStyles.railDivider} aria-hidden='true' />
            ) : null}
            {groupHeader}
            <div
              data-settings-id={item.id}
              data-settings-path={item.path}
              aria-current={isSelected ? 'page' : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={classNames(
                siderStyles.navItem,
                siderStyles.railPillHost,
                'settings-sider__item flex items-center gap-8px group cursor-pointer relative shrink-0 transition-colors',
                collapsed ? 'h-36px w-40px mx-auto justify-center rd-10px' : 'h-34px justify-start ps-10px pe-8px'
              )}
              onClick={() => {
                Promise.resolve(navigate(`/settings/${item.path}`, { replace: true })).catch((error) => {
                  console.error('Navigation failed:', error);
                });
              }}
            >
              {/* Leading icon — 22px slot to align with main sider rows */}
              <span className='size-22px flex items-center justify-center shrink-0 line-height-0'>
                {item.isImageIcon ? (
                  <span className='w-16px h-16px flex items-center justify-center'>{item.icon}</span>
                ) : (
                  React.cloneElement(
                    item.icon as React.ReactElement<{
                      theme?: string;
                      size?: string | number;
                      className?: string;
                      strokeWidth?: number;
                      fill?: string;
                    }>,
                    {
                      theme: 'outline',
                      size: collapsed ? '20' : '16',
                      fill: 'currentColor',
                      className: 'block leading-none',
                    }
                  )
                )}
              </span>
              <span
                className={classNames(
                  siderStyles.navLabel,
                  'settings-sider__item-label collapsed-hidden flex-1 min-w-0 truncate'
                )}
              >
                {item.label}
              </span>
              {collapsed ? (
                <span className={siderStyles.railPill} aria-hidden='true'>
                  {item.label}
                </span>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default SettingsSider;
