import { Button, Card, Select } from '@arco-design/web-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import type { WorkspaceActivity } from './workspaceActivities';

type WorkspaceEntryPageProps = {
  titleKey: string;
  descriptionKey: string;
  activities: WorkspaceActivity[];
};

const GRID_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
};

/**
 * Shared entry surface for Research, Teaching, Writing, and Review. Every action
 * opens a real assistant conversation; the optional project selector only adds
 * the project workspace to the composer.
 */
const WorkspaceEntryPage: React.FC<WorkspaceEntryPageProps> = ({ titleKey, descriptionKey, activities }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const { data: assistants } = useSWR('assistants/catalog', () => ipcBridge.assistants.list.invoke());
  const availableAssistantIds = useMemo(() => {
    const ids = new Set<string>();
    for (const assistant of assistants ?? []) {
      if (assistant.source === 'builtin') ids.add(assistant.id);
    }
    return ids;
  }, [assistants]);

  const start = (activity: WorkspaceActivity) => {
    const project = projects.find((candidate) => candidate.projectId === projectId);
    const prompt = `${t('workspace.entry.promptPrefix')} ${t(activity.labelKey)} — ${t(activity.exampleKey)}`;
    navigate('/guid', {
      state: {
        selectedAssistantId: activity.assistantId,
        prefillPrompt: prompt,
        ...(project?.workspace ? { workspace: project.workspace } : {}),
      },
    });
  };

  return (
    <WorkspaceShell title={t(titleKey)}>
      <div className='mx-auto w-full max-w-1080px p-24px'>
        <p className='max-w-720px text-14px text-t-secondary'>{t(descriptionKey)}</p>

        <div className='mt-16px flex flex-wrap items-center gap-8px'>
          <span className='text-12px text-t-tertiary'>{t('workspace.entry.projectLabel')}</span>
          <Select
            className='w-260px'
            allowClear
            placeholder={t('workspace.entry.noProject')}
            value={projectId}
            onChange={(value) => setProjectId(value as string | undefined)}
            options={projects.map((project) => ({ label: project.name, value: project.projectId }))}
          />
        </div>

        <h2 className='mt-28px text-16px font-600 text-t-primary'>{t('workspace.entry.activities')}</h2>
        <div className='mt-12px grid gap-12px' style={GRID_STYLE}>
          {activities.map((activity) => {
            // Before the catalog loads, keep actions enabled; once loaded, only
            // offer assistants that actually exist in the builtin catalog.
            const available = assistants === undefined || availableAssistantIds.has(activity.assistantId);
            return (
              <Card key={activity.id} className='flex flex-col'>
                <div className='text-14px font-600 text-t-primary'>{t(activity.labelKey)}</div>
                <div className='mt-6px line-clamp-3 text-12px text-t-secondary'>{t(activity.exampleKey)}</div>
                <div className='mt-12px'>
                  <Button type='primary' size='small' disabled={!available} onClick={() => start(activity)}>
                    {t('workspace.entry.open')}
                  </Button>
                  {!available ? (
                    <div className='mt-6px text-11px text-t-tertiary'>
                      {t('settings.skillsHub.activityMap.assistantUnavailable')}
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default WorkspaceEntryPage;
