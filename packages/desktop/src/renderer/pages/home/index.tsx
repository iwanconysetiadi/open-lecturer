import { Button, Dropdown, Input, Menu, Spin } from '@arco-design/web-react';
import {
  ArrowUp,
  Book,
  BookOne,
  Brain,
  ChartLine,
  CheckOne,
  Down,
  EditName,
  Experiment,
  FolderOpen,
  ListCheckbox,
  MessageOne,
  More,
  Paperclip,
  Plus,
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

const ASSISTANT_TONES = [styles.toneBlue, styles.tonePurple, styles.toneGreen, styles.toneOrange, styles.toneCyan];

const QUICK_START_ITEMS = [
  {
    id: 'read',
    titleKey: 'workspace.home.quickStartReadTitle',
    descKey: 'workspace.home.quickStartReadDesc',
    icon: <Book theme='outline' size='16' />,
    tone: styles.qsPurple,
  },
  {
    id: 'analyze',
    titleKey: 'workspace.home.quickStartAnalyzeTitle',
    descKey: 'workspace.home.quickStartAnalyzeDesc',
    icon: <ChartLine theme='outline' size='16' />,
    tone: styles.qsTeal,
  },
  {
    id: 'write',
    titleKey: 'workspace.home.quickStartWriteTitle',
    descKey: 'workspace.home.quickStartWriteDesc',
    icon: <EditName theme='outline' size='16' />,
    tone: styles.qsBlue,
  },
  {
    id: 'slides',
    titleKey: 'workspace.home.quickStartSlidesTitle',
    descKey: 'workspace.home.quickStartSlidesDesc',
    icon: <Slide theme='outline' size='16' />,
    tone: styles.qsOrange,
  },
  {
    id: 'course',
    titleKey: 'workspace.home.quickStartCourseTitle',
    descKey: 'workspace.home.quickStartCourseDesc',
    icon: <BookOne theme='outline' size='16' />,
    tone: styles.qsRed,
  },
  {
    id: 'research',
    titleKey: 'workspace.home.quickStartResearchTitle',
    descKey: 'workspace.home.quickStartResearchDesc',
    icon: <Experiment theme='outline' size='16' />,
    tone: styles.qsTeal,
  },
  {
    id: 'review',
    titleKey: 'workspace.home.quickStartReviewTitle',
    descKey: 'workspace.home.quickStartReviewDesc',
    icon: <CheckOne theme='outline' size='16' />,
    tone: styles.qsPurple,
  },
];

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
  const navigate = useNavigate();
  const kind = inferProjectKind(project);
  const latest = project.conversations.reduce<TChatConversation | undefined>(
    (current, conversation) => (!current || conversation.modified_at > current.modified_at ? conversation : current),
    undefined
  );
  const meta = latest
    ? `${t(PROJECT_KIND_LABEL[kind])} · ${t('workspace.home.updated')} ${formatRelativeTime(latest.modified_at, i18n.language)}`
    : t(PROJECT_KIND_LABEL[kind]);

  const menu = (
    <Menu
      onClickMenuItem={(key) => {
        if (key === 'open') onOpen();
        if (key === 'studio') navigate('/visualization');
        if (key === 'copy' && project.workspace) void navigator.clipboard.writeText(project.workspace);
      }}
    >
      <Menu.Item key='open'>{t('workspace.home.openProject')}</Menu.Item>
      <Menu.Item key='studio'>{t('workspace.projects.openStudio')}</Menu.Item>
      {project.workspace ? <Menu.Item key='copy'>{t('workspace.home.copyPath')}</Menu.Item> : null}
    </Menu>
  );

  return (
    <div
      role='button'
      tabIndex={0}
      className={styles.projectRow}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <span className={styles.projectIcon}>
        <FolderOpen theme='outline' size='18' />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{project.name}</span>
        <span className={styles.rowMeta}>{meta}</span>
      </span>
      <Dropdown droplist={menu} trigger='click' position='br'>
        <Button
          type='text'
          size='mini'
          className={styles.rowMenuButton}
          icon={<More theme='outline' size='14' />}
          aria-label={t('common.more')}
          onClick={(event) => event.stopPropagation()}
        />
      </Dropdown>
    </div>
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

const AssistantRow: React.FC<{ assistant: Assistant; index: number; onOpen: () => void }> = ({
  assistant,
  index,
  onOpen,
}) => {
  const { t, i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const name = assistant.name_i18n?.[locale] || assistant.name;
  const description = assistant.description_i18n?.[locale] || assistant.description || '';
  const role = description.split(/[:.]/)[0]?.trim() || t('settings.assistants');
  const avatar = resolveAssistantAvatar(assistant.avatar);

  return (
    <Button type='text' className={classNames(styles.listRow, styles.assistantRow)} onClick={onOpen}>
      <span className={classNames(styles.assistantAvatar, ASSISTANT_TONES[index % ASSISTANT_TONES.length])}>
        {avatar.kind === 'image' ? (
          <img src={avatar.value} alt='' className={styles.assistantAvatarImage} />
        ) : avatar.kind === 'emoji' ? (
          <span style={{ fontSize: 18 }}>{avatar.value}</span>
        ) : (
          <Robot theme='outline' size='16' />
        )}
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.assistantNameLine}>
          <span className={styles.statusDot} aria-hidden='true' />
          <span className={styles.rowTitle}>{name}</span>
        </span>
        <span className={styles.rowMeta}>{role}</span>
      </span>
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

            <section className={styles.quickStart}>
              <div className={styles.quickStartHeading}>
                <h2>{t('workspace.home.quickStartTitle')}</h2>
                <p>{t('workspace.home.quickStartSubtitle')}</p>
              </div>
              <div className={styles.quickStartGrid}>
                {QUICK_START_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    role='button'
                    tabIndex={0}
                    className={styles.quickStartCard}
                    onClick={() => applyPrompt(`${t(item.titleKey)}: ${t(item.descKey)}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        applyPrompt(`${t(item.titleKey)}: ${t(item.descKey)}`);
                      }
                    }}
                  >
                    <span className={classNames(styles.quickStartIcon, item.tone)}>{item.icon}</span>
                    <span className={styles.quickStartCopy}>
                      <span className={styles.quickStartTitle}>{t(item.titleKey)}</span>
                      <span className={styles.quickStartDesc}>{t(item.descKey)}</span>
                    </span>
                  </div>
                ))}
                <div
                  role='button'
                  tabIndex={0}
                  className={classNames(styles.quickStartCard, styles.quickStartMore)}
                  onClick={focusComposer}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      focusComposer();
                    }
                  }}
                >
                  <span className={classNames(styles.quickStartIcon, styles.qsMuted)}>
                    <Plus theme='outline' size='16' />
                  </span>
                  <span className={styles.quickStartCopy}>
                    <span className={styles.quickStartTitle}>{t('workspace.home.quickStartMoreTitle')}</span>
                    <span className={styles.quickStartDesc}>{t('workspace.home.quickStartMoreDesc')}</span>
                  </span>
                </div>
              </div>
            </section>
          </div>

          <aside className={styles.rightRail}>
            <section className={styles.railCard}>
              <div className={styles.railCardHeader}>
                <h2 className={styles.railCardTitle}>{t('workspace.home.recentProject')}</h2>
                <Button type='text' className={styles.railCardLink} onClick={() => navigate('/projects')}>
                  {t('workspace.home.viewAll')}
                </Button>
              </div>
              {projectsLoading ? (
                <div className={styles.loading}>
                  <Spin loading />
                </div>
              ) : continueWork.length === 0 ? (
                <div className={styles.emptyText}>{t('workspace.home.emptyContinue')}</div>
              ) : (
                <div className={styles.railCardList}>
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

            <section className={styles.railCard}>
              <div className={styles.railCardHeader}>
                <h2 className={styles.railCardTitle}>{t('workspace.home.recent')}</h2>
                <Button type='text' className={styles.railCardLink} onClick={() => openSearchRef.current()}>
                  {t('workspace.home.viewAll')}
                </Button>
              </div>
              {conversationsLoading ? (
                <div className={styles.loading}>
                  <Spin loading />
                </div>
              ) : recentConversations.length === 0 ? (
                <div className={styles.emptyText}>{t('workspace.home.emptyRecent')}</div>
              ) : (
                <div className={styles.railCardList}>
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

            <section className={styles.railCard}>
              <div className={styles.railCardHeader}>
                <h2 className={styles.railCardTitle}>{t('workspace.home.assistantList')}</h2>
                <Button type='text' className={styles.railCardLink} onClick={() => navigate('/assistants')}>
                  {t('workspace.home.manage')}
                </Button>
              </div>
              {assistantsLoading ? (
                <div className={styles.loading}>
                  <Spin loading />
                </div>
              ) : assistants.length === 0 ? (
                <div className={styles.emptyText}>{t('settings.assistants')}</div>
              ) : (
                <div className={styles.railCardList}>
                  {assistants.map((assistant, index) => (
                    <AssistantRow
                      key={assistant.id}
                      assistant={assistant}
                      index={index}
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
