import { Badge, Button, Card, Empty, Spin, Tabs } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { ProjectRuntimeStatus } from '@/common/types/project';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';

const STAT_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
};

function runtimeBadgeStatus(status: ProjectRuntimeStatus): 'success' | 'warning' | 'error' {
  if (status === 'available') return 'success';
  if (status === 'missing') return 'warning';
  return 'error';
}

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects } = useSidebarProjects();
  const project = projects.find((candidate) => candidate.projectId === id);
  const { data: detail, isLoading } = useSWR(id ? ['project', id] : null, () =>
    ipcBridge.project.get.invoke({ project_id: id! })
  );

  if (!id) return null;

  if (isLoading) {
    return (
      <WorkspaceShell title={t('common.navigation.projects')}>
        <div className='p-24px'>
          <Spin loading />
        </div>
      </WorkspaceShell>
    );
  }

  if (!detail) {
    return (
      <WorkspaceShell title={t('common.navigation.projects')}>
        <div className='p-24px'>
          <Empty description={t('workspace.projects.notFound')} />
        </div>
      </WorkspaceShell>
    );
  }

  const conversations = project?.conversations ?? [];
  const entries = detail.explorer.entries;
  const workspace = project?.workspace ?? undefined;

  return (
    <WorkspaceShell
      title={detail.name}
      projectName={workspace}
      actions={<Button onClick={() => navigate('/projects')}>{t('workspace.projects.back')}</Button>}
    >
      <div className='p-24px'>
        <Tabs defaultActiveTab='overview'>
          <Tabs.TabPane key='overview' title={t('workspace.projects.overview')}>
            <div className='grid gap-12px' style={STAT_STYLE}>
              <Card>
                <div className='text-12px text-t-secondary'>{t('workspace.projects.folders')}</div>
                <div className='mt-6px text-20px font-600 text-t-primary'>{entries.length}</div>
              </Card>
              <Card>
                <div className='text-12px text-t-secondary'>{t('workspace.projects.conversations')}</div>
                <div className='mt-6px text-20px font-600 text-t-primary'>{conversations.length}</div>
              </Card>
            </div>

            <div className='mt-16px flex flex-wrap gap-8px'>
              <Button
                type='primary'
                onClick={() =>
                  navigate('/guid', { state: { resetAssistant: true, ...(workspace ? { workspace } : {}) } })
                }
              >
                {t('workspace.projects.newConversation')}
              </Button>
              <Button onClick={() => navigate('/visualization')}>{t('workspace.projects.openStudio')}</Button>
            </div>
          </Tabs.TabPane>

          <Tabs.TabPane key='conversations' title={t('workspace.projects.conversations')}>
            {conversations.length === 0 ? (
              <Empty description={t('workspace.projects.noConversations')} />
            ) : (
              <div className='flex flex-col gap-8px'>
                {conversations.map((conversation) => (
                  <Card
                    key={conversation.id}
                    hoverable
                    className='cursor-pointer'
                    onClick={() => navigate(`/conversation/${conversation.id}`)}
                  >
                    <div className='truncate text-14px font-500 text-t-primary'>
                      {conversation.name || t('conversation.historySearch.untitled')}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Tabs.TabPane>

          <Tabs.TabPane key='files' title={t('workspace.projects.files')}>
            {entries.length === 0 ? (
              <Empty description={t('workspace.projects.files')} />
            ) : (
              <div className='flex flex-col gap-8px'>
                {entries.map((entry) => (
                  <Card key={entry.pe_id}>
                    <div className='flex min-w-0 items-center justify-between gap-12px'>
                      <div className='min-w-0'>
                        <div className='truncate text-14px font-500 text-t-primary'>
                          {entry.display_name ?? entry.display_path}
                        </div>
                        <div className='mt-4px truncate text-12px text-t-secondary'>{entry.display_path}</div>
                      </div>
                      <Badge status={runtimeBadgeStatus(entry.runtime_status)} />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Tabs.TabPane>

          <Tabs.TabPane key='documents' title={t('workspace.projects.documents')}>
            <Empty description={t('workspace.projects.documentsEmpty')} />
          </Tabs.TabPane>
        </Tabs>
      </div>
    </WorkspaceShell>
  );
};

export default ProjectDetail;
