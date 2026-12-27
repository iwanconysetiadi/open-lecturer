/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import type { IProvider } from '@/common/config/storage';
import type { Assistant, AssistantDetail } from '@/common/types/agent/assistantTypes';
import type { ManagedAgent } from '@/renderer/utils/model/agentTypes';
import {
  buildEngineOptions,
  buildModelUpdate,
  currentEngineKey,
  currentModelOf,
  storedStatus,
} from '@/renderer/components/layout/Titlebar/AssistantModels/engineOptions';

const agent = (over: Partial<ManagedAgent>): ManagedAgent =>
  ({ enabled: true, installed: true, status: 'unchecked', agent_source: 'builtin', ...over }) as ManagedAgent;

const agents = [
  agent({ id: 'own', name: 'Cony CLI', agent_type: 'open-lecturer', agent_source: 'internal' }),
  agent({
    id: 'codex',
    name: 'Codex CLI',
    agent_type: 'acp',
    status: 'online',
    available_models: { available_models: [{ id: 'gpt-6-luna', label: 'GPT-6-Luna' }] },
  }),
  agent({ id: 'gone', name: 'Not installed', agent_type: 'acp', installed: false }),
];
const providers = [
  { id: 'groq', name: 'Groq', model_health: { 'qwen-3': { status: 'healthy' } } },
  { id: 'go', name: 'OpenCode Go', model_health: { 'glm-5': { status: 'unhealthy' } } },
] as unknown as IProvider[];
const modelsOf = (provider: IProvider) => (provider.id === 'groq' ? ['qwen-3'] : ['glm-5']);

const engines = buildEngineOptions(agents, providers, modelsOf);
const assistant = (agent_id: string) => ({ id: 'nora', agent_id }) as Assistant;

describe('assistant model engines', () => {
  it('offers installed CLI engines and every model provider', () => {
    expect(engines.map((engine) => engine.key)).toEqual(['agent:codex', 'provider:groq', 'provider:go']);
    expect(engines[0].models).toEqual([{ id: 'gpt-6-luna', label: 'GPT-6-Luna' }]);
    expect(engines[1].agentId).toBe('own');
  });

  it('keeps an engine an assistant already runs on, even if it is not installed', () => {
    const kept = buildEngineOptions(agents, providers, modelsOf, ['gone']);
    expect(kept.map((engine) => engine.key)).toContain('agent:gone');
  });

  it('reads the fixed model, or the last one used', () => {
    const detail = (mode: string, value?: string) =>
      ({ defaults: { model: { mode, value } }, preferences: { last_model_id: 'last-used' } }) as AssistantDetail;

    expect(currentModelOf(detail('fixed', 'gpt-6-luna'))).toBe('gpt-6-luna');
    expect(currentModelOf(detail('auto'))).toBe('last-used');
    expect(currentModelOf(undefined)).toBe('');
  });

  it('finds which engine or provider a row is on', () => {
    expect(currentEngineKey(assistant('codex'), 'gpt-6-luna', engines)).toBe('agent:codex');
    expect(currentEngineKey(assistant('own'), 'glm-5', engines)).toBe('provider:go');
    expect(currentEngineKey(assistant('own'), 'unknown', engines)).toBeUndefined();
  });

  it('changes only the model when the engine stays', () => {
    expect(buildModelUpdate(assistant('codex'), engines[0], 'gpt-6-luna')).toEqual({
      id: 'nora',
      defaults: { model: { mode: 'fixed', value: 'gpt-6-luna' } },
    });
  });

  it('moves the assistant to the other engine along with the model', () => {
    expect(buildModelUpdate(assistant('codex'), engines[1], 'qwen-3')).toEqual({
      id: 'nora',
      agent_id: 'own',
      defaults: { model: { mode: 'fixed', value: 'qwen-3' } },
    });
  });

  it('leaves the model to the engine when it lists none', () => {
    expect(buildModelUpdate(assistant('codex'), engines[0], '').defaults).toEqual({ model: { mode: 'auto' } });
  });

  it('reads the last known connection state', () => {
    expect(storedStatus(engines[0], 'gpt-6-luna', agents, providers)).toBe('connected');
    expect(storedStatus(engines[1], 'qwen-3', agents, providers)).toBe('connected');
    expect(storedStatus(engines[2], 'glm-5', agents, providers)).toBe('failed');
    expect(storedStatus(engines[1], 'never-tested', agents, providers)).toBe('untested');
    expect(storedStatus(undefined, '', agents, providers)).toBe('untested');
  });
});
