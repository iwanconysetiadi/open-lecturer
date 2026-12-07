import { Button, Dropdown, Menu } from '@arco-design/web-react';
import { CheckOne, Down, FolderOpen, Search, User } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import type { SidebarProject } from '@renderer/hooks/workspace/useSidebarProjects';
import ConversationSearchPopover from '@renderer/pages/conversation/GroupedHistory/ConversationSearchPopover';
import { isMacOS } from '@renderer/utils/platform';
import { WorkspaceHeader } from '@renderer/components/workspace/WorkspaceShell';
import styles from './ProjectDetail.module.css';

type ProjectTopBarProps = {
  activeProjectId: string;
  activeProjectName: string;
  projects: SidebarProject[];
  onSelectProject: (projectId: string) => void;
};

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

const ProjectTopBar: React.FC<ProjectTopBarProps> = ({
  activeProjectId,
  activeProjectName,
  projects,
  onSelectProject,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const activeProject =
    projects.find((project) => project.projectId === activeProjectId) ??
    ({ projectId: activeProjectId, name: activeProjectName, conversations: [] } satisfies SidebarProject);
  const recentProjects = [
    ...(activeProject ? [activeProject] : []),
    ...projects.filter((project) => project.projectId !== activeProjectId),
  ].slice(0, 6);

  const projectMenu = (
    <Menu
      className={styles.projectMenu}
      selectedKeys={[activeProjectId]}
      onClickMenuItem={(key) => {
        onSelectProject(key);
      }}
    >
      <Menu.ItemGroup title={t('workspace.projects.switchProject')}>
        {recentProjects.map((project) => (
          <Menu.Item key={project.projectId}>
            <span className={styles.projectMenuItem}>
              <FolderOpen theme='outline' size='14' />
              <span className={styles.projectMenuName}>{project.name}</span>
              {project.projectId === activeProjectId ? (
                <CheckOne theme='outline' size='14' className={styles.projectMenuCheck} />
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
      title={t('common.navigation.projects')}
      icon={<FolderOpen size={18} />}
      context={
        <>
          <Dropdown droplist={projectMenu} trigger='click' position='bl'>
            <Button type='text' className={styles.projectControl}>
              <FolderOpen theme='outline' size='16' />
              <span className={styles.projectContext}>
                <span className={styles.projectEyebrow}>{t('common.navigation.projects')} /</span>
                <span className={styles.projectName}>{activeProjectName}</span>
              </span>
              <Down theme='outline' size='12' />
            </Button>
          </Dropdown>

          <div className={styles.searchSlot}>
            <ConversationSearchPopover
              renderTrigger={({ onClick }) => (
                <Button
                  type='text'
                  className={styles.searchTrigger}
                  onClick={onClick}
                  aria-label={t('workspace.home.searchPlaceholder')}
                >
                  <Search theme='outline' size='15' />
                  <span className={styles.searchPlaceholder}>{t('workspace.home.searchPlaceholder')}</span>
                  <kbd className={styles.searchKbd}>{isMacOS() ? '⌘K' : 'Ctrl K'}</kbd>
                </Button>
              )}
            />
          </div>
        </>
      }
      actions={
        <Dropdown droplist={profileMenu} trigger='click' position='br'>
          <Button
            type='text'
            shape='circle'
            className={styles.profileButton}
            title={user?.username || t('common.settings')}
            aria-label={t('common.settings')}
          >
            {initialsFor(user?.username) || <User theme='outline' size='16' />}
          </Button>
        </Dropdown>
      }
    />
  );
};

export default ProjectTopBar;
