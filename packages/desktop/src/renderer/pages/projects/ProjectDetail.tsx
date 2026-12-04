import { Badge, Button, Dropdown, Empty, Input, Menu, Message, Spin, Tabs } from '@arco-design/web-react';
import {
  ArrowRight,
  CheckOne,
  Code,
  EditName,
  FilePdf,
  FileText,
  FolderOpen,
  ImageFiles,
  Loading,
  MessageOne,
  More,
  PlayOne,
  Ppt,
  Robot,
  Search,
  Slide,
  TableFile,
  Time,
} from '@icon-park/react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { resolveLocaleKey } from '@/common/utils';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import type { ProjectEntryDto, ProjectRuntimeStatus } from '@/common/types/project';
import { projectFileRef } from '@/common/types/chatFile';
import type { IWorkspaceFlatFile } from '@/common/adapter/ipcBridge';
import type { TChatConversation } from '@/common/config/storage';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import ThemedLogo from '@renderer/components/agent/ThemedLogo';
import { usePresetAssistantInfo } from '@renderer/hooks/agent/usePresetAssistantInfo';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import { NORA_ASSISTANT_ID } from '@renderer/pages/home/createActivityTeam';
import { setSelectedStudioProjectId } from '@renderer/pages/visualization/studioPersistence';
import NoraAvatar from '@renderer/pages/home/NoraAvatar';
import { resolveConversationLeadingMark } from '@renderer/pages/conversation/utils/conversationAssistantIdentity';
import { useAgentLogos } from '@renderer/utils/model/agentLogo';
import { formatRelativeTime } from '@renderer/utils/chat/relativeTime';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import ProjectTopBar from './ProjectTopBar';
import {
  inferProjectKind,
  latestConversation,
  latestProjectFiles,
  loadProjectResourceCounts,
  PROJECT_KIND_LABEL,
  projectTeamFromConversations,
  workspacePath,
} from './projectData';
import styles from './ProjectDetail.module.css';

const RUNTIME_STATUS_KEY: Record<ProjectRuntimeStatus, string> = {
  available: 'workspace.projects.statusAvailable',
  missing: 'workspace.projects.statusMissing',
  permission_denied: 'workspace.projects.statusPermissionDenied',
  disconnected: 'workspace.projects.statusDisconnected',
};

type ProjectSection = 'overview' | 'activity' | 'artifacts' | 'team' | 'settings';
type ProjectFile = IWorkspaceFlatFile & { root: ProjectEntryDto; lastModified: number };

type ProjectActivityRowProps = {
  conversation: TChatConversation;
  onClick: () => void;
  title: string;
  modifiedAt: number;
  locale: string;
  fallbackName: string;
};

const ProjectActivityRow: React.FC<ProjectActivityRowProps> = ({
  conversation,
  onClick,
  title,
  modifiedAt,
  locale,
  fallbackName,
}) => {
  const logos = useAgentLogos();
  const { info } = usePresetAssistantInfo(conversation);
  const leadingMark = resolveConversationLeadingMark(conversation, info ?? undefined, logos);
  const assistantRole = info?.description?.split(/[:：]/, 1)[0]?.trim();

  return (
    <Button type='text' className={styles.activityRow} onClick={onClick}>
      <span className={styles.activityAvatar} aria-hidden='true'>
        {leadingMark.kind === 'image' ? (
          <ThemedLogo src={leadingMark.value} alt='' className='size-full rounded-full object-cover' />
        ) : leadingMark.kind === 'emoji' ? (
          leadingMark.value
        ) : (
          <Robot theme='outline' size='20' />
        )}
      </span>
      <span className={styles.activityCopy}>
        <span className={styles.activityAssistant}>
          {info?.name || fallbackName}
          {assistantRole ? <span className={styles.activityRole}> | {assistantRole}</span> : null}
        </span>
        <span className={styles.activityTitle}>{title}</span>
        <span className={styles.activityMeta}>{formatRelativeTime(modifiedAt, locale)}</span>
      </span>
      <ArrowRight theme='outline' size='13' className={styles.rowChevron} aria-hidden='true' />
    </Button>
  );
};

function runtimeBadgeStatus(status: ProjectRuntimeStatus): 'success' | 'warning' | 'error' {
  if (status === 'available') return 'success';
  if (status === 'missing') return 'warning';
  return 'error';
}

function conversationTitle(conversation: TChatConversation, fallback: string): string {
  const name = conversation.name?.trim();
  if (name) return name;
  return conversation.desc?.trim() || fallback;
}

function ProjectFileIcon({ name }: { name: string }) {
  const extension = name.split('.').pop()?.toLowerCase();
  if (extension === 'pdf') return <FilePdf theme='outline' size='16' />;
  if (['ppt', 'pptx', 'key'].includes(extension ?? '')) return <Ppt theme='outline' size='16' />;
  if (['csv', 'tsv', 'xlsx', 'xls', 'ods'].includes(extension ?? '')) return <TableFile theme='outline' size='16' />;
  if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'].includes(extension ?? '')) {
    return <ImageFiles theme='outline' size='16' />;
  }
  if (['tex', 'py', 'rs', 'js', 'ts', 'json', 'html', 'css', 'md'].includes(extension ?? '')) {
    return <Code theme='outline' size='16' />;
  }
  return <FileText theme='outline' size='16' />;
}

function projectFileTypeClass(name: string, styles: Record<string, string>): string {
  const extension = name.split('.').pop()?.toLowerCase();
  if (extension === 'pdf') return styles.fileTypePdf;
  if (['csv', 'tsv', 'xlsx', 'xls', 'ods'].includes(extension ?? '')) return styles.fileTypeSpreadsheet;
  if (['ppt', 'pptx', 'key'].includes(extension ?? '')) return styles.fileTypePresentation;
  if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'].includes(extension ?? '')) return styles.fileTypeImage;
  if (['tex', 'py', 'rs', 'js', 'ts', 'json', 'html', 'css', 'md'].includes(extension ?? ''))
    return styles.fileTypeCode;
  if (['doc', 'docx', 'rtf', 'odt'].includes(extension ?? '')) return styles.fileTypeDocument;
  return styles.fileTypeDefault;
}

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { projects, isLoading: projectsLoading } = useSidebarProjects();
  const [activeSection, setActiveSection] = useState<ProjectSection>('overview');
  const [fileSearch, setFileSearch] = useState('');
  const { data: detail, isLoading } = useSWR(id ? ['project', id] : null, () =>
    ipcBridge.project.get.invoke({ project_id: id! })
  );

  useEffect(() => {
    if (id) setSelectedStudioProjectId(id);
  }, [id]);

  const project = projects.find((candidate) => candidate.projectId === id);
  const conversations = project?.conversations ?? [];
  const conversationsNeedingAssistant = conversations.filter((conversation) => !conversation.assistant);
  const conversationsNeedingAssistantKey = conversationsNeedingAssistant
    .map(({ id: conversationId }) => conversationId)
    .join('|');
  const { data: conversationDetails = [], isLoading: teamLoading } = useSWR<TChatConversation[]>(
    conversationsNeedingAssistantKey ? ['project-team-conversations', id, conversationsNeedingAssistantKey] : null,
    async () => {
      const details = await Promise.all(
        conversationsNeedingAssistant.map(
          async ({ id: conversationId }): Promise<TChatConversation | null> =>
            ipcBridge.conversation.get.invoke({ id: conversationId }).catch((): null => null)
        )
      );
      return details.filter((conversation): conversation is TChatConversation => Boolean(conversation?.assistant));
    }
  );
  const conversationDetailsById = useMemo(
    () => new Map(conversationDetails.map((conversation) => [conversation.id, conversation])),
    [conversationDetails]
  );
  const teamConversations = useMemo(
    () =>
      conversations.map((conversation) =>
        conversation.assistant ? conversation : (conversationDetailsById.get(conversation.id) ?? conversation)
      ),
    [conversationDetailsById, conversations]
  );
  const projectTeam = useMemo(() => projectTeamFromConversations(teamConversations), [teamConversations]);
  const { data: assistantCatalog = [] } = useSWR<Assistant[]>(projectTeam.length > 0 ? 'assistants.list' : null, () =>
    ipcBridge.assistants.list.invoke().catch((): Assistant[] => [])
  );
  const assistantLocale = resolveLocaleKey(i18n.language);
  const assistantRole = (assistantId: string) => {
    const profile = assistantCatalog.find((assistant) => assistant.id === assistantId);
    const description =
      profile?.description_i18n?.[assistantLocale]?.trim() ||
      profile?.description?.trim() ||
      (assistantId === NORA_ASSISTANT_ID ? t('workspace.home.noraRole') : t('workspace.projects.projectAssistant'));
    return description.split(/[:：]/, 1)[0].trim();
  };
  const conversationById = useMemo(
    () => new Map(teamConversations.map((conversation) => [conversation.id, conversation])),
    [teamConversations]
  );
  const latest = latestConversation(conversations);
  const kind = inferProjectKind(detail?.name ?? project?.name ?? '', conversations);
  const kindLabel = t(PROJECT_KIND_LABEL[kind]);
  const workspace = workspacePath(detail, project?.workspace);
  const entries = detail?.explorer.entries ?? [];
  const availableRoots = entries.filter((entry) => entry.runtime_status === 'available');
  const rootsKey = availableRoots.map(({ pe_id, display_path }) => `${pe_id}:${display_path}`).join('|');
  const {
    data: projectFiles = [],
    isLoading: filesLoading,
    error: filesError,
  } = useSWR<ProjectFile[]>(id && detail ? ['project-files', id, rootsKey] : null, async () => {
    const filesByRoot = await Promise.all(
      availableRoots.map(async (root) => {
        const files = await ipcBridge.fs.listWorkspaceFiles.invoke({ root: root.display_path });
        return files.map((file) => ({ ...file, root }));
      })
    );
    const files = filesByRoot.flat();
    const filesWithMetadata: ProjectFile[] = [];
    for (let start = 0; start < files.length; start += 12) {
      const batch = files.slice(start, start + 12);
      const metadata = await Promise.all(
        batch.map((file) =>
          ipcBridge.fs.getFileMetadata
            .invoke({ path: file.relativePath, workspace: file.root.display_path })
            .catch((): null => null)
        )
      );
      filesWithMetadata.push(
        ...batch.map((file, index) => ({ ...file, lastModified: metadata[index]?.lastModified ?? 0 }))
      );
    }
    return filesWithMetadata;
  });
  const recentArtifacts = latestProjectFiles(projectFiles, 4);
  const resources = useMemo(
    () => (id ? loadProjectResourceCounts(id) : { documents: 0, slides: 0, findings: 0 }),
    [id]
  );
  const normalizedFileSearch = fileSearch.trim().toLocaleLowerCase();
  const filteredProjectFiles = projectFiles.filter((file) =>
    `${file.name} ${file.relativePath}`.toLocaleLowerCase().includes(normalizedFileSearch)
  );
  const visibleProjectFiles = filteredProjectFiles;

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

  const openProject = (projectId: string) => {
    setSelectedStudioProjectId(projectId);
    navigate(`/projects/${projectId}`);
  };

  const openRoute = (path: string) => {
    setSelectedStudioProjectId(id);
    navigate(path);
  };

  const openProjectFile = async (file: ProjectFile) => {
    try {
      await ipcBridge.fs.openSystem.invoke({ file: projectFileRef(file.root.pe_id, file.relativePath) });
    } catch {
      Message.error(t('workspace.projects.openFileFailed'));
    }
  };

  const startConversation = () => {
    setSelectedStudioProjectId(id);
    navigate('/guid', {
      state: {
        resetAssistant: true,
        ...(workspace ? { workspace } : {}),
      },
    });
  };

  const askNora = () => {
    setSelectedStudioProjectId(id);
    navigate('/guid', {
      state: {
        selectedAssistantId: NORA_ASSISTANT_ID,
        ...(workspace ? { workspace } : {}),
        prefillPrompt: t('workspace.projects.askNoraPrompt', { name: detail.name }),
        focusPrefill: true,
      },
    });
  };

  const projectMenu = (
    <Menu
      onClickMenuItem={(key) => {
        if (key === 'conversation') startConversation();
        if (key === 'studio') openRoute('/visualization');
      }}
    >
      <Menu.Item key='conversation'>{t('workspace.projects.newConversation')}</Menu.Item>
      <Menu.Item key='studio'>{t('workspace.projects.openStudio')}</Menu.Item>
    </Menu>
  );

  const resourceTiles = [
    {
      id: 'files',
      label: t('workspace.projects.artifactsTab'),
      meta: t('conversation.commandQueue.files', { count: projectFiles.length }),
      icon: <FolderOpen theme='outline' size='16' />,
      onClick: () => setActiveSection('artifacts'),
    },
    {
      id: 'manuscript',
      label: t('workspace.projects.manuscript'),
      meta: t('workspace.projects.documentCount', { count: resources.documents }),
      icon: <EditName theme='outline' size='16' />,
      onClick: () => openRoute('/writing'),
    },
    {
      id: 'slides',
      label: t('workspace.projects.slides'),
      meta: t('workspace.projects.slideCount', { count: resources.slides }),
      icon: <Slide theme='outline' size='16' />,
      onClick: () => openRoute('/presentation'),
    },
    {
      id: 'review',
      label: t('common.navigation.review'),
      meta: t('workspace.projects.findingCount', { count: resources.findings }),
      icon: <CheckOne theme='outline' size='16' />,
      onClick: () => openRoute('/review'),
    },
    {
      id: 'conversations',
      label: t('workspace.projects.conversations'),
      meta: t('workspace.projects.conversationCount', { count: conversations.length }),
      icon: <MessageOne theme='outline' size='16' />,
      onClick: () => setActiveSection('activity'),
    },
  ];

  const renderProjectFile = (file: ProjectFile, showModified = false) => (
    <Button
      key={`${file.root.pe_id}:${file.relativePath}`}
      type='text'
      className={styles.row}
      onClick={() => void openProjectFile(file)}
      title={file.relativePath}
    >
      <span className={`${styles.rowIcon} ${projectFileTypeClass(file.name, styles)}`} aria-hidden='true'>
        <ProjectFileIcon name={file.name} />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{file.name}</span>
        <span className={styles.rowMeta}>
          {file.relativePath}
          {showModified && file.lastModified > 0 ? ` · ${formatRelativeTime(file.lastModified, i18n.language)}` : ''}
        </span>
      </span>
      <ArrowRight theme='outline' size='13' className={styles.rowChevron} aria-hidden='true' />
    </Button>
  );

  const renderConversationActivity = (conversation: TChatConversation) => (
    <ProjectActivityRow
      key={conversation.id}
      conversation={conversationById.get(conversation.id) ?? conversation}
      onClick={() => navigate(`/conversation/${conversation.id}`)}
      title={conversationTitle(conversation, t('conversation.historySearch.untitled'))}
      modifiedAt={conversation.modified_at}
      locale={i18n.language}
      fallbackName={t('common.aiAssistant')}
    />
  );

  return (
    <WorkspaceShell
      title={detail.name}
      header={
        <ProjectTopBar
          activeProjectId={id}
          activeProjectName={detail.name}
          projects={projects}
          onSelectProject={openProject}
        />
      }
      contentClassName='!overflow-hidden'
    >
      <div className={styles.layout}>
        <div className={styles.body}>
          <main className={styles.main}>
            <div className={styles.mainInner}>
              <header className={styles.projectHeader}>
                <span className={styles.projectIcon} aria-hidden='true'>
                  <FolderOpen theme='outline' size='24' />
                </span>
                <div className={styles.projectHeaderCopy}>
                  <h1 className={styles.projectTitle}>{detail.name}</h1>
                  <div className={styles.projectMeta}>
                    <span>{kindLabel}</span>
                    {latest ? (
                      <>
                        <span aria-hidden='true'>·</span>
                        <span>
                          {t('workspace.home.updated')} {formatRelativeTime(latest.modified_at, i18n.language)}
                        </span>
                      </>
                    ) : null}
                  </div>
                  {workspace ? (
                    <div className={styles.projectLocation} title={workspace}>
                      <FolderOpen theme='outline' size='13' aria-hidden='true' />
                      <span>{workspace}</span>
                    </div>
                  ) : null}
                  <div className={styles.projectStats}>
                    {!filesLoading && !filesError ? (
                      <span className={styles.projectStat}>
                        <FolderOpen theme='outline' size='13' aria-hidden='true' />
                        {t('conversation.commandQueue.files', { count: projectFiles.length })}
                      </span>
                    ) : null}
                    <span className={styles.projectStat}>
                      <MessageOne theme='outline' size='13' aria-hidden='true' />
                      {t('workspace.projects.conversationCount', { count: conversations.length })}
                    </span>
                    {projectTeam.length > 0 ? (
                      <span className={styles.projectStat}>
                        <Robot theme='outline' size='13' aria-hidden='true' />
                        {t('workspace.projects.projectAssistantCount', { count: projectTeam.length })}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className={styles.headerActions}>
                  <Dropdown droplist={projectMenu} trigger='click' position='br'>
                    <Button
                      type='text'
                      className={styles.iconButton}
                      icon={<More theme='outline' size='16' />}
                      aria-label={t('common.more')}
                    />
                  </Dropdown>
                  <Button type='primary' className={styles.askButton} onClick={askNora}>
                    <span className={styles.askAvatar}>
                      <NoraAvatar size={16} />
                    </span>
                    {t('workspace.projects.askNora')}
                  </Button>
                </div>
              </header>

              <Tabs
                className={styles.tabs}
                activeTab={activeSection}
                onChange={(key) => setActiveSection(key as ProjectSection)}
              >
                <Tabs.TabPane key='overview' title={t('workspace.projects.overview')}>
                  {latest ? (
                    <section className={styles.continueCard}>
                      <span className={styles.continueIcon} aria-hidden='true'>
                        <PlayOne theme='outline' size='16' />
                      </span>
                      <div className={styles.continueCopy}>
                        <div className={styles.continueEyebrow}>{t('workspace.projects.continueWorking')}</div>
                        <div className={styles.continueTitle}>
                          {conversationTitle(latest, t('conversation.historySearch.untitled'))}
                        </div>
                        <div className={styles.continueMeta}>
                          {t('workspace.projects.conversation')} · {t('workspace.home.updated')}{' '}
                          {formatRelativeTime(latest.modified_at, i18n.language)}
                        </div>
                      </div>
                      <Button
                        type='primary'
                        className={styles.continueButton}
                        onClick={() => navigate(`/conversation/${latest.id}`)}
                      >
                        {t('workspace.projects.continueAction')}
                        <ArrowRight theme='outline' size='14' />
                      </Button>
                    </section>
                  ) : (
                    <section className={styles.continueCard}>
                      <span className={styles.continueIcon} aria-hidden='true'>
                        <MessageOne theme='outline' size='16' />
                      </span>
                      <div className={styles.continueCopy}>
                        <div className={styles.continueEyebrow}>{t('workspace.projects.continueWorking')}</div>
                        <div className={styles.continueTitle}>{t('workspace.projects.noConversations')}</div>
                      </div>
                      <Button type='primary' className={styles.continueButton} onClick={startConversation}>
                        {t('workspace.projects.newConversation')}
                      </Button>
                    </section>
                  )}

                  <div className={styles.split}>
                    <section className={styles.panel}>
                      <div className={styles.panelHeader}>
                        <h2 className={styles.panelTitle}>{t('workspace.projects.recentArtifacts')}</h2>
                        {projectFiles.length > 0 ? (
                          <Button
                            type='text'
                            className={styles.panelLink}
                            onClick={() => setActiveSection('artifacts')}
                          >
                            {t('workspace.home.viewAll')}
                          </Button>
                        ) : null}
                      </div>
                      {filesLoading ? (
                        <div className={styles.loadingState}>
                          <Spin loading />
                        </div>
                      ) : filesError ? (
                        <div className={styles.emptyText}>{t('workspace.projects.filesLoadFailed')}</div>
                      ) : recentArtifacts.length === 0 ? (
                        <div className={styles.emptyText}>{t('workspace.projects.noFiles')}</div>
                      ) : (
                        <div className={styles.rows}>
                          {recentArtifacts.map((file) => renderProjectFile(file, true))}
                        </div>
                      )}
                    </section>

                    <section className={styles.panel}>
                      <div className={styles.panelHeader}>
                        <h2 className={styles.panelTitle}>{t('workspace.home.recent')}</h2>
                        {conversations.length > 0 ? (
                          <Button type='text' className={styles.panelLink} onClick={() => setActiveSection('activity')}>
                            {t('workspace.home.viewAll')}
                          </Button>
                        ) : null}
                      </div>
                      {conversations.length === 0 ? (
                        <div className={styles.emptyText}>{t('workspace.projects.noConversations')}</div>
                      ) : (
                        <div className={styles.rows}>{conversations.slice(0, 5).map(renderConversationActivity)}</div>
                      )}
                    </section>
                  </div>

                  <section className={styles.resources}>
                    <h2 className={styles.panelTitle}>{t('workspace.projects.projectResources')}</h2>
                    <div className={styles.resourceGrid}>
                      {resourceTiles.map((tile) => (
                        <Button key={tile.id} type='text' className={styles.resourceTile} onClick={tile.onClick}>
                          <span className={styles.resourceIcon} aria-hidden='true'>
                            {tile.icon}
                          </span>
                          <span className={styles.resourceCopy}>
                            <span className={styles.resourceLabel}>{tile.label}</span>
                            <span className={styles.resourceMeta}>{tile.meta}</span>
                          </span>
                          <ArrowRight theme='outline' size='13' className={styles.rowChevron} aria-hidden='true' />
                        </Button>
                      ))}
                    </div>
                  </section>
                </Tabs.TabPane>

                <Tabs.TabPane key='activity' title={t('conversation.workspace.activity')}>
                  {conversations.length === 0 ? (
                    <Empty description={t('workspace.projects.noConversations')} />
                  ) : (
                    <div className={styles.activityList}>{conversations.map(renderConversationActivity)}</div>
                  )}
                </Tabs.TabPane>

                <Tabs.TabPane key='artifacts' title={t('workspace.projects.artifactsTab')}>
                  <div className={styles.fileToolbar}>
                    <span className={styles.fileCount}>
                      {t('conversation.commandQueue.files', { count: projectFiles.length })}
                    </span>
                    <Input
                      allowClear
                      value={fileSearch}
                      onChange={setFileSearch}
                      prefix={<Search theme='outline' size='14' />}
                      placeholder={t('conversation.explorer.search.placeholder')}
                      className={styles.fileSearch}
                    />
                  </div>
                  {filesLoading ? (
                    <div className={styles.loadingState}>
                      <Spin loading />
                    </div>
                  ) : filesError ? (
                    <div className={styles.emptyText}>{t('workspace.projects.filesLoadFailed')}</div>
                  ) : filteredProjectFiles.length === 0 ? (
                    <Empty description={t('workspace.projects.noFiles')} />
                  ) : (
                    <div className={styles.artifactList}>
                      <div className={styles.rows}>{visibleProjectFiles.map((file) => renderProjectFile(file))}</div>
                    </div>
                  )}
                </Tabs.TabPane>

                <Tabs.TabPane key='team' title={t('workspace.projects.teamTab')}>
                  <section className={styles.teamSection}>
                    <div className={styles.sectionIntro}>
                      <h2>{t('workspace.projects.projectTeam')}</h2>
                      <p>{t('workspace.projects.projectTeamDescription')}</p>
                    </div>
                    {projectTeam.length === 0 ? (
                      teamLoading || projectsLoading ? (
                        <div className={styles.loadingState}>
                          <Spin loading />
                        </div>
                      ) : (
                        <Empty description={t('workspace.projects.projectTeamEmpty')} />
                      )
                    ) : (
                      <div className={styles.teamGrid}>
                        {projectTeam.map((member) => {
                          const avatar = resolveAssistantAvatar(member.avatar);
                          return (
                            <div key={member.id} className={styles.teamMember}>
                              <span className={styles.teamAvatar} aria-hidden='true'>
                                {avatar.kind === 'image' ? (
                                  <img src={avatar.value} alt='' />
                                ) : avatar.kind === 'emoji' ? (
                                  avatar.value
                                ) : (
                                  <Robot theme='outline' size='18' />
                                )}
                              </span>
                              <span className={styles.teamMemberCopy}>
                                <span className={styles.teamMemberName}>{member.name}</span>
                                <span className={styles.teamMemberRole}>{assistantRole(member.id)}</span>
                                <span className={styles.teamContributionCount}>
                                  {t('workspace.projects.conversationCount', { count: member.conversations.length })}
                                </span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </Tabs.TabPane>

                <Tabs.TabPane key='settings' title={t('common.settings')}>
                  <section className={styles.settingsSection}>
                    <h2>{t('workspace.projects.projectInfo')}</h2>
                    <div className={styles.infoList}>
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>{t('workspace.projects.type')}</span>
                        <span className={styles.infoValue}>{kindLabel}</span>
                      </div>
                      {workspace ? (
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>{t('workspace.projects.workspacePath')}</span>
                          <span className={styles.infoValue} title={workspace}>
                            {workspace}
                          </span>
                        </div>
                      ) : null}
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>{t('workspace.projects.folders')}</span>
                        <span className={styles.infoValue}>{entries.length}</span>
                      </div>
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>{t('workspace.projects.conversations')}</span>
                        <span className={styles.infoValue}>{conversations.length}</span>
                      </div>
                    </div>
                  </section>
                </Tabs.TabPane>
              </Tabs>
            </div>
          </main>

          <aside className={styles.rail}>
            <section className={styles.railSection}>
              <h2 className={styles.railTitle}>{t('workspace.projects.projectInfo')}</h2>
              <div className={styles.infoList}>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>{t('workspace.projects.type')}</span>
                  <span className={styles.infoValue}>{kindLabel}</span>
                </div>
                {workspace ? (
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>{t('workspace.projects.workspacePath')}</span>
                    <span className={styles.infoValue} title={workspace}>
                      {workspace}
                    </span>
                  </div>
                ) : null}
                {latest ? (
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>
                      <Time theme='outline' size='13' />
                      {t('workspace.home.updated')}
                    </span>
                    <span className={styles.infoValue}>{formatRelativeTime(latest.modified_at, i18n.language)}</span>
                  </div>
                ) : null}
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>{t('workspace.projects.folders')}</span>
                  <span className={styles.infoValue}>{entries.length}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>{t('workspace.projects.files')}</span>
                  <span className={styles.infoValue}>{projectFiles.length}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>{t('workspace.projects.conversations')}</span>
                  <span className={styles.infoValue}>{conversations.length}</span>
                </div>
              </div>
            </section>

            <section className={styles.railSection}>
              <div className={styles.panelHeader}>
                <h2 className={styles.railTitle}>{t('workspace.projects.projectTeam')}</h2>
                {projectTeam.length > 4 ? (
                  <Button type='text' className={styles.panelLink} onClick={() => setActiveSection('team')}>
                    {t('workspace.home.viewAll')}
                  </Button>
                ) : null}
              </div>
              {projectTeam.length === 0 ? (
                teamLoading || projectsLoading ? (
                  <div className={styles.loadingState}>
                    <Spin loading />
                  </div>
                ) : (
                  <div className={styles.emptyText}>{t('workspace.projects.projectTeamEmpty')}</div>
                )
              ) : (
                <div className={styles.rootList}>
                  {projectTeam.slice(0, 4).map((member) => {
                    const avatar = resolveAssistantAvatar(member.avatar);
                    return (
                      <div key={member.id} className={styles.projectTeamRow}>
                        <span className={styles.miniTeamAvatar} aria-hidden='true'>
                          {avatar.kind === 'image' ? (
                            <img src={avatar.value} alt='' />
                          ) : avatar.kind === 'emoji' ? (
                            avatar.value
                          ) : (
                            <Robot theme='outline' size='14' />
                          )}
                        </span>
                        <span className={styles.rootCopy}>
                          <span className={styles.rootName}>{member.name}</span>
                          <span className={styles.teamRoleCompact}>{assistantRole(member.id)}</span>
                          <span className={styles.rootPath}>
                            {t('workspace.projects.conversationCount', { count: member.conversations.length })}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {entries.length > 0 ? (
              <section className={styles.railSection}>
                <h2 className={styles.railTitle}>{t('workspace.projects.projectRoots')}</h2>
                <div className={styles.rootList}>
                  {entries.map((entry) => (
                    <div key={entry.pe_id} className={styles.rootRow}>
                      <FolderOpen theme='outline' size='14' className={styles.rootIcon} aria-hidden='true' />
                      <span className={styles.rootCopy}>
                        <span className={styles.rootName}>{entry.display_name ?? entry.display_path}</span>
                        <span className={styles.rootPath} title={entry.display_path}>
                          {entry.display_path}
                        </span>
                      </span>
                      <Badge
                        status={runtimeBadgeStatus(entry.runtime_status)}
                        title={t(RUNTIME_STATUS_KEY[entry.runtime_status])}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default ProjectDetail;
