/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { buildGuidSlashCommands } from '@/common/chat/slash/guidSlashCommands';
import type { SlashCommandItem } from '@/common/chat/slash/types';
import type { IMcpServer, TProviderWithModel } from '@/common/config/storage';
import type { AssistantDetail } from '@/common/types/agent/assistantTypes';
import { chatFileRefPath } from '@/common/types/chatFile';
import { resolveLocaleKey } from '@/common/utils';
import { useSlashCommandController } from '@/renderer/hooks/chat/useSlashCommandController';
import { useOpenFileSelector } from '@/renderer/hooks/file/useOpenFileSelector';
import { ensureBackendMcpCatalog } from '@/renderer/hooks/mcp/catalog';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { resolveGuidAssistantDefaults } from '../utils/assistantDefaults';
import { useGuidAssistantSelection, type GuidAssistantSelectionResult } from './useGuidAssistantSelection';
import { useGuidInput, type GuidInputResult } from './useGuidInput';
import { useGuidModelSelection, type GuidModelSelectionResult } from './useGuidModelSelection';
import { useGuidSend, type GuidSendResult } from './useGuidSend';

export type GuidComposerOptions = {
  preselectAssistantId?: string;
  resetAssistant?: boolean;
  locationKey?: string;
  locationState?: { workspace?: string } | null;
};

export type GuidComposerResult = {
  localeKey: string;
  agentSelection: GuidAssistantSelectionResult;
  modelSelection: GuidModelSelectionResult;
  input: GuidInputResult;
  send: GuidSendResult;
  selectedAssistantDetail?: AssistantDetail | null;
  resolvedAssistantDefaults: ReturnType<typeof resolveGuidAssistantDefaults>;
  selectedAssistantPrompts: string[];
  displayFilePaths: string[];
  allSkills: Array<{ name: string; description: string; isAuto: boolean }>;
  guidDisabledBuiltinSkills?: string[];
  guidEnabledSkills?: string[];
  availableMcpServers: IMcpServer[];
  guidSelectedMcpServerIds?: string[];
  slashCommands: SlashCommandItem[];
  slashController: ReturnType<typeof useSlashCommandController>;
  handleToggleSkill: (skillName: string, isAuto: boolean) => void;
  handleToggleMcpServer: (serverId: string) => void;
  handleInputChange: (value: string) => void;
  handleInputKeyDown: (event: React.KeyboardEvent) => void;
  setGuidSelectedMode: (mode: React.SetStateAction<string>) => void;
  setGuidSelectedAcpModel: (model: React.SetStateAction<string | null>) => void;
  setGuidSelectedThoughtLevel: (value: string) => void;
  setGuidCurrentModel: (model: TProviderWithModel) => Promise<void>;
};

/**
 * Owns every piece of state the Guid composer needs: input, files, skills, MCP,
 * model selection, assistant selection and the send flow. Both the full Guid
 * page and the compact Home composer render from this single source so the two
 * surfaces cannot drift apart.
 */
export const useGuidComposer = (options: GuidComposerOptions = {}): GuidComposerResult => {
  const { preselectAssistantId, resetAssistant, locationKey, locationState } = options;
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const localeKey = resolveLocaleKey(i18n.language);

  // --- Skills + MCP catalogs ---
  const [allSkills, setAllSkills] = useState<Array<{ name: string; description: string; isAuto: boolean }>>([]);
  const [guidDisabledBuiltinSkills, setGuidDisabledBuiltinSkills] = useState<string[] | undefined>(undefined);
  const [guidEnabledSkills, setGuidEnabledSkills] = useState<string[] | undefined>(undefined);
  const [availableMcpServers, setAvailableMcpServers] = useState<IMcpServer[]>([]);
  const [guidSelectedMcpServerIds, setGuidSelectedMcpServerIds] = useState<string[] | undefined>(undefined);

  useEffect(() => {
    ipcBridge.fs.listAvailableSkills
      .invoke()
      .then((availableSkills) => {
        setAllSkills(
          availableSkills.map((s) => ({
            name: s.name,
            description: s.description,
            isAuto: s.source === 'builtin' && s.is_auto_inject,
          }))
        );
      })
      .catch(() => setAllSkills([]));
  }, []);

  useEffect(() => {
    void ensureBackendMcpCatalog()
      .then(({ allServers }) => {
        setAvailableMcpServers(allServers);
      })
      .catch((error) => {
        console.error('[GuidComposer] Failed to load MCP catalog:', error);
        setAvailableMcpServers([]);
      });
  }, []);

  const handleToggleSkill = useCallback((skillName: string, isAuto: boolean) => {
    if (isAuto) {
      setGuidDisabledBuiltinSkills((prev) => {
        const list = prev ?? [];
        return list.includes(skillName) ? list.filter((s) => s !== skillName) : [...list, skillName];
      });
    } else {
      setGuidEnabledSkills((prev) => {
        const list = prev ?? [];
        return list.includes(skillName) ? list.filter((s) => s !== skillName) : [...list, skillName];
      });
    }
  }, []);

  const handleToggleMcpServer = useCallback((serverId: string) => {
    setGuidSelectedMcpServerIds((prev) => {
      const current = prev ?? [];
      return current.includes(serverId) ? current.filter((id) => id !== serverId) : [...current, serverId];
    });
  }, []);

  // --- Selection state ---
  const modelSelection = useGuidModelSelection('open-lecturer');
  const agentSelection = useGuidAssistantSelection({
    resetAssistant,
    preselectAssistantId,
    locationKey,
  });
  const guidInput = useGuidInput({ locationState });

  const { onSlashBuiltinCommand } = useOpenFileSelector({
    onFilesSelected: guidInput.handleFilesPicked,
  });

  const displayFilePaths = useMemo(() => guidInput.files.map(chatFileRefPath), [guidInput.files]);

  const resetMentionOpen = useCallback<React.Dispatch<React.SetStateAction<boolean>>>(() => {}, []);
  const resetMentionQuery = useCallback<React.Dispatch<React.SetStateAction<string | null>>>(() => {}, []);
  const resetMentionActiveIndex = useCallback<React.Dispatch<React.SetStateAction<number>>>(() => {}, []);

  const selectedAssistantId = agentSelection.selectedAssistantId;
  const hasSelectedAssistant = selectedAssistantId !== null;
  const { data: selectedAssistantDetail } = useSWR(
    selectedAssistantId ? `guid.assistant.detail.${selectedAssistantId}.${localeKey}` : null,
    async (): Promise<AssistantDetail | null> =>
      ipcBridge.assistants.get
        .invoke({ id: selectedAssistantId!, locale: localeKey })
        .catch((_error: unknown): AssistantDetail | null => null)
  );
  const resolvedAssistantDefaults = useMemo(
    () => resolveGuidAssistantDefaults(selectedAssistantDetail),
    [selectedAssistantDetail]
  );

  const selectedSkillNames = useMemo(() => {
    const disabledBuiltinSkillSet = new Set(
      guidDisabledBuiltinSkills ?? resolvedAssistantDefaults.disabledBuiltinSkillIds
    );
    const enabledSkillSet = new Set(guidEnabledSkills ?? resolvedAssistantDefaults.skillIds);

    return allSkills
      .filter((skill) => (skill.isAuto ? !disabledBuiltinSkillSet.has(skill.name) : enabledSkillSet.has(skill.name)))
      .map((skill) => skill.name);
  }, [
    allSkills,
    guidDisabledBuiltinSkills,
    guidEnabledSkills,
    resolvedAssistantDefaults.disabledBuiltinSkillIds,
    resolvedAssistantDefaults.skillIds,
  ]);

  const skillDescriptionByName = useMemo(
    () => new Map(allSkills.map((skill) => [skill.name, skill.description])),
    [allSkills]
  );

  const guidBuiltinSlashCommands = useMemo<SlashCommandItem[]>(
    () => [
      {
        name: 'open',
        description: t('conversation.workspace.addFile', { defaultValue: 'Add File' }),
        kind: 'builtin',
        source: 'builtin',
      },
    ],
    [t]
  );

  const guidSlashCommands = useMemo(
    () =>
      buildGuidSlashCommands({
        builtinCommands: guidBuiltinSlashCommands,
        agentCommands: agentSelection.currentAgentAvailableCommands,
        selectedSkills: selectedSkillNames,
        descriptionByName: skillDescriptionByName,
        skillFallbackDescription: t('conversation.skills.slashHint', { defaultValue: 'Skill' }),
      }),
    [
      agentSelection.currentAgentAvailableCommands,
      guidBuiltinSlashCommands,
      selectedSkillNames,
      skillDescriptionByName,
      t,
    ]
  );

  const slashController = useSlashCommandController({
    input: guidInput.input,
    commands: guidSlashCommands,
    onExecuteBuiltin: (name) => {
      onSlashBuiltinCommand(name);
      guidInput.setInput('');
    },
    onSelectTemplate: (name) => {
      guidInput.setInput(`/${name} `);
    },
  });

  const send = useGuidSend({
    input: guidInput.input,
    setInput: guidInput.setInput,
    files: guidInput.files,
    setFiles: guidInput.setFiles,
    dir: guidInput.dir,
    setDir: guidInput.setDir,
    setLoading: guidInput.setLoading,
    loading: guidInput.loading,

    selectedAssistantId: agentSelection.selectedAssistantId,
    selectedAssistantBackend: agentSelection.selectedAssistantBackend,
    selectedMode: agentSelection.selectedMode,
    selectedAcpModel: agentSelection.selectedAcpModel,
    selectedThoughtLevelValue: agentSelection.selectedThoughtLevelValue,
    current_model: modelSelection.current_model,

    guidDisabledBuiltinSkills,
    guidEnabledSkills,
    assistantDefaultSkillIds: resolvedAssistantDefaults.skillIds,
    assistantDefaultDisabledBuiltinSkillIds: resolvedAssistantDefaults.disabledBuiltinSkillIds,
    availableMcpServers,
    selectedMcpServerIds: guidSelectedMcpServerIds,
    assistantDefaultMcpIds: resolvedAssistantDefaults.mcpIds,
    isGoogleAuth: modelSelection.isGoogleAuth,

    setMentionOpen: resetMentionOpen,
    setMentionQuery: resetMentionQuery,
    setMentionSelectorOpen: resetMentionOpen,
    setMentionActiveIndex: resetMentionActiveIndex,

    navigate,
    t,
    localeKey,
  });

  const handleInputChange = useCallback(
    (value: string) => {
      guidInput.setInput(value);
    },
    [guidInput.setInput]
  );

  const handleInputKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (slashController.onKeyDown(event)) {
        return;
      }

      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (send.isButtonDisabled) return;
        send.sendMessageHandler();
      }
    },
    [send.isButtonDisabled, send.sendMessageHandler, slashController]
  );

  // Sync disabledBuiltinSkills + enabledSkills from assistant detail defaults.
  useEffect(() => {
    if (!selectedAssistantId || !selectedAssistantDetail) {
      setGuidDisabledBuiltinSkills(undefined);
      setGuidEnabledSkills(undefined);
      return;
    }

    const resolvedDefaults = resolveGuidAssistantDefaults(selectedAssistantDetail);
    setGuidDisabledBuiltinSkills(resolvedDefaults.disabledBuiltinSkillIds);
    setGuidEnabledSkills(resolvedDefaults.skillIds);
  }, [selectedAssistantDetail, selectedAssistantId]);

  const appliedAssistantDefaultsKeyRef = useRef<string | null>(null);
  const manualModelSelectionAssistantRef = useRef<string | null>(null);
  const manualThoughtLevelSelectionAssistantRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedAssistantId || !selectedAssistantDetail) {
      appliedAssistantDefaultsKeyRef.current = null;
      manualModelSelectionAssistantRef.current = null;
      manualThoughtLevelSelectionAssistantRef.current = null;
      return;
    }

    const signature = JSON.stringify({
      assistantId: selectedAssistantId,
      backend: agentSelection.selectedAssistantBackend,
      defaults: selectedAssistantDetail.defaults,
      preferences: {
        last_model_id: selectedAssistantDetail.preferences.last_model_id,
        last_permission_value: selectedAssistantDetail.preferences.last_permission_value,
        last_thought_level_value: selectedAssistantDetail.preferences.last_thought_level_value,
        last_mcp_ids: selectedAssistantDetail.preferences.last_mcp_ids,
      },
      availableModels: {
        acp: agentSelection.currentAcpCachedModelInfo?.available_models.map((model) => model.id) ?? [],
        'open-lecturer': modelSelection.modelList.map((provider) => ({
          id: provider.id,
          models: provider.models,
        })),
      },
      availableModes: agentSelection.currentAgentModeOptions.map((mode) => mode.value),
      availableThoughtLevels: agentSelection.currentThoughtLevelOption?.options.map((option) => option.value) ?? [],
      availableMcpServers: availableMcpServers.map((server) => ({
        id: server.id,
        name: server.name,
        enabled: server.enabled,
        builtin: server.builtin,
      })),
    });
    if (appliedAssistantDefaultsKeyRef.current === signature) {
      return;
    }
    appliedAssistantDefaultsKeyRef.current = signature;

    const applyAssistantDefaults = async () => {
      const resolvedDefaults = resolveGuidAssistantDefaults(selectedAssistantDetail);
      const effectiveBackend = agentSelection.selectedAssistantBackend;
      const shouldApplyDefaultModel = manualModelSelectionAssistantRef.current !== selectedAssistantId;
      const shouldApplyDefaultThoughtLevel = manualThoughtLevelSelectionAssistantRef.current !== selectedAssistantId;

      if (shouldApplyDefaultModel && effectiveBackend === 'open-lecturer') {
        if (resolvedDefaults.modelId) {
          const matchedProvider = modelSelection.modelList.find((provider) =>
            provider.models.includes(resolvedDefaults.modelId!)
          );
          if (matchedProvider) {
            await modelSelection.setCurrentModel(
              {
                ...matchedProvider,
                use_model: resolvedDefaults.modelId,
              },
              { persistPreference: false }
            );
          }
        } else {
          await modelSelection.resetCurrentModel({ persistPreference: false });
        }
      } else if (shouldApplyDefaultModel && resolvedDefaults.modelId) {
        const availableModelIds = new Set(agentSelection.currentAcpCachedModelInfo?.available_models.map((m) => m.id));
        agentSelection.setSelectedAcpModel(
          availableModelIds.size === 0 || availableModelIds.has(resolvedDefaults.modelId)
            ? resolvedDefaults.modelId
            : null,
          { persistPreference: false }
        );
      } else if (shouldApplyDefaultModel) {
        agentSelection.setSelectedAcpModel(null, { persistPreference: false });
      }

      if (resolvedDefaults.permissionMode) {
        const availableModeIds = new Set(agentSelection.currentAgentModeOptions.map((mode) => mode.value));
        if (availableModeIds.size === 0 || availableModeIds.has(resolvedDefaults.permissionMode)) {
          agentSelection.setSelectedMode(resolvedDefaults.permissionMode, { persistPreference: false });
        } else {
          const fallbackMode = agentSelection.currentAgentModeOptions[0]?.value;
          if (fallbackMode) {
            agentSelection.setSelectedMode(fallbackMode, { persistPreference: false });
          }
        }
      }
      if (shouldApplyDefaultThoughtLevel && agentSelection.currentThoughtLevelOption) {
        const availableThoughtLevelValues = new Set(
          agentSelection.currentThoughtLevelOption.options.map((option) => option.value)
        );
        if (resolvedDefaults.thoughtLevel && availableThoughtLevelValues.has(resolvedDefaults.thoughtLevel)) {
          agentSelection.setSelectedThoughtLevelValue(resolvedDefaults.thoughtLevel, { persistPreference: false });
        } else {
          const fallbackThoughtLevel =
            agentSelection.currentThoughtLevelOption.currentValue ||
            agentSelection.currentThoughtLevelOption.options[0]?.value ||
            '';
          agentSelection.setSelectedThoughtLevelValue(fallbackThoughtLevel, { persistPreference: false });
        }
      }
      const zoteroServer =
        selectedAssistantId === 'zotero-references'
          ? availableMcpServers.find(
              (server) => server.name === 'open-lecturer-zotero' && server.enabled && server.builtin === true
            )
          : undefined;
      setGuidSelectedMcpServerIds(
        [...new Set([...resolvedDefaults.mcpIds, ...(zoteroServer ? [zoteroServer.id] : [])])]
      );
    };

    void applyAssistantDefaults().catch((error) => {
      console.error('[GuidComposer] Failed to apply assistant defaults:', error);
    });
  }, [
    agentSelection.currentAcpCachedModelInfo?.available_models,
    agentSelection.currentAgentModeOptions,
    agentSelection.currentThoughtLevelOption,
    agentSelection.selectedAssistantBackend,
    agentSelection.setSelectedAcpModel,
    agentSelection.setSelectedMode,
    agentSelection.setSelectedThoughtLevelValue,
    availableMcpServers,
    modelSelection.modelList,
    modelSelection.resetCurrentModel,
    modelSelection.setCurrentModel,
    selectedAssistantId,
    selectedAssistantDetail,
  ]);

  const setGuidSelectedMode = useCallback(
    (mode: React.SetStateAction<string>) => {
      agentSelection.setSelectedMode(mode, { persistPreference: !hasSelectedAssistant });
    },
    [agentSelection, hasSelectedAssistant]
  );
  const setGuidSelectedAcpModel = useCallback(
    (model: React.SetStateAction<string | null>) => {
      manualModelSelectionAssistantRef.current = selectedAssistantId;
      agentSelection.setSelectedAcpModel(model, { persistPreference: !hasSelectedAssistant });
    },
    [agentSelection, hasSelectedAssistant, selectedAssistantId]
  );
  const setGuidSelectedThoughtLevel = useCallback(
    (value: string) => {
      manualThoughtLevelSelectionAssistantRef.current = selectedAssistantId;
      agentSelection.setSelectedThoughtLevelValue(value, { persistPreference: !hasSelectedAssistant });
    },
    [agentSelection, hasSelectedAssistant, selectedAssistantId]
  );
  const setGuidCurrentModel = useCallback(
    (model: TProviderWithModel) => {
      manualModelSelectionAssistantRef.current = selectedAssistantId;
      return modelSelection.setCurrentModel(model, { persistPreference: !hasSelectedAssistant });
    },
    [hasSelectedAssistant, modelSelection, selectedAssistantId]
  );

  const selectedAssistantRecord = useMemo(() => {
    if (!selectedAssistantId) return undefined;
    const selectedId = agentSelection.selectedAssistantId;
    const strippedId = selectedId.replace(/^builtin-/, '');
    const candidates = new Set([selectedId, `builtin-${strippedId}`, strippedId]);
    return agentSelection.assistants.find((item) => candidates.has(item.id));
  }, [agentSelection.assistants, selectedAssistantId, agentSelection.selectedAssistantId]);

  const selectedAssistantPrompts = useMemo(() => {
    if (!selectedAssistantId) return [];
    const resolvedPrompts =
      selectedAssistantDetail?.prompts.recommended_i18n?.[localeKey] ||
      selectedAssistantDetail?.prompts.recommended_i18n?.['en-US'] ||
      selectedAssistantDetail?.prompts.recommended ||
      selectedAssistantRecord?.prompts_i18n?.[localeKey] ||
      selectedAssistantRecord?.prompts_i18n?.['en-US'] ||
      selectedAssistantRecord?.prompts ||
      [];

    if (resolvedPrompts.length > 0) {
      return resolvedPrompts;
    }

    return [t('guid.defaultPrompts.understand'), t('guid.defaultPrompts.cleanup'), t('guid.defaultPrompts.create')];
  }, [localeKey, selectedAssistantDetail, selectedAssistantRecord, selectedAssistantId, t]);

  return {
    localeKey,
    agentSelection,
    modelSelection,
    input: guidInput,
    send,
    selectedAssistantDetail,
    resolvedAssistantDefaults,
    selectedAssistantPrompts,
    displayFilePaths,
    allSkills,
    guidDisabledBuiltinSkills,
    guidEnabledSkills,
    availableMcpServers,
    guidSelectedMcpServerIds,
    slashCommands: guidSlashCommands,
    slashController,
    handleToggleSkill,
    handleToggleMcpServer,
    handleInputChange,
    handleInputKeyDown,
    setGuidSelectedMode,
    setGuidSelectedAcpModel,
    setGuidSelectedThoughtLevel,
    setGuidCurrentModel,
  };
};
