import { Badge, Button, Dropdown, Empty, Menu, Spin, Tabs } from '@arco-design/web-react';
import {
  ArrowRight,
  CheckOne,
  EditName,
  FolderOpen,
  MessageOne,
  More,
  PlayOne,
  Robot,
  Slide,
  Time,
} from '@icon-park/react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { ProjectEntryDto, ProjectRuntimeStatus } from '@/common/types/project';
import type { TChatConversation } from '@/common/config/storage';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import { NORA_ASSISTANT_ID } from '@renderer/pages/home/createActivityTeam';
import { setSelectedStudioProjectId } from '@renderer/pages/visualization/studioPersistence';
import { formatRelativeTime } from '@renderer/utils/chat/relativeTime';
import ProjectSidebar, { type ProjectSection } from './ProjectSidebar';
import ProjectTopBar from './ProjectTopBar';
import {
  inferProjectKind,
  latestConversation,
  loadProjectArtifacts,
  loadProjectResourceCounts,
  PROJECT_KIND_LABEL,
  workspacePath,
  type ProjectArtifact,
} from './projectData';
import styles from './ProjectDetail.module.css';

const RUNTIME_STATUS_KEY: Record<ProjectRuntimeStatus, string> = {
  available: 'workspace.projects.statusAvailable',
  missing: 'workspace.projects.statusMissing',
  permission_denied: 'workspace.projects.statusPermissionDenied',
  disconnected: 'workspace.projects.statusDisconnected',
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

const ArtifactKindIcon: React.FC<{ artifact: ProjectArtifact }> = ({ artifact }) => {
  if (artifact.kind === 'presentation') return <Slide theme='outline' size='16' />;
  if (artifact.kind === 'review') return <CheckOne theme='outline' size='16' />;
  return <EditName theme='outline' size='16' />;
};

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { projects } = useSidebarProjects();
  const [activeSection, setActiveSection] = useState<ProjectSection>('overview');
  const { data: detail, isLoading } = useSWR(id ? ['project', id] : null, () =>
    ipcBridge.project.get.invoke({ project_id: id! })
  );

  useEffect(() => {
    if (id) setSelectedStudioProjectId(id);
  }, [id]);

  const project = projects.find((candidate) => candidate.projectId === id);
  const conversations = project?.conversations ?? [];
  const latest = latestConversation(conversations);
  const kind = inferProjectKind(detail?.name ?? project?.name ?? '', conversations);
  const kindLabel = t(PROJECT_KIND_LABEL[kind]);
  const workspace = workspacePath(detail, project?.workspace);
  const entries = detail?.explorer.entries ?? [];
  const artifacts = useMemo(
    () => (id ? loadProjectArtifacts(id, t('conversation.historySearch.untitled')) : []),
    [id, t]
  );
  const resources = useMemo(
    () => (id ? loadProjectResourceCounts(id) : { documents: 0, slides: 0, findings: 0 }),
    [id]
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

  const openProject = (projectId: string) => {
    setSelectedStudioProjectId(projectId);
    navigate(`/projects/${projectId}`);
  };

  const openRoute = (path: string) => {
    setSelectedStudioProjectId(id);
    navigate(path);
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

  const artifactMeta = (artifact: ProjectArtifact): string => {
    const parts: string[] = [];
    if (artifact.kind === 'presentation') {
      parts.push(t('common.navigation.presentation'));
      if (artifact.slideCount) parts.push(t('workspace.projects.slideCount', { count: artifact.slideCount }));
    } else if (artifact.kind === 'review') {
      parts.push(t('common.navigation.review'));
      if (artifact.findingCount) parts.push(t('workspace.projects.findingCount', { count: artifact.findingCount }));
    } else {
      parts.push(t('authoring.review.document'));
      if (artifact.wordCount) parts.push(t('authoring.writing.wordCount', { count: artifact.wordCount }));
    }
    if (artifact.updatedAt) parts.push(formatRelativeTime(artifact.updatedAt, i18n.language));
    return parts.join(' · ');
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
      label: t('workspace.projects.files'),
      meta: t('workspace.projects.folderCount', { count: entries.length }),
      icon: <FolderOpen theme='outline' size='16' />,
      onClick: () => setActiveSection('files'),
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
      onClick: () => setActiveSection('conversations'),
    },
  ];

  const renderFileRow = (entry: ProjectEntryDto) => (
    <div key={entry.pe_id} className={styles.fileRow}>
      <span className={styles.fileIcon} aria-hidden='true'>
        <FolderOpen theme='outline' size='16' />
      </span>
      <span className={styles.rowCopy}>
        <span className={styles.rowTitle}>{entry.display_name ?? entry.display_path}</span>
        <span className={styles.rowMeta}>{entry.display_path}</span>
      </span>
      <span className={styles.fileStatus} title={t(RUNTIME_STATUS_KEY[entry.runtime_status])}>
        <Badge status={runtimeBadgeStatus(entry.runtime_status)} />
        <span>{t(RUNTIME_STATUS_KEY[entry.runtime_status])}</span>
      </span>
    </div>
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
        <ProjectSidebar
          name={detail.name}
          kindLabel={kindLabel}
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          onOpenRoute={openRoute}
        />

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
                    <div className={styles.projectPath} title={workspace}>
                      <FolderOpen theme='outline' size='12' />
                      <span>{workspace}</span>
                    </div>
                  ) : null}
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
                    <Robot theme='outline' size='15' />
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
                      </div>
                      {artifacts.length === 0 ? (
                        <div className={styles.emptyText}>{t('workspace.projects.artifactsEmpty')}</div>
                      ) : (
                        <div className={styles.rows}>
                          {artifacts.slice(0, 5).map((artifact) => (
                            <Button
                              key={artifact.id}
                              type='text'
                              className={styles.row}
                              onClick={() =>
                                openRoute(
                                  artifact.kind === 'presentation'
                                    ? '/presentation'
                                    : artifact.kind === 'review'
                                      ? '/review'
                                      : '/writing'
                                )
                              }
                            >
                              <span className={styles.rowIcon} aria-hidden='true'>
                                <ArtifactKindIcon artifact={artifact} />
                              </span>
                              <span className={styles.rowCopy}>
                                <span className={styles.rowTitle}>
                                  {artifact.kind === 'review' ? t('authoring.review.findings') : artifact.title}
                                </span>
                                <span className={styles.rowMeta}>{artifactMeta(artifact)}</span>
                              </span>
                            </Button>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className={styles.panel}>
                      <div className={styles.panelHeader}>
                        <h2 className={styles.panelTitle}>{t('workspace.home.recent')}</h2>
                        {conversations.length > 0 ? (
                          <Button
                            type='text'
                            className={styles.panelLink}
                            onClick={() => setActiveSection('conversations')}
                          >
                            {t('workspace.home.viewAll')}
                          </Button>
                        ) : null}
                      </div>
                      {conversations.length === 0 ? (
                        <div className={styles.emptyText}>{t('workspace.projects.noConversations')}</div>
                      ) : (
                        <div className={styles.rows}>
                          {conversations.slice(0, 5).map((conversation) => (
                            <Button
                              key={conversation.id}
                              type='text'
                              className={styles.row}
                              onClick={() => navigate(`/conversation/${conversation.id}`)}
                            >
                              <span className={styles.rowIcon} aria-hidden='true'>
                                <MessageOne theme='outline' size='16' />
                              </span>
                              <span className={styles.rowCopy}>
                                <span className={styles.rowTitle}>
                                  {conversationTitle(conversation, t('conversation.historySearch.untitled'))}
                                </span>
                                <span className={styles.rowMeta}>
                                  {conversation.assistant?.name || t('common.aiAssistant')} ·{' '}
                                  {formatRelativeTime(conversation.modified_at, i18n.language)}
                                </span>
                              </span>
                            </Button>
                          ))}
                        </div>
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

                <Tabs.TabPane key='conversations' title={t('workspace.projects.conversations')}>
                  {conversations.length === 0 ? (
                    <Empty description={t('workspace.projects.noConversations')} />
                  ) : (
                    <div className={styles.rows}>
                      {conversations.map((conversation) => (
                        <Button
                          key={conversation.id}
                          type='text'
                          className={styles.row}
                          onClick={() => navigate(`/conversation/${conversation.id}`)}
                        >
                          <span className={styles.rowIcon} aria-hidden='true'>
                            <MessageOne theme='outline' size='16' />
                          </span>
                          <span className={styles.rowCopy}>
                            <span className={styles.rowTitle}>
                              {conversationTitle(conversation, t('conversation.historySearch.untitled'))}
                            </span>
                            <span className={styles.rowMeta}>
                              {conversation.assistant?.name || t('common.aiAssistant')} ·{' '}
                              {formatRelativeTime(conversation.modified_at, i18n.language)}
                            </span>
                          </span>
                          <ArrowRight theme='outline' size='13' className={styles.rowChevron} aria-hidden='true' />
                        </Button>
                      ))}
                    </div>
                  )}
                </Tabs.TabPane>

                <Tabs.TabPane key='files' title={t('workspace.projects.files')}>
                  {entries.length === 0 ? (
                    <Empty description={t('workspace.projects.noFiles')} />
                  ) : (
                    <div className={styles.rows}>{entries.map(renderFileRow)}</div>
                  )}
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
                  <span className={styles.infoLabel}>{t('workspace.projects.conversations')}</span>
                  <span className={styles.infoValue}>{conversations.length}</span>
                </div>
              </div>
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
