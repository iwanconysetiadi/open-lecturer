/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';

/** Quick reactions offered on hover. */
export const GROUP_CHAT_REACTIONS = ['👍', '✅', '👀', '🎉', '❤️', '🙏'] as const;

type ReactionMap = Record<string, string[]>;

const storageKey = (team_id: string): string => `team-chat-reactions-${team_id}`;

const read = (team_id: string): ReactionMap => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(team_id)) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as ReactionMap) : {};
  } catch {
    return {};
  }
};

/**
 * The user's own emoji reactions to group-chat messages. They live in this
 * browser only (the backend has no reactions), so agents never see them.
 */
export function useGroupChatReactions(team_id: string): {
  reactionsOf: (messageId: string) => string[];
  toggle: (messageId: string, emoji: string) => void;
} {
  const [reactions, setReactions] = useState<ReactionMap>(() => read(team_id));

  const toggle = useCallback(
    (messageId: string, emoji: string) => {
      setReactions((current) => {
        const existing = current[messageId] ?? [];
        const nextForMessage = existing.includes(emoji)
          ? existing.filter((item) => item !== emoji)
          : [...existing, emoji];
        const next = { ...current };
        if (nextForMessage.length === 0) delete next[messageId];
        else next[messageId] = nextForMessage;
        try {
          localStorage.setItem(storageKey(team_id), JSON.stringify(next));
        } catch {
          // storage unavailable: the reaction still shows for this session
        }
        return next;
      });
    },
    [team_id]
  );

  const reactionsOf = useCallback((messageId: string) => reactions[messageId] ?? [], [reactions]);
  return { reactionsOf, toggle };
}
