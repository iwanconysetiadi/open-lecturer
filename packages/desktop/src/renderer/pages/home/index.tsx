import { Button, Dropdown, Input, Menu, Spin } from '@arco-design/web-react';
import {
  ArrowUp,
  BookOne,
  Brain,
  ChartLine,
  Down,
  Experiment,
  FileText,
  FolderOpen,
  ListCheckbox,
  MessageOne,
  Paperclip,
  Right,
  Robot,
  Search,
  Slide,
  User,
} from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import type { TChatConversation } from '@/common/config/storage';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { useRecentConversations } from '@renderer/hooks/workspace/useRecentConversations';
import { useSidebarProjects, type SidebarProject } from '@renderer/hooks/workspace/useSidebarProjects';
import ConversationSearchPopover from '@renderer/pages/conversation/GroupedHistory/ConversationSearchPopover';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import { isMacOS } from '@renderer/utils/platform';
import NoraAvatar from './NoraAvatar';
import styles from './Home.module.css';

type ProjectKind = 'manuscript' | 'teaching' | 'research' | 'data' | 'presentation' | 'project';

const PROJECT_KIND_RULES: Array<{ kind: ProjectKind; pattern: RegExp }> = [
  { kind: 'manuscript', pattern: /manuscript|paper|thesis|journal|draft|writing|chapter|bab/i },
  { kind: 'teaching', pattern: /teach|course|lecture|class|curriculum|syllabus|materi|ajar/i },
  {
    kind: 'research',
    pattern: /research|study|experiment|lab|proposal|method|sensor|fiber|optic|physics|riset|penelitian/i,
  },
  { kind: 'data', pattern: /data|dataset|analysis|statistic|plot|figure|analisis/i },
  { kind: 'presentation', pattern: /slide|presentation|deck|ppt|presentasi/i },
];

const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  manuscript: 'workspace.home.projectKindManuscript',
  teaching: 'workspace.home.projectKindTeaching',
  research: 'workspace.home.projectKindResearch',
  data: 'workspace.home.projectKindData',
  presentation: 'workspace.home.projectKindPresentation',
  project: 'workspace.home.projectKindProject',
};

const PROJECT_KIND_ICON: Record<ProjectKind, React.ReactNode> = {
  manuscript: <FileText theme='outline' size='16' />,
  teaching: <BookOne theme='outline' size='16' />,
  research: <Experiment theme='outline' size='16' />,
  data: <ChartLine theme='outline' size='16' />,
  presentation: <Slide theme='outline' size='16' />,
  project: <FolderOpen theme='outline' size='16' />,
};

const GENERIC_CONVERSATION_TITLES = new Set([
  'greeting',
  'hello',
  'hi',
  'new chat',
  'new conversation',
  'untitled',
  '',
]);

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
  if (!username) return '';
  const base = username
    .split('@')[0]
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (base.slice(0, 2) || '').toUpperCase();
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

function inferProjectKind(project: SidebarProject): ProjectKind {
  const haystack = [project.name, ...project.conversations.map((conversation) => conversation.name)].join(' ');
  return PROJECT_KIND_RULES.find((rule) => rule.pattern.test(haystack))?.kind ?? 'project';
}

function conversationTitle(conversation: TChatConversation, fallback: string): string {
  const name = conversation.name?.trim() ?? '';
  if (name && !GENERIC_CONVERSATION_TITLES.has(name.toLowerCase())) return name;
  const description = conversation.desc?.trim();
  if (description) return description;
  return name || fallback;
}

const ProjectRow: React.FC<{ project: SidebarProject; onOpen: () => void }> = ({ project, onOpen }) => {
  const { t, i18n } = useTranslation();
  const kind = inferProjectKind(project);
  const latest = project.conversations.reduce<TChatConversation | undefined>(
    (current, conversation) => (!current || conversation.modified_at > current.modified_at ? conversation : current),
    undefined
  );

  return (
    <Button type='text' className={classNames(styles.listRow, styles.projectRow)} onClick={onOpen}>
      <span className={styles.rowIconWrap}>{PROJECT_KIND_ICON[kind]}</span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{project.name}</span>
        <span className={styles.projectMeta}>
          <span className={styles.kindTag}>{t(PROJECT_KIND_LABEL[kind])}</span>
          {latest ? (
            <span className={styles.rowMetaText}>{formatRelativeTime(latest.modified_at, i18n.language)}</span>
          ) : null}
        </span>
      </span>
      <Right theme='outline' size='13' className={styles.rowChevron} />
    </Button>
  );
};

const ConversationRow: React.FC<{ conversation: TChatConversation; onOpen: () => void }> = ({
  conversation,
  onOpen,
}) => {
  const { t, i18n } = useTranslation();
  const assistantName = conversation.assistant?.name || t('common.aiAssistant');

  return (
    <Button type='text' className={styles.listRow} onClick={onOpen}>
      <span className={styles.conversationIcon}>
        <MessageOne theme='outline' size='14' />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>
          {conversationTitle(conversation, t('conversation.historySearch.untitled'))}
        </span>
        <span className={styles.rowMeta}>
          {assistantName} · {formatRelativeTime(conversation.modified_at, i18n.language)}
        </span>
      </span>
      <Right theme='outline' size='13' className={styles.rowChevron} />
    </Button>
  );
};

const AssistantRow: React.FC<{ assistant: Assistant; onOpen: () => void }> = ({ assistant, onOpen }) => {
  const { t, i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const name = assistant.name_i18n?.[locale] || assistant.name;
  const description = assistant.description_i18n?.[locale] || assistant.description || '';
  const role = description.split(/[:.]/)[0]?.trim() || t('settings.assistants');
  const avatar = resolveAssistantAvatar(assistant.avatar);

  return (
    <Button type='text' className={classNames(styles.listRow, styles.assistantRow)} onClick={onOpen}>
      <span className={styles.assistantAvatar}>
        {avatar.kind === 'image' ? (
          <img src={avatar.value} alt='' className={styles.assistantAvatarImage} />
        ) : avatar.kind === 'emoji' ? (
          <span style={{ fontSize: 18 }}>{avatar.value}</span>
        ) : (
          <Robot theme='outline' size='16' />
        )}
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{name}</span>
        <span className={styles.rowMeta}>{role}</span>
      </span>
      <Right theme='outline' size='13' className={styles.rowChevron} />
    </Button>
  );
};

const Home: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { conversations, isLoading: conversationsLoading } = useRecentConversations(12);
  const { projects, isLoading: projectsLoading } = useSidebarProjects();
  const { data: assistantCatalog, isLoading: assistantsLoading } = useSWR('home.assistants', () =>
    ipcBridge.assistants.list.invoke()
  );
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
  const activeProjectName = activeProject?.name ?? t('workspace.home.workspaceName');
  const continueWork = projects.slice(0, 3);
  const recentConversations = conversations.slice(0, 3);
  const initials = initialsFor(user?.username);

  const assistants = useMemo(() => {
    const builtin = (assistantCatalog ?? []).filter(
      (assistant) => assistant.source === 'builtin' && assistant.enabled !== false
    );
    return builtin.toSorted((a, b) => a.sort_order - b.sort_order).slice(0, 5);
  }, [assistantCatalog]);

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

  const profileMenu = (
    <Menu
      onClickMenuItem={(key) => {
        if (key === 'settings') navigate('/settings');
      }}
    >
      <Menu.Item key='settings'>{t('common.settings')}</Menu.Item>
    </Menu>
  );

  const topBar = (
    <div className={styles.topBar}>
      <Dropdown droplist={projectMenu} trigger='click' position='bl'>
        <Button type='text' className={styles.projectControl}>
          <FolderOpen theme='outline' size='16' />
          <span className={styles.projectContext}>
            <span className={styles.projectEyebrow}>
              {activeProject ? t('workspace.home.contextProject') : t('workspace.home.contextWorkspace')}
            </span>
            <span className={styles.projectName}>{activeProjectName}</span>
          </span>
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

      <Dropdown droplist={profileMenu} trigger='click' position='br'>
        <Button
          type='text'
          shape='circle'
          className={styles.profileButton}
          title={user?.username || t('common.settings')}
          aria-label={t('common.settings')}
        >
          {initials || <User theme='outline' size='16' />}
        </Button>
      </Dropdown>
    </div>
  );

  return (
    <WorkspaceShell title={t('common.navigation.home')} header={topBar}>
      <div className={`mx-auto w-full ${styles.overview}`}>
        <section className={styles.welcome}>
          <h1>{t(greetingKey())}</h1>
          <p>{t('workspace.home.subtitle')}</p>
        </section>

        <div className={styles.mainGrid}>
          <div className={styles.mainColumn}>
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
                  autoSize={{ minRows: 2, maxRows: 5 }}
                />
                <div className={styles.composerFooter}>
                  <div className={styles.composerActions}>
                    <Button
                      type='text'
                      size='small'
                      icon={<ListCheckbox theme='outline' size='13' />}
                      onClick={() => applyPrompt(t('workspace.home.planPrompt'))}
                    >
                      {t('workspace.home.plan')}
                    </Button>
                    <Button
                      type='text'
                      size='small'
                      icon={<Brain theme='outline' size='13' />}
                      onClick={() => applyPrompt(t('workspace.home.grillMePrompt'))}
                    >
                      {t('workspace.home.grillMe')}
                    </Button>
                    <Button
                      type='text'
                      size='small'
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
                <Button type='text' size='small' onClick={() => applyPrompt(t('workspace.home.suggestionReview'))}>
                  {t('workspace.home.suggestionReview')}
                </Button>
                <Button type='text' size='small' onClick={() => applyPrompt(t('workspace.home.suggestionAnalyze'))}>
                  {t('workspace.home.suggestionAnalyze')}
                </Button>
                <Button type='text' size='small' onClick={() => applyPrompt(t('workspace.home.suggestionSlides'))}>
                  {t('workspace.home.suggestionSlides')}
                </Button>
                <Button type='text' size='small' onClick={() => applyPrompt(t('workspace.home.suggestionManuscript'))}>
                  {t('workspace.home.suggestionManuscript')}
                </Button>
              </div>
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

          <aside className={styles.rightRail}>
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <h2>{t('workspace.home.recentProject')}</h2>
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
                <h2>{t('workspace.home.assistantList')}</h2>
                <Button type='text' className={styles.viewAll} onClick={() => navigate('/assistants')}>
                  {t('workspace.home.viewAll')}
                  <Right theme='outline' size='13' />
                </Button>
              </div>
              {assistantsLoading ? (
                <div className={styles.loading}>
                  <Spin loading />
                </div>
              ) : assistants.length === 0 ? (
                <div className={styles.emptyText}>{t('settings.assistants')}</div>
              ) : (
                <div className={styles.list}>
                  {assistants.map((assistant) => (
                    <AssistantRow
                      key={assistant.id}
                      assistant={assistant}
                      onOpen={() => navigate('/guid', { state: { selectedAssistantId: assistant.id } })}
                    />
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default Home;
