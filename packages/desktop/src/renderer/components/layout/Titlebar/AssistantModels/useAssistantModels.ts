/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Message } from '@arco-design/web-react';
import { ipcBridge } from '@/common';
import type { Assistant, AssistantDetail } from '@/common/types/agent/assistantTypes';
import { useManagedAgentRuntimeCatalog } from '@/renderer/hooks/agent/useManagedAgents';
import { PROVIDERS_SWR_KEY, useModelProviderList } from '@/renderer/hooks/agent/useModelProviderList';
import { useAssistantOrder } from '@/renderer/hooks/assistant/useAssistantOrder';
import { MANAGED_AGENTS_SWR_KEY } from '@/renderer/utils/model/agentTypes';
import { selectableAssistants } from '@/renderer/utils/model/assistantSelection';
import {
  buildEngineOptions,
  buildModelUpdate,
  currentEngineKey,
  currentModelOf,
  storedStatus,
  type EngineOption,
  type LinkStatus,
} from './engineOptions';

export type TestResult = { status: LinkStatus; message?: string };

export type AssistantModelRowState = {
  assistant: Assistant;
  engine: EngineOption | undefined;
  modelId: string;
  result: TestResult;
  testing: boolean;
};

const fetchDetails = async (ids: string[]): Promise<Record<string, AssistantDetail>> => {
  const details = await Promise.all(
    ids.map((id) => ipcBridge.assistants.get.invoke({ id }).catch((): undefined => undefined))
  );
  return Object.fromEntries(ids.flatMap((id, index) => (details[index] ? [[id, details[index]]] : [])));
};

/** Rows of the popup: every assistant with where its model comes from, plus saving and testing. */
export const useAssistantModels = () => {
  const { t } = useTranslation();
  const { mutate } = useSWRConfig();
  const { assistantOrder } = useAssistantOrder();
  const agents = useManagedAgentRuntimeCatalog();
  const { providers, getAvailableModels } = useModelProviderList();
  const { data: catalog } = useSWR('assistants.list', () => ipcBridge.assistants.list.invoke());

  // Bare CLI entries ("generated") are engines, not assistants.
  const assistants = selectableAssistants(catalog ?? [], assistantOrder).filter((item) => item.source !== 'generated');
  const ids = assistants.map((item) => item.id);
  const { data: details, mutate: reloadDetails } = useSWR(
    ids.length > 0 ? ['assistant-models.details', ids.join(',')] : null,
    () => fetchDetails(ids)
  );

  const engines = buildEngineOptions(
    agents,
    providers,
    getAvailableModels,
    assistants.map((item) => item.agent_id)
  );

  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [testing, setTesting] = useState<Record<string, boolean>>({});

  const rows: AssistantModelRowState[] = assistants.map((assistant) => {
    const modelId = currentModelOf(details?.[assistant.id]);
    const engine = engines.find((item) => item.key === currentEngineKey(assistant, modelId, engines));
    return {
      assistant,
      engine,
      modelId,
      result: results[`${engine?.key}|${modelId}`] ?? { status: storedStatus(engine, modelId, agents, providers) },
      testing: Boolean(testing[assistant.id]),
    };
  });

  const save = async (assistant: Assistant, engine: EngineOption, modelId: string): Promise<boolean> => {
    try {
      await ipcBridge.assistants.update.invoke(buildModelUpdate(assistant, engine, modelId));
      await Promise.all([mutate('assistants.list'), reloadDetails()]);
      return true;
    } catch (error) {
      console.error('Failed to change the assistant model:', error);
      Message.error(t('common.saveFailed'));
      return false;
    }
  };

  const checkProvider = async (providerId: string, model: string): Promise<TestResult> => {
    const response = await ipcBridge.acpConversation.checkProviderHealth.invoke({ provider_id: providerId, model });
    const healthy = response.status === 'healthy';
    // Recorded the same way as the model settings page, so both show the same state.
    const latest = (await ipcBridge.mode.listProviders.invoke())?.find((provider) => provider.id === providerId);
    await ipcBridge.mode.updateProvider.invoke({
      id: providerId,
      model_health: {
        ...latest?.model_health,
        [model]: {
          status: healthy ? 'healthy' : 'unhealthy',
          last_check: Date.now(),
          latency: response.elapsed_ms,
          error: healthy ? undefined : response.message,
        },
      },
    });
    await mutate(PROVIDERS_SWR_KEY);
    return { status: healthy ? 'connected' : 'failed', message: healthy ? undefined : response.message };
  };

  const checkAgent = async (agentId: string): Promise<TestResult> => {
    const row = await ipcBridge.acpConversation.checkManagedAgentHealthById.invoke({ id: agentId });
    await mutate(MANAGED_AGENTS_SWR_KEY);
    return row.status === 'online'
      ? { status: 'connected' }
      : { status: 'failed', message: row.last_check_error_message };
  };

  const test = async (row: AssistantModelRowState): Promise<void> => {
    const { assistant, engine, modelId } = row;
    if (!engine) return;
    const key = `${engine.key}|${modelId}`;
    setTesting((previous) => ({ ...previous, [assistant.id]: true }));
    try {
      const result = engine.kind === 'provider' ? await checkProvider(engine.id, modelId) : await checkAgent(engine.id);
      setResults((previous) => ({ ...previous, [key]: result }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setResults((previous) => ({ ...previous, [key]: { status: 'failed', message } }));
    } finally {
      setTesting((previous) => ({ ...previous, [assistant.id]: false }));
    }
  };

  return { rows, engines, save, test };
};
