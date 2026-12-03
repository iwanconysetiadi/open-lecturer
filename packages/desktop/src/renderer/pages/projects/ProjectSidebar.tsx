import { Button } from '@arco-design/web-react';
import { Book, ChartLine, CheckOne, EditName, FolderOpen, Home, MessageOne, Pic, Slide } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ProjectDetail.module.css';

export type ProjectSection = 'overview' | 'conversations' | 'files';

type ProjectSidebarProps = {
  name: string;
  kindLabel: string;
  activeSection: ProjectSection;
  onSectionChange: (section: ProjectSection) => void;
  onOpenRoute: (path: string) => void;
};

type NavEntry = {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  section?: ProjectSection;
  path?: string;
};

const ProjectSidebar: React.FC<ProjectSidebarProps> = ({
  name,
  kindLabel,
  activeSection,
  onSectionChange,
  onOpenRoute,
}) => {
  const { t } = useTranslation();

  const entries: NavEntry[] = [
    {
      id: 'overview',
      labelKey: 'workspace.projects.overview',
      icon: <Home theme='outline' size='16' />,
      section: 'overview',
    },
    {
      id: 'conversations',
      labelKey: 'workspace.projects.conversations',
      icon: <MessageOne theme='outline' size='16' />,
      section: 'conversations',
    },
    {
      id: 'files',
      labelKey: 'workspace.projects.files',
      icon: <FolderOpen theme='outline' size='16' />,
      section: 'files',
    },
    {
      id: 'manuscript',
      labelKey: 'workspace.projects.manuscript',
      icon: <EditName theme='outline' size='16' />,
      path: '/writing',
    },
    {
      id: 'slides',
      labelKey: 'workspace.projects.slides',
      icon: <Slide theme='outline' size='16' />,
      path: '/presentation',
    },
    {
      id: 'data',
      labelKey: 'common.visualization.title',
      icon: <ChartLine theme='outline' size='16' />,
      path: '/visualization',
    },
    { id: 'figure', labelKey: 'common.navigation.figure', icon: <Pic theme='outline' size='16' />, path: '/figure' },
    {
      id: 'review',
      labelKey: 'common.navigation.review',
      icon: <CheckOne theme='outline' size='16' />,
      path: '/review',
    },
    { id: 'references', labelKey: 'zotero.library', icon: <Book theme='outline' size='16' />, path: '/zotero' },
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <span className={styles.sidebarIcon} aria-hidden='true'>
          <FolderOpen theme='outline' size='18' />
        </span>
        <span className={styles.sidebarIdentity}>
          <span className={styles.sidebarName} title={name}>
            {name}
          </span>
          <span className={styles.sidebarKind}>{kindLabel}</span>
        </span>
      </div>

      <nav className={styles.nav} aria-label={name}>
        {entries.map((entry) => {
          const active = entry.section === activeSection;
          return (
            <Button
              key={entry.id}
              type='text'
              className={classNames(styles.navItem, { [styles.navItemActive]: active })}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (entry.section) onSectionChange(entry.section);
                else if (entry.path) onOpenRoute(entry.path);
              }}
            >
              <span className={styles.navIcon}>{entry.icon}</span>
              <span className={styles.navLabel}>{t(entry.labelKey)}</span>
            </Button>
          );
        })}
      </nav>
    </aside>
  );
};

export default ProjectSidebar;
