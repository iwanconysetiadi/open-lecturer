/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Down, EditOne, FolderClose, Peoples, Plus, Pushpin, Right } from '@icon-park/react';
import { Button, Input, Message, Modal, Spin, Tooltip } from '@arco-design/web-react';
import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useSWRConfig } from 'swr';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import type { TTeam } from '@/common/types/team/teamTypes';
import { useAssistantList } from '@renderer/hooks/assistant/useAssistantList';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import { iconColors } from '@renderer/styles/colors';
import { cleanupSiderTooltips } from '@renderer/utils/ui/siderTooltip';
import { blurActiveElement } from '@renderer/utils/ui/focus';
import { useTeamList } from '@renderer/pages/team/hooks/useTeamList';
import { useSiderTeamBadges } from '@renderer/pages/team/hooks/useSiderTeamBadges';
import TeamCreateModal from '@renderer/pages/team/components/TeamCreateModal';
import { ipcBridge } from '@/common';
import SiderItem from './SiderItem';
import type { SiderMenuItem } from './SiderItem';
import SiderRowSkeleton from './SiderRowSkeleton';
import { useSiderTeamRunning } from './useSiderTeamRunning';

const TEAM_PINNED_KEY = 'team-pinned-ids';

type SiderTooltipProps = React.ComponentProps<typeof Tooltip>;

interface TeamSiderSectionProps {
  collapsed: boolean;
  pathname: string;
  siderTooltipProps: Partial<SiderTooltipProps>;
  onSessionClick?: () => void;
}

type TeamAvatarsProps = {
  team: TTeam;
  assistants: Assistant[];
  /** Diameter of each circle in pixels. */
  size: number;
};

/** Two overlapping member avatars, leader in front: what tells a team apart from a single chat. */
const TeamAvatars: React.FC<TeamAvatarsProps> = ({ team, assistants, size }) => {
  const leader =
    team.assistants.find((member) => member.assistant_id === team.leader_assistant_id) ??
    team.assistants.find((member) => member.role === 'leader') ??
    team.assistants[0];
  const mate = team.assistants.find((member) => member !== leader);

  return (
    <span data-testid={`team-avatars-${team.id}`} className='flex shrink-0 items-center line-height-0'>
      {[leader, mate].map((member, position) => {
        const avatar = resolveAssistantAvatar(
          assistants.find((assistant) => assistant.id === member?.assistant_id)?.avatar ?? member?.icon
        );
        return (
          <span
            key={member?.slot_id ?? position}
            className='box-border flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-solid border-[var(--bg-base)] bg-primary-1 font-600 text-primary-6'
            style={{
              width: size,
              height: size,
              fontSize: Math.round(size * 0.55),
              marginInlineStart: position === 0 ? 0 : -Math.round(size * 0.4),
              zIndex: position === 0 ? 1 : 0,
            }}
          >
            {avatar.kind === 'image' ? (
              <img src={avatar.value} alt={member?.assistant_name ?? ''} className='size-full object-cover' />
            ) : avatar.kind === 'emoji' ? (
              avatar.value
            ) : member ? (
              member.assistant_name.slice(0, 1).toUpperCase()
            ) : (
              <Peoples theme='outline' size={Math.round(size * 0.6)} />
            )}
          </span>
        );
      })}
    </span>
  );
};

const TeamSiderSection: React.FC<TeamSiderSectionProps> = ({
  collapsed,
  pathname,
  siderTooltipProps,
  onSessionClick,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { teams, isLoading, mutate: refreshTeams } = useTeamList();
  const teamBadgeCounts = useSiderTeamBadges(teams);
  const isTeamRunning = useSiderTeamRunning(teams);
  const { mutate: globalMutate } = useSWRConfig();
  const { assistants } = useAssistantList();

  const [createTeamVisible, setCreateTeamVisible] = useState(false);
  const [expanded, setExpanded] = useState<boolean>(() => localStorage.getItem('team-section-expanded') === 'true');
  useEffect(() => {
    localStorage.setItem('team-section-expanded', String(expanded));
  }, [expanded]);

  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(TEAM_PINNED_KEY) ?? '[]') as string[];
    } catch {
      return [];
    }
  });

  const togglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(TEAM_PINNED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const [renameVisible, setRenameVisible] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');
  const [renameLoading, setRenameLoading] = useState(false);

  const handleRenameConfirm = useCallback(async () => {
    if (!renameId || !renameName.trim()) return;
    setRenameLoading(true);
    try {
      await ipcBridge.team.renameTeam.invoke({ id: renameId, name: renameName.trim() });
      await refreshTeams();
      await globalMutate(`team/${renameId}`);
      Message.success(t('team.sider.renameSuccess'));
      setRenameVisible(false);
      setRenameId(null);
      setRenameName('');
    } catch (err) {
      console.error('Failed to rename team:', err);
      Message.error(t('team.sider.rename'));
    } finally {
      setRenameLoading(false);
    }
  }, [globalMutate, refreshTeams, renameId, renameName, t]);

  const sortedTeams = useMemo(() => {
    const pinned = teams.filter((team) => pinnedIds.includes(team.id));
    const unpinned = teams.filter((team) => !pinnedIds.includes(team.id));
    return [...pinned, ...unpinned];
  }, [teams, pinnedIds]);

  const handleTeamClick = useCallback(
    (team_id: string) => {
      cleanupSiderTooltips();
      blurActiveElement();
      Promise.resolve(navigate(`/team/${team_id}`)).catch(console.error);
      if (onSessionClick) onSessionClick();
    },
    [navigate, onSessionClick]
  );

  // Archive-first: teams are archived (not hard-deleted) from the sider. The
  // backend team list excludes archived rows, so the refresh drops it here;
  // the archive page in Settings picks it up for restore or permanent delete.
  const handleArchiveTeam = useCallback(
    async (team_id: string) => {
      try {
        await ipcBridge.sidebar.archive.invoke({ item_type: 'team', item_id: team_id });
        await refreshTeams();
        Message.success(t('team.sider.archiveSuccess'));
        if (window.location.hash.includes(`/team/${team_id}`)) {
          window.location.hash = '#/';
        }
      } catch (err) {
        console.error('Failed to archive team:', err);
        Message.error(t('team.sider.archiveFailed'));
      }
    },
    [refreshTeams, t]
  );

  return (
    <>
      {collapsed ? (
        <div className='flex shrink-0 flex-col items-center gap-4px'>
          <Tooltip {...siderTooltipProps} content={t('team.sider.title')} position='right'>
            <Button
              type='text'
              aria-label={t('team.sider.title')}
              aria-expanded={expanded}
              data-current={!expanded && sortedTeams.some((team) => pathname === `/team/${team.id}`)}
              className='sider-team-item !flex !h-30px !w-44px !min-w-44px items-center !justify-center !gap-2px !rounded-8px !p-0 !text-t-secondary'
              onClick={() => setExpanded((v) => !v)}
            >
              <Peoples theme='outline' size={18} />
              {expanded ? (
                <Down theme='outline' size={11} />
              ) : (
                <Right theme='outline' size={11} className='rtl:rotate-180' />
              )}
            </Button>
          </Tooltip>
          {expanded &&
            sortedTeams.map((team) => (
              <Tooltip key={team.id} {...siderTooltipProps} content={team.name} position='right'>
                <Button
                  type='text'
                  aria-label={team.name}
                  data-current={pathname === `/team/${team.id}`}
                  className='sider-team-item !flex !h-32px !w-44px !min-w-44px items-center !justify-center !rounded-8px !p-0'
                  onClick={() => handleTeamClick(team.id)}
                >
                  {isTeamRunning(team.id) ? (
                    <Spin size={16} />
                  ) : (
                    <TeamAvatars team={team} assistants={assistants} size={22} />
                  )}
                </Button>
              </Tooltip>
            ))}
        </div>
      ) : (
        <div className='shrink-0 flex flex-col gap-2px'>
          <div
            className='group/label sider-section-label flex items-center px-12px h-26px select-none sticky top-0 z-10 mt-8px cursor-pointer'
            data-testid='team-section-toggle'
            onClick={() => setExpanded((v) => !v)}
          >
            <span className='sider-section-title truncate'>{t('team.sider.title')}</span>
            <span className='ms-4px flex shrink-0 items-center justify-center text-t-secondary'>
              <Right
                theme='outline'
                size={14}
                className={classNames('transition-transform duration-150', { 'rotate-90': expanded })}
              />
            </span>
            {/* [E2E SYNC] data-testid="team-create-btn" 是 E2E 测试的入口 selector，不得删除或重命名。
                如需修改，必须同步更新 tests/e2e/cases/teams/team-create.e2e.ts。 */}
            <Tooltip content={t('team.sider.createTeam')} position='top'>
              <div
                data-testid='team-create-btn'
                className='ms-auto -me-4px size-20px rd-4px flex items-center justify-center hover:bg-fill-4 transition-all shrink-0 cursor-pointer text-t-secondary hover:text-t-primary'
                onClick={(e) => {
                  e.stopPropagation();
                  setCreateTeamVisible(true);
                }}
              >
                <Plus
                  theme='outline'
                  size='14'
                  fill='currentColor'
                  className='block leading-none'
                  style={{ lineHeight: 0 }}
                />
              </div>
            </Tooltip>
          </div>
          {isLoading && expanded ? (
            <div className='flex flex-col gap-2px pb-2px'>
              <SiderRowSkeleton avatarSize={22} rowHeight={34} />
              <SiderRowSkeleton avatarSize={22} rowHeight={34} />
            </div>
          ) : !isLoading && sortedTeams.length === 0 ? (
            <div className='px-12px pb-6px pt-1px text-11px leading-16px text-t-tertiary'>{t('team.sider.empty')}</div>
          ) : null}
          {expanded &&
            sortedTeams.length > 0 &&
            sortedTeams.map((team) => {
              const isPinned = pinnedIds.includes(team.id);
              const menuItems: SiderMenuItem[] = [
                {
                  key: 'pin',
                  icon: <Pushpin theme='outline' size='14' />,
                  label: isPinned ? t('team.sider.unpin') : t('team.sider.pin'),
                },
                {
                  key: 'rename',
                  icon: <EditOne theme='outline' size='14' />,
                  label: t('team.sider.rename'),
                },
                {
                  key: 'archive',
                  icon: <FolderClose theme='outline' size='14' />,
                  label: t('team.sider.archive'),
                },
              ];
              const teamBadge = teamBadgeCounts.get(team.id) ?? 0;
              const isRunning = isTeamRunning(team.id);
              return (
                <div key={team.id} className='relative group'>
                  <SiderItem
                    icon={
                      isRunning ? (
                        <span data-testid={`team-spinner-${team.id}`} className='flex items-center justify-center'>
                          <Spin size={16} />
                        </span>
                      ) : (
                        <TeamAvatars team={team} assistants={assistants} size={28} />
                      )
                    }
                    avatarIcon
                    name={team.name}
                    selected={pathname.startsWith(`/team/${team.id}`)}
                    pinned={isPinned && !isRunning}
                    menuItems={menuItems}
                    onMenuAction={(key) => {
                      if (key === 'pin') {
                        togglePin(team.id);
                      } else if (key === 'rename') {
                        setRenameId(team.id);
                        setRenameName(team.name);
                        setRenameVisible(true);
                      } else if (key === 'archive') {
                        void handleArchiveTeam(team.id);
                      }
                    }}
                    onClick={() => handleTeamClick(team.id)}
                  />
                  {teamBadge > 0 && (
                    <span
                      className='absolute end-11px top-1/2 -translate-y-1/2 w-18px h-18px rounded-full text-10px font-bold flex items-center justify-center pointer-events-none z-10 group-hover:hidden bg-danger-6 text-white'
                      style={{ lineHeight: 1 }}
                    >
                      {teamBadge > 99 ? '99+' : teamBadge}
                    </span>
                  )}
                </div>
              );
            })}
        </div>
      )}
      <TeamCreateModal
        visible={createTeamVisible}
        onClose={() => setCreateTeamVisible(false)}
        onCreated={(team) => {
          void refreshTeams();
          Promise.resolve(navigate(`/team/${team.id}`)).catch(console.error);
        }}
      />
      <Modal
        title={t('team.sider.renameTitle')}
        visible={renameVisible}
        onOk={() => void handleRenameConfirm()}
        onCancel={() => {
          setRenameVisible(false);
          setRenameId(null);
          setRenameName('');
        }}
        okText={t('team.sider.renameOk')}
        cancelText={t('team.sider.renameCancel')}
        confirmLoading={renameLoading}
        okButtonProps={{ disabled: !renameName.trim() }}
        style={{ borderRadius: '12px' }}
        alignCenter
        getPopupContainer={() => document.body}
      >
        <Input
          autoFocus
          value={renameName}
          onChange={setRenameName}
          onPressEnter={() => void handleRenameConfirm()}
          placeholder={t('team.sider.renamePlaceholder')}
          allowClear
        />
      </Modal>
    </>
  );
};

export default TeamSiderSection;
