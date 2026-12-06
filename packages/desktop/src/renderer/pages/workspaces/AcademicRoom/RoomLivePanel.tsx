import React from 'react';
import { Button, Tag } from '@arco-design/web-react';
import { ArrowRight, Loading } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import type { useRoomMonitor } from './useRoomMonitor';
import { formatRelativeTime } from '@renderer/utils/chat/relativeTime';
import styles from './AcademicRoom.module.css';

type Props = {
  monitor: ReturnType<typeof useRoomMonitor>;
  activityTitle: string;
  submittedBrief: string;
  submittedAt?: number;
  onOpen: () => void;
};

/** Displays observed tasks and messages separately from planned activity-map outputs. */
export default function RoomLivePanel({ monitor, activityTitle, submittedBrief, submittedAt, onOpen }: Props) {
  const { t, i18n } = useTranslation();
  const complete = monitor.tasks.filter((task) => task.status === 'completed').length;
  const active = (monitor.run?.slot_work ?? []).filter((work) => ['running', 'starting'].includes(work.state)).length;
  const recent = monitor.activity
    .filter((item) => item.kind === 'task' || item.message.msg_type === 'message')
    .slice(0, 5);
  const senderName = (id: string) =>
    monitor.team?.assistants.find((member) => member.slot_id === id || member.conversation_id === id)?.assistant_name ||
    t('workspace.room.crew');
  return (
    <section className={styles.monitor} aria-live='polite'>
      <div className={styles.monitorHeader}>
        <div>
          <h2>{t('workspace.room.monitorTitle')}</h2>
          <p>{t('workspace.room.monitorHint')}</p>
        </div>
        <Tag size='small'>{activityTitle}</Tag>
        <Button type='text' size='small' onClick={onOpen} icon={<ArrowRight size={14} />}>
          {t('workspace.room.viewDiscussion')}
        </Button>
      </div>
      <div className={styles.monitorStats}>
        <span>{t('workspace.room.activeMembers', { count: active })}</span>
        <span>{t('workspace.room.completedTasks', { completed: complete, total: monitor.tasks.length })}</span>
        {monitor.loading && <Loading size={14} className='animate-spin' />}
        {monitor.error && <Tag color='red'>{t('workspace.room.monitorError')}</Tag>}
      </div>
      {submittedBrief && (
        <div className={styles.submittedBrief}>
          <strong>{t('workspace.room.submittedBrief')}</strong>
          {submittedAt ? <span>{formatRelativeTime(submittedAt, i18n.language)}</span> : null}
          <p>{submittedBrief}</p>
        </div>
      )}
      <div className={styles.monitorColumns}>
        <div>
          <h3>{t('workspace.room.liveTasks')}</h3>
          {monitor.tasks.length ? (
            <ul className={styles.monitorList}>
              {monitor.tasks
                .filter((task) => task.status !== 'deleted')
                .slice(0, 6)
                .map((task) => (
                  <li key={task.id}>
                    <strong>{task.subject}</strong>
                    <span>
                      {task.owner ? senderName(task.owner) : t('workspace.room.unassignedTask')}
                      {' \u00b7 '}
                      {t(`team.activity.status.${task.status}`)}
                    </span>
                  </li>
                ))}
            </ul>
          ) : (
            <p className={styles.monitorEmpty}>{t('workspace.room.waitingForTasks')}</p>
          )}
        </div>
        <div>
          <h3>{t('workspace.room.latestActivity')}</h3>
          {recent.length ? (
            <ul className={styles.monitorList}>
              {recent.map((item) => (
                <li key={`${item.kind}:${item.id}`}>
                  <strong>
                    {item.kind === 'message' ? senderName(item.message.from_agent_id) : item.task.subject}
                  </strong>
                  <p>
                    {item.kind === 'message'
                      ? item.message.summary || item.message.content
                      : t(`team.activity.status.${item.task.status}`)}
                  </p>
                  <span>{formatRelativeTime(item.created_at, i18n.language)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.monitorEmpty}>{t('workspace.room.waitingForActivity')}</p>
          )}
        </div>
      </div>
    </section>
  );
}
