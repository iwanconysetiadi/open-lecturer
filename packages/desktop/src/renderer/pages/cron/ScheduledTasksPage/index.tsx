/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, Message, Spin, Switch, Tooltip } from '@arco-design/web-react';
import { useAllCronJobs } from '@renderer/pages/cron/useCronJobs';
import { formatSchedule, formatNextRun } from '@renderer/pages/cron/cronUtils';
import { systemSettings, type ICronJob } from '@/common/adapter/ipcBridge';
import { configService } from '@/common/config/configService';
import { useConversationAssistants } from '@renderer/pages/conversation/hooks/useConversationAssistants';
import CronStatusTag from './CronStatusTag';
import CreateTaskDialog from './CreateTaskDialog';
import { getJobAgentMeta } from './jobAgentMeta';
import { useAgentLogos } from '@renderer/utils/model/agentLogo';
import ThemedLogo from '@/renderer/components/agent/ThemedLogo';
import TalkToButlerButton from '@/renderer/components/base/TalkToButlerButton';
import { OlSearchInput } from '@/renderer/components/base';
import { WorkspaceHeader, WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { AlarmClock, Attention, Power, Right, Robot, Search } from '@icon-park/react';

const ScheduledTasksPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { jobs, loading, pauseJob, resumeJob } = useAllCronJobs();
  const { presetAssistants } = useConversationAssistants();
  const logos = useAgentLogos();
  const [createDialogVisible, setCreateDialogVisible] = useState(false);
  const [keepAwake, setKeepAwake] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setKeepAwake(configService.get('system.keepAwake') ?? false);
  }, []);

  const handleKeepAwakeChange = useCallback(async (enabled: boolean) => {
    setKeepAwake(enabled);
    configService.setLocal('system.keepAwake', enabled);
    try {
      await systemSettings.setKeepAwake.invoke({ enabled });
    } catch (err) {
      setKeepAwake(!enabled);
      configService.setLocal('system.keepAwake', !enabled);
      Message.error(String(err));
    }
  }, []);

  const handleGoToDetail = useCallback(
    (job: ICronJob) => {
      navigate(`/scheduled/${job.id}`);
    },
    [navigate]
  );

  // "Create via chat": jump to the home page with the default cron prompt
  // pre-filled. The assistant selection is left to the home page's existing
  // logic (it restores the user's last-used assistant).
  const handleCreateViaChat = useCallback(() => {
    navigate('/guid', { state: { prefillPrompt: t('cron.status.defaultPrompt') } });
  }, [navigate, t]);

  const handleCreateManually = useCallback(() => {
    setCreateDialogVisible(true);
  }, []);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredJobs = useMemo(() => {
    if (!normalizedSearchQuery) return jobs;
    return jobs.filter((job) => {
      const agentMeta = getJobAgentMeta(job, presetAssistants, logos);
      const executionModeLabel =
        job.target.execution_mode === 'new_conversation'
          ? t('cron.page.form.newConversation')
          : t('cron.page.form.existingConversation');
      const searchableText = [
        job.name,
        job.description,
        job.target.payload.text,
        job.metadata.conversation_title,
        job.metadata.agent_type,
        job.metadata.agent_config?.name,
        job.metadata.agent_config?.workspace,
        agentMeta.name,
        executionModeLabel,
        formatSchedule(job, t),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return searchableText.includes(normalizedSearchQuery);
    });
  }, [jobs, logos, normalizedSearchQuery, presetAssistants, t]);

  const handleToggleEnabled = useCallback(
    async (job: ICronJob) => {
      try {
        if (job.enabled) {
          await pauseJob(job.id);
          Message.success(t('cron.pauseSuccess'));
        } else {
          await resumeJob(job.id);
          Message.success(t('cron.resumeSuccess'));
        }
      } catch (err) {
        Message.error(String(err));
      }
    },
    [pauseJob, resumeJob, t]
  );

  const title = t('cron.scheduledTasks');
  const showWelcome = !loading && jobs.length === 0;
  const searchLabel = t('cron.page.searchPlaceholder', { defaultValue: 'Search tasks...' });
  const newTask = (
    <TalkToButlerButton
      label={t('cron.page.newTask')}
      onChat={handleCreateViaChat}
      chatLabel={t('cron.page.createViaChat')}
      onManual={handleCreateManually}
      manualLabel={t('cron.page.createManually')}
      className='!border-[var(--primary)] !bg-[var(--primary)] !text-[var(--color-white)] hover:!bg-[rgb(var(--primary-7))]'
    />
  );

  return (
    <WorkspaceShell
      title={title}
      header={
        <div data-testid='scheduled-tasks-header' className='shrink-0'>
          <WorkspaceHeader
            title={title}
            icon={<AlarmClock theme='outline' size={18} />}
            actions={!showWelcome ? newTask : undefined}
          />
        </div>
      }
      contentClassName='overscroll-contain'
    >
      <div className='mx-auto flex w-full max-w-800px box-border flex-col gap-16px px-16px py-20px md:px-24px md:py-32px'>
        {loading ? (
          <div role='status' aria-label={t('common.loading')} className='flex min-h-180px items-center justify-center'>
            <Spin />
          </div>
        ) : showWelcome ? (
          <section className='flex flex-col items-center gap-16px rounded-16px border border-solid border-[var(--workspace-line)] bg-base shadow-[var(--workspace-shadow)] px-16px py-32px text-center md:py-40px'>
            <span
              className='flex size-48px items-center justify-center rounded-12px bg-primary-1 text-primary-6'
              aria-hidden='true'
            >
              <AlarmClock theme='outline' size={24} />
            </span>
            <div className='max-w-400px'>
              <h2 className='m-0 text-18px font-600 text-t-primary'>{t('cron.noTasks')}</h2>
              <p className='m-0 mt-6px text-13px leading-20px text-t-secondary'>{t('cron.page.description')}</p>
            </div>
            {newTask}
          </section>
        ) : (
          <section className='min-w-0 rounded-16px border border-solid border-[var(--workspace-line)] bg-base shadow-[var(--workspace-shadow)]'>
            <div className='flex flex-wrap items-center justify-between gap-12px border-b border-solid border-[var(--workspace-line)] px-14px py-12px md:px-16px'>
              <span className='text-13px font-600 text-t-primary'>{t('cron.taskCount', { count: jobs.length })}</span>
              <OlSearchInput
                className='w-full sm:w-220px'
                data-testid='input-search-scheduled-tasks'
                inputProps={{ 'aria-label': searchLabel }}
                allowClear={filteredJobs.length > 0}
                placeholder={searchLabel}
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>
            {filteredJobs.length === 0 ? (
              <div className='flex flex-col items-center gap-10px p-24px text-center'>
                <Search theme='outline' size={22} className='text-t-secondary' aria-hidden='true' />
                <p role='status' className='m-0 text-13px text-t-secondary'>
                  {t('cron.page.noSearchResults', { defaultValue: 'No matching scheduled tasks.' })}
                </p>
                <Button type='secondary' size='small' onClick={() => setSearchQuery('')}>
                  {t('common.clear')}
                </Button>
              </div>
            ) : (
              filteredJobs.map((job, index) => {
                const agentMeta = getJobAgentMeta(job, presetAssistants, logos);
                const isManualOnly = job.schedule.kind === 'cron' && !job.schedule.expr;
                const hasError = job.state.last_status === 'error' || job.state.last_status === 'missed';
                const executionModeLabel =
                  job.target.execution_mode === 'new_conversation'
                    ? t('cron.page.form.newConversation')
                    : t('cron.page.form.existingConversation');
                const nextRun = job.state.next_run_at_ms ? formatNextRun(job.state.next_run_at_ms, i18n.language) : '-';
                const errorHint = job.state.last_error
                  ? t('cron.lastErrorWithDetail', { error: job.state.last_error })
                  : t('cron.status.error');

                return (
                  <div
                    key={job.id}
                    className={
                      index === 0
                        ? 'flex flex-wrap items-center gap-4px px-8px py-4px md:px-10px'
                        : 'flex flex-wrap items-center gap-4px border-t border-solid border-[var(--workspace-line)] px-8px py-4px md:px-10px'
                    }
                  >
                    <Button
                      type='text'
                      aria-label={job.name}
                      className='!h-auto !min-w-0 !flex-1 !justify-start !rounded-8px !p-8px !text-start'
                      onClick={() => handleGoToDetail(job)}
                    >
                      <span className='flex w-full min-w-0 items-center gap-10px'>
                        <span
                          className='flex size-32px shrink-0 items-center justify-center overflow-hidden rounded-8px bg-fill-1 text-14px text-t-secondary'
                          title={agentMeta.name}
                        >
                          {agentMeta.logo ? (
                            <ThemedLogo
                              src={agentMeta.logo}
                              alt={agentMeta.name}
                              className='size-24px object-contain'
                            />
                          ) : agentMeta.emoji ? (
                            agentMeta.emoji
                          ) : (
                            <Robot size={16} />
                          )}
                        </span>
                        <span className='min-w-0 flex-1'>
                          <span className='flex min-w-0 flex-wrap items-center gap-x-8px gap-y-2px'>
                            <span className='min-w-0 max-w-full truncate text-14px leading-19px font-600 text-t-primary'>
                              {job.name}
                            </span>
                            <span className='max-w-full truncate text-11px leading-15px text-t-secondary'>
                              {executionModeLabel}
                            </span>
                          </span>
                          <span
                            className='mt-3px block min-w-0 truncate text-12px leading-16px text-t-secondary'
                            title={`${formatSchedule(job, t)} · ${t('cron.nextRun')}：${nextRun}`}
                          >
                            {formatSchedule(job, t)}
                            <span className='mx-6px text-t-secondary opacity-60'>·</span>
                            {t('cron.nextRun')}：{nextRun}
                          </span>
                        </span>
                        <Right size={14} className='shrink-0 text-t-secondary rtl:rotate-180' aria-hidden='true' />
                      </span>
                    </Button>

                    <div className='flex shrink-0 items-center gap-8px pe-6px'>
                      {!isManualOnly && <CronStatusTag job={job} />}
                      {hasError && (
                        <Tooltip content={errorHint}>
                          <Attention
                            theme='outline'
                            size={16}
                            className='shrink-0 text-danger-6'
                            aria-label={errorHint}
                          />
                        </Tooltip>
                      )}
                      {!isManualOnly && (
                        <Switch
                          size='small'
                          aria-label={`${job.name} ${t('cron.status.active')}`}
                          checked={job.enabled}
                          onChange={() => handleToggleEnabled(job)}
                        />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}

        <section className='flex flex-wrap items-center gap-12px rounded-16px border border-solid border-[var(--workspace-line)] bg-base shadow-[var(--workspace-shadow)] p-14px md:px-16px'>
          <span
            className='flex size-36px shrink-0 items-center justify-center rounded-9px bg-fill-1 text-t-secondary'
            aria-hidden='true'
          >
            <Power theme='outline' size={17} />
          </span>
          <div className='min-w-0 flex-1'>
            <h2 className='m-0 text-13px font-600 text-t-primary'>{t('cron.page.keepAwake')}</h2>
            <p className='m-0 mt-2px text-12px leading-18px text-t-secondary'>{t('cron.page.awakeBanner')}</p>
          </div>
          <Tooltip content={t('cron.page.keepAwakeTooltip')}>
            <Switch
              aria-label={t('cron.page.keepAwake')}
              size='small'
              checked={keepAwake}
              onChange={handleKeepAwakeChange}
            />
          </Tooltip>
        </section>
      </div>

      <CreateTaskDialog visible={createDialogVisible} onClose={() => setCreateDialogVisible(false)} />
    </WorkspaceShell>
  );
};

export default ScheduledTasksPage;
