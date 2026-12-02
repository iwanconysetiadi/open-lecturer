import { Button, Dropdown, Input, Menu, Spin } from '@arco-design/web-react';
import { ArrowUp, Brain, Down, FolderOpen, ListCheckbox, Paperclip, Right, Search } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ipcBridge } from '@/common';
import type { TChatConversation } from '@/common/config/storage';
import { AgentLogoIcon } from '@renderer/components/agent/AgentBadge';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { usePresetAssistantInfo } from '@renderer/hooks/agent/usePresetAssistantInfo';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { useRecentConversations } from '@renderer/hooks/workspace/useRecentConversations';
import { useSidebarProjects, type SidebarProject } from '@renderer/hooks/workspace/useSidebarProjects';
import ConversationSearchPopover from '@renderer/pages/conversation/GroupedHistory/ConversationSearchPopover';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { isMacOS } from '@renderer/utils/platform';
import NoraAvatar from './NoraAvatar';
import styles from './Home.module.css';

function formatRelativeTime(value: number, locale: string): string {
  const elapsedSeconds = Math.round((value - Date.now()) / 1000);
  const intervals: Array<{ unit: Intl.RelativeTimeFormatUnit; seconds: number }> = [
    { unit: 'year', seconds: 31_536_000 },
    { unit: 'month', seconds: 2_592_000 },
    { unit: 'week', seconds: 604_800 },
    { unit: 'day', seconds: 86_400 },
    { unit: 'hour', seconds: 3_600 },
    { unit: 'minute', seconds: 60 },
  ];

  try {
    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const interval = intervals.find(({ seconds }) => Math.abs(elapsedSeconds) >= seconds);
    if (!interval) return formatter.format(0, 'minute');
    return formatter.format(Math.round(elapsedSeconds / interval.seconds), interval.unit);
  } catch {
    return new Date(value).toLocaleDateString();
  }
}

function initialsFor(username?: string): string {
  if (!username) return '?';
  const base = username
    .split('@')[0]
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (base.slice(0, 2) || '?').toUpperCase();
}

function greetingKey(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'workspace.home.greetingMorning';
  if (hour < 18) return 'workspace.home.greetingAfternoon';
  return 'workspace.home.greetingEvening';
}

function focusComposer(): void {
  window.requestAnimationFrame(() => {
    const textarea =
      document.querySelector<HTMLTextAreaElement>('#home-nora-input textarea') ??
      document.querySelector<HTMLTextAreaElement>('textarea#home-nora-input');
    textarea?.focus();
  });
}

const ProjectRow: React.FC<{ project: SidebarProject; onOpen: () => void }> = ({ project, onOpen }) => {
  const { t, i18n } = useTranslation();
  const latest = project.conversations.reduce<TChatConversation | undefined>(
    (current, conversation) => (!current || conversation.modified_at > current.modified_at ? conversation : current),
    undefined
  );
  const meta = latest
    ? `${latest.name || t('conversation.historySearch.untitled')} · ${formatRelativeTime(latest.modified_at, i18n.language)}`
    : t('workspace.projects.conversationCount', { count: project.conversations.length });

  return (
    <Button type='text' className={classNames(styles.listRow, styles.projectRow)} onClick={onOpen}>
      <span className={styles.rowIconWrap}>
        <FolderOpen theme='outline' size='18' />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{project.name}</span>
        <span className={styles.rowMeta}>{meta}</span>
      </span>
      <Right theme='outline' size='14' className={styles.rowChevron} />
    </Button>
  );
};

const ConversationRow: React.FC<{ conversation: TChatConversation; onOpen: () => void }> = ({
  conversation,
  onOpen,
}) => {
  const { t, i18n } = useTranslation();
  const { info } = usePresetAssistantInfo(conversation);
  const assistantName = info?.name || conversation.assistant?.name || t('common.aiAssistant');

  return (
    <Button type='text' className={styles.listRow} onClick={onOpen}>
      <span className={styles.conversationAvatar}>
        <AgentLogoIcon
          size={22}
          backend={info?.backend || conversation.assistant?.backend}
          agent_name={assistantName}
          agentLogo={info?.logo}
          agentLogoIsEmoji={info?.isEmoji}
          agentLogoIsFallback={info?.isFallback}
        />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{conversation.name || t('conversation.historySearch.untitled')}</span>
        <span className={styles.rowMeta}>
          {assistantName} · {formatRelativeTime(conversation.modified_at, i18n.language)}
        </span>
      </span>
      <Right theme='outline' size='14' className={styles.rowChevron} />
    </Button>
  );
};

const Home: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { conversations, isLoading: conversationsLoading } = useRecentConversations(12);
  const { projects, isLoading: projectsLoading } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [draft, setDraft] = useState('');
  const openSearchRef = useRef<() => void>(() => {});

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearchRef.current();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const activeProject = projects.find((project) => project.projectId === projectId);
  const activeProjectName = activeProject?.name ?? t('workspace.home.allProjects');
  const continueWork = projects.slice(0, 3);
  const recentConversations = conversations.slice(0, 3);

  const applyPrompt = (prompt: string) => {
    setDraft((current) => {
      const trimmed = current.trim();
      return trimmed ? `${prompt}${trimmed}` : prompt;
    });
    focusComposer();
  };

  const startConversation = () => {
    const prompt = draft.trim();
    void navigate('/guid', { state: prompt ? { prefillPrompt: prompt } : { resetAssistant: true } });
  };

  const attachFiles = async () => {
    const files = await ipcBridge.dialog.showOpen.invoke({ properties: ['openFile', 'multiSelections'] });
    if (!files?.length) return;
    void navigate('/guid', {
      state: { prefillPrompt: draft.trim() || undefined, prefillFiles: files },
    });
  };

  const projectMenu = (
    <Menu
      onClickMenuItem={(key) => {
        const next = key === '__all__' ? null : key;
        setSelectedStudioProjectId(next);
        setProjectId(next);
      }}
    >
      <Menu.Item key='__all__'>{t('workspace.home.allProjects')}</Menu.Item>
      {projects.map((project) => (
        <Menu.Item key={project.projectId}>{project.name}</Menu.Item>
      ))}
    </Menu>
  );

  const topBar = (
    <div className={styles.topBar}>
      <Dropdown droplist={projectMenu} trigger='click' position='bl'>
        <Button type='text' className={styles.projectControl}>
          <FolderOpen theme='outline' size='15' />
          <span className={styles.projectName}>{activeProjectName}</span>
          <Down theme='outline' size='12' />
        </Button>
      </Dropdown>

      <div className={styles.searchSlot}>
        <ConversationSearchPopover
          renderTrigger={({ onClick }) => {
            openSearchRef.current = onClick;
            return (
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
            );
          }}
        />
      </div>

      <Button
        type='secondary'
        shape='circle'
        className={styles.profileButton}
        onClick={() => navigate('/settings')}
        title={user?.username || t('common.settings')}
        aria-label={t('common.settings')}
      >
        {initialsFor(user?.username)}
      </Button>
    </div>
  );

  return (
    <WorkspaceShell title={t('common.navigation.home')} header={topBar}>
      <div className={`mx-auto w-full ${styles.overview}`}>
        <section className={styles.welcome}>
          <h1>{t(greetingKey())}</h1>
          <p>{t('workspace.home.subtitle')}</p>
        </section>

        <section className={styles.commandSection} aria-label={t('workspace.home.composerPlaceholder')}>
          <div className={styles.composer}>
            <div className={styles.composerHeading}>
              <span className={styles.noraIcon} aria-hidden='true'>
                <NoraAvatar size={36} />
              </span>
              <span className={styles.noraIdentity}>
                <span className={styles.noraName}>{t('workspace.home.noraName')}</span>
                <span className={styles.noraDivider} aria-hidden='true'>
                  |
                </span>
                <span className={styles.noraRole}>{t('workspace.home.noraRole')}</span>
              </span>
            </div>
            <Input.TextArea
              id='home-nora-input'
              value={draft}
              onChange={setDraft}
              placeholder={t('workspace.home.composerPlaceholder')}
              autoSize={{ minRows: 2, maxRows: 6 }}
            />
            <div className={styles.composerFooter}>
              <div className={styles.composerActions}>
                <Button
                  type='outline'
                  size='small'
                  shape='round'
                  icon={<ListCheckbox theme='outline' size='13' />}
                  onClick={() => applyPrompt(t('workspace.home.planPrompt'))}
                >
                  {t('workspace.home.plan')}
                </Button>
                <Button
                  type='outline'
                  size='small'
                  shape='round'
                  icon={<Brain theme='outline' size='13' />}
                  onClick={() => applyPrompt(t('workspace.home.grillMePrompt'))}
                >
                  {t('workspace.home.grillMe')}
                </Button>
                <Button
                  type='outline'
                  size='small'
                  shape='round'
                  icon={<Paperclip theme='outline' size='13' />}
                  onClick={() => void attachFiles()}
                >
                  {t('workspace.home.attach')}
                </Button>
              </div>
              <Button
                type='primary'
                shape='circle'
                className={styles.sendButton}
                icon={<ArrowUp theme='filled' size='14' />}
                disabled={!draft.trim()}
                onClick={startConversation}
                aria-label={t('common.send')}
              />
            </div>
          </div>

          <div className={styles.suggestions}>
            <span className={styles.tryAsking}>{t('workspace.home.tryAsking')}</span>
            <Button
              type='outline'
              size='small'
              shape='round'
              onClick={() => applyPrompt(t('workspace.home.suggestionReview'))}
            >
              {t('workspace.home.suggestionReview')}
            </Button>
            <Button
              type='outline'
              size='small'
              shape='round'
              onClick={() => applyPrompt(t('workspace.home.suggestionAnalyze'))}
            >
              {t('workspace.home.suggestionAnalyze')}
            </Button>
            <Button
              type='outline'
              size='small'
              shape='round'
              onClick={() => applyPrompt(t('workspace.home.suggestionSlides'))}
            >
              {t('workspace.home.suggestionSlides')}
            </Button>
            <Button
              type='outline'
              size='small'
              shape='round'
              onClick={() => applyPrompt(t('workspace.home.suggestionManuscript'))}
            >
              {t('workspace.home.suggestionManuscript')}
            </Button>
          </div>
        </section>

        <div className={styles.workSections}>
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>{t('workspace.home.continue')}</h2>
              <Button type='text' className={styles.viewAll} onClick={() => navigate('/projects')}>
                {t('workspace.home.viewAll')}
                <Right theme='outline' size='13' />
              </Button>
            </div>
            {projectsLoading ? (
              <div className={styles.loading}>
                <Spin loading />
              </div>
            ) : continueWork.length === 0 ? (
              <div className={styles.emptyText}>{t('workspace.home.emptyContinue')}</div>
            ) : (
              <div className={styles.list}>
                {continueWork.map((project) => (
                  <ProjectRow
                    key={project.projectId}
                    project={project}
                    onOpen={() => navigate(`/projects/${project.projectId}`)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h2>{t('workspace.home.recent')}</h2>
              <Button type='text' className={styles.viewAll} onClick={() => openSearchRef.current()}>
                {t('workspace.home.viewAll')}
                <Right theme='outline' size='13' />
              </Button>
            </div>
            {conversationsLoading ? (
              <div className={styles.loading}>
                <Spin loading />
              </div>
            ) : recentConversations.length === 0 ? (
              <div className={styles.emptyText}>{t('workspace.home.emptyRecent')}</div>
            ) : (
              <div className={styles.list}>
                {recentConversations.map((conversation) => (
                  <ConversationRow
                    key={conversation.id}
                    conversation={conversation}
                    onOpen={() => navigate(`/conversation/${conversation.id}`)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default Home;
