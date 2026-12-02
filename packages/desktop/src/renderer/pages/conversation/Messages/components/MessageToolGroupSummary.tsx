import { Button, Drawer, Empty, Message, Tabs, Tooltip } from '@arco-design/web-react';
import { IconDown, IconRight } from '@arco-design/web-react/icon';
import { CheckOne, CloseOne, Download } from '@icon-park/react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ipcBridge } from '@/common';
import { getAcpImageFileName } from '@/common/chat/acpToolCallOutput';
import type { NormalizedToolCall, ToolMessage } from '@/common/chat/normalizeToolCall';
import { normalizeToolMessages } from '@/common/chat/normalizeToolCall';
import { collectSkillUsage, type SkillUsage } from '@/common/chat/skillUsage';
import LocalImageView from '@/renderer/components/media/LocalImageView';
import { downloadFileFromPath } from '@/renderer/utils/file/download';
import type {
  IMessageThinking,
  IMessageAcpTerminalOutput,
  IMessageAcpToolCall,
  IMessageToolGroup,
  IMessageToolCall,
} from '@/common/chat/chatLib';
import MessageThinking from './MessageThinking';
import MessageAcpTerminalOutput from '../acp/MessageAcpTerminalOutput';
import MessageFileChanges, { parseDiff, type FileChangeInfo } from '../MessageFileChanges';
import { createTwoFilesPatch } from 'diff';
import {
  deriveActivitySteps,
  formatActivityStepLabel,
  type ActivityStep,
  type ActivityProgressContext,
} from './activitySteps';
import './MessageToolGroupSummary.css';

export type ExecutionMessage =
  | IMessageThinking
  | IMessageAcpTerminalOutput
  | IMessageAcpToolCall
  | IMessageToolGroup
  | IMessageToolCall;
const isToolMessage = (message: ExecutionMessage): message is ToolMessage =>
  message.type === 'tool_group' || message.type === 'tool_call' || message.type === 'acp_tool_call';

const ToolItemDetail: React.FC<{ item: NormalizedToolCall; progressContext?: ActivityProgressContext }> = ({
  item,
  progressContext,
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [fullItem, setFullItem] = useState<NormalizedToolCall | null>(null);
  const [loadingFull, setLoadingFull] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const step = deriveActivitySteps([item], progressContext)[0];
  const displayItem = fullItem ?? item;
  const hasDetail = displayItem.input || displayItem.output || item.truncated || item.imagePath;
  const [messageApi, messageContext] = Message.useMessage();
  const handleDownloadImage = useCallback(
    async (path: string) => {
      try {
        await downloadFileFromPath(path, getAcpImageFileName(path));
        messageApi.success(t('acp.image.download_success'));
      } catch (error) {
        console.error('[MessageToolGroupSummary] Failed to download image:', error);
        messageApi.error(t('acp.image.download_error'));
      }
    },
    [messageApi, t]
  );

  const loadFullItem = async () => {
    if (!item.truncated || fullItem || loadingFull || !item.conversationId || !item.messageId) return;
    setLoadingFull(true);
    setLoadError(false);
    try {
      const message = await ipcBridge.database.getConversationMessage.invoke({
        conversation_id: item.conversationId,
        message_id: item.messageId,
      });
      const next = normalizeToolMessages([message as ToolMessage]).find((candidate) => candidate.key === item.key);
      if (next) setFullItem(next);
    } catch {
      setLoadError(true);
    } finally {
      setLoadingFull(false);
    }
  };

  const toggleExpanded = () => {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);
    if (nextExpanded) void loadFullItem();
  };

  return (
    <div className='flex flex-col'>
      {messageContext}
      <Button
        type='text'
        className='activity-drawer__step-toggle'
        aria-expanded={expanded}
        onClick={hasDetail ? toggleExpanded : undefined}
      >
        <span className={`activity-step activity-step--${item.status}`}>
          <span className='activity-step__icon'>
            <ActivityStepMarker status={item.status} />
          </span>
          <span className='activity-drawer__step-label'>{step ? resolveStepText(step, t) : displayItem.name}</span>
        </span>
        {hasDetail && (expanded ? <IconDown /> : <IconRight />)}
      </Button>
      {expanded && hasDetail && (
        <div className='tool-detail-panel m-l-20px m-t-4px'>
          <div className='tool-detail-label'>{displayItem.name}</div>
          {loadingFull && <div className='tool-detail-label'>{t('conversation.workspace.loading')}</div>}
          {loadError && <div className='tool-detail-label'>{t('conversation.workspace.loadError')}</div>}
          {displayItem.input && (
            <div className='tool-detail-section'>
              <div className='tool-detail-label'>{t('conversation.workspace.input')}</div>
              <pre className='tool-detail-content'>{displayItem.input}</pre>
            </div>
          )}
          {displayItem.output && (
            <div className='tool-detail-section'>
              <div className='tool-detail-label'>{t('conversation.workspace.output')}</div>
              <pre className='tool-detail-content'>{displayItem.output}</pre>
            </div>
          )}
        </div>
      )}
      {item.imagePath && (
        <div className='group relative m-l-20px m-t-8px overflow-hidden rounded border bg-1 p-2 max-w-280px'>
          <LocalImageView
            src={item.imagePath}
            alt={getAcpImageFileName(item.imagePath)}
            className='max-w-full max-h-320px object-contain rounded'
          />
          <Tooltip content={t('acp.image.download')}>
            <Button
              aria-label={t('acp.image.download_aria')}
              className='!absolute end-10px top-10px !h-28px !w-28px !p-0 opacity-0 shadow-sm transition-opacity group-hover:opacity-90 focus:opacity-100'
              type='secondary'
              size='mini'
              shape='circle'
              icon={<Download theme='outline' size='14' />}
              onClick={() => void handleDownloadImage(item.imagePath)}
            />
          </Tooltip>
        </div>
      )}
    </div>
  );
};

const formatElapsed = (seconds: number, t: TFunction): string => {
  const secondUnit = t('common.unit.second_short', { defaultValue: 's' });
  const minuteUnit = t('common.unit.minute_short', { defaultValue: 'm' });
  if (seconds < 60) return `${seconds}${secondUnit}`;
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${minutes}${minuteUnit} ${remaining}${secondUnit}`;
};

const getAgentTone = (name?: string): string => {
  const tones = ['primary', 'success', 'warning', 'danger'];
  const normalizedName = name?.trim().toLowerCase();
  if (!normalizedName) return 'primary';
  const namedTones: Record<string, string> = {
    risa: 'primary',
    lita: 'success',
    rita: 'primary',
    cita: 'warning',
    tera: 'primary',
    gita: 'danger',
    sita: 'warning',
    lina: 'danger',
  };
  if (namedTones[normalizedName]) return namedTones[normalizedName];
  const hash = Array.from(normalizedName).reduce((value, character) => value + character.charCodeAt(0), 0);
  return tones[hash % tones.length];
};

const useElapsedSeconds = (messages: ExecutionMessage[], active: boolean): number => {
  const bounds = useMemo(() => {
    const timestamps = messages
      .map((message) => message.created_at)
      .filter((timestamp): timestamp is number => typeof timestamp === 'number' && timestamp > 0);
    if (timestamps.length === 0) return null;
    return { startedAt: Math.min(...timestamps), finishedAt: Math.max(...timestamps) };
  }, [messages]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active || !bounds) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active, bounds]);

  if (!bounds) return 0;
  return Math.max(0, Math.floor(((active ? now : bounds.finishedAt) - bounds.startedAt) / 1000));
};

const ActivityStepMarker: React.FC<{ status: ActivityStep['status'] }> = ({ status }) => {
  if (status === 'completed') {
    return <CheckOne theme='outline' size={13} aria-hidden='true' />;
  }
  if (status === 'error') {
    return <CloseOne theme='outline' size={13} aria-hidden='true' />;
  }
  if (status === 'canceled') {
    return <span className='activity-step__canceled' aria-hidden='true' />;
  }
  if (status === 'running') {
    return <span className='activity-step__spinner' aria-hidden='true' />;
  }
  return <span className='activity-step__pending' aria-hidden='true' />;
};

const resolveStepText = formatActivityStepLabel;

const skillStatusKey = (status: SkillUsage['status']): 'done' | 'active' | 'failed' | 'stopped' => {
  if (status === 'completed') return 'done';
  if (status === 'error') return 'failed';
  if (status === 'canceled') return 'stopped';
  return 'active';
};

/** Explicit skill names, kept visible even when the step list is collapsed. */
const SkillUsageList: React.FC<{ skills: SkillUsage[]; className?: string }> = ({ skills, className }) => {
  const { t } = useTranslation();
  if (!skills.length) return null;
  return (
    <div
      className={`activity-skills${className ? ` ${className}` : ''}`}
      aria-label={t('conversation.activity.skillsUsed')}
    >
      <span className='activity-skills__label'>{t('conversation.activity.skillsUsed')}</span>
      <span className='activity-skills__items'>
        {skills.map((skill) => (
          <span
            key={skill.name}
            className={`activity-skill activity-skill--${skill.status}`}
            title={t(`conversation.activity.skill.${skillStatusKey(skill.status)}`, { skill: skill.name })}
          >
            <span className='activity-skill__status' aria-hidden='true' />
            <span className='activity-skill__name'>{skill.name}</span>
          </span>
        ))}
      </span>
    </div>
  );
};

/** Inline semantic progress for one assistant turn; raw inspection stays in Activity. */
const MessageToolGroupSummary: React.FC<{
  messages: ExecutionMessage[];
  active?: boolean;
  agentName?: string;
  userTask?: string;
  onOpen?: () => void;
}> = ({ messages, active = false, agentName, userTask, onOpen }) => {
  const { t } = useTranslation();
  const [localView, setLocalView] = useState<'activity' | 'review' | null>(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const toolMessages = messages.filter(isToolMessage);
  const tools = useMemo(() => normalizeToolMessages(toolMessages), [toolMessages]);
  const skills = useMemo(() => collectSkillUsage(tools), [tools]);
  const steps = useMemo(() => deriveActivitySteps(tools, { agentName, userTask }), [tools, agentName, userTask]);
  const hasError = steps.some((step) => step.status === 'error');
  const hasCanceled = steps.some((step) => step.status === 'canceled');
  const elapsedSeconds = useElapsedSeconds(messages, active);
  const showElapsed = elapsedSeconds >= 5;
  const visibleSteps = steps.slice(-5);
  const earlierCount = Math.max(0, steps.length - visibleSteps.length);
  const openDetails = onOpen ?? (() => setLocalView('activity'));

  useEffect(() => {
    if (!active) setSummaryExpanded(hasError);
  }, [active, hasError]);

  if (!active) {
    const summary =
      steps.length === 0
        ? t('conversation.workspace.completed')
        : hasError
          ? t('conversation.activity.incomplete', { defaultValue: 'Some steps could not finish' })
          : hasCanceled
            ? t('conversation.workspace.stopped')
            : t('conversation.activity.completedSteps', {
                count: steps.length,
                defaultValue: '{{count}} steps completed',
              });
    return (
      <div className='activity-inline activity-inline--summary' data-testid='activity-summary'>
        {!onOpen && (
          <WorkspaceActivityDrawer
            messages={messages}
            progressContext={{ agentName, userTask }}
            view={localView}
            onViewChange={setLocalView}
            onClose={() => setLocalView(null)}
          />
        )}
        <div className='activity-inline__summary-row'>
          <Button
            type='text'
            size='mini'
            className='activity-inline__summary-toggle'
            aria-expanded={summaryExpanded}
            onClick={() => setSummaryExpanded((expanded) => !expanded)}
          >
            <span
              className={hasError ? 'activity-inline__summary-icon is-error' : 'activity-inline__summary-icon'}
              aria-hidden='true'
            >
              {hasError ? <CloseOne theme='outline' size={13} /> : <CheckOne theme='outline' size={13} />}
            </span>
            <span className='activity-inline__summary-label'>{summary}</span>
            {showElapsed && <span className='activity-inline__elapsed'>{formatElapsed(elapsedSeconds, t)}</span>}
            <span
              className={`activity-inline__summary-chevron${summaryExpanded ? ' is-expanded' : ''}`}
              aria-hidden='true'
            >
              <IconRight />
            </span>
          </Button>
          <Button type='text' size='mini' className='activity-inline__action' onClick={openDetails}>
            {t('conversation.activity.viewSteps', { defaultValue: 'View steps' })}
          </Button>
        </div>
        <SkillUsageList skills={skills} className='activity-skills--summary' />
        {summaryExpanded && steps.length > 0 && (
          <ol className='activity-inline__list activity-inline__list--expanded'>
            {visibleSteps.map((step) => (
              <li
                key={step.key}
                className={`activity-step activity-step--${step.status}`}
                data-activity-step-kind={step.kind}
              >
                <span className='activity-step__icon'>
                  <ActivityStepMarker status={step.status} />
                </span>
                <span className='activity-step__label'>{resolveStepText(step, t)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  }

  return (
    <div className='activity-inline' role='status' aria-live='polite' data-testid='activity-summary'>
      {!onOpen && (
        <WorkspaceActivityDrawer
          messages={messages}
          progressContext={{ agentName, userTask }}
          view={localView}
          onViewChange={setLocalView}
          onClose={() => setLocalView(null)}
        />
      )}
      <div className='activity-inline__header'>
        <span className='activity-inline__heading' data-agent-tone={getAgentTone(agentName)}>
          {t('conversation.workspace.agentWorking', {
            name: agentName || t('common.assistant', { defaultValue: 'Assistant' }),
          })}
        </span>
        {showElapsed && <span className='activity-inline__elapsed'>{formatElapsed(elapsedSeconds, t)}</span>}
        <Button type='text' size='mini' className='activity-inline__action' onClick={openDetails}>
          {t('conversation.activity.viewSteps', { defaultValue: 'View steps' })}
        </Button>
      </div>
      <SkillUsageList skills={skills} className='activity-skills--live' />
      <ol className='activity-inline__list'>
        {earlierCount > 0 && (
          <li className='activity-inline__earlier'>
            {t('conversation.activity.earlierSteps', { count: earlierCount, defaultValue: '{{count}} earlier steps' })}
          </li>
        )}
        {visibleSteps.length === 0 && (
          <li className='activity-step activity-step--active'>
            <span className='activity-step__icon'>
              <span className='activity-step__spinner' aria-hidden='true' />
            </span>
            <span>{t('conversation.activity.starting', { defaultValue: 'Starting the next step…' })}</span>
          </li>
        )}
        {visibleSteps.map((step) => (
          <li
            key={step.key}
            className={`activity-step activity-step--${step.status}`}
            data-activity-step-kind={step.kind}
          >
            <span className='activity-step__icon'>
              <ActivityStepMarker status={step.status} />
            </span>
            <span className='activity-step__label'>{resolveStepText(step, t)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

/** Retains the original technical renderers and diff actions behind explicit inspection. */
export const WorkspaceActivityDrawer: React.FC<{
  messages: ExecutionMessage[];
  progressContext?: ActivityProgressContext;
  view: 'activity' | 'review' | null;
  onViewChange: (view: 'activity' | 'review') => void;
  onClose: () => void;
}> = ({ messages, progressContext, view, onViewChange, onClose }) => {
  const { t } = useTranslation();
  const [technicalExpanded, setTechnicalExpanded] = useState(false);
  useEffect(() => {
    if (!view) setTechnicalExpanded(false);
  }, [view]);
  const activityMessages = messages.filter(isToolMessage);
  const skillUsages = collectSkillUsage(normalizeToolMessages(activityMessages));
  const technicalMessages = messages.filter((message) => !isToolMessage(message));
  const reviewMessages = messages.filter(
    (message) =>
      message.type === 'acp_tool_call' &&
      Array.isArray(message.content.update?.content) &&
      message.content.update.content.some((item) => item.type === 'diff')
  );
  const writeResults = messages.flatMap((message) =>
    message.type === 'tool_group'
      ? message.content.flatMap((item) => {
          const result = item.result_display;
          return item.name === 'WriteFile' &&
            typeof result === 'object' &&
            result !== null &&
            'file_diff' in result &&
            'file_name' in result &&
            typeof result.file_diff === 'string' &&
            typeof result.file_name === 'string'
            ? [{ file_diff: result.file_diff, file_name: result.file_name }]
            : [];
        })
      : []
  );
  const reviewFiles = new Map<string, FileChangeInfo>();
  const addReviewFile = (file: FileChangeInfo) => {
    const previous = reviewFiles.get(file.fullPath);
    reviewFiles.set(file.fullPath, previous ? { ...file, diff: `${previous.diff}\n${file.diff}` } : file);
  };
  writeResults.forEach((result) => addReviewFile(parseDiff(result.file_diff, result.file_name)));
  reviewMessages.forEach((message) => {
    if (message.type !== 'acp_tool_call') return;
    message.content.update.content.forEach((item) => {
      if (item.type !== 'diff' || !item.path) return;
      const diff = createTwoFilesPatch(item.path, item.path, item.old_text || '', item.new_text || '', '', '', {
        context: 3,
      });
      addReviewFile({ ...parseDiff(diff, item.path), fullPath: item.path });
    });
  });
  return (
    <Drawer
      title={t(view === 'review' ? 'conversation.workspace.review' : 'conversation.workspace.activity')}
      visible={view !== null}
      onCancel={onClose}
      footer={null}
      width='min(640px, 100vw)'
      unmountOnExit
      className='activity-drawer'
    >
      <Tabs
        activeTab={view ?? 'activity'}
        onChange={(key) => onViewChange(key as 'activity' | 'review')}
        className='activity-drawer__tabs'
      >
        <Tabs.TabPane key='activity' title={t('conversation.workspace.activity')}>
          <SkillUsageList skills={skillUsages} className='activity-skills--drawer' />
          <div className='activity-drawer__timeline'>
            {activityMessages.length === 0 && <Empty description={t('conversation.workspace.emptyActivity')} />}
            {activityMessages.map((message) => (
              <section key={message.id} className='activity-drawer__item min-w-0'>
                <div className='activity-drawer__meta'>
                  <span className='activity-drawer__marker' aria-hidden='true' />
                  <span className='activity-drawer__time'>
                    {message.created_at
                      ? new Date(message.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false,
                        })
                      : ''}
                  </span>
                </div>
                <div className='activity-drawer__body'>
                  {isToolMessage(message) &&
                    normalizeToolMessages([message]).map((tool) => (
                      <ToolItemDetail key={tool.key} item={tool} progressContext={progressContext} />
                    ))}
                </div>
              </section>
            ))}
            {technicalMessages.length > 0 && (
              <div className='activity-drawer__technical'>
                <Button
                  type='text'
                  size='mini'
                  aria-expanded={technicalExpanded}
                  onClick={() => setTechnicalExpanded((value) => !value)}
                >
                  {technicalExpanded ? <IconDown /> : <IconRight />}
                  {t('common.technical_details')}
                </Button>
                {technicalExpanded &&
                  technicalMessages.map((message) => (
                    <section key={message.id} className='activity-drawer__technical-item'>
                      {message.type === 'thinking' && <MessageThinking message={message} />}
                      {message.type === 'acp_terminal_output' && <MessageAcpTerminalOutput message={message} />}
                    </section>
                  ))}
              </div>
            )}
          </div>
        </Tabs.TabPane>
        <Tabs.TabPane key='review' title={t('conversation.workspace.review')}>
          <div className='activity-drawer__review'>
            {reviewFiles.size === 0 && <Empty description={t('conversation.workspace.emptyReview')} />}
            {reviewFiles.size > 0 && <MessageFileChanges diffsChanges={Array.from(reviewFiles.values())} />}
          </div>
        </Tabs.TabPane>
      </Tabs>
    </Drawer>
  );
};

export default React.memo(MessageToolGroupSummary);
