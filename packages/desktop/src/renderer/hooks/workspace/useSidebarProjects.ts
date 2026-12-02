import { useMemo } from 'react';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { TChatConversation } from '@/common/config/storage';

export type SidebarProject = {
  projectId: string;
  name: string;
  workspace?: string | null;
  conversations: TChatConversation[];
};

/** Real project groups from the sidebar read model. */
export function useSidebarProjects() {
  const { data, isLoading, error, mutate } = useSWR('sidebar/projects', () =>
    ipcBridge.sidebar.get.invoke({ limit: 100 })
  );

  const projects = useMemo<SidebarProject[]>(() => {
    const result: SidebarProject[] = [];
    for (const group of data?.groups ?? []) {
      if (group.scope.type !== 'project') continue;
      const conversations: TChatConversation[] = [];
      for (const item of group.items) {
        if (item.type === 'conversation') conversations.push(item.conversation);
      }
      result.push({
        projectId: group.scope.project_id,
        name: group.scope.name,
        workspace: group.scope.workspace,
        conversations,
      });
    }
    return result;
  }, [data]);

  return { projects, isLoading, error, mutate };
}
