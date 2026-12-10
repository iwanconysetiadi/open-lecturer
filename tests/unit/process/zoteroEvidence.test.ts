/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import { readResearchItems, searchSnapshot } from '@/process/resources/builtinMcp/zoteroEvidence';

const jsonResponse = (value: unknown, status = 200): Response =>
  new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const item = (key: string, title: string) => ({
  key,
  version: 4,
  data: { itemType: 'journalArticle', title },
});

describe('readResearchItems', () => {
  it('resolves selected items and reports keys Zotero cannot return', async () => {
    const request = vi.fn(async (path: string) => {
      const key = path.split('/').at(-1);
      if (key === 'MISSING1') return new Response('', { status: 404 });
      return jsonResponse(item(key ?? '', `Title ${key}`));
    });

    const result = await readResearchItems(request, ['ABCD1234', 'MISSING1']);

    expect(result.items.map((entry) => entry.key)).toEqual(['ABCD1234']);
    expect(result.missing).toEqual(['MISSING1']);
  });

  it('queries each unique key once', async () => {
    const request = vi.fn(async (path: string) => jsonResponse(item(path.split('/').at(-1) ?? '', 'Title')));

    await readResearchItems(request, ['ABCD1234', 'ABCD1234']);

    expect(request).toHaveBeenCalledTimes(1);
  });

  it('treats malformed item payloads as missing instead of throwing', async () => {
    const request = vi.fn(async () => jsonResponse({ unexpected: true }));

    const result = await readResearchItems(request, ['ABCD1234']);

    expect(result.items).toEqual([]);
    expect(result.missing).toEqual(['ABCD1234']);
  });
});

describe('searchSnapshot', () => {
  it('returns exact UTF-16 slices for bounded full-text search', () => {
    const content =
      'The first sentence introduces the topic. Natural ventilation reduces cooling demand in warm climates. The final sentence closes the discussion.';

    const matches = searchSnapshot(content, 'natural ventilation', 2);

    expect(matches.length).toBeGreaterThan(0);
    for (const match of matches) {
      expect(content.slice(match.start, match.end)).toBe(match.quote);
    }
    expect(matches[0]?.quote).toContain('Natural ventilation');
  });

  it('returns no snippets when the query has no content terms', () => {
    const content = 'A sufficiently long sentence that describes the study limitations clearly.';
    expect(searchSnapshot(content, 'apa itu ini', 3)).toEqual([]);
  });
});
