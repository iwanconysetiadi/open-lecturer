/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import SpeechInputButton from '@/renderer/components/chat/SpeechInputButton';
import SlashCommandMenu, { type SlashCommandMenuItem } from '@/renderer/components/chat/SlashCommandMenu';
import { useInputFocusRing } from '@/renderer/hooks/chat/useInputFocusRing';
import { getFuzzyMatchIndices } from '@/renderer/hooks/chat/useSlashCommandController';
import { appendSpeechTranscript } from '@/renderer/hooks/system/useSpeechInput';
import { useLiveTranscriptInsertion } from '@/renderer/hooks/system/useLiveTranscriptInsertion';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import GuidActionRow from './GuidActionRow';
import GuidInputCard from './GuidInputCard';
import GuidModelSelector from './GuidModelSelector';
import type { GuidComposerResult } from '../hooks/useGuidComposer';
import { useTypewriterPlaceholder } from '../hooks/useTypewriterPlaceholder';

type GuidComposerProps = {
  composer: GuidComposerResult;
  focusRequestKey?: string;
  placeholder?: string;
  showWorkspaceFootnote?: boolean;
  className?: string;
  inputId?: string;
};

/**
 * Renders the Guid composer (input card + action row + slash menu) from the
 * shared composer state. Used by the full Guid page and by Home.
 */
const GuidComposer: React.FC<GuidComposerProps> = ({
  composer,
  focusRequestKey,
  placeholder,
  showWorkspaceFootnote = true,
  className,
  inputId,
}) => {
  const { t } = useTranslation();
  const { activeBorderColor, inactiveBorderColor, activeShadow } = useInputFocusRing();
  const { agentSelection, modelSelection, input, send, slashController } = composer;

  const typewriterPlaceholder = useTypewriterPlaceholder(t('conversation.welcome.placeholder'));
  const isGeminiMode = agentSelection.selectedAssistantBackend === 'open-lecturer';

  const modelSelectorNode = (
    <GuidModelSelector
      isGeminiMode={isGeminiMode}
      modelList={modelSelection.modelList}
      current_model={modelSelection.current_model}
      setCurrentModel={composer.setGuidCurrentModel}
      currentAcpCachedModelInfo={agentSelection.currentAcpCachedModelInfo}
      selectedAcpModel={agentSelection.selectedAcpModel}
      setSelectedAcpModel={composer.setGuidSelectedAcpModel}
      thoughtLevelOption={isGeminiMode ? null : agentSelection.currentThoughtLevelOption}
      onThoughtLevelSelect={composer.setGuidSelectedThoughtLevel}
    />
  );

  const handleSpeechTranscript = useCallback(
    (transcript: string) => {
      input.setInput((prev) => appendSpeechTranscript(prev, transcript));
    },
    [input.setInput]
  );
  const { handleLiveTranscript } = useLiveTranscriptInsertion(input.setInput);

  const actionRowNode = (
    <GuidActionRow
      files={composer.displayFilePaths}
      onFilesUploaded={input.handleFilesUploaded}
      onFilesPicked={input.handleFilesPicked}
      modelSelectorNode={modelSelectorNode}
      isGeminiMode={isGeminiMode}
      modelList={modelSelection.modelList}
      current_model={modelSelection.current_model}
      setCurrentModel={composer.setGuidCurrentModel}
      currentAcpCachedModelInfo={agentSelection.currentAcpCachedModelInfo}
      selectedAcpModel={agentSelection.selectedAcpModel}
      setSelectedAcpModel={composer.setGuidSelectedAcpModel}
      thoughtLevelOption={isGeminiMode ? null : agentSelection.currentThoughtLevelOption}
      onThoughtLevelSelect={composer.setGuidSelectedThoughtLevel}
      modeBackend={agentSelection.selectedAssistantBackend}
      selectedMode={agentSelection.selectedMode}
      dynamicModes={agentSelection.currentAgentModeOptions}
      onModeSelect={composer.setGuidSelectedMode}
      allSkills={composer.allSkills}
      disabledBuiltinSkills={composer.guidDisabledBuiltinSkills ?? []}
      enabledSkills={composer.guidEnabledSkills ?? []}
      onToggleSkill={composer.handleToggleSkill}
      mcpServers={composer.availableMcpServers}
      selectedMcpServerIds={composer.guidSelectedMcpServerIds ?? []}
      onToggleMcpServer={composer.handleToggleMcpServer}
      speechInputNode={
        <SpeechInputButton onLiveTranscript={handleLiveTranscript} onTranscript={handleSpeechTranscript} />
      }
      loading={input.loading}
      isButtonDisabled={send.isButtonDisabled}
      onSend={send.sendMessageHandler}
    />
  );

  const slashMenuItems = useMemo<SlashCommandMenuItem[]>(
    () =>
      slashController.filteredCommands.map((command) => ({
        key: command.name,
        label: `/${command.name}`,
        description: command.description,
        badge: command.hint,
        highlightIndices: slashController.query
          ? getFuzzyMatchIndices(command.name, slashController.query)?.map((index) => index + 1)
          : undefined,
      })),
    [slashController.filteredCommands, slashController.query]
  );

  const slashCommandMenuNode = slashController.isOpen ? (
    <SlashCommandMenu
      title={t('messages.slash.title', { defaultValue: 'Commands' })}
      hint={t('messages.slash.hint', { defaultValue: 'Type / to open command menu' })}
      items={slashMenuItems}
      activeIndex={slashController.activeIndex}
      loading={false}
      onHoverItem={slashController.setActiveIndex}
      onSelectItem={(item) => {
        const targetIndex = slashController.filteredCommands.findIndex((command) => command.name === item.key);
        if (targetIndex >= 0) {
          slashController.onSelectByIndex(targetIndex);
        }
      }}
      emptyText={t('messages.slash.empty', { defaultValue: 'No commands found' })}
    />
  ) : null;

  return (
    <div className={className}>
      <GuidInputCard
        focusRequestKey={focusRequestKey}
        input={input.input}
        onInputChange={composer.handleInputChange}
        onKeyDown={composer.handleInputKeyDown}
        onPaste={input.onPaste}
        onFocus={input.handleTextareaFocus}
        onBlur={input.handleTextareaBlur}
        placeholder={placeholder ?? (typewriterPlaceholder || t('conversation.welcome.placeholder'))}
        isInputActive={input.isInputFocused}
        isFileDragging={input.isFileDragging}
        activeBorderColor={activeBorderColor}
        inactiveBorderColor={inactiveBorderColor}
        activeShadow={activeShadow}
        dragHandlers={input.dragHandlers}
        files={composer.displayFilePaths}
        onRemoveFile={input.handleRemoveFile}
        actionRow={actionRowNode}
        slashCommandMenu={slashCommandMenuNode}
        workspaceDir={input.dir}
        onSelectWorkspace={(dir) => input.setDir(dir)}
        onClearWorkspace={() => input.setDir('')}
        showWorkspaceFootnote={showWorkspaceFootnote}
        inputId={inputId}
      />
    </div>
  );
};

export default GuidComposer;
