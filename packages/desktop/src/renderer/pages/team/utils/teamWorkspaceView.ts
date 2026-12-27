export type TeamWorkspaceView = {
  workspacePath: string;
  workspaceEnabled: boolean;
  isTemporaryWorkspace: boolean;
};

const TEMP_WORKSPACE_PATTERN = /(?:^|[/\\])conversations[/\\](?:team-temp-|[^/\\]+-temp-)[^/\\]*$/;
// `{date} {label} ({id})`, the folder the app makes for work without a project.
const CHAT_FOLDER_PATTERN = /(?:^|[/\\])\d{4}-\d{2}-\d{2} [^/\\]+ \([0-9a-f]{8}\)$/;

function cleanWorkspace(value?: string): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function isTemporaryTeamWorkspacePath(workspacePath: string): boolean {
  return TEMP_WORKSPACE_PATTERN.test(workspacePath) || CHAT_FOLDER_PATTERN.test(workspacePath);
}

export function resolveTeamWorkspaceView(teamWorkspace?: string, leaderWorkspace?: string): TeamWorkspaceView {
  const normalizedTeamWorkspace = cleanWorkspace(teamWorkspace);
  const normalizedLeaderWorkspace = cleanWorkspace(leaderWorkspace);
  const workspacePath = normalizedTeamWorkspace || normalizedLeaderWorkspace;
  return {
    workspacePath,
    workspaceEnabled: workspacePath.length > 0,
    isTemporaryWorkspace: !normalizedTeamWorkspace || isTemporaryTeamWorkspacePath(normalizedTeamWorkspace),
  };
}
