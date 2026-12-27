/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AssistantModels from '@/renderer/components/layout/Titlebar/AssistantModels';

const ipc = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  providerHealth: vi.fn(),
  agentHealth: vi.fn(),
  updateProvider: vi.fn(),
  listProviders: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en-US' } }),
}));
vi.mock('@/common', () => ({
  ipcBridge: {
    assistants: { list: { invoke: ipc.list }, get: { invoke: ipc.get }, update: { invoke: ipc.update } },
    acpConversation: {
      checkProviderHealth: { invoke: ipc.providerHealth },
      checkManagedAgentHealthById: { invoke: ipc.agentHealth },
    },
    mode: { updateProvider: { invoke: ipc.updateProvider }, listProviders: { invoke: ipc.listProviders } },
  },
}));
vi.mock('@/renderer/hooks/agent/useManagedAgents', () => ({
  useManagedAgentRuntimeCatalog: () => [
    { id: 'own', name: 'Cony CLI', agent_type: 'open-lecturer', enabled: true, installed: true },
    {
      id: 'codex',
      name: 'Codex CLI',
      agent_type: 'acp',
      enabled: true,
      installed: true,
      status: 'unchecked',
      available_models: { available_models: [{ id: 'gpt-6-luna', label: 'GPT-6-Luna' }] },
    },
  ],
}));
vi.mock('@/renderer/hooks/agent/useModelProviderList', () => ({
  PROVIDERS_SWR_KEY: 'providers',
  useModelProviderList: () => ({
    providers: [{ id: 'groq', name: 'Groq' }],
    getAvailableModels: () => ['qwen-3'],
  }),
}));
vi.mock('@/renderer/hooks/assistant/useAssistantOrder', () => ({
  useAssistantOrder: () => ({ assistantOrder: [] }),
}));
vi.mock('@/renderer/pages/home/NoraAvatar', () => ({ default: () => <span data-testid='nora-avatar' /> }));
vi.mock('@/renderer/components/base/OlModal', () => ({
  default: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) =>
    visible ? <div role='dialog'>{children}</div> : null,
}));

const assistant = (id: string, name: string, agent_id: string, source = 'builtin') => ({
  id,
  name,
  name_i18n: {},
  agent_id,
  source,
  enabled: true,
  sort_order: 1,
});

const open = async () => {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <AssistantModels className='app-titlebar__button' iconSize={16} />
    </SWRConfig>
  );
  fireEvent.click(screen.getByRole('button', { name: 'settings.modelPicker.title' }));
  return waitFor(() => screen.getByTestId('assistant-model-row-nora'));
};

describe('assistant models popup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ipc.list.mockResolvedValue([
      assistant('nora', 'Nora', 'codex'),
      assistant('risa', 'Risa', 'own'),
      assistant('bare', 'Codex CLI', 'codex', 'generated'),
    ]);
    ipc.get.mockImplementation(async ({ id }: { id: string }) => ({
      defaults: { model: { mode: 'fixed', value: id === 'nora' ? 'gpt-6-luna' : 'qwen-3' } },
      preferences: {},
    }));
    ipc.listProviders.mockResolvedValue([{ id: 'groq' }]);
    ipc.update.mockResolvedValue({});
  });

  it('opens from Nora, whose face is the button', () => {
    render(<AssistantModels iconSize={16} />);

    expect(screen.getByRole('button', { name: 'settings.modelPicker.title' })).toContainElement(
      screen.getByTestId('nora-avatar')
    );
  });

  // A portrait needs more room than a line icon to read as the same size
  it('draws the face larger than the titlebar icons beside it', () => {
    render(<AssistantModels iconSize={17} />);

    expect(screen.getByTestId('nora-avatar').parentElement).toHaveStyle({ width: '24px', height: '24px' });
  });

  it('lists every assistant with its provider and model, leaving out bare CLI entries', async () => {
    const nora = await open();

    await waitFor(() => expect(nora).toHaveTextContent('GPT-6-Luna'));
    expect(nora).toHaveTextContent('Codex CLI');
    const risa = screen.getByTestId('assistant-model-row-risa');
    expect(risa).toHaveTextContent('Groq');
    expect(risa).toHaveTextContent('qwen-3');
    expect(screen.queryByTestId('assistant-model-row-bare')).not.toBeInTheDocument();
  });

  it('tests a model provider with the chosen model and shows it connected', async () => {
    ipc.providerHealth.mockResolvedValue({ status: 'healthy', elapsed_ms: 40 });
    await open();
    const risa = screen.getByTestId('assistant-model-row-risa');
    await waitFor(() => expect(risa).toHaveTextContent('qwen-3'));
    expect(risa).toHaveTextContent('settings.modelPicker.untested');

    fireEvent.click(within(risa).getByRole('button', { name: 'settings.testConnectionBtn' }));

    await waitFor(() => expect(risa).toHaveTextContent('settings.modelPicker.connected'));
    expect(ipc.providerHealth).toHaveBeenCalledWith({ provider_id: 'groq', model: 'qwen-3' });
    expect(ipc.updateProvider).toHaveBeenCalled();
  });

  it('tests a CLI engine and shows when it fails', async () => {
    ipc.agentHealth.mockResolvedValue({ status: 'offline', last_check_error_message: 'not signed in' });
    const nora = await open();
    await waitFor(() => expect(nora).toHaveTextContent('GPT-6-Luna'));

    fireEvent.click(within(nora).getByRole('button', { name: 'settings.testConnectionBtn' }));

    await waitFor(() => expect(nora).toHaveTextContent('common.failed'));
    expect(ipc.agentHealth).toHaveBeenCalledWith({ id: 'codex' });
  });

  it('saves a new provider and model as soon as the model is picked', async () => {
    const nora = await open();
    await waitFor(() => expect(nora).toHaveTextContent('GPT-6-Luna'));

    fireEvent.click(within(nora).getByTestId('engine-select'));
    fireEvent.click(await screen.findByRole('option', { name: 'Groq' }));
    expect(ipc.update).not.toHaveBeenCalled();

    fireEvent.click(within(nora).getByTestId('model-select'));
    fireEvent.click(await screen.findByRole('option', { name: 'qwen-3' }));

    await waitFor(() =>
      expect(ipc.update).toHaveBeenCalledWith({
        id: 'nora',
        agent_id: 'own',
        defaults: { model: { mode: 'fixed', value: 'qwen-3' } },
      })
    );
  });
});
