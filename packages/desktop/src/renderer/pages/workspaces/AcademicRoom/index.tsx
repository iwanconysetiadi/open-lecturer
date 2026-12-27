import { Button, Dropdown, Empty, Input, Menu, Message, Modal, Select, Spin, Tag } from '@arco-design/web-react';
import {
  ArrowRight,
  BookOne,
  ChartHistogram,
  CheckOne,
  Connection,
  Down,
  EditName,
  Experiment,
  FolderOpen,
  Loading,
  Peoples,
  PlayOne,
  Plus,
  Target,
} from '@icon-park/react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { requestConversationSendBoxPrefill } from '@renderer/hooks/chat/useSendBoxDraft';
import { resolveLocaleKey } from '@/common/utils';
import { WorkspaceHeader, WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import { createActivityTeam, NORA_ASSISTANT_ID } from '@renderer/pages/home/createActivityTeam';
import AssistantAvatar from '@renderer/pages/settings/AssistantSettings/AssistantAvatar';
import {
  academicActivities,
  activityOutputs,
  buildActivityBrief,
} from '@renderer/pages/settings/SkillsSettings/academicActivities';
import chipStyles from '@renderer/components/studio/StudioTopBar.module.css';
import { getConversationCreateErrorMessage } from '@renderer/pages/conversation/utils/conversationCreateError';
import styles from './AcademicRoom.module.css';
import { roomLayout } from './roomLayout';
import { useRoomMonitor } from './useRoomMonitor';
import { readRoomSelection, saveRoomState } from './roomStorage';
import RoomLivePanel from './RoomLivePanel';

type AcademicRoomProps = {
  kind: 'research' | 'teaching' | 'writing' | 'analysis';
  actions?: (projectId: string | undefined) => React.ReactNode;
};

const statusColor = (status: string) => {
  if (status === 'completed') return 'green';
  if (status === 'failed' || status === 'blocked') return 'red';
  if (status === 'running' || status === 'starting' || status === 'active') return 'arcoblue';
  if (status === 'queued' || status === 'paused') return 'orange';
  return 'gray';
};

/** A shared planning room backed by the existing activity maps and team creation flow. */
const AcademicRoom: React.FC<AcademicRoomProps> = ({ kind, actions }) => {
  const { t, i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { projects } = useSidebarProjects();
  const activities = academicActivities.filter((activity) => activity.category === kind);
  const [activityId, setActivityId] = useState(() => {
    const saved = readRoomSelection(kind);
    return activities.find((item) => item.id === saved.activityId)?.id ?? activities[0].id;
  });
  const [projectId, setProjectId] = useState<string | undefined>(() => readRoomSelection(kind).projectId);
  const [brief, setBrief] = useState('');
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [view, setView] = useState<'room' | 'map'>('room');
  const [selectedId, setSelectedId] = useState(NORA_ASSISTANT_ID);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [teamId, setTeamId] = useState<string>();
  const submitLock = useRef(false);
  const [submittedBrief, setSubmittedBrief] = useState('');
  const [submittedAt, setSubmittedAt] = useState<number>();
  useEffect(() => {
    saveRoomState(`academic-room:${kind}:selection`, { activityId, projectId });
  }, [kind, activityId, projectId]);
  const {
    data: assistants = [],
    isLoading,
    error,
  } = useSWR('assistants/catalog', () => ipcBridge.assistants.list.invoke());
  const activity = activities.find((candidate) => candidate.id === activityId) ?? activities[0];
  const storageKey = `academic-room:${kind}:${projectId ?? 'unassigned'}:${activity.id}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as {
        brief?: string;
        extraIds?: string[];
        teamId?: string;
        submittedBrief?: string;
        submittedAt?: number;
      };
      setTeamId(typeof saved.teamId === 'string' ? saved.teamId : undefined);
      setSubmittedBrief(typeof saved.submittedBrief === 'string' ? saved.submittedBrief : '');
      setSubmittedAt(typeof saved.submittedAt === 'number' ? saved.submittedAt : undefined);
      setBrief(typeof saved.brief === 'string' ? saved.brief : '');
      setExtraIds(
        Array.isArray(saved.extraIds) ? saved.extraIds.filter((id): id is string => typeof id === 'string') : []
      );
    } catch {
      setTeamId(undefined);
      setSubmittedBrief('');
      setSubmittedAt(undefined);
      setBrief('');
      setExtraIds([]);
    }
    setSelectedId(NORA_ASSISTANT_ID);
  }, [storageKey]);
  const updateDraft = (nextBrief: string, nextIds: string[]) => {
    setBrief(nextBrief);
    setExtraIds(nextIds);
    const nextTeamId = nextIds.join('|') === extraIds.join('|') ? teamId : undefined;
    setTeamId(nextTeamId);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ brief: nextBrief, extraIds: nextIds, teamId: nextTeamId, submittedBrief, submittedAt })
      );
    } catch {
      /* The room remains usable when browser storage is unavailable. */
    }
  };
  const monitor = useRoomMonitor(teamId);
  const liveTeam = monitor.team;
  const tasks = monitor.tasks;
  const workFor = (assistantId: string) => {
    const member = liveTeam?.assistants.find((candidate) => candidate.assistant_id === assistantId);
    const work = monitor.run?.slot_work?.find((candidate) => candidate.slot_id === member?.slot_id);
    const message = member ? monitor.lastMessages[member.slot_id] : undefined;
    const ownedTasks = member
      ? tasks.filter((item) => item.owner === member.slot_id || item.owner === member.conversation_id)
      : [];
    const task = ownedTasks.find((item) => item.status === 'in_progress') ?? ownedTasks[0];
    const taskState =
      task?.status === 'in_progress'
        ? 'running'
        : task?.status === 'completed' || task?.status === 'blocked'
          ? task.status
          : undefined;
    const state = work?.state && work.state !== 'idle' ? work.state : (taskState ?? member?.status);
    return {
      member,
      state,
      message,
      task,
      busy: state === 'running' || state === 'starting' || state === 'active' || state === 'queued',
    };
  };
  const sessionStatusKey = !teamId
    ? 'planning'
    : creating
      ? 'status.starting'
      : monitor.error
        ? 'monitorError'
        : monitor.loading
          ? 'connecting'
          : monitor.run?.active_run
            ? `runStatus.${monitor.run.active_run.status}`
            : 'connectedSession';
  const defaultIds = [...new Set(activity.steps.map((step) => step.assistantId))];
  const memberIds = [...new Set([...defaultIds, ...extraIds])];
  const members = memberIds
    .map((id) => assistants.find((assistant) => assistant.id === id))
    .filter((assistant) => assistant !== undefined);
  const seating = roomLayout(members.length);
  const selected = members.find((member) => member.id === selectedId) ?? members[0];
  const nameFor = (id: string) => {
    const assistant = assistants.find((candidate) => candidate.id === id);
    return assistant?.name_i18n?.[locale] || assistant?.name || id;
  };
  const roleFor = (id: string) => {
    const assistant = assistants.find((candidate) => candidate.id === id);
    return (assistant?.description_i18n?.[locale] || assistant?.description || '').split(/[:\uFF1A]/, 1)[0];
  };
  const unavailable = memberIds.some((id) => !assistants.some((assistant) => assistant.id === id));
  const activityTitle = t(`settings.skillsHub.activityMap.activities.${activity.id}`);
  const project = projects.find((candidate) => candidate.projectId === projectId);
  const availableOptions = useMemo(
    () =>
      assistants.map((assistant) => ({
        label: assistant.name_i18n?.[locale] || assistant.name,
        value: assistant.id,
      })),
    [assistants, locale]
  );
  const startSession = async (runBrief = false) => {
    if (submitLock.current || isLoading || error) return;
    if (teamId && !runBrief) {
      navigate(`/team/${teamId}`);
      return;
    }
    if (!brief.trim() || (!teamId && unavailable)) return;
    submitLock.current = true;
    setCreating(true);
    try {
      const team = teamId
        ? await ipcBridge.team.get.invoke({ id: teamId })
        : await createActivityTeam({
            name: `${activityTitle} \u00b7 ${brief.trim().split('\n')[0].slice(0, 80)}`,
            assistantIds: memberIds,
            assistants,
            locale,
            userId: user?.id ?? 'system_default_user',
            workspace: project?.workspace ?? '',
          });
      if (!team?.id) throw new Error(t('team.create.error'));
      setTeamId(team.id);
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ brief, extraIds, teamId: team.id, submittedBrief, submittedAt })
        );
      } catch {
        /* Session remains usable without local persistence. */
      }
      if (runBrief) {
        await ipcBridge.team.ensureSession.invoke({ team_id: team.id });
        const ack = await ipcBridge.team.sendMessage.invoke({
          team_id: team.id,
          input: buildActivityBrief(activity, t, brief),
        });
        await monitor.acceptRun(ack, team);
        const sentAt = Date.now();
        setSubmittedBrief(brief.trim());
        setSubmittedAt(sentAt);
        saveRoomState(storageKey, {
          brief,
          extraIds,
          teamId: team.id,
          submittedBrief: brief.trim(),
          submittedAt: sentAt,
        });
        Message.success(t('workspace.room.briefSent'));
      } else {
        const leader = team.assistants.find((member) => member.role === 'leader');
        if (leader) requestConversationSendBoxPrefill(leader.conversation_id, buildActivityBrief(activity, t, brief));
        navigate(`/team/${team.id}`);
      }
    } catch (cause) {
      Message.error(getConversationCreateErrorMessage(cause, t));
    } finally {
      submitLock.current = false;
      setCreating(false);
    }
  };

  return (
    <WorkspaceShell
      title={t(`common.navigation.${kind}`)}
      contentClassName='!overflow-hidden'
      header={
        <WorkspaceHeader
          title={t(`common.navigation.${kind}`)}
          icon={
            kind === 'research' ? (
              <Experiment />
            ) : kind === 'teaching' ? (
              <BookOne />
            ) : kind === 'writing' ? (
              <EditName />
            ) : (
              <ChartHistogram />
            )
          }
          context={
            <>
              <Select
                aria-label={t('settings.skillsHub.activityMap.tab')}
                value={activity.id}
                disabled={creating}
                onChange={setActivityId}
                options={activities.map((item) => ({
                  value: item.id,
                  label: t(`settings.skillsHub.activityMap.activities.${item.id}`),
                }))}
                className={styles.activitySelect}
              />
              <Dropdown
                trigger='click'
                position='bl'
                disabled={creating}
                droplist={
                  <Menu selectedKeys={projectId ? [projectId] : []} onClickMenuItem={(key) => setProjectId(key)}>
                    <Menu.ItemGroup title={t('workspace.projects.switchProject')}>
                      {projects.map((item) => (
                        <Menu.Item key={item.projectId}>
                          <span className={chipStyles.projectMenuItem}>
                            <FolderOpen theme='outline' size={14} />
                            <span className={chipStyles.projectMenuName}>{item.name}</span>
                            {item.projectId === projectId ? (
                              <CheckOne theme='outline' size={14} className={chipStyles.projectMenuCheck} />
                            ) : null}
                          </span>
                        </Menu.Item>
                      ))}
                    </Menu.ItemGroup>
                  </Menu>
                }
              >
                <Button type='text' className={chipStyles.projectControl} disabled={creating}>
                  <FolderOpen theme='outline' size={16} />
                  <span className={chipStyles.projectContext}>
                    <span className={chipStyles.projectEyebrow}>{t('common.navigation.projects')} /</span>
                    <span className={chipStyles.projectName}>
                      {projects.find((item) => item.projectId === projectId)?.name ?? t('workspace.entry.noProject')}
                    </span>
                  </span>
                  <Down theme='outline' size={12} />
                </Button>
              </Dropdown>
            </>
          }
          actions={
            <>
              {actions?.(projectId)}
              <div className={styles.viewSwitch}>
                <Button
                  type={view === 'room' ? 'secondary' : 'text'}
                  size='small'
                  aria-pressed={view === 'room'}
                  onClick={() => setView('room')}
                  icon={<Peoples size={14} />}
                >
                  {t('workspace.room.roomView')}
                </Button>
                <Button
                  type={view === 'map' ? 'secondary' : 'text'}
                  size='small'
                  aria-pressed={view === 'map'}
                  onClick={() => setView('map')}
                  icon={<Connection size={14} />}
                >
                  {t('settings.skillsHub.activityMap.tab')}
                </Button>
              </div>
              <Button size='small' disabled={creating} icon={<Plus size={14} />} onClick={() => setPickerOpen(true)}>
                {t('workspace.room.invite')}
              </Button>
              <Button
                type='primary'
                size='small'
                loading={creating}
                disabled={isLoading || Boolean(error) || (!teamId && (unavailable || !brief.trim()))}
                onClick={() => void startSession()}
                icon={<ArrowRight size={14} fill='currentColor' />}
              >
                {t('workspace.room.openSession')}
              </Button>
            </>
          }
        />
      }
    >
      <div className={styles.page}>
        <div className={styles.layout}>
          <main className={styles.workbench}>
            <div className={styles.canvasHeader}>
              <span>{t('workspace.room.sharedTable')}</span>
              <Tag size='small'>{t(`workspace.room.${sessionStatusKey}`)}</Tag>
            </div>
            {isLoading ? (
              <Spin className='w-full py-40px' />
            ) : error ? (
              <Empty description={t('settings.skillsHub.assistantSkills.loadError')} />
            ) : (
              <>
                <div
                  className={view === 'room' ? styles.room : styles.map}
                  data-workspace={kind}
                  style={
                    view === 'room'
                      ? ({
                          '--room-columns': seating.columns,
                          '--room-rows': seating.rows,
                          gridTemplateColumns:
                            seating.columns === 3 ? '120px minmax(0, 1fr) 120px' : 'repeat(5, minmax(0, 1fr))',
                          gridTemplateRows:
                            seating.rows === 3 ? 'minmax(0, 1.2fr) minmax(0, 1.6fr) minmax(0, 1.2fr)' : undefined,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <div className={styles.seats}>
                    {members.map((member, index) => (
                      <Button
                        key={member.id}
                        type='text'
                        aria-pressed={selected?.id === member.id}
                        className={`${styles.seat} ${selected?.id === member.id ? styles.selectedSeat : ''}`}
                        style={view === 'room' ? seating.seats[index] : undefined}
                        onClick={() => setSelectedId(member.id)}
                      >
                        <span className={styles.seatAvatar} data-active={workFor(member.id).busy}>
                          {workFor(member.id).busy && (
                            <span className={styles.seatProgress}>
                              <Loading size={12} className='animate-spin' />
                            </span>
                          )}
                          <AssistantAvatar assistant={member} shape='circle' size={48} />
                        </span>
                        <strong>{nameFor(member.id)}</strong>
                        <span>
                          {workFor(member.id).state
                            ? t(`workspace.room.status.${workFor(member.id).state}`)
                            : member.id === NORA_ASSISTANT_ID
                              ? t('workspace.home.noraRole')
                              : roleFor(member.id)}
                        </span>
                      </Button>
                    ))}
                  </div>
                  <section className={styles.table}>
                    <span className={styles.briefLabel}>
                      <Target size={16} />
                      {t('workspace.room.brief')}
                    </span>
                    <Input.TextArea
                      autoSize={{ minRows: 3, maxRows: 6 }}
                      value={brief}
                      onChange={(value) => updateDraft(value, extraIds)}
                      placeholder={t(`workspace.room.${kind}Placeholder`)}
                      aria-label={t('workspace.room.brief')}
                      onKeyDown={(event) => {
                        if (
                          event.key === 'Enter' &&
                          !event.shiftKey &&
                          !event.nativeEvent.isComposing &&
                          event.nativeEvent.keyCode !== 229
                        ) {
                          event.preventDefault();
                          void startSession(true);
                        }
                      }}
                    />
                    <div className={styles.tableFooter}>
                      <Peoples size={14} />
                      <span>{t('workspace.room.members', { count: members.length })}</span>
                      <span>{t('workspace.room.enterHint')}</span>
                      <Button
                        type='primary'
                        size='small'
                        className={styles.runBriefButton}
                        loading={creating}
                        disabled={!brief.trim() || isLoading || Boolean(error) || (!teamId && unavailable)}
                        onClick={() => void startSession(true)}
                        icon={<PlayOne theme='filled' fill='currentColor' size={15} />}
                      >
                        {t('workspace.room.runBrief')}
                      </Button>
                    </div>
                  </section>
                  {view === 'map' && (
                    <ol className={styles.stages}>
                      {activity.steps.map((step, index) => {
                        const status = teamId ? (workFor(step.assistantId).state ?? 'pending') : undefined;
                        return (
                          <li key={`${step.assistantId}:${index}`} data-status={status}>
                            <Button
                              type='text'
                              onClick={() => setSelectedId(step.assistantId)}
                              className={styles.stage}
                            >
                              <span className={styles.stageNumber}>{String(index + 1).padStart(2, '0')}</span>
                              <span>
                                <strong>{nameFor(step.assistantId)}</strong>
                                <span>
                                  {step.skills.map((skill) => skill.replaceAll('-', ' ')).join(' \u00b7 ') ||
                                    t('workspace.home.noraRole')}
                                </span>
                              </span>
                              {step.approvalBefore && (
                                <Tag size='small'>{t('settings.skillsHub.activityMap.approval')}</Tag>
                              )}
                              {step.review && <Tag size='small'>{t('settings.skillsHub.activityMap.review')}</Tag>}
                              {status && (
                                <Tag size='small' color={statusColor(status)}>
                                  {t(`workspace.room.status.${status}`)}
                                </Tag>
                              )}
                            </Button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
                <section className={styles.focus}>
                  <div>
                    <span className={styles.eyebrow}>{t('workspace.room.responsibility')}</span>
                    <h2>{selected ? nameFor(selected.id) : t('workspace.room.crew')}</h2>
                  </div>
                  <p>{selected ? selected.description_i18n?.[locale] || selected.description : ''}</p>
                </section>
                <section className={styles.outputs}>
                  <div>
                    <h2>{t('workspace.room.expectedOutputs')}</h2>
                    <p>{t('settings.skillsHub.activityMap.outputHint')}</p>
                  </div>
                  <div className={styles.outputItems}>
                    {activityOutputs(activity, t).map((output) => (
                      <span key={output}>{output}</span>
                    ))}
                  </div>
                </section>
              </>
            )}
          </main>
          <aside className={styles.crew}>
            <div className={styles.crewHeading}>
              <Peoples size={20} />
              <div>
                <h2>{t('workspace.room.crew')}</h2>
                <p>{t('workspace.room.members', { count: members.length })}</p>
              </div>
            </div>
            <div className={styles.crewList}>
              {members.map((member) => {
                const observed = workFor(member.id);
                const task = observed.task;
                return (
                  <Button
                    type='text'
                    key={member.id}
                    onClick={() => setSelectedId(member.id)}
                    className={`${styles.crewMember} ${selected?.id === member.id ? styles.selectedMember : ''}`}
                  >
                    <span className={styles.crewAvatar}>
                      <AssistantAvatar assistant={member} shape='circle' size={38} />
                    </span>
                    <span className={styles.memberCopy}>
                      <span className={styles.memberHeading}>
                        <strong>{nameFor(member.id)}</strong>
                        {observed.state && (
                          <span className={styles.runtimeStatus} data-status={observed.state}>
                            {observed.busy && <Loading size={11} className='animate-spin' />}
                            {t(`workspace.room.status.${observed.state}`)}
                          </span>
                        )}
                      </span>
                      <span>{roleFor(member.id)}</span>
                      {(task?.subject || observed.message) && (
                        <span className={styles.assignment}>{task?.subject || observed.message}</span>
                      )}
                    </span>
                  </Button>
                );
              })}
            </div>
            {teamId && (
              <RoomLivePanel
                monitor={monitor}
                activityTitle={activityTitle}
                submittedBrief={submittedBrief}
                submittedAt={submittedAt}
                onOpen={() => navigate(`/team/${teamId}`)}
              />
            )}
            {unavailable && !isLoading && (
              <p className={styles.note}>{t('settings.skillsHub.activityMap.assistantUnavailable')}</p>
            )}
            <div className={styles.sessionNote}>
              <PlayOne size={17} />
              <div>
                <strong>{t(`workspace.room.${sessionStatusKey}`)}</strong>
                <p>{t(liveTeam ? 'workspace.room.liveHint' : 'workspace.room.sessionHint')}</p>
              </div>
            </div>
          </aside>
        </div>
        <Modal
          title={t('workspace.room.invite')}
          visible={pickerOpen}
          onCancel={() => setPickerOpen(false)}
          onOk={() => setPickerOpen(false)}
        >
          <p>{t('workspace.room.inviteHint')}</p>
          <Select
            mode='multiple'
            showSearch
            className='w-full'
            value={extraIds}
            onChange={(ids: string[]) => updateDraft(brief, ids)}
            options={availableOptions.filter((option) => !defaultIds.includes(option.value))}
            placeholder={t('workspace.room.invite')}
          />
        </Modal>
      </div>
    </WorkspaceShell>
  );
};

export default AcademicRoom;
