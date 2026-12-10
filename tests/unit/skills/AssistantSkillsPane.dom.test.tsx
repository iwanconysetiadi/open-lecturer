import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import messages from '@/renderer/services/i18n/locales/en-US/settings.json';
import AssistantSkillsPane from '@/renderer/pages/settings/SkillsSettings/AssistantSkillsPane';
import ActivityMapPane from '@/renderer/pages/settings/SkillsSettings/ActivityMapPane';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en-US' },
    t: (key: string, args?: Record<string, unknown>) => {
      let value: unknown = { settings: messages };
      for (const part of key.split('.')) value = (value as Record<string, unknown>)?.[part];
      return String(value ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(args?.[name] ?? ''));
    },
  }),
}));
vi.mock('@/renderer/pages/settings/AssistantSettings/AssistantAvatar', () => ({
  default: () => <span />,
}));

const assistant = (id: string, name: string, overrides: Partial<Assistant> = {}): Assistant => ({
  id,
  name,
  source: 'builtin',
  name_i18n: {},
  description_i18n: {},
  enabled: true,
  sort_order: 1,
  agent_id: 'runtime',
  enabled_skills: [],
  custom_skill_names: [],
  disabled_builtin_skills: [],
  context_i18n: {},
  prompts: [],
  prompts_i18n: {},
  models: [],
  agent_status: 'online',
  team_selectable: true,
  deletable: false,
  ...overrides,
});

describe('academic activity map', () => {
  const props = () => ({
    assistants: [
      assistant('open-lecturer-assistant', 'Nora'),
      assistant('excel-creator', 'Dita', { enabled_skills: ['data-inspection'] }),
      assistant('statistical-analysis', 'Sita'),
      assistant('learning-design', 'Kira'),
    ],
    skills: [{ name: 'data-inspection', description: 'Inspect raw data', source: 'builtin', is_auto_inject: false }],
    loading: false,
    failed: false,
    onRetry: vi.fn(),
    onOpenSkill: vi.fn(),
    onOpenAssistant: vi.fn(),
  });

  it('opens the selected activity stage and its available skill details', async () => {
    const callbacks = props();
    render(<ActivityMapPane {...callbacks} />);
    expect(screen.getByText(/Planning guide, not execution status/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByText('Clean & Prepare Data'));
    fireEvent.click(screen.getByRole('button', { name: /Dita/ }));
    fireEvent.click(screen.getByRole('button', { name: 'data-inspection' }));
    expect(callbacks.onOpenSkill).toHaveBeenCalledWith('data-inspection');
  });

  it('switches to teaching and explicitly identifies missing skills', async () => {
    render(<ActivityMapPane {...props()} />);
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByText('Design Course / RPS'));
    fireEvent.click(screen.getByRole('button', { name: /Kira/ }));
    expect(screen.getAllByText('Kira').length).toBeGreaterThan(0);
    expect(screen.getByText('learning-objectives · Unavailable')).toBeInTheDocument();
  });
});
const skills = [
  { name: 'planning', description: 'Track evidence and milestones', source: 'builtin', is_auto_inject: false },
  { name: 'cron', description: 'Schedules', source: 'builtin', is_auto_inject: true },
];

const setup = (overrides: Partial<React.ComponentProps<typeof AssistantSkillsPane>> = {}) => {
  const props: React.ComponentProps<typeof AssistantSkillsPane> = {
    assistants: [
      assistant('planning-with-files', 'Rena', {
        description: 'Research planning',
        enabled_skills: ['planning', 'planning', 'cron'],
      }),
      assistant('ppt-creator', 'Lina', { description: 'Lecture architecture' }),
      assistant('bare:lecturer', 'Cony', { source: 'generated' }),
    ],
    skills,
    query: '',
    loading: false,
    failed: false,
    onRetry: vi.fn(),
    onOpenAssistant: vi.fn(),
    onOpenSkill: vi.fn(),
    ...overrides,
  };
  return { ...render(<AssistantSkillsPane {...props} />), props };
};

describe('assistant skills exploration', () => {
  it('keeps provider-linked assistants separate from academic builtins', () => {
    setup();
    expect(screen.getByText('Rena')).toBeInTheDocument();
    expect(screen.queryByText('Cony')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Provider \/ CLI/ }));
    expect(screen.getByText('Cony')).toBeInTheDocument();
    expect(screen.queryByText('Rena')).not.toBeInTheDocument();
  });

  it('filters builtin categories and searches skill descriptions', () => {
    const { rerender, props } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Workspace/ }));
    expect(screen.queryByText('Lina')).not.toBeInTheDocument();
    rerender(<AssistantSkillsPane {...props} query='milestones' />);
    expect(screen.getByText('Rena')).toBeInTheDocument();
  });

  it('opens assigned skill details and assistant settings, excluding automatic skills from the assigned count', () => {
    const { props } = setup();
    expect(screen.getByText('Assigned skills: 1')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Rena'));
    fireEvent.click(screen.getByRole('button', { name: 'planning' }));
    expect(props.onOpenSkill).toHaveBeenCalledWith('planning');
    fireEvent.click(screen.getByRole('button', { name: 'Manage assistant skills' }));
    expect(props.onOpenAssistant).toHaveBeenCalledWith('planning-with-files');
  });

  it('shows shared automatic skills even when the engine has no direct assignments', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Provider \/ CLI/ }));
    expect(screen.getByText('Assigned skills: 0')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Shared automatic skills/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'cron' })).toBeInTheDocument();
  });

  it('shows missing assignments without opening a nonexistent skill', () => {
    setup({
      assistants: [
        assistant('planning-with-files', 'Rena', {
          enabled_skills: ['missing', 'planning'],
          disabled_builtin_skills: ['planning'],
        }),
      ],
    });
    fireEvent.click(screen.getByText('Rena'));
    expect(screen.getByText('missing · Unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'planning' })).not.toBeInTheDocument();
  });

  it('offers a retry on a catalog failure instead of displaying an empty mapping', () => {
    const { props } = setup({ failed: true });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(props.onRetry).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('assistant-skills-pane')).not.toBeInTheDocument();
  });

  it('shows an empty search state without discarding the source filter', () => {
    setup({ query: 'not-present' });
    expect(screen.getByText('No matching assistants or skills.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Built-in Assistants/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
