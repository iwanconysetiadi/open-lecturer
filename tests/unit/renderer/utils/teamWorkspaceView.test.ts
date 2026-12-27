import { describe, expect, it } from 'vitest';
import { resolveTeamWorkspaceView } from '@/renderer/pages/team/utils/teamWorkspaceView';

describe('resolveTeamWorkspaceView', () => {
  it('prefers teams.workspace over leader fallback', () => {
    const view = resolveTeamWorkspaceView('/project/app', '/tmp/leader');
    expect(view.workspacePath).toBe('/project/app');
    expect(view.workspaceEnabled).toBe(true);
    expect(view.isTemporaryWorkspace).toBe(false);
  });

  it('uses leader workspace only as display fallback for legacy empty teams.workspace', () => {
    const view = resolveTeamWorkspaceView('', '/tmp/lecturer/conversations/acp-temp-leader');
    expect(view.workspacePath).toBe('/tmp/lecturer/conversations/acp-temp-leader');
    expect(view.workspaceEnabled).toBe(true);
    expect(view.isTemporaryWorkspace).toBe(true);
  });

  it('marks Team-scoped temp workspace as temporary even when teams.workspace is non-empty', () => {
    const view = resolveTeamWorkspaceView('/tmp/lecturer/conversations/team-temp-team123', '');
    expect(view.workspacePath).toBe('/tmp/lecturer/conversations/team-temp-team123');
    expect(view.workspaceEnabled).toBe(true);
    expect(view.isTemporaryWorkspace).toBe(true);
  });

  it('marks per-conversation temp workspace as temporary for compatibility display', () => {
    const view = resolveTeamWorkspaceView('/tmp/lecturer/conversations/acp-temp-conv123', '');
    expect(view.isTemporaryWorkspace).toBe(true);
  });

  it.each([
    'C:\\Users\\a\\Documents\\Open Lecturer\\Chat\\2026-12-26 Tim (1bc7781d)',
    '/home/a/Chat/2026-12-26 Lita (0a1b2c3d)',
  ])('marks a chat folder as temporary: %s', (path) => {
    expect(resolveTeamWorkspaceView(path, '').isTemporaryWorkspace).toBe(true);
  });

  it('keeps an ordinary dated folder as a chosen workspace', () => {
    expect(resolveTeamWorkspaceView('/home/a/2026-12-26 Rapat (final)', '').isTemporaryWorkspace).toBe(false);
  });
});
