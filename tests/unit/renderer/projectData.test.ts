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
  loadProjectArtifacts,
  loadProjectResourceCounts,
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

    const artifacts = loadProjectArtifacts('project-1', 'Untitled');
    expect(artifacts.map((artifact) => artifact.kind)).toEqual(['review', 'document', 'presentation']);
    expect(artifacts.find((artifact) => artifact.kind === 'document')?.wordCount).toBe(3);
    expect(loadProjectResourceCounts('project-1')).toEqual({ documents: 1, slides: 3, findings: 1 });
  });

  it('returns no artifacts for an empty project', () => {
    expect(loadProjectArtifacts('empty-project', 'Untitled')).toEqual([]);
  });
});
