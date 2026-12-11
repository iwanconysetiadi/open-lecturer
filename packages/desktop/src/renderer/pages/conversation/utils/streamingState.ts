/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { useSyncExternalStore } from 'react';

// Which conversations currently have an answer being produced. Platform hooks publish
// their running state here so message components can show live-only affordances
// (typing caret, held-back partial blocks) without prop drilling through the list.
const streaming = new Set<string>();
const listeners = new Set<() => void>();

export const setConversationStreaming = (conversationId: string, value: boolean): void => {
  if (streaming.has(conversationId) === value) return;
  if (value) streaming.add(conversationId);
  else streaming.delete(conversationId);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useIsConversationStreaming = (conversationId: string | undefined): boolean =>
  useSyncExternalStore(subscribe, () => (conversationId ? streaming.has(conversationId) : false));
