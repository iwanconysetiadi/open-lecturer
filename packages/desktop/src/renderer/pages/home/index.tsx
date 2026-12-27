import { Button, Dropdown, Menu, Message, Radio, Spin } from '@arco-design/web-react';
import { Down, FolderOpen, Home, More, Right, Robot, Search, User } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { TChatConversation } from '@/common/config/storage';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import ThemedLogo from '@renderer/components/agent/ThemedLogo';
import { WorkspaceHeader, WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { requestConversationSendBoxPrefill } from '@renderer/hooks/chat/useSendBoxDraft';
import { useRecentConversations } from '@renderer/hooks/workspace/useRecentConversations';
import { useSidebarProjects, type SidebarProject } from '@renderer/hooks/workspace/useSidebarProjects';
import ConversationSearchPopover from '@renderer/pages/conversation/GroupedHistory/ConversationSearchPopover';
import { getConversationCreateErrorMessage } from '@renderer/pages/conversation/utils/conversationCreateError';
import GuidComposer from '@renderer/pages/guid/components/GuidComposer';
import { useGuidComposer } from '@renderer/pages/guid/hooks/useGuidComposer';
import {
  academicActivities,
  activityOutputs,
  buildActivityBrief,
} from '@renderer/pages/settings/SkillsSettings/academicActivities';
import {
  getSelectedStudioProjectId,
  setSelectedStudioProjectId,
} from '@renderer/pages/visualization/studioPersistence';
import { isMacOS } from '@renderer/utils/platform';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import { createActivityTeam, NORA_ASSISTANT_ID, normalizeWorkspacePath } from './createActivityTeam';
import NoraAvatar from './NoraAvatar';
import {
  QUICK_START_CATEGORIES,
  QUICK_START_ITEMS_BY_CATEGORY,
  type QuickStartCategoryId,
  type QuickStartItem,
} from './quickStartActivities';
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

const HomeAvatar: React.FC<{ avatar?: string; name: string; size: number; className?: string }> = ({
  avatar: avatarToken,
  name,
  size,
  className,
}) => {
  const avatar = resolveAssistantAvatar(avatarToken);

  return (
    <span
      className={classNames(styles.homeAvatar, className)}
      style={{ width: size, height: size }}
      title={name}
      aria-hidden='true'
    >
      {avatar.kind === 'image' ? (
        <ThemedLogo src={avatar.value} alt='' className={styles.homeAvatarImage} />
      ) : avatar.kind === 'emoji' ? (
        <span className={styles.homeAvatarEmoji} style={{ fontSize: Math.round(size * 0.6) }}>
          {avatar.value}
        </span>
      ) : (
        <Robot theme='outline' size={Math.round(size * 0.45)} />
      )}
    </span>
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
      <HomeAvatar avatar={conversation.assistant?.avatar} name={assistantName} size={32} />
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

type QuickStartRowProps = {
  item: QuickStartItem;
  assistants: Assistant[];
  tone: string;
  creating: boolean;
  disabled: boolean;
  onActivate: () => void;
};

const QuickStartRow: React.FC<QuickStartRowProps> = ({ item, assistants, tone, creating, disabled, onActivate }) => {
  const { t } = useTranslation();
  const activate = () => {
    if (!disabled && !creating) onActivate();
  };
  const involvedAssistants = (item.assistantIds ?? [])
    .map((assistantId) => assistants.find((assistant) => assistant.id === assistantId))
    .filter((assistant): assistant is Assistant => Boolean(assistant));

  return (
    <Button
      type='text'
      className={classNames(styles.quickStartRow, { [styles.quickStartRowBusy]: disabled })}
      aria-busy={creating || undefined}
      disabled={disabled || creating}
      title={t(item.descKey)}
      onClick={activate}
    >
      <span className={classNames(styles.quickStartIcon, tone)}>{creating ? <Spin size={16} /> : item.icon}</span>
      <span className={styles.quickStartCopy}>
        <span className={styles.quickStartTitle}>{t(item.titleKey)}</span>
        <span className={styles.quickStartDesc}>{t(item.descKey)}</span>
        <span
          className={styles.quickStartDesc}
          title={t('settings.skillsHub.activityMap.outputExamples', { outputs: activityOutputs(item, t).join(', ') })}
        >
          {t('settings.skillsHub.activityMap.outputExamples', { outputs: activityOutputs(item, t).join(', ') })}
        </span>
      </span>
      {involvedAssistants.length > 0 ? (
        <span className={styles.quickStartAvatars} aria-hidden='true'>
          {involvedAssistants.map((assistant) => (
            <HomeAvatar
              key={assistant.id}
              avatar={assistant.avatar}
              name={assistant.name}
              size={20}
              className={styles.quickStartAvatar}
            />
          ))}
        </span>
      ) : null}
      <Right theme='outline' size='13' className={styles.quickStartChevron} aria-hidden='true' />
    </Button>
  );
};

const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const locale = resolveLocaleKey(i18n.language);
  const { user } = useAuth();
  const { conversations, isLoading: conversationsLoading } = useRecentConversations(12);
  const { projects, isLoading: projectsLoading } = useSidebarProjects();
  const [projectId, setProjectId] = useState<string | null>(() => getSelectedStudioProjectId());
  const [quickStartCategory, setQuickStartCategory] = useState<QuickStartCategoryId>('research');
  const [creatingActivityId, setCreatingActivityId] = useState<string | null>(null);
  const openSearchRef = useRef<() => void>(() => {});

  const activeProject = projects.find((project) => project.projectId === projectId);
  const activeProjectName = activeProject?.name ?? t('workspace.home.workspaceName');
  const activeWorkspace = normalizeWorkspacePath(activeProject?.workspace ?? '');

  const composer = useGuidComposer({ preselectAssistantId: NORA_ASSISTANT_ID });
  const { input: guidInput } = composer;

  useEffect(() => {
    guidInput.setDir(activeWorkspace);
  }, [activeWorkspace, guidInput.setDir]);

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

  const continueWork = projects.slice(0, 3);
  const recentConversations = conversations.slice(0, 3);
  const initials = initialsFor(user?.username);
  const quickStartItems = QUICK_START_ITEMS_BY_CATEGORY[quickStartCategory];
  const quickStartTone =
    QUICK_START_CATEGORIES.find((category) => category.id === quickStartCategory)?.tone ??
    QUICK_START_CATEGORIES[0].tone;

  const runQuickStart = async (item: QuickStartItem) => {
    if (creatingActivityId) return;
    const activity = academicActivities.find((candidate) => candidate.id === item.id);
    if (!activity) return;

    setCreatingActivityId(item.id);
    try {
      const team = await createActivityTeam({
        name: t(item.titleKey),
        assistantIds: item.assistantIds,
        assistants: composer.agentSelection.assistants,
        locale,
        userId: user?.id ?? 'system_default_user',
        workspace: activeWorkspace,
      });
      if (!team.id) {
        Message.error(t('team.create.error'));
        return;
      }
      const leader = team.assistants.find((member) => member.role === 'leader');
      if (leader) requestConversationSendBoxPrefill(leader.conversation_id, buildActivityBrief(activity, t));
      navigate(`/team/${team.id}`);
    } catch (error) {
      Message.error(getConversationCreateErrorMessage(error, t));
    } finally {
      setCreatingActivityId(null);
    }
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
    <WorkspaceHeader
      title={t('common.navigation.home')}
      icon={<Home size={18} />}
      context={
        <>
          <Dropdown droplist={projectMenu} trigger='click' position='bl'>
            <Button type='text' className={styles.projectControl}>
              <FolderOpen theme='outline' size='16' />
              <span className={styles.projectContext}>
                <span className={styles.projectEyebrow}>
                  {activeProject ? t('common.navigation.projects') : t('workspace.home.contextWorkspace')} /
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
            {initials || <User theme='outline' size='16' />}
          </Button>
        </Dropdown>
      }
    />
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
              <div className={styles.noraHeader}>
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
              <GuidComposer
                composer={composer}
                inputId='home-nora-input'
                placeholder={t('workspace.home.composerPlaceholder')}
                showWorkspaceFootnote={false}
              />
            </section>

            <section className={styles.quickStart}>
              <div className={styles.quickStartHeading}>
                <h2>{t('workspace.home.quickStartTitle')}</h2>
                <p>{t('workspace.home.quickStartSubtitle')}</p>
              </div>
              <div className={styles.quickStartTabs}>
                <Radio.Group
                  type='button'
                  size='small'
                  value={quickStartCategory}
                  onChange={(value) => setQuickStartCategory(value as QuickStartCategoryId)}
                >
                  {QUICK_START_CATEGORIES.map((category) => (
                    <Radio key={category.id} value={category.id}>
                      {t(category.labelKey)}
                    </Radio>
                  ))}
                </Radio.Group>
              </div>
              <div className={styles.quickStartGrid}>
                {quickStartItems.map((item) => (
                  <QuickStartRow
                    key={item.id}
                    item={item}
                    assistants={composer.agentSelection.assistants}
                    tone={quickStartTone}
                    creating={creatingActivityId === item.id}
                    disabled={Boolean(creatingActivityId) && creatingActivityId !== item.id}
                    onActivate={() => void runQuickStart(item)}
                  />
                ))}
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
          </aside>
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default HomePage;
