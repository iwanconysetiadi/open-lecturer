import classNames from 'classnames';
import React from 'react';
import { Button } from '@arco-design/web-react';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import { SettingsHeaderHostContext } from './SettingsPageHeader';
import { useLayoutContext } from '@/renderer/hooks/context/LayoutContext';
import {
  SettingsTabNavigateProvider,
  SettingsViewModeProvider,
} from '@/renderer/components/settings/SettingsModal/settingsViewContext';
import { isElectronDesktop, resolveExtensionAssetUrl } from '@/renderer/utils/platform';
import { type IExtensionSettingsTab } from '@/common/adapter/ipcBridge';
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
  LinkCloud,
  Puzzle,
  Robot,
  System,
  Toolkit,
  FileText,
  User,
} from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useExtI18n } from '@/renderer/hooks/system/useExtI18n';
import { BUILTIN_TAB_IDS, LEGACY_ANCHOR_REMAP } from './SettingsSider';
import styles from './SettingsPageWrapper.module.css';

type SettingsPageWrapperProps = {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
};

type NavItem = { label: string; icon: React.ReactElement; path: string; id: string };

type TranslateFn = (key: string, options?: { defaultValue?: string }) => string;

export function getBuiltinSettingsNavItems(isDesktop: boolean, t: TranslateFn): NavItem[] {
  const builtinMap: Record<string, NavItem> = {
    model: { id: 'model', label: t('settings.model'), icon: <LinkCloud theme='outline' size='16' />, path: 'model' },
    assistants: {
      id: 'assistants',
      label: t('settings.assistants', { defaultValue: 'Assistants' }),
      icon: <Robot theme='outline' size='16' />,
      path: 'assistants',
    },
    agent: {
      id: 'agent',
      label: t('settings.agents', { defaultValue: 'Agents' }),
      icon: <Robot theme='outline' size='16' />,
      path: 'agent',
    },
    skills: {
      id: 'skills',
      label: t('settings.skills', { defaultValue: 'Skills' }),
      icon: <Lightning theme='outline' size='16' />,
      path: 'skills',
    },
    tools: {
      id: 'tools',
      label: t('settings.tools', { defaultValue: 'Tools' }),
      icon: <Toolkit theme='outline' size='16' />,
      path: 'tools',
    },
    templates: {
      id: 'templates',
      label: t('settings.templates.title'),
      icon: <FileText theme='outline' size='16' />,
      path: 'templates',
    },
    appearance: {
      id: 'appearance',
      label: t('settings.appearancePanel'),
      icon: <Computer theme='outline' size='16' />,
      path: 'appearance',
    },
    webui: {
      id: 'webui',
      label: t('settings.webui'),
      icon: isDesktop ? <Earth theme='outline' size='16' /> : <Communication theme='outline' size='16' />,
      path: 'webui',
    },
    pet: { id: 'pet', label: t('pet.desktopPet'), icon: <Cat theme='outline' size='16' />, path: 'pet' },
    system: { id: 'system', label: t('settings.system'), icon: <System theme='outline' size='16' />, path: 'system' },
    archived: {
      id: 'archived',
      label: t('workspace.projects.conversation'),
      icon: <Inbox theme='outline' size='16' />,
      path: 'archived',
    },
    about: { id: 'about', label: t('settings.about'), icon: <Info theme='outline' size='16' />, path: 'about' },
    user: {
      id: 'user',
      label: t('settings.user.title'),
      icon: <User theme='outline' size='16' />,
      path: 'user',
    },
    help: {
      id: 'help',
      label: t('settings.help.title'),
      icon: <Help theme='outline' size='16' />,
      path: 'help',
    },
  };

  return BUILTIN_TAB_IDS.map((id) => builtinMap[id]);
}

const SettingsPageWrapper: React.FC<SettingsPageWrapperProps> = ({ children, className, contentClassName }) => {
  const layout = useLayoutContext();
  const isMobile = layout?.isMobile ?? false;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const [headerHost, setHeaderHost] = React.useState<HTMLDivElement | null>(null);
  const [hasCustomHeader, setHasCustomHeader] = React.useState(false);
  const isDesktop = isElectronDesktop();

  const extensionTabs = useExtensionSettingsTabs();

  const { resolveExtTabName } = useExtI18n();

  const menuItems = React.useMemo(() => {
    const builtins = getBuiltinSettingsNavItems(isDesktop, t);

    // Insert extension tabs before system (unanchored default) or at anchor position
    const result = [...builtins];
    const unanchored: IExtensionSettingsTab[] = [];
    const beforeMap = new Map<string, IExtensionSettingsTab[]>();
    const afterMap = new Map<string, IExtensionSettingsTab[]>();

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

    const toNavItem = (tab: IExtensionSettingsTab): NavItem => {
      const resolvedIcon = resolveExtensionAssetUrl(tab.icon) || tab.icon;
      return {
        id: tab.id,
        label: resolveExtTabName(tab),
        icon: resolvedIcon ? (
          <img src={resolvedIcon} alt='' className='w-16px h-16px object-contain' />
        ) : (
          <Puzzle theme='outline' size='16' />
        ),
        path: `ext/${tab.id}`,
      };
    };

    for (let i = result.length - 1; i >= 0; i--) {
      const id = result[i].id;
      const afters = afterMap.get(id);
      if (afters) result.splice(i + 1, 0, ...afters.map(toNavItem));
      const befores = beforeMap.get(id);
      if (befores) result.splice(i, 0, ...befores.map(toNavItem));
    }

    if (unanchored.length > 0) {
      const sysIdx = result.findIndex((item) => item.id === 'system');
      const idx = sysIdx >= 0 ? sysIdx : result.length;
      result.splice(idx, 0, ...unanchored.map(toNavItem));
    }

    return result;
  }, [isDesktop, t, extensionTabs, resolveExtTabName]);

  // The shared header sits outside the scrolling settings content.
  const containerClass = classNames(
    'settings-page-wrapper w-full min-h-0 flex-1 box-border overflow-y-auto',
    isMobile ? 'px-16px' : 'px-12px md:px-40px',
    className
  );

  const contentClass = classNames(
    styles.content,
    'settings-page-content mx-auto w-full md:max-w-1024px py-14px md:py-32px',
    contentClassName
  );

  const navigateToTab = React.useCallback(
    (tabId: string) => {
      void navigate(`/settings/${tabId}`, { replace: true });
    },
    [navigate]
  );

  const activeItem = menuItems.find((item) => pathname.includes(`/settings/${item.path}`));
  const headerContext = React.useMemo(
    () => ({ host: headerHost, icon: activeItem?.icon, setHasCustomHeader }),
    [headerHost, activeItem?.icon]
  );

  return (
    <SettingsViewModeProvider value='page'>
      <SettingsTabNavigateProvider value={navigateToTab}>
        <SettingsHeaderHostContext.Provider value={headerContext}>
          <div className={classNames(styles.page, 'flex h-full min-h-0 flex-col bg-1')}>
            <div ref={setHeaderHost} className='shrink-0'>
              {!hasCustomHeader && (
                <WorkspaceHeader title={activeItem?.label ?? t('common.settings')} icon={activeItem?.icon} />
              )}
            </div>
            <div className={containerClass}>
              {isMobile && (
                <div className={styles.mobileNav}>
                  {menuItems.map((item) => {
                    const active = pathname.includes(`/settings/${item.path}`);
                    return (
                      <Button
                        key={item.path}
                        type='text'
                        className={classNames(styles.mobileNavItem, {
                          [styles.mobileNavItemActive]: active,
                        })}
                        onClick={() => {
                          void navigate(`/settings/${item.path}`, { replace: true });
                        }}
                      >
                        <span className={styles.mobileNavIcon}>{item.icon}</span>
                        <span className={styles.mobileNavLabel}>{item.label}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
              <div className={contentClass}>{children}</div>
            </div>
          </div>
        </SettingsHeaderHostContext.Provider>
      </SettingsTabNavigateProvider>
    </SettingsViewModeProvider>
  );
};

export default SettingsPageWrapper;
