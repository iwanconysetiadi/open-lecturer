import { useMemo } from 'react';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { TChatConversation } from '@/common/config/storage';

/** Most recent conversations, newest first. */
export function useRecentConversations(limit = 12) {
  const { data, isLoading, error, mutate } = useSWR(['conversations/recent', limit], () =>
    ipcBridge.database.getUserConversations.invoke({ limit })
  );

  const conversations = useMemo<TChatConversation[]>(() => {
    const items = data?.items ?? [];
    return items.toSorted((a, b) => b.modified_at - a.modified_at);
  }, [data]);

  return { conversations, total: data?.total ?? 0, isLoading, error, mutate };
}
