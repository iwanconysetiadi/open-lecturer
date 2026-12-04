/**
 * @vitest-environment jsdom
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it } from 'vitest';
import type { TChatConversation } from '@/common/config/storage';
import {
  inferProjectKind,
  latestConversation,
  latestProjectFiles,
  loadProjectResourceCounts,
  projectTeamFromConversations,
  workspacePath,
} from '@/renderer/pages/projects/projectData';
import { saveFindings } from '@/renderer/pages/review/reviewStore';
import { saveDocuments } from '@/renderer/pages/writing/documentStore';

const conversation = (id: string, name: string, modified_at: number) =>
  ({ id, name, modified_at }) as TChatConversation;

describe('projectData', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('infers the project kind from the project and conversation names', () => {
    expect(inferProjectKind('Fiber Sensor Research', [])).toBe('research');
    expect(inferProjectKind('Semester teaching materials', [])).toBe('teaching');
    expect(inferProjectKind('Manuscript revision', [])).toBe('manuscript');
    expect(inferProjectKind('Quarterly budget', [])).toBe('project');
  });

  it('returns the most recently modified conversation', () => {
    const latest = latestConversation([
      conversation('a', 'Older', 10),
      conversation('b', 'Newer', 30),
      conversation('c', 'Middle', 20),
    ]);
    expect(latest?.id).toBe('b');
  });

  it('returns the four most recently modified project artifacts', () => {
    const files = [
      { relativePath: 'old.pdf', lastModified: 1 },
      { relativePath: 'new.csv', lastModified: 5 },
      { relativePath: 'middle.tex', lastModified: 3 },
      { relativePath: 'newest.png', lastModified: 8 },
      { relativePath: 'next.json', lastModified: 7 },
      { relativePath: 'fourth.md', lastModified: 6 },
    ];

    expect(latestProjectFiles(files, 4).map(({ relativePath }) => relativePath)).toEqual([
      'newest.png',
      'next.json',
      'fourth.md',
      'new.csv',
    ]);
  });

  it('shows distinct assistants involved in project conversations', () => {
    const assistant = { id: 'risa', source: 'builtin', name: 'Risa', avatar: '📝', backend: 'openai' };
    const team = projectTeamFromConversations([
      { ...conversation('a', 'Chapter review', 10), assistant },
      { ...conversation('b', 'Outline revision', 20), assistant },
      conversation('c', 'No assistant metadata', 30),
    ]);

    expect(team).toHaveLength(1);
    expect(team[0].name).toBe('Risa');
    expect(team[0].conversations.map(({ id }) => id)).toEqual(['a', 'b']);
  });

  it('prefers the project root display path over its stored file URI', () => {
    const detail = {
      explorer: { entries: [{ role: 'workspace', display_path: 'D:\\Optika' }] },
    } as Parameters<typeof workspacePath>[0];

    expect(workspacePath(detail, 'file:///D:/wrong-path')).toBe('D:\\Optika');
  });

  it('converts a stored Windows file URI to a filesystem path when project metadata is unavailable', () => {
    expect(workspacePath(undefined, 'file:///D:/Open%20Lecturer')).toBe('D:\\Open Lecturer');
  });

  it('collects project-scoped artifacts from existing local stores', () => {
    saveDocuments('project-1', [
      {
        id: 'doc-1',
        title: 'Home UI spec',
        markdown: 'one two three',
        references: [],
        createdAt: 1,
        updatedAt: 10,
      },
    ]);
    saveFindings('project-1', [
      {
        id: 'finding-1',
        sourceId: 'doc-1',
        location: 'intro',
        severity: 'warning',
        evidence: 'Claim needs support',
        suggestion: 'Add a citation',
        status: 'open',
        createdAt: 20,
      },
    ]);
    localStorage.setItem(
      'presentation-deck-v2:project-1',
      JSON.stringify({
        title: 'Project deck',
        audience: '',
        slides: [
          { id: 's1', layout: 'title', title: '', content: [], notes: '' },
          { id: 's2', layout: 'content', title: '', content: [], notes: '' },
          { id: 's3', layout: 'content', title: '', content: [], notes: '' },
        ],
      })
    );

    expect(loadProjectResourceCounts('project-1')).toEqual({ documents: 1, slides: 3, findings: 1 });
  });

  it('returns zero resource counts for an empty project', () => {
    expect(loadProjectResourceCounts('empty-project')).toEqual({ documents: 0, slides: 0, findings: 0 });
  });
});
