import { ipcBridge } from '@/common';
import type { TChatConversation } from '@/common/config/storage';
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

const ASSISTANT_ID = 'zotero-references';
const STORAGE_KEY = 'references.ask.cita.conversation.v1';

const isCitaConversation = (conversation: TChatConversation): boolean =>
  (conversation.assistant?.id || resolveAssistantConfigId(conversation))?.replace(/^builtin-/u, '') === ASSISTANT_ID;

const rememberConversation = (id: string | null, storageKey: string): void => {
  try {
    if (id) localStorage.setItem(storageKey, id);
    else localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn('Could not remember References conversation:', error);
  }
};

/** Reuse Cita's assistant defaults and the normal persisted conversation runtime. */
export const useCitaConversation = (scope: 'ask' | 'compare' = 'ask') => {
  const storageKey = `${STORAGE_KEY}.${scope}`;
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
  } = useSWR(`guid.assistant.detail.${ASSISTANT_ID}.${locale}`, () =>
    ipcBridge.assistants.get.invoke({ id: ASSISTANT_ID, locale })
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
    if (conversation === null || (conversation && !isCitaConversation(conversation))) {
      rememberConversation(null, storageKey);
      setConversationId(null);
    }
  }, [conversationId, conversation, storageKey]);

  useEffect(() => {
    if (!conversationId) return;
    return ipcBridge.conversation.listChanged.on((event) => {
      if (event.conversation_id === conversationId) void refresh();
    });
  }, [conversationId, refresh]);

  const create = async (input: string, name: string): Promise<void> => {
    if (creatingRef.current || conversationId) return;
    if (!assistant || !assistant.state.enabled || !backend) throw new Error('Cita is unavailable.');
    if (backend === 'open-lecturer' && !modelSelection.current_model) throw new Error('No model configured.');
    creatingRef.current = true;
    setCreating(true);
    try {
      const catalog = await ensureBackendMcpCatalog();
      const zoteroServer = catalog.allServers.find(
        (server) => server.name === 'open-lecturer-zotero' && server.enabled && server.builtin === true
      );
      const mcpIds = [...new Set([...defaults.mcpIds, ...(zoteroServer ? [zoteroServer.id] : [])])];
      const servers = catalog.allServers.filter((server) => mcpIds.includes(server.id));
      const overrides = {
        model: backend === 'open-lecturer' ? modelSelection.current_model?.use_model : defaults.modelId,
        permission: defaults.permissionMode,
        thought_level: defaults.thoughtLevel,
        skill_ids: defaults.skillIds,
        disabled_builtin_skill_ids: defaults.disabledBuiltinSkillIds,
        mcp_ids: mcpIds,
      };
      const created = await ipcBridge.conversation.create.invoke({
        name,
        ...(backend === 'open-lecturer' ? { model: modelSelection.current_model } : {}),
        assistant: {
          id: ASSISTANT_ID,
          locale,
          conversation_overrides: overrides,
        },
        extra: {
          workspace: '',
          custom_workspace: false,
          thought_level: defaults.thoughtLevel,
          selected_mcp_server_ids: servers.filter((server) => !server.builtin).map((server) => server.id),
          selected_session_mcp_servers: servers.map(toSessionMcpServer),
        },
      });
      if (!created?.id) throw new Error('Could not create Cita conversation.');
      if (created.type !== 'open-lecturer' && created.type !== 'acp' && created.type !== 'antigravity') {
        throw new Error('Cita uses an unsupported conversation runtime.');
      }
      const prefix = created.type === 'open-lecturer' ? 'lecturer' : 'acp';
      sessionStorage.setItem(`${prefix}_initial_message_${created.id}`, JSON.stringify({ input }));
      await mutate<TChatConversation>(`conversation/${created.id}`, created, false);
      rememberConversation(created.id, storageKey);
      setConversationId(created.id);
      emitter.emit('chat.history.refresh');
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
    await ipcBridge.assistants.setState.invoke({ id: ASSISTANT_ID, enabled: true });
    await Promise.all([refreshAssistant(), mutate('assistants.list')]);
  };
  return {
    conversation: conversation && isCitaConversation(conversation) ? conversation : null,
    conversationId,
    creating,
    restoring,
    create,
    reset,
    enable,
    modelSelection,
    assistant,
    backend,
    loadingAssistant,
    error: assistantError || conversationError,
  };
};
