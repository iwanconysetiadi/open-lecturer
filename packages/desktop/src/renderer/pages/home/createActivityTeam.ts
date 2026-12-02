import { ipcBridge } from '@/common';
import type { TeamAssistantInput } from '@/common/adapter/teamMapper';
import { assistantRuntimeKey, type Assistant } from '@/common/types/agent/assistantTypes';
import type { TTeam } from '@/common/types/team/teamTypes';
import { resolveDefaultTeamAgentModel } from '@renderer/pages/team/components/teamCreateModelResolver';
import { resolveAssistantName } from '@renderer/utils/model/assistantDisplay';

export const NORA_ASSISTANT_ID = 'open-lecturer-assistant';

type CreateActivityTeamParams = {
  name: string;
  assistantIds: string[];
  assistants: Assistant[];
  locale: string;
  userId: string;
  workspace: string;
};

/**
 * Create a team for an activity-map entry: Nora leads and every distinct
 * assistant referenced by the activity's stages joins as a teammate.
 */
export async function createActivityTeam({
  name,
  assistantIds,
  assistants,
  locale,
  userId,
  workspace,
}: CreateActivityTeamParams): Promise<TTeam> {
  const byId = new Map(assistants.map((assistant) => [assistant.id, assistant]));
  const nameFor = (assistantId: string) =>
    resolveAssistantName(byId.get(assistantId), locale, assistantId === NORA_ASSISTANT_ID ? 'Nora' : assistantId);

  const memberIds = Array.from(new Set(assistantIds.filter((id) => id && id !== NORA_ASSISTANT_ID)));
  const allIds = [NORA_ASSISTANT_ID, ...memberIds];

  const models = await Promise.all(
    allIds.map(async (assistantId) => {
      const assistant = byId.get(assistantId);
      try {
        return await resolveDefaultTeamAgentModel({
          assistant_id: assistantId,
          assistant_backend: assistant ? assistantRuntimeKey(assistant) : undefined,
        });
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error(`${nameFor(assistantId)}: ${detail}`, { cause: error });
      }
    })
  );

  const agents: TeamAssistantInput[] = allIds.map((assistantId, index) => ({
    role: index === 0 ? 'leader' : 'teammate',
    assistant_name: nameFor(assistantId),
    assistant_id: assistantId,
    model: models[index],
  }));

  const team = await ipcBridge.team.create.invoke({
    user_id: userId,
    name,
    workspace,
    workspace_mode: 'shared',
    agents,
  });

  // The platform bridge swallows provider errors and returns a sentinel object.
  const result = team as unknown as { __bridgeError?: boolean; message?: string };
  if (result.__bridgeError) {
    throw new Error(result.message || 'Team creation failed');
  }

  return team;
}
