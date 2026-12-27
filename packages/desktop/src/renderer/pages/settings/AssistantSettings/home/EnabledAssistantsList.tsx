/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2026 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { withFamilyName } from '../assistantFamilyNames';
import type { AssistantListItem } from '../types';
import { resolveAssistantSourceTag } from '../assistantUtils';
import AssistantAvatar from '../AssistantAvatar';
import RuntimeBadge from './RuntimeBadge';
import styles from './AssistantHome.module.css';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button, Empty, Switch, Tag, Tooltip } from '@arco-design/web-react';
import { Drag, Lightning } from '@icon-park/react';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { selectableAssistants } from '@/renderer/utils/model/assistantSelection';

type EnabledAssistantsListProps = {
  assistants: AssistantListItem[];
  assistantOrder: readonly string[];
  localeKey: string;
  searchActive: boolean;
  onOpenDetail: (assistant: AssistantListItem) => void;
  onToggleEnabled: (assistant: AssistantListItem, checked: boolean) => void;
  onReorder: (activeId: string, overId: string) => void | Promise<void>;
  onStartChat: (assistant: AssistantListItem) => void;
};

type EnabledAssistantRowProps = {
  assistant: AssistantListItem;
  localeKey: string;
  draggable: boolean;
  onOpenDetail: (assistant: AssistantListItem) => void;
  onToggleEnabled: (assistant: AssistantListItem, checked: boolean) => void;
  onStartChat: (assistant: AssistantListItem) => void;
};

const EnabledAssistantRow: React.FC<EnabledAssistantRowProps> = ({
  assistant,
  localeKey,
  draggable,
  onOpenDetail,
  onToggleEnabled,
  onStartChat,
}) => {
  const { t } = useTranslation();
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({
    id: assistant.id,
    disabled: !draggable,
  });
  const name = withFamilyName(assistant.name_i18n?.[localeKey] || assistant.name, assistant.source);
  const description = assistant.description_i18n?.[localeKey] || assistant.description || '';
  const role = description.split(/[:—–]/, 1)[0]?.trim() || description.split(/[.!?]/, 1)[0]?.trim();
  const sourceTag = resolveAssistantSourceTag(assistant.source);
  const sourceLabel =
    sourceTag === 'builtin'
      ? t('settings.assistantSourceOfficial', { defaultValue: 'Official' })
      : sourceTag === 'cli'
        ? t('settings.assistantSourceCli', { defaultValue: 'CLI' })
        : t('settings.assistantSourceCustom', { defaultValue: 'Custom' });
  const skillCount = new Set([...(assistant.enabled_skills ?? []), ...(assistant.custom_skill_names ?? [])]).size;
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.72 : undefined,
    zIndex: isDragging ? 1 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`enabled-assistant-row-${assistant.id}`}
      className={`${styles.row} group flex cursor-pointer items-center justify-between gap-12px rounded-12px border border-solid border-transparent bg-base px-14px py-14px transition-all duration-180 hover:border-border-2`}
      onClick={() => onOpenDetail(assistant)}
    >
      <div className='flex min-w-0 flex-1 items-center gap-12px'>
        <Button
          ref={setActivatorNodeRef}
          type='text'
          size='small'
          disabled={!draggable}
          aria-label={`${t('settings.assistantReorderHintShort', { defaultValue: 'Drag to reorder' })}: ${name}`}
          data-testid={`enabled-assistant-reorder-handle-${assistant.id}`}
          className={`!min-w-0 !rounded-6px !px-4px !py-0 !text-t-tertiary ${
            draggable ? 'cursor-grab active:cursor-grabbing' : '!opacity-0'
          }`}
          style={{ touchAction: 'none' }}
          onClick={(event) => event.stopPropagation()}
          {...attributes}
          {...listeners}
        >
          <Drag size={16} fill='currentColor' />
        </Button>
        <span className={styles.avatar}>
          <AssistantAvatar assistant={assistant} shape='circle' size={52} />
        </span>
        <div className={styles.identity}>
          <div className={styles.name}>
            <span title={name}>{name}</span>
            <Tag
              size='small'
              bordered={false}
              className={`!shrink-0 !rounded-10px !px-8px !py-1px !text-10px !font-600 !leading-16px ${
                sourceTag === 'builtin' ? styles.sourceOfficial : '!bg-fill-2 !text-t-secondary'
              }`}
            >
              {sourceLabel}
            </Tag>
            {skillCount > 0 ? (
              <Tooltip
                content={t('settings.skillsHub.assistantSkills.skillCount', {
                  count: skillCount,
                  defaultValue: 'Assigned skills: {{count}}',
                })}
              >
                <span data-testid={`assistant-skill-count-${assistant.id}`} className={styles.skillCount}>
                  <Lightning theme='filled' size={10} fill='currentColor' style={{ lineHeight: 0 }} />
                  {skillCount}
                </span>
              </Tooltip>
            ) : null}
          </div>
          {role && (
            <span className={styles.role} title={role}>
              {role}
            </span>
          )}
        </div>
      </div>
      <div className={styles.controls} onClick={(e) => e.stopPropagation()}>
        {assistant.enabled !== false ? (
          <Button
            type='text'
            size='small'
            data-testid={`btn-chat-${assistant.id}`}
            className='!inline-flex !h-28px !items-center !justify-center !rounded-9px !bg-fill-2 !px-12px !leading-none !text-t-secondary !opacity-0 transition-all hover:!bg-primary-6 hover:!text-white group-hover:!opacity-100'
            onClick={() => onStartChat(assistant)}
          >
            {t('settings.assistantGoChat', { defaultValue: 'Chat' })}
          </Button>
        ) : null}
        <span className='hidden min-w-0 shrink-0 sm:inline-flex'>
          <RuntimeBadge assistant={assistant} />
        </span>
        <Switch
          size='small'
          data-testid={`switch-enabled-${assistant.id}`}
          checked={assistant.enabled !== false}
          onChange={(checked) => onToggleEnabled(assistant, checked)}
        />
      </div>
    </div>
  );
};

const EnabledAssistantsList: React.FC<EnabledAssistantsListProps> = ({
  assistants,
  assistantOrder,
  localeKey,
  searchActive,
  onOpenDetail,
  onToggleEnabled,
  onReorder,
  onStartChat,
}) => {
  const { t } = useTranslation();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const enabledAssistants = useMemo(
    () => selectableAssistants(assistants, assistantOrder),
    [assistantOrder, assistants]
  );
  const sortingEnabled = !searchActive && enabledAssistants.length > 1;

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const draggedId = String(event.active.id);
      const targetId = event.over ? String(event.over.id) : null;
      if (!sortingEnabled || !targetId || draggedId === targetId) return;
      void onReorder(draggedId, targetId);
    },
    [onReorder, sortingEnabled]
  );

  return (
    <div data-testid='enabled-assistants-list'>
      {searchActive ? (
        <p data-testid='enabled-reorder-search-hint' className='mb-12px mt-0 text-12px leading-relaxed text-warning-6'>
          {t('settings.assistantReorderSearchDisabled', { defaultValue: 'Clear search to reorder.' })}
        </p>
      ) : null}

      {enabledAssistants.length === 0 ? (
        <div className='rounded-12px border border-dashed border-border-2 bg-base py-28px'>
          <Empty
            description={t('settings.myAssistantsEmpty', {
              defaultValue: 'No assistants here yet. Enable an official assistant, or connect a local CLI tool.',
            })}
          />
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={enabledAssistants.map((assistant) => assistant.id)} strategy={rectSortingStrategy}>
            <div className={styles.grid}>
              {enabledAssistants.map((assistant) => (
                <EnabledAssistantRow
                  key={assistant.id}
                  assistant={assistant}
                  localeKey={localeKey}
                  draggable={sortingEnabled}
                  onOpenDetail={onOpenDetail}
                  onToggleEnabled={onToggleEnabled}
                  onStartChat={onStartChat}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
};

export default EnabledAssistantsList;
