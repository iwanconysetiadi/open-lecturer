/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AcpConfigSetStatus, AcpDerivedOption } from '@/renderer/hooks/agent/useAcpConfigOptions';
import OlInlineSearchInput from '@/renderer/components/base/OlInlineSearchInput';
import { Menu, Tooltip } from '@arco-design/web-react';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Above this option count a dropdown list gains a search box. Shared by every searchable dropdown. */
export const DROPDOWN_SEARCH_THRESHOLD = 5;

/** Trigger props for a Menu.SubMenu: fly out to the left, auto-flip when there is no room. */
export const RUNTIME_SUBMENU_TRIGGER_PROPS = {
  position: 'lt',
  autoFitPosition: true,
  className: 'runtime-picker-popup',
} as const;

type RuntimeSelectorModel = { id: string; label?: string; description?: string };

/** A titled group of models (e.g. one provider), used by the grouped model list. */
export type RuntimeSelectorModelGroup = { key: string; title: string; models: RuntimeSelectorModel[] };

const matchesModelQuery = (model: RuntimeSelectorModel, keyword: string): boolean =>
  (model.label || model.id).toLowerCase().includes(keyword);

/** Upper-case the first letter so levels read "Medium" even when the runtime sends "medium". */
export const capitalizeLabel = (label: string): string => label.charAt(0).toUpperCase() + label.slice(1);

export const getCurrentThoughtLevelLabel = (thoughtLevel: AcpDerivedOption | null | undefined): string => {
  if (!thoughtLevel) return '';
  return capitalizeLabel(
    thoughtLevel.options.find((item) => item.value === thoughtLevel.currentValue)?.label ||
      thoughtLevel.currentValue ||
      ''
  );
};

export const composeRuntimeSelectorLabel = ({
  modelLabel,
  thoughtLevel,
}: {
  modelLabel: string;
  thoughtLevel?: AcpDerivedOption | null;
}): string => {
  const thoughtLevelLabel = getCurrentThoughtLevelLabel(thoughtLevel);
  if (!thoughtLevelLabel) return modelLabel;
  return `${modelLabel} · ${thoughtLevelLabel}`;
};

export const isConfigSetting = (setStatus?: AcpConfigSetStatus): boolean => setStatus?.state === 'setting';

export const RuntimeSelectorCheckedItem: React.FC<{
  selected: boolean;
  description?: React.ReactNode;
  children: React.ReactNode;
}> = ({ selected, description, children }) => {
  const content = (
    <div className='flex items-center gap-8px w-full min-w-0'>
      <span aria-hidden='true' className='w-16px shrink-0 text-primary'>
        {selected ? '\u2713' : ''}
      </span>
      <span className='min-w-0 truncate'>{children}</span>
    </div>
  );

  return description ? (
    <Tooltip content={description} position='right'>
      {content}
    </Tooltip>
  ) : (
    content
  );
};

const THOUGHT_THUMB_SIZE = 22;
/** Gap between the track edge and the thumb / first and last stop. */
const THOUGHT_EDGE_INSET = 6;
const THOUGHT_TRAVEL_PAD = THOUGHT_THUMB_SIZE / 2 + THOUGHT_EDGE_INSET;

/**
 * Thought-level slider. Drag the thumb (or click the track) to pick a level; the
 * thumb follows the pointer continuously and snaps to the nearest stop on
 * release, committing a single change. Arrow keys / Home / End work too.
 * Lives inside the runtime picker menu and keeps it open.
 */
export const RuntimeSelectorThoughtBar: React.FC<{
  label: string;
  options: Array<{ value: string; label: string; description?: string | null }>;
  currentValue?: string | null;
  disabled?: boolean;
  onSelect: (value: string) => void;
}> = ({ label, options, currentValue, disabled = false, onSelect }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const last = options.length - 1;
  const currentIndex = Math.max(
    0,
    options.findIndex((item) => item.value === currentValue)
  );
  const ratio = dragRatio ?? (last > 0 ? currentIndex / last : 0);
  const activeIndex = Math.round(ratio * last);

  const commit = useCallback(
    (index: number) => {
      const next = options[Math.min(last, Math.max(0, index))];
      if (next && next.value !== currentValue) onSelect(next.value);
    },
    [options, last, currentValue, onSelect]
  );

  const ratioFromPointer = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left - THOUGHT_TRAVEL_PAD) / (rect.width - THOUGHT_TRAVEL_PAD * 2)));
  };

  if (options.length < 2) return null;

  const position = (value: number) => `calc(${THOUGHT_TRAVEL_PAD}px + (100% - ${THOUGHT_TRAVEL_PAD * 2}px) * ${value})`;

  return (
    <div className='runtime-thought-bar' data-disabled={disabled || undefined} data-testid='runtime-thought-bar'>
      <div className='runtime-thought-bar__head'>
        <span className='runtime-thought-bar__label'>{label}</span>
        <span className='runtime-thought-bar__value'>{capitalizeLabel(options[activeIndex]?.label ?? '')}</span>
      </div>
      <div
        ref={trackRef}
        role='slider'
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={activeIndex}
        aria-valuetext={options[activeIndex]?.label}
        aria-disabled={disabled || undefined}
        data-dragging={dragRatio !== null || undefined}
        data-testid='runtime-thought-slider'
        className='runtime-thought-bar__track'
        onPointerDown={(event) => {
          if (disabled) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragRatio(ratioFromPointer(event.clientX));
        }}
        onPointerMove={(event) => {
          if (dragRatio !== null) setDragRatio(ratioFromPointer(event.clientX));
        }}
        onPointerUp={(event) => {
          if (dragRatio === null) return;
          const index = Math.round(ratioFromPointer(event.clientX) * last);
          setDragRatio(null);
          commit(index);
        }}
        onPointerCancel={() => setDragRatio(null)}
        onKeyDown={(event) => {
          if (disabled) return;
          const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
          if (step !== undefined) {
            event.preventDefault();
            commit(currentIndex + step);
          } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            commit(event.key === 'Home' ? 0 : last);
          }
        }}
      >
        <div className='runtime-thought-bar__fill' style={{ width: position(ratio) }} />
        {options.map((item, index) => (
          <span
            key={item.value}
            className='runtime-thought-bar__dot'
            data-reached={index / last <= ratio || undefined}
            style={{ left: position(index / last) }}
          />
        ))}
        <div className='runtime-thought-bar__thumb' style={{ left: position(ratio) }} />
      </div>
    </div>
  );
};

/**
 * Title row for a first-level entry in the two-level runtime selector:
 * `Label ............ currentValue`. Menu.SubMenu renders its own expand arrow,
 * so we must not add another chevron here.
 */
export const RuntimeSelectorSubMenuTitle: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className='flex items-center justify-between gap-8px w-full min-w-0'>
    <span className='shrink-0'>{label}</span>
    <span className='min-w-0 truncate text-11px text-t-tertiary'>{value}</span>
  </div>
);

/**
 * Model options with search + fixed-height scroll. Reused by:
 * - the direct dropdown (no thought level) and the model submenu — flat via `models`;
 * - the lecturer selector — provider-grouped via `groups`.
 * Search box shows only when the total model count exceeds DROPDOWN_SEARCH_THRESHOLD;
 * filtering is client-side, case-insensitive on label/id, and spans all groups.
 */
export const RuntimeSelectorModelList: React.FC<{
  models?: RuntimeSelectorModel[];
  groups?: RuntimeSelectorModelGroup[];
  currentModelId?: string | null;
  disabled?: boolean;
  onSelect: (modelId: string) => void;
}> = ({ models, groups, currentModelId, disabled = false, onSelect }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const totalCount = groups ? groups.reduce((sum, group) => sum + group.models.length, 0) : (models?.length ?? 0);
  const showSearch = totalCount > DROPDOWN_SEARCH_THRESHOLD;
  const keyword = query.trim().toLowerCase();

  const filteredModels = useMemo(() => {
    if (!models) return [];
    if (!keyword) return models;
    return models.filter((model) => matchesModelQuery(model, keyword));
  }, [models, keyword]);

  const filteredGroups = useMemo(() => {
    if (!groups) return [];
    return groups
      .map((group) => ({
        ...group,
        models: keyword ? group.models.filter((m) => matchesModelQuery(m, keyword)) : group.models,
      }))
      .filter((group) => group.models.length > 0);
  }, [groups, keyword]);

  const renderRow = (model: RuntimeSelectorModel) => (
    <Menu.Item
      key={model.id}
      className={model.id === currentModelId ? 'bg-2!' : ''}
      onClick={() => {
        if (!disabled) onSelect(model.id);
      }}
    >
      <RuntimeSelectorCheckedItem selected={model.id === currentModelId} description={model.description}>
        {model.label || model.id}
      </RuntimeSelectorCheckedItem>
    </Menu.Item>
  );

  const isEmpty = groups ? filteredGroups.length === 0 : filteredModels.length === 0;

  // Layout: a fixed (non-scrolling) search box on top, and a single scroll
  // container below for the list (`.dropdown-search-scroll`). The host Arco popup's
  // own scroll/height cap is disabled via a CSS override keyed off
  // `:has(.dropdown-search-scroll)`, so there is exactly one scrollbar — this one.
  // The search box lives outside it, so it never moves or leaves a gap, and
  // provider group titles pin to the top of the scroll container cleanly.
  return (
    <>
      {showSearch ? (
        <div className='px-6px pt-4px pb-6px' style={{ background: 'var(--color-bg-popup)' }}>
          <OlInlineSearchInput
            value={query}
            onChange={setQuery}
            placeholder={t('agent.model.searchPlaceholder', { defaultValue: 'Search models' })}
            data-testid='runtime-selector-model-search'
          />
        </div>
      ) : null}
      <div className='dropdown-search-scroll max-h-280px overflow-y-auto'>
        {isEmpty ? (
          <div className='px-12px py-10px text-12px text-t-tertiary text-center'>
            {t('agent.model.noResults', { defaultValue: 'No matching models' })}
          </div>
        ) : groups ? (
          filteredGroups.map((group) => (
            <Menu.ItemGroup key={group.key} title={group.title}>
              {group.models.map(renderRow)}
            </Menu.ItemGroup>
          ))
        ) : (
          filteredModels.map(renderRow)
        )}
      </div>
    </>
  );
};
