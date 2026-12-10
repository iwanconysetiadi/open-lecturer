import { ipcBridge } from '@/common';
import type { TChatConversation } from '@/common/config/storage';
import type { ChatFileRef } from '@/common/types/chatFile';
import { resolveLocaleKey } from '@/common/utils';
import { useLecturerModelSelection } from '@renderer/pages/conversation/platforms/lecturer/useLecturerModelSelection';
import { getConversationOrNull } from '@renderer/pages/conversation/utils/conversationCache';
import { resolveAssistantConfigId } from '@renderer/hooks/agent/usePresetAssistantInfo';
import { ensureBackendMcpCatalog, toSessionMcpServer } from '@renderer/hooks/mcp/catalog';
import { resolveGuidAssistantDefaults } from '@renderer/pages/guid/utils/assistantDefaults';
import { emitter } from '@renderer/utils/emitter';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { mutate } from 'swr';

const CITA_ASSISTANT_ID = 'zotero-references';
const STORAGE_KEY = 'references.ask.cita.conversation.v1';

const isAssistantConversation = (conversation: TChatConversation, assistantId: string): boolean =>
  (conversation.assistant?.id || resolveAssistantConfigId(conversation))?.replace(/^builtin-/u, '') === assistantId;

const rememberConversation = (id: string | null, storageKey: string): void => {
  try {
    if (id) localStorage.setItem(storageKey, id);
    else localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn('Could not remember References conversation:', error);
  }
};

type CreateOptions = { replace?: boolean };

/** Reuse an assistant's defaults and the normal persisted conversation runtime. */
export const useReferencesConversation = (
  scope: 'ask' | 'compare' | 'ask-rita' = 'ask',
  assistantId = CITA_ASSISTANT_ID
) => {
  const storageKey =
    assistantId === CITA_ASSISTANT_ID ? `${STORAGE_KEY}.${scope}` : `${STORAGE_KEY}.${scope}.${assistantId}`;
  const { i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const [conversationId, setConversationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const appliedModelRef = useRef(false);
  const {
    data: assistant,
    error: assistantError,
    isLoading: loadingAssistant,
    mutate: refreshAssistant,
  } = useSWR(`guid.assistant.detail.${assistantId}.${locale}`, () =>
    ipcBridge.assistants.get.invoke({ id: assistantId, locale })
  );
  const {
    data: conversation,
    error: conversationError,
    isLoading: restoring,
    mutate: refresh,
  } = useSWR(conversationId ? `conversation/${conversationId}` : null, () => getConversationOrNull(conversationId!), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  const defaults = resolveGuidAssistantDefaults(assistant);
  const backend = assistant?.engine.agent?.acp_backend || assistant?.engine.agent?.type;
  const modelSelection = useLecturerModelSelection({
    initialModel: undefined,
    onSelectModel: useCallback(async () => true, []),
  });
  useEffect(() => {
    if (!assistant || !modelSelection.providers.length || appliedModelRef.current) return;
    const preferred = defaults.modelId;
    const provider =
      modelSelection.providers.find(
        (item) => preferred && modelSelection.getAvailableModels(item).includes(preferred)
      ) ?? modelSelection.providers.find((item) => modelSelection.getAvailableModels(item).length > 0);
    if (!provider) return;
    const model =
      preferred && modelSelection.getAvailableModels(provider).includes(preferred)
        ? preferred
        : modelSelection.getAvailableModels(provider)[0];
    appliedModelRef.current = true;
    void modelSelection.handleSelectModel(provider, model);
  }, [assistant, defaults.modelId, modelSelection]);

  useEffect(() => {
    if (!conversationId) return;
    if (conversation === null || (conversation && !isAssistantConversation(conversation, assistantId))) {
      rememberConversation(null, storageKey);
      setConversationId(null);
    }
  }, [assistantId, conversationId, conversation, storageKey]);

  useEffect(() => {
    if (!conversationId) return;
    return ipcBridge.conversation.listChanged.on((event) => {
      if (event.conversation_id === conversationId) void refresh();
    });
  }, [conversationId, refresh]);

  const create = async (
    input: string,
    name: string,
    files: ChatFileRef[] = [],
    options: CreateOptions = {}
  ): Promise<boolean> => {
    if (creatingRef.current) return false;
    if (conversationId && !options.replace) return false;
    const activeAssistant = assistant?.state.enabled
      ? assistant
      : await ipcBridge.assistants.get.invoke({ id: assistantId, locale });
    if (!activeAssistant || !activeAssistant.state.enabled) throw new Error(`${assistantId} is unavailable.`);
    const activeDefaults = resolveGuidAssistantDefaults(activeAssistant);
    const activeBackend = activeAssistant.engine.agent?.acp_backend || activeAssistant.engine.agent?.type;
    if (!activeBackend) throw new Error(`${assistantId} has no conversation runtime.`);
    if (activeBackend === 'open-lecturer' && !modelSelection.current_model) throw new Error('No model configured.');
    creatingRef.current = true;
    setCreating(true);
    try {
      const catalog = await ensureBackendMcpCatalog();
      const zoteroServer = catalog.allServers.find(
        (server) => server.name === 'open-lecturer-zotero' && server.enabled && server.builtin === true
      );
      const mcpIds = [
        ...new Set([
          ...activeDefaults.mcpIds,
          ...(assistantId === CITA_ASSISTANT_ID && zoteroServer ? [zoteroServer.id] : []),
        ]),
      ];
      const servers = catalog.allServers.filter((server) => mcpIds.includes(server.id));
      const overrides = {
        model: activeBackend === 'open-lecturer' ? modelSelection.current_model?.use_model : activeDefaults.modelId,
        permission: activeDefaults.permissionMode,
        thought_level: activeDefaults.thoughtLevel,
        skill_ids: activeDefaults.skillIds,
        disabled_builtin_skill_ids: activeDefaults.disabledBuiltinSkillIds,
        mcp_ids: mcpIds,
      };
      const created = await ipcBridge.conversation.create.invoke({
        name,
        ...(activeBackend === 'open-lecturer' ? { model: modelSelection.current_model } : {}),
        assistant: {
          id: assistantId,
          locale,
          conversation_overrides: overrides,
        },
        extra: {
          workspace: '',
          custom_workspace: false,
          thought_level: activeDefaults.thoughtLevel,
          selected_mcp_server_ids: servers.filter((server) => !server.builtin).map((server) => server.id),
          selected_session_mcp_servers: servers.map(toSessionMcpServer),
        },
      });
      if (!created?.id) throw new Error('Could not create the assistant conversation.');
      if (created.type !== 'open-lecturer' && created.type !== 'acp' && created.type !== 'antigravity') {
        throw new Error('The assistant uses an unsupported conversation runtime.');
      }
      const prefix = created.type === 'open-lecturer' ? 'lecturer' : 'acp';
      const initialMessage = files.length ? { input, files } : { input };
      sessionStorage.setItem(`${prefix}_initial_message_${created.id}`, JSON.stringify(initialMessage));
      await mutate<TChatConversation>(`conversation/${created.id}`, created, false);
      rememberConversation(created.id, storageKey);
      setConversationId(created.id);
      emitter.emit('chat.history.refresh');
      return true;
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const reset = (): void => {
    rememberConversation(null, storageKey);
    setConversationId(null);
  };
  const enable = async (): Promise<void> => {
    await ipcBridge.assistants.setState.invoke({ id: assistantId, enabled: true });
    await Promise.all([refreshAssistant(), mutate('assistants.list')]);
  };
  return {
    conversation: conversation && isAssistantConversation(conversation, assistantId) ? conversation : null,
    conversationId,
    creating,
    restoring,
    create,
    reset,
    enable,
    modelSelection,
    assistant,
    backend,
    assistantId,
    loadingAssistant,
    error: assistantError || conversationError,
  };
};
