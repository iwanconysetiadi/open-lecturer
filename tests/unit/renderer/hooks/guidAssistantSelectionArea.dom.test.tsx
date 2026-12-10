/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import AssistantSelectionArea, {
  hasTruncatedAssistantLabels,
  resolveAssistantVisibleLimit,
} from '@/renderer/pages/guid/components/AssistantSelectionArea';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue || key,
  }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('@arco-design/web-react', async () => {
  const actual = await vi.importActual<typeof import('@arco-design/web-react')>('@arco-design/web-react');
  return {
    ...actual,
    Message: {
      useMessage: () => [{ warning: vi.fn() }, <div key='message-holder' />],
    },
  };
});

vi.mock('@/renderer/hooks/agent/useManagedAgents', () => ({ useManagedAgentRuntimeCatalog: () => [] }));
vi.mock('@/renderer/hooks/assistant/useAssistantOrder', () => ({ useAssistantOrder: () => ({ assistantOrder: [] }) }));

const renderArea = (overrides: Partial<React.ComponentProps<typeof AssistantSelectionArea>> = {}) =>
  render(
    <AssistantSelectionArea
      group='assistants'
      selectedAssistantId='user-research'
      assistants={manyAssistants()}
      localeKey='en-US'
      onSelectAssistant={vi.fn()}
      {...overrides}
    />
  );

describe('AssistantSelectionArea', () => {
  it('maps available width to four, three, two and one visible slots', () => {
    expect([800, 680, 520, 390].map(resolveAssistantVisibleLimit)).toEqual([4, 3, 2, 1]);
  });
  it('detects labels that are visually truncated', () => {
    const root = document.createElement('div');
    const label = document.createElement('span');
    label.setAttribute('data-assistant-label', 'true');
    Object.defineProperty(label, 'clientWidth', { configurable: true, value: 80 });
    Object.defineProperty(label, 'scrollWidth', { configurable: true, value: 120 });
    root.appendChild(label);
    expect(hasTruncatedAssistantLabels(root)).toBe(true);
    Object.defineProperty(label, 'scrollWidth', { configurable: true, value: 80 });
    expect(hasTruncatedAssistantLabels(root)).toBe(false);
  });
  it('shows runtime providers only in the providers group', () => {
    renderArea({ group: 'providers', selectedAssistantId: 'bare-lecturer' });
    expect(screen.getByTestId('preset-pill-bare-lecturer')).toBeInTheDocument();
    expect(screen.queryByTestId('preset-pill-user-research')).not.toBeInTheDocument();
    expect(screen.queryByText('Summarize today')).not.toBeInTheDocument();
  });
  it('shows users in order and places builtin overflow in the dropdown', async () => {
    renderArea();
    expect(screen.getAllByTestId(/^preset-pill-/).map((node) => node.getAttribute('data-assistant-id'))).toEqual([
      'user-research',
      'user-review',
      'user-translate',
      'user-finance',
    ]);
    fireEvent.click(screen.getByTestId('assistant-more-btn'));
    expect(await screen.findByTestId('assistant-overflow-builtin-writer')).toBeInTheDocument();
    expect(screen.queryByTestId('assistant-overflow-bare-lecturer')).not.toBeInTheDocument();
  });
  it.each([4, 2])('lays out overflow using %i visible columns', async (count) => {
    renderArea({ maxVisibleAssistants: count });
    fireEvent.click(screen.getByTestId('assistant-more-btn'));
    const panel = await screen.findByTestId('assistant-overflow-panel');
    expect(panel.getAttribute('data-overflow-columns')).toBe(String(count));
    expect(panel.querySelector<HTMLElement>('.grid')?.style.gridTemplateColumns).toBe(
      'repeat(' + count + ', minmax(0, 1fr))'
    );
  });
  it('hides overflow search for a short list', async () => {
    renderArea();
    fireEvent.click(screen.getByTestId('assistant-more-btn'));
    await screen.findByTestId('assistant-overflow-panel');
    expect(screen.queryByPlaceholderText('Search')).not.toBeInTheDocument();
  });
  it('shows overflow search for more than five rows', async () => {
    const bulk = Array.from({ length: 25 }, (_, i) => mkAssistant('bulk-' + i, 'Bulk ' + i, 'user', 'claude', 100 + i));
    renderArea({ assistants: [...manyAssistants(), ...bulk], maxVisibleAssistants: 1 });
    fireEvent.click(screen.getByTestId('assistant-more-btn'));
    expect(await screen.findByPlaceholderText('Search')).toBeInTheDocument();
  });
  it('limits the top row and keeps other assistants in overflow', async () => {
    renderArea({ maxVisibleAssistants: 1 });
    expect(screen.getAllByTestId(/^preset-pill-/)).toHaveLength(1);
    fireEvent.click(screen.getByTestId('assistant-more-btn'));
    expect(await screen.findByTestId('assistant-overflow-user-review')).toBeInTheDocument();
  });
  it('reports the real selected assistant id', () => {
    const onSelectAssistant = vi.fn();
    renderArea({ assistants: assistants(), selectedAssistantId: null, onSelectAssistant });
    fireEvent.click(screen.getByTestId('preset-pill-builtin-writer'));
    expect(onSelectAssistant).toHaveBeenCalledWith('builtin-writer');
  });
  it('sorts user assistants before builtin assistants within the assistants group', () => {
    renderArea({
      assistants: [
        mkAssistant('late', 'Late', 'user', 'claude', 90),
        mkAssistant('early', 'Early', 'user', 'claude', 5),
        ...assistants(),
        mkAssistant('mid', 'Mid', 'user', 'claude', 15),
      ],
      selectedAssistantId: 'early',
    });
    expect(screen.getAllByTestId(/^preset-pill-/).map((node) => node.textContent?.trim())).toEqual([
      'Early',
      'Mid',
      'Late',
      'Writer',
    ]);
  });
  it.each([4, 2])('pulls the selected overflow assistant into the last of %i slots', (count) => {
    renderArea({ maxVisibleAssistants: count, selectedAssistantId: 'builtin-writer' });
    const pills = screen.getAllByTestId(/^preset-pill-/);
    expect(pills).toHaveLength(count);
    expect(pills.at(-1)).toHaveAttribute('data-assistant-id', 'builtin-writer');
  });
  it('can populate an empty provider group without changing hook order', () => {
    const { rerender } = renderArea({ group: 'providers', assistants: [], selectedAssistantId: null });
    rerender(
      <AssistantSelectionArea
        group='providers'
        selectedAssistantId='bare-lecturer'
        assistants={assistants()}
        localeKey='en-US'
        onSelectAssistant={vi.fn()}
      />
    );
    expect(screen.getByTestId('preset-pill-bare-lecturer')).toBeInTheDocument();
  });
});

function assistants(): Assistant[] {
  return [
    {
      id: 'bare-lecturer',
      source: 'generated',
      name: 'Open Lecturer Agent',
      name_i18n: {},
      description_i18n: {},
      enabled: true,
      sort_order: 10,
      preset_agent_type: 'open-lecturer',
      enabled_skills: [],
      custom_skill_names: [],
      disabled_builtin_skills: [],
      context_i18n: {},
      prompts: ['Summarize today'],
      prompts_i18n: {},
      models: [],
      agent_status: 'online',
      team_selectable: true,
      deletable: false,
    },
    {
      id: 'builtin-writer',
      source: 'builtin',
      name: 'Writer',
      name_i18n: {},
      description_i18n: {},
      enabled: true,
      sort_order: 20,
      preset_agent_type: 'claude',
      enabled_skills: [],
      custom_skill_names: [],
      disabled_builtin_skills: [],
      context_i18n: {},
      prompts: ['Draft a post'],
      prompts_i18n: {},
      models: [],
      agent_status: 'online',
      team_selectable: true,
      deletable: false,
    },
  ];
}

function manyAssistants(): Assistant[] {
  return [
    ...assistants(),
    mkAssistant('user-research', 'Researcher', 'user', 'gemini', 30),
    mkAssistant('user-review', 'Reviewer', 'user', 'codex', 40),
    mkAssistant('user-translate', 'Translator', 'user', 'qwen', 50),
    mkAssistant('user-finance', 'Finance', 'user', 'claude', 60),
  ];
}

function mkAssistant(
  id: string,
  name: string,
  source: Assistant['source'],
  preset_agent_type: string,
  sort_order: number
): Assistant {
  return {
    id,
    source,
    name,
    name_i18n: {},
    description_i18n: {},
    enabled: true,
    sort_order,
    preset_agent_type,
    enabled_skills: [],
    custom_skill_names: [],
    disabled_builtin_skills: [],
    context_i18n: {},
    prompts: [],
    prompts_i18n: {},
    models: [],
    agent_status: 'online',
    team_selectable: true,
    deletable: source === 'user',
  };
}
