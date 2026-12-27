/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { IProvider } from '@/common/config/storage';
import type { Assistant, AssistantDetail, UpdateAssistantRequest } from '@/common/types/agent/assistantTypes';
import { buildAgentRuntimeModelInfo } from '@/renderer/utils/model/agentRuntimeCatalog';
import type { ManagedAgent } from '@/renderer/utils/model/agentTypes';

export type ModelChoice = { id: string; label: string };

/** Where an assistant gets its model: a CLI engine, or a model provider run by Open Lecturer's own engine. */
export type EngineOption = {
  /** `agent:<id>` or `provider:<id>`. */
  key: string;
  kind: 'agent' | 'provider';
  id: string;
  label: string;
  /** Agent the assistant runs on when this option is chosen. */
  agentId: string;
  models: ModelChoice[];
};

export type LinkStatus = 'connected' | 'failed' | 'untested';

/**
 * CLI engines that are installed (plus any already in use), followed by the model providers.
 */
export const buildEngineOptions = (
  agents: ManagedAgent[],
  providers: IProvider[],
  modelsOf: (provider: IProvider) => string[],
  inUse: readonly string[] = []
): EngineOption[] => {
  const own =
    agents.find((agent) => agent.agent_type === 'open-lecturer' && agent.agent_source === 'internal') ??
    agents.find((agent) => agent.agent_type === 'open-lecturer');

  const engines: EngineOption[] = agents
    .filter((agent) => agent.agent_type !== 'open-lecturer')
    .filter((agent) => inUse.includes(agent.id) || (agent.enabled && agent.installed))
    .map((agent) => ({
      key: `agent:${agent.id}`,
      kind: 'agent',
      id: agent.id,
      label: agent.name,
      agentId: agent.id,
      models: (buildAgentRuntimeModelInfo(agent)?.available_models ?? []).map(({ id, label }) => ({ id, label })),
    }));

  if (!own) return engines;

  return engines.concat(
    providers.map((provider) => ({
      key: `provider:${provider.id}`,
      kind: 'provider',
      id: provider.id,
      label: provider.name,
      agentId: own.id,
      models: modelsOf(provider).map((model) => ({ id: model, label: model })),
    }))
  );
};

/** The model an assistant will start with: its fixed one, otherwise the last one used. */
export const currentModelOf = (detail: AssistantDetail | undefined): string => {
  if (!detail) return '';
  const { model } = detail.defaults;
  return (model.mode === 'fixed' ? model.value : detail.preferences.last_model_id) ?? '';
};

/**
 * Which option an assistant is on. On Open Lecturer's engine only the model name is stored,
 * so the provider is the first one offering it, the same rule the core applies.
 */
export const currentEngineKey = (
  assistant: Assistant,
  modelId: string,
  engines: EngineOption[]
): string | undefined => {
  const onAgent = engines.filter((engine) => engine.agentId === assistant.agent_id);
  const cli = onAgent.find((engine) => engine.kind === 'agent');
  if (cli) return cli.key;
  return onAgent.find((engine) => engine.models.some((model) => model.id === modelId))?.key;
};

/** The change to save when an engine and model are picked for an assistant. */
export const buildModelUpdate = (
  assistant: Assistant,
  engine: EngineOption,
  modelId: string
): UpdateAssistantRequest => ({
  id: assistant.id,
  ...(engine.agentId === assistant.agent_id ? {} : { agent_id: engine.agentId }),
  defaults: { model: modelId ? { mode: 'fixed', value: modelId } : { mode: 'auto' } },
});

/** What the last check recorded, before anything is tested in the popup. */
export const storedStatus = (
  engine: EngineOption | undefined,
  modelId: string,
  agents: ManagedAgent[],
  providers: IProvider[]
): LinkStatus => {
  if (!engine) return 'untested';
  if (engine.kind === 'provider') {
    const health = providers.find((provider) => provider.id === engine.id)?.model_health?.[modelId]?.status;
    if (health === 'healthy') return 'connected';
    return health === 'unhealthy' ? 'failed' : 'untested';
  }
  const status = agents.find((agent) => agent.id === engine.id)?.status;
  if (status === 'online') return 'connected';
  return status === 'offline' || status === 'missing' ? 'failed' : 'untested';
};
