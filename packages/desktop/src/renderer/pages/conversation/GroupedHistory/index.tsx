/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TChatConversation } from '@/common/config/storage';
import OlModal from '@/renderer/components/base/OlModal';
import { useCronJobsMap } from '@/renderer/pages/cron';
import { restrictToVerticalAxis } from '@/renderer/utils/ui/dndModifiers';
import { belongsToProject, flattenTimelineSections } from './utils/groupingHelpers';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Button, Dropdown, Empty, Input, Menu, Modal, Tooltip } from '@arco-design/web-react';
import { ArrowLeft, FolderClose, ListCheckbox, MoreOne, Plus, Right } from '@icon-park/react';
import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';

import WorkspaceCollapse from '../components/WorkspaceCollapse';
import MoreChip from './MoreChip';
import { getSiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import { limitSectionItems } from './utils/limitSectionItems';
import ConversationRow from './ConversationRow';
import SortableConversationRow from './SortableConversationRow';
import siderStyles from '@/renderer/components/layout/Sider/Sider.module.css';
import { useBatchSelection } from './hooks/useBatchSelection';
import { useConversationActions } from './hooks/useConversationActions';
import { useConversations } from './hooks/useConversations';
import { useDragAndDrop } from './hooks/useDragAndDrop';
import type { ConversationRowProps, WorkspaceGroupedHistoryProps } from './types';

/** How many chats the sidebar lists before the "more" chip. */
const CHAT_LIMIT = 5;
/** How many projects the wide sidebar lists before the chip. */
const PROJECT_LIMIT = 3;

const WorkspaceGroupedHistory: React.FC<WorkspaceGroupedHistoryProps> = ({
  onSessionClick,
  collapsed = false,
  tooltipEnabled = false,
  batchMode = false,
  onBatchModeChange,
  afterPinnedContent,
  flat = false,
}) => {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [railProjectPath, setRailProjectPath] = useState<string | null>(null);
  const { getJobStatus, markAsRead, setActiveConversation } = useCronJobsMap();

  const {
    conversations,
    isConversationGenerating,
    isConversationWaitingConfirmation,
    hasCompletionUnread,
    isManualUnread,
    markManualUnread,
    clearManualUnread,
    expandedWorkspaces,
    pinnedConversations,
    timelineSections: groupedTimelineSections,
    handleToggleWorkspace,
    collapsedSections,
    toggleSection,
  } = useConversations();

  const SectionLabel = useCallback(
    ({ sectionKey, label, trailing }: { sectionKey: string; label: string; trailing?: React.ReactNode }) => {
      const isCollapsed = collapsedSections.has(sectionKey);
      return (
        <div
          className='group/label sider-section-label flex items-center px-12px h-26px select-none sticky top-0 z-10 mt-8px cursor-pointer'
          onClick={() => toggleSection(sectionKey)}
        >
          <span className='sider-section-title truncate'>{label}</span>
          <span className='ms-4px flex shrink-0 items-center justify-center text-t-secondary'>
            <Right
              theme='outline'
              size={14}
              className={classNames('transition-transform duration-150', { 'rotate-90': !isCollapsed })}
            />
          </span>
          {trailing && (
            <div className='ms-auto' onClick={(e) => e.stopPropagation()}>
              {trailing}
            </div>
          )}
        </div>
      );
    },
    [collapsedSections, toggleSection]
  );

  /** Header button that starts or ends picking several chats at once. */
  const renderBatchButton = () => {
    const label = batchMode ? t('conversation.history.batchModeExit') : t('conversation.history.batchManage');
    return (
      <Tooltip {...getSiderTooltipProps(true)} content={label} position='right'>
        <Button
          type='text'
          size='mini'
          aria-label={label}
          aria-pressed={batchMode}
          className={classNames(
            '!size-22px !min-w-0 !p-0 !rounded-6px',
            batchMode ? '!bg-primary-1 !text-primary-6' : '!text-t-secondary hover:!text-primary-6'
          )}
          icon={<ListCheckbox theme='outline' size='14' />}
          onClick={() => {
            // Picking needs rows on screen.
            if (!batchMode && collapsedSections.has('conversations')) toggleSection('conversations');
            onBatchModeChange?.(!batchMode);
          }}
        />
      </Tooltip>
    );
  };

  // Sync active conversation ref when route changes (for URL navigation)
  // This doesn't trigger state update, avoiding double render
  useEffect(() => {
    if (id) {
      setActiveConversation(id);
    }
  }, [id, setActiveConversation]);

  // Picking several at once covers loose chats only; project chats stay as they are.
  const selectableConversations = useMemo(
    () => conversations.filter((conversation) => !belongsToProject(conversation)),
    [conversations]
  );

  const {
    selectedConversationIds,
    setSelectedConversationIds,
    selectedCount,
    allSelected,
    toggleSelectedConversation,
    handleToggleSelectAll,
  } = useBatchSelection(batchMode, selectableConversations);

  const {
    renameModalVisible,
    renameModalName,
    setRenameModalName,
    renameLoading,
    dropdownVisibleId,
    handleConversationClick,
    handleArchive,
    handleBatchArchive,
    handleEditStart,
    handleRenameConfirm,
    handleRenameCancel,
    handleTogglePin,
    handleMenuVisibleChange,
    handleOpenMenu,
    handleToggleManualUnread,
    handleCreateCronTask,
    handleArchiveProject,
    archiveProjectTarget,
    archiveProjectLoading,
    handleArchiveProjectCancel,
    handleArchiveProjectConfirm,
  } = useConversationActions({
    batchMode,
    onSessionClick,
    onBatchModeChange,
    selectedConversationIds,
    setSelectedConversationIds,
    toggleSelectedConversation,
    markAsRead,
    markManualUnread,
    clearManualUnread,
    isManualUnread,
  });

  const { sensors, handleDragEnd, isDragEnabled } = useDragAndDrop({
    pinnedConversations,
    batchMode,
    collapsed,
  });

  // Fork-lineage badge support: resolve a parent conversation's display name
  // from the already-loaded sidebar list (no extra fetch; unresolved = the
  // parent was deleted or not loaded → the badge falls back to a generic tip).
  const conversationNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const conversation of conversations) {
      map.set(conversation.id, conversation.name);
    }
    return map;
  }, [conversations]);
  const resolveConversationName = useCallback(
    (conversationId: string) => conversationNameById.get(conversationId),
    [conversationNameById]
  );

  const getConversationRowProps = useCallback(
    (conversation: TChatConversation): ConversationRowProps => ({
      conversation,
      isGenerating: isConversationGenerating(conversation.id),
      isWaitingConfirmation: isConversationWaitingConfirmation(conversation.id),
      hasUnread: hasCompletionUnread(conversation.id) || isManualUnread(conversation.id),
      isManualUnread: isManualUnread(conversation.id),
      collapsed,
      tooltipEnabled,
      batchMode: batchMode && !belongsToProject(conversation),
      checked: selectedConversationIds.has(conversation.id),
      selected: id === conversation.id,
      menuVisible: dropdownVisibleId !== null && dropdownVisibleId === conversation.id,
      onToggleChecked: toggleSelectedConversation,
      onConversationClick: handleConversationClick,
      onOpenMenu: handleOpenMenu,
      onMenuVisibleChange: handleMenuVisibleChange,
      onEditStart: handleEditStart,
      onCreateCronTask: handleCreateCronTask,
      onArchive: handleArchive,
      onTogglePin: handleTogglePin,
      onToggleManualUnread: handleToggleManualUnread,
      getJobStatus,
      resolveConversationName,
    }),
    [
      collapsed,
      tooltipEnabled,
      batchMode,
      isConversationGenerating,
      isConversationWaitingConfirmation,
      hasCompletionUnread,
      isManualUnread,
      selectedConversationIds,
      id,
      dropdownVisibleId,
      toggleSelectedConversation,
      handleConversationClick,
      handleOpenMenu,
      handleMenuVisibleChange,
      handleEditStart,
      handleCreateCronTask,
      handleArchive,
      handleTogglePin,
      handleToggleManualUnread,
      getJobStatus,
      resolveConversationName,
    ]
  );

  const renderConversation = (conversation: TChatConversation, dimIcon = false) => {
    const rowProps = getConversationRowProps(conversation);
    return <ConversationRow key={conversation.id} {...rowProps} dimIcon={dimIcon} />;
  };

  // Collect all sortable IDs for the pinned section
  const pinnedIds = useMemo(() => pinnedConversations.map((c) => c.id), [pinnedConversations]);

  // Codex-style split: project folders (workspaces) on top, free conversations below.
  // Projects section: collect all workspace groups across timeline sections, ordered by recency.
  const timelineSections = useMemo(
    () => (flat ? flattenTimelineSections(groupedTimelineSections) : groupedTimelineSections),
    [flat, groupedTimelineSections]
  );

  const projectGroups = useMemo(() => {
    const seen = new Set<string>();
    const groups: Array<{ workspace: string; displayName: string; conversations: TChatConversation[] }> = [];
    for (const section of timelineSections) {
      for (const item of section.items) {
        if (item.type === 'workspace' && item.workspaceGroup && !seen.has(item.workspaceGroup.workspace)) {
          seen.add(item.workspaceGroup.workspace);
          groups.push({
            workspace: item.workspaceGroup.workspace,
            displayName: item.workspaceGroup.display_name,
            conversations: item.workspaceGroup.conversations,
          });
        }
      }
    }
    return groups;
  }, [timelineSections]);

  const railProject = projectGroups.find((group) => group.workspace === railProjectPath);

  // Conversations section: keep timeline grouping (today/yesterday/...) but only show non-workspace conversations.
  const conversationOnlySections = useMemo(
    () =>
      timelineSections
        .map((section) => ({
          ...section,
          items: section.items.filter((item) => item.type === 'conversation' && item.conversation),
        }))
        .filter((section) => section.items.length > 0),
    [timelineSections]
  );

  // The sidebar stays short: the newest chats and projects, the rest behind a chip.
  // Batch selection needs every row, so it lifts the limit.
  const [showAllChats, setShowAllChats] = useState(false);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const limitedChats = limitSectionItems(conversationOnlySections, CHAT_LIMIT);
  const chatSections = showAllChats || batchMode ? conversationOnlySections : limitedChats.sections;
  const listedProjects = showAllProjects ? projectGroups : projectGroups.slice(0, PROJECT_LIMIT);

  if (timelineSections.length === 0 && pinnedConversations.length === 0) {
    return (
      <>
        {afterPinnedContent}
        {!collapsed && (
          <div className='py-48px flex-center'>
            <Empty description={t('conversation.history.noHistory')} />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <Modal
        title={t('conversation.history.renameTitle')}
        visible={renameModalVisible}
        onOk={handleRenameConfirm}
        onCancel={handleRenameCancel}
        okText={t('conversation.history.saveName')}
        cancelText={t('conversation.history.cancelEdit')}
        confirmLoading={renameLoading}
        okButtonProps={{ disabled: !renameModalName.trim() }}
        style={{ borderRadius: '12px' }}
        alignCenter
        getPopupContainer={() => document.body}
      >
        <Input
          autoFocus
          value={renameModalName}
          onChange={setRenameModalName}
          onPressEnter={handleRenameConfirm}
          placeholder={t('conversation.history.renamePlaceholder')}
          allowClear
        />
      </Modal>

      {/* 归档项目确认弹窗 — 使用项目自家 OlModal + 圆角线框按钮（归档为非危险态，用主色） */}
      <OlModal
        visible={archiveProjectTarget !== null}
        style={{ width: '400px' }}
        header={{
          title: t('conversation.history.archiveProjectTitle'),
          showClose: true,
          style: { borderBottom: 'none' },
        }}
        onCancel={handleArchiveProjectCancel}
        footer={
          <div className='flex justify-end gap-12px pt-16px'>
            <button
              type='button'
              className='px-24px py-8px rounded-20px text-14px font-medium transition-all'
              style={{
                border: '1px solid var(--color-border-2)',
                backgroundColor: 'var(--color-fill-2)',
                color: 'var(--color-text-1)',
                cursor: archiveProjectLoading ? 'not-allowed' : 'pointer',
                opacity: archiveProjectLoading ? 0.55 : 1,
              }}
              onMouseEnter={(event) => {
                if (!archiveProjectLoading) event.currentTarget.style.backgroundColor = 'var(--color-fill-3)';
              }}
              onMouseLeave={(event) => {
                if (!archiveProjectLoading) event.currentTarget.style.backgroundColor = 'var(--color-fill-2)';
              }}
              onClick={handleArchiveProjectCancel}
              disabled={archiveProjectLoading}
            >
              {t('common.cancel')}
            </button>
            <button
              type='button'
              className='px-24px py-8px rounded-20px text-14px font-medium transition-all'
              style={{
                border: '1px solid rgb(var(--primary-6))',
                backgroundColor: 'transparent',
                color: 'rgb(var(--primary-6))',
                cursor: archiveProjectLoading ? 'not-allowed' : 'pointer',
                opacity: archiveProjectLoading ? 0.55 : 1,
              }}
              onMouseEnter={(event) => {
                if (!archiveProjectLoading) {
                  event.currentTarget.style.backgroundColor = 'rgba(var(--primary-6), 0.08)';
                }
              }}
              onMouseLeave={(event) => {
                if (!archiveProjectLoading) event.currentTarget.style.backgroundColor = 'transparent';
              }}
              onClick={() => void handleArchiveProjectConfirm()}
              disabled={archiveProjectLoading}
            >
              {archiveProjectLoading ? t('conversation.history.archiving') : t('conversation.history.archiveProject')}
            </button>
          </div>
        }
      >
        <div className='text-14px leading-22px text-t-secondary'>
          {t('conversation.history.archiveProjectConfirm', {
            name: archiveProjectTarget?.name ?? '',
            count: archiveProjectTarget?.conversations.length ?? 0,
          })}
        </div>
      </OlModal>

      <div>
        {/* L1: Pinned section */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          {pinnedConversations.length > 0 && (
            <div className='min-w-0'>
              {!collapsed && <SectionLabel sectionKey='pinned' label={t('conversation.history.pinnedSection')} />}
              {(collapsed || !collapsedSections.has('pinned')) && (
                <SortableContext items={pinnedIds} strategy={verticalListSortingStrategy}>
                  <div className='min-w-0'>
                    {pinnedConversations.map((conversation) => {
                      const props = getConversationRowProps(conversation);
                      return isDragEnabled ? (
                        <SortableConversationRow key={conversation.id} {...props} />
                      ) : (
                        <ConversationRow key={conversation.id} {...props} />
                      );
                    })}
                  </div>
                </SortableContext>
              )}
            </div>
          )}
        </DndContext>

        {/* Slot 由父级（Sider）填入：例如 Team / CronJob sections，位于「置顶」之后、「项目」之前 */}
        {afterPinnedContent}

        {/* L1: Projects section — workspace folders, peer to conversations */}
        {projectGroups.length > 0 && collapsed && (
          <Tooltip {...getSiderTooltipProps(tooltipEnabled)} content={t('common.navigation.projects')} position='right'>
            <span className='flex shrink-0 justify-center'>
              <Dropdown
                trigger='click'
                triggerProps={{ position: 'rt' }}
                onVisibleChange={(visible) => {
                  if (!visible) setRailProjectPath(null);
                }}
                droplist={
                  <Menu
                    className='sidebar-rail-menu'
                    selectedKeys={id ? [`chat:${id}`] : []}
                    onClickMenuItem={(key) => {
                      if (key === 'back') {
                        setRailProjectPath(null);
                        return false;
                      }
                      if (railProject) {
                        const conversation = railProject.conversations.find((item) => `chat:${item.id}` === key);
                        if (conversation) handleConversationClick(conversation);
                        return;
                      }
                      const group = projectGroups.find((item) => `project:${item.workspace}` === key);
                      if (group) setRailProjectPath(group.workspace);
                      return false;
                    }}
                  >
                    <Menu.ItemGroup title={railProject?.displayName ?? t('common.navigation.projects')}>
                      {railProject ? (
                        <>
                          <Menu.Item key='back'>
                            <span className='flex items-center gap-8px text-t-secondary'>
                              <ArrowLeft theme='outline' size={14} className='rtl:rotate-180' />
                              {t('common.navigation.projects')}
                            </span>
                          </Menu.Item>
                          {railProject.conversations.map((conversation) => (
                            <Menu.Item key={`chat:${conversation.id}`}>
                              <span className='block truncate' title={conversation.name}>
                                {conversation.name}
                              </span>
                            </Menu.Item>
                          ))}
                        </>
                      ) : (
                        projectGroups.map((group) => (
                          <Menu.Item key={`project:${group.workspace}`}>
                            <span className='flex min-w-0 items-center gap-10px'>
                              <span className='flex size-24px shrink-0 items-center justify-center rounded-7px bg-primary-1 text-primary-6 line-height-0'>
                                <FolderClose theme='outline' size={14} />
                              </span>
                              <span className='flex-1 truncate' title={group.displayName}>
                                {group.displayName}
                              </span>
                              <span className='shrink-0 rounded-full bg-2 px-6px text-11px leading-16px text-t-secondary'>
                                {group.conversations.length}
                              </span>
                              <Right size={12} className='shrink-0 text-t-secondary rtl:rotate-180' />
                            </span>
                          </Menu.Item>
                        ))
                      )}
                    </Menu.ItemGroup>
                  </Menu>
                }
              >
                <Button
                  type='text'
                  aria-label={t('common.navigation.projects')}
                  data-current={projectGroups.some((group) =>
                    group.conversations.some((conversation) => conversation.id === id)
                  )}
                  className='sider-team-item mx-auto flex !h-36px !w-40px !min-w-40px !justify-center !rounded-8px !p-0 !text-t-secondary'
                  icon={<FolderClose theme='outline' size={18} />}
                />
              </Dropdown>
            </span>
          </Tooltip>
        )}
        {projectGroups.length > 0 && !collapsed && (
          <div className='min-w-0'>
            <SectionLabel sectionKey='projects' label={t('common.navigation.projects')} />
            {!collapsedSections.has('projects') &&
              listedProjects.map((group) => {
                const projectMenu = (
                  <Menu
                    onClickMenuItem={(key) => {
                      if (key === 'archive') {
                        handleArchiveProject(group.displayName, group.conversations);
                      }
                    }}
                  >
                    <Menu.Item key='archive'>
                      <span className='flex items-center gap-8px'>
                        <FolderClose theme='outline' size='14' />
                        {t('conversation.history.archiveProject')}
                      </span>
                    </Menu.Item>
                  </Menu>
                );
                return (
                  <div key={group.workspace} className='min-w-0'>
                    <WorkspaceCollapse
                      expanded={expandedWorkspaces.includes(group.workspace)}
                      onToggle={() => handleToggleWorkspace(group.workspace)}
                      siderCollapsed={collapsed}
                      stickyHeader
                      stickyTop={26}
                      header={<span className='sider-project-name truncate flex-1 min-w-0'>{group.displayName}</span>}
                      trailing={
                        <span className='flex items-center gap-6px'>
                          <Tooltip content={t('conversation.history.newConversationInProject')} position='top'>
                            <Button
                              type='text'
                              size='mini'
                              aria-label={t('conversation.history.newConversationInProject')}
                              className='!size-20px !min-w-20px !p-0 !bg-transparent !text-t-secondary hover:!text-primary'
                              icon={<Plus theme='outline' size={14} />}
                              onClick={(e) => {
                                e.stopPropagation();
                                void navigate('/guid', { state: { workspace: group.workspace } });
                              }}
                            />
                          </Tooltip>
                          <Dropdown
                            droplist={projectMenu}
                            trigger='click'
                            position='br'
                            getPopupContainer={() => document.body}
                            unmountOnExit={false}
                          >
                            <Button
                              type='text'
                              size='mini'
                              aria-label={t('common.more')}
                              className='!size-20px !min-w-20px !p-0 !bg-transparent !text-t-secondary hover:!text-primary'
                              icon={<MoreOne theme='outline' size={14} />}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </Dropdown>
                        </span>
                      }
                    >
                      <div className={classNames('relative flex flex-col min-w-0', { 'mt-1px': !collapsed })}>
                        {!collapsed && (
                          <span
                            aria-hidden='true'
                            className='pointer-events-none absolute start-20px top-1px bottom-1px w-1px bg-[var(--color-border-2)]'
                          />
                        )}
                        {group.conversations.map((conversation) => renderConversation(conversation, true))}
                      </div>
                    </WorkspaceCollapse>
                  </div>
                );
              })}
          </div>
        )}

        {projectGroups.length > 0 && !collapsed && !collapsedSections.has('projects') && (
          <MoreChip
            hidden={projectGroups.length - PROJECT_LIMIT}
            expanded={showAllProjects}
            onToggle={() => setShowAllProjects((value) => !value)}
          />
        )}

        {/* L1: Conversations section — peer to projects, internally split by timeline */}
        {conversationOnlySections.length > 0 && (
          <div className='min-w-0'>
            {collapsed && <div className={siderStyles.railDivider} aria-hidden='true' />}
            {!collapsed && !flat && (
              <SectionLabel
                sectionKey='conversations'
                label={t('conversation.history.conversationsSection')}
                trailing={renderBatchButton()}
              />
            )}
            {batchMode && !collapsed && (
              <div className='sticky top-26px z-10 px-8px pb-8px pt-2px bg-[var(--chrome-surface,var(--bg-2))]'>
                <div className='flex flex-col gap-8px rounded-12px border border-solid border-[var(--workspace-line)] bg-base p-10px shadow-[var(--workspace-shadow)]'>
                  <div className='flex items-center justify-between gap-8px'>
                    <span className='min-w-0 truncate text-12px font-600 text-t-primary'>
                      {t('conversation.history.selectedCount', { count: selectedCount })}
                    </span>
                    <Button
                      type='text'
                      size='mini'
                      className='!h-auto shrink-0 !px-4px !text-12px !text-primary-6'
                      onClick={handleToggleSelectAll}
                    >
                      {allSelected ? t('common.cancel') : t('conversation.history.selectAll')}
                    </Button>
                  </div>
                  {/* Full width: beside a second button the label was cut off. */}
                  <Button
                    long
                    shape='round'
                    size='small'
                    type='primary'
                    className='!text-12px'
                    disabled={selectedCount === 0}
                    onClick={handleBatchArchive}
                  >
                    {t('conversation.history.batchArchive')}
                  </Button>
                </div>
              </div>
            )}
            {(collapsed || flat || !collapsedSections.has('conversations')) &&
              chatSections.map((section) => (
                <div key={section.timeline} className='min-w-0'>
                  {!collapsed && (flat || conversationOnlySections.length > 1) && (
                    <div className='flex items-center px-16px h-24px select-none'>
                      <span className='text-11px text-t-secondary font-[500] leading-none'>{section.timeline}</span>
                    </div>
                  )}
                  {section.items.map((item) =>
                    item.type === 'conversation' && item.conversation ? renderConversation(item.conversation) : null
                  )}
                </div>
              ))}
            {(collapsed || flat || !collapsedSections.has('conversations')) && !batchMode && (
              <MoreChip
                compact={collapsed}
                hidden={limitedChats.hidden}
                expanded={showAllChats}
                onToggle={() => setShowAllChats((value) => !value)}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default WorkspaceGroupedHistory;
