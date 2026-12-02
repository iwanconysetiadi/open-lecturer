/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { appendPromptToDraft } from '@/renderer/hooks/chat/useSendBoxDraft';
import { uploadFileRef } from '@/common/types/chatFile';
import lecturerIcon from '@renderer/assets/logos/brand/app.png';
import { useInputFocusRing } from '@/renderer/hooks/chat/useInputFocusRing';
import { openExternalUrl } from '@/renderer/utils/platform';
import AssistantSelectionArea from './components/AssistantSelectionArea';
import GuidComposer from './components/GuidComposer';
import QuickActionButtons from './components/QuickActionButtons';
import { useGuidComposer } from './hooks/useGuidComposer';
import { Button, ConfigProvider } from '@arco-design/web-react';
import { ArrowRightUp } from '@icon-park/react';
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './index.module.css';

type GuidNavigationState = {
  resetAssistant?: boolean;
  selectedAssistantId?: string;
  prefillPrompt?: string;
  prefillFiles?: string[];
  preservePrefillDraft?: boolean;
  focusPrefill?: boolean;
  workspace?: string;
  [key: string]: unknown;
};

const GuidPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const guidContainerRef = useRef<HTMLDivElement>(null);
  const { inactiveBorderColor, activeShadow } = useInputFocusRing();

  const navState = location.state as GuidNavigationState | null;
  const resetAssistantRequested = navState?.resetAssistant === true;
  const preselectAssistantId = navState?.selectedAssistantId;

  const composer = useGuidComposer({
    resetAssistant: resetAssistantRequested,
    preselectAssistantId,
    locationKey: location.key,
    locationState: location.state as { workspace?: string } | null,
  });
  const { agentSelection, input: guidInput, selectedAssistantPrompts } = composer;
  const localeKey = composer.localeKey;
  const selectedAssistantId = agentSelection.selectedAssistantId;

  // Open external link
  const openLink = useCallback(async (url: string) => {
    try {
      await openExternalUrl(url);
    } catch (error) {
      console.error('Failed to open external link:', error);
    }
  }, []);

  const handleSelectAssistant = useCallback(
    (assistantId: string) => {
      agentSelection.setSelectedAssistantId(assistantId);
    },
    [agentSelection.setSelectedAssistantId]
  );

  // Reset guid-local UI state before paint so same-route navigations do not
  // briefly show the previous draft or preset assistant layout. When a caller
  // navigates here with a `prefillPrompt` (e.g. "Create via chat" from the
  // scheduled tasks page), seed the input with it instead of clearing.
  //
  // The prefill is consumed once per navigation: a ref keyed on location.key
  // guards against re-seeding if the user later clears the input and returns to
  // this history entry (e.g. via back navigation), which would otherwise revive
  // the prompt from the still-present location.state.
  const consumedPrefillKeyRef = useRef<string | null>(null);
  // When a "via chat" navigation also pins an assistant (selectedAssistantId),
  // the assistant-selection cleanup effect below fires a state-clearing
  // replace() that churns location.key. That second pass has no prefillPrompt
  // and would otherwise wipe the freshly seeded input. This flag lets exactly
  // one such follow-up pass skip the clear, preserving the seeded prompt.
  const skipNextClearRef = useRef(false);
  useLayoutEffect(() => {
    const prefillState = location.state as GuidNavigationState | null;
    const prefillPrompt = prefillState?.prefillPrompt;
    const prefillFiles = prefillState?.prefillFiles;
    const preserveCurrentDraft = Boolean(prefillState?.preservePrefillDraft || skipNextClearRef.current);
    if (prefillPrompt && consumedPrefillKeyRef.current !== location.key) {
      // Consume prompt + optional attachments (e.g. bug-report screenshots) once.
      consumedPrefillKeyRef.current = location.key;
      skipNextClearRef.current = true;
      if (prefillState.preservePrefillDraft) {
        guidInput.setInput((draft) => appendPromptToDraft(draft, prefillPrompt));
      } else {
        guidInput.setInput(prefillPrompt);
        // Prefill attachments (e.g. "via chat" screenshots) arrive as bare paths
        // with no source tag; treat them as uploads to preserve prior behavior.
        guidInput.setFiles(prefillFiles && prefillFiles.length > 0 ? prefillFiles.map(uploadFileRef) : []);
      }
    } else if (skipNextClearRef.current) {
      // This pass is the state-clearing replace() right after a prefill — keep
      // the seeded input instead of clearing it.
      skipNextClearRef.current = false;
    } else {
      guidInput.setInput('');
      guidInput.setFiles([]);
    }
    guidInput.setLoading(false);
    if (!preserveCurrentDraft && !(location.state as { workspace?: string } | null)?.workspace) {
      guidInput.setDir('');
    }
  }, [guidInput.setDir, guidInput.setFiles, guidInput.setInput, guidInput.setLoading, location.key, location.state]);

  // A draft-preserving prefill is an action, not durable navigation state.
  // Strip it after consumption so browser history or a remount cannot replay it.
  useEffect(() => {
    const prefillState = location.state as GuidNavigationState | null;
    if (!prefillState?.preservePrefillDraft || !prefillState.prefillPrompt) return;

    const {
      prefillPrompt: _prefillPrompt,
      prefillFiles: _prefillFiles,
      preservePrefillDraft: _preservePrefillDraft,
      focusPrefill: _focusPrefill,
      ...remainingState
    } = prefillState;
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: Object.keys(remainingState).length > 0 ? remainingState : null,
    });
  }, [location.hash, location.pathname, location.search, location.state, navigate]);

  // Clear resetAssistant from location.state after the hook has consumed it,
  // so that re-renders don't re-trigger the reset logic.
  //
  // Must go through React Router's navigate — raw window.history.replaceState
  // with `location.pathname` would write the HashRouter virtual path (e.g.
  // '/guid') into the browser's real URL and strip the leading '#'. On the
  // next hard reload, the browser would then request '/guid' directly from the
  // dev server (which has no SPA fallback) and 404.
  useEffect(() => {
    if (!resetAssistantRequested && !preselectAssistantId) return;
    navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
  }, [resetAssistantRequested, preselectAssistantId, location.pathname, location.search, location.hash, navigate]);

  return (
    <ConfigProvider getPopupContainer={() => guidContainerRef.current || document.body}>
      <div ref={guidContainerRef} className={styles.guidContainer}>
        <div className={styles.guidLayout}>
          <div className={styles.heroHeader}>
            <img src={lecturerIcon} alt='' className='w-88px h-88px object-contain mx-auto mb-16px' />
            <p className='text-2xl font-semibold mb-0 text-t-primary text-center'>{t('conversation.welcome.title')}</p>
          </div>

          <AssistantSelectionArea
            selectedAssistantId={agentSelection.selectedAssistantId}
            assistants={agentSelection.assistants}
            localeKey={localeKey}
            group='providers'
            onSelectAssistant={handleSelectAssistant}
          />

          <GuidComposer
            composer={composer}
            focusRequestKey={navState?.focusPrefill && navState.prefillPrompt ? location.key : undefined}
          />

          <AssistantSelectionArea
            selectedAssistantId={agentSelection.selectedAssistantId}
            assistants={agentSelection.assistants}
            localeKey={localeKey}
            group='assistants'
            onSelectAssistant={handleSelectAssistant}
          />

          {selectedAssistantId && selectedAssistantPrompts.length > 0 ? (
            <div className='mt-18px w-full animate-fade-in ps-20px'>
              <div className={`${styles.assistantPromptHint} mb-10px text-start`}>
                {t('guid.promptExamplesHint', { defaultValue: 'Try these example prompts:' })}
              </div>
              <div className='flex flex-col gap-9px'>
                {selectedAssistantPrompts.map((prompt, index) => (
                  <Button
                    key={`${index}-${prompt}`}
                    type='text'
                    className='group !h-auto !w-full !border-none !bg-transparent !px-0 !py-6px !text-start !text-12.5px !text-t-secondary !whitespace-normal !break-words transition-colors hover:!bg-transparent hover:!text-t-primary'
                    onClick={() => {
                      guidInput.setInput(prompt);
                      guidInput.handleTextareaFocus();
                    }}
                  >
                    <span>{prompt}</span>
                    <ArrowRightUp
                      theme='outline'
                      size='13'
                      className='ms-6px inline-flex flex-shrink-0 align-[-1px] text-t-primary opacity-0 transition-opacity group-hover:opacity-100'
                    />
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <QuickActionButtons
          onOpenLink={openLink}
          inactiveBorderColor={inactiveBorderColor}
          activeShadow={activeShadow}
        />
      </div>
    </ConfigProvider>
  );
};

export default GuidPage;
