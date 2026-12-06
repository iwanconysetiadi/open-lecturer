/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Dropdown, Menu } from '@arco-design/web-react';
import { CheckOne, Down, FolderOpen, User } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import styles from './StudioTopBar.module.css';

function initialsFor(username?: string): string {
  if (!username) return '';
  const base = username
    .split('@')[0]
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (base.slice(0, 2) || '').toUpperCase();
}

type StudioTopBarProps = {
  title: string;
  icon: React.ReactNode;
  activeProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  projectDisabled?: boolean;
  actions?: React.ReactNode;
  contextExtra?: React.ReactNode;
  showProfile?: boolean;
};

/**
 * Workspace-style header for studio pages: the same identity row as Home and
 * Projects, a project switcher chip, page actions, and the profile menu.
 */
const StudioTopBar: React.FC<StudioTopBarProps> = ({
  title,
  icon,
  activeProjectId,
  onSelectProject,
  projectDisabled = false,
  actions,
  contextExtra,
  showProfile = true,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { projects } = useSidebarProjects();
  const activeProject = projects.find((project) => project.projectId === activeProjectId);
  const activeProjectName = activeProject?.name ?? t('workspace.entry.noProject');
  const initials = initialsFor(user?.username);

  const projectMenu = (
    <Menu
      className={styles.projectMenu}
      selectedKeys={activeProjectId ? [activeProjectId] : []}
      onClickMenuItem={(key) => onSelectProject(key)}
    >
      <Menu.ItemGroup title={t('workspace.projects.switchProject')}>
        {projects.map((project) => (
          <Menu.Item key={project.projectId}>
            <span className={styles.projectMenuItem}>
              <FolderOpen theme='outline' size={14} />
              <span className={styles.projectMenuName}>{project.name}</span>
              {project.projectId === activeProjectId ? (
                <CheckOne theme='outline' size={14} className={styles.projectMenuCheck} />
              ) : null}
            </span>
          </Menu.Item>
        ))}
      </Menu.ItemGroup>
    </Menu>
  );

  const profileMenu = (
    <Menu
      onClickMenuItem={(key) => {
        if (key === 'settings') navigate('/settings');
      }}
    >
      <Menu.Item key='settings'>{t('common.settings')}</Menu.Item>
    </Menu>
  );

  return (
    <WorkspaceHeader
      title={title}
      icon={icon}
      context={
        <>
          <Dropdown droplist={projectMenu} trigger='click' position='bl' disabled={projectDisabled}>
            <Button type='text' className={styles.projectControl} disabled={projectDisabled}>
              <FolderOpen theme='outline' size={16} />
              <span className={styles.projectContext}>
                <span className={styles.projectEyebrow}>{t('common.navigation.projects')} /</span>
                <span className={styles.projectName}>{activeProjectName}</span>
              </span>
              <Down theme='outline' size={12} />
            </Button>
          </Dropdown>
          {contextExtra}
        </>
      }
      actions={
        <>
          {actions}
          {showProfile ? (
            <Dropdown droplist={profileMenu} trigger='click' position='br'>
              <Button
                type='text'
                shape='circle'
                className={styles.profileButton}
                title={user?.username || t('common.settings')}
                aria-label={t('common.settings')}
              >
                {initials || <User theme='outline' size={16} />}
              </Button>
            </Dropdown>
          ) : null}
        </>
      }
    />
  );
};

export default StudioTopBar;
