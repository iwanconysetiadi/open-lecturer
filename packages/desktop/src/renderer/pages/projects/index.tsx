import { Card, Empty, Spin } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';

const GRID_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
};

const ProjectsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects, isLoading } = useSidebarProjects();

  return (
    <WorkspaceShell title={t('common.navigation.projects')}>
      <div className='mx-auto w-full max-w-1080px p-24px'>
        <p className='max-w-720px text-14px text-t-secondary'>{t('workspace.projects.subtitle')}</p>

        {isLoading ? (
          <div className='mt-16px'>
            <Spin loading />
          </div>
        ) : projects.length === 0 ? (
          <div className='mt-16px'>
            <Empty description={t('workspace.projects.empty')} />
          </div>
        ) : (
          <div className='mt-16px grid gap-12px' style={GRID_STYLE}>
            {projects.map((project) => (
              <Card
                key={project.projectId}
                hoverable
                className='cursor-pointer'
                onClick={() => navigate(`/projects/${project.projectId}`)}
              >
                <div className='truncate text-15px font-600 text-t-primary'>{project.name}</div>
                {project.workspace ? (
                  <div className='mt-4px truncate text-12px text-t-secondary'>{project.workspace}</div>
                ) : null}
                <div className='mt-8px text-12px text-t-secondary'>
                  {t('workspace.projects.conversationCount', { count: project.conversations.length })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
};

export default ProjectsPage;
