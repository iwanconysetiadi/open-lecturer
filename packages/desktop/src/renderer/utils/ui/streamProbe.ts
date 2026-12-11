/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Dev-only probe that measures how the backend delivers streamed answer text.
 * Enable with `localStorage.setItem('streamProbe', '1')` and reload; one summary
 * line per answer is printed to the console when its turn finishes.
 */

type Stats = { platform: string; first: number; last: number; chunks: number; chars: number; maxGap: number };

const stats = new Map<string, Stats>();

const enabled = (): boolean => {
  try {
    return localStorage.getItem('streamProbe') === '1';
  } catch {
    return false;
  }
};

const chunkLength = (payload: unknown): number => {
  if (typeof payload === 'string') return payload.length;
  if (typeof payload === 'object' && payload !== null && 'content' in payload) {
    const content = (payload as { content?: unknown }).content;
    return typeof content === 'string' ? content.length : 0;
  }
  return 0;
};

/** Record one text chunk of an answer. */
export const probeChunk = (platform: string, msgId: string | undefined, payload: unknown): void => {
  if (!msgId || !enabled()) return;
  const length = chunkLength(payload);
  if (!length) return;
  const now = performance.now();
  const entry = stats.get(msgId);
  if (!entry) {
    stats.set(msgId, { platform, first: now, last: now, chunks: 1, chars: length, maxGap: 0 });
    return;
  }
  entry.maxGap = Math.max(entry.maxGap, now - entry.last);
  entry.last = now;
  entry.chunks += 1;
  entry.chars += length;
};

/** Print and clear the summaries collected so far (call when a turn finishes). */
export const probeFlush = (): void => {
  if (!stats.size) return;
  for (const [msgId, s] of stats) {
    const seconds = (s.last - s.first) / 1000;
    console.info(
      `[streamProbe] ${s.platform} ${msgId.slice(0, 8)}: ${s.chunks} chunks, ${s.chars} chars, ` +
        `avg ${(s.chars / s.chunks).toFixed(1)} chars/chunk, ${seconds ? (s.chunks / seconds).toFixed(1) : '-'} chunks/s, ` +
        `longest gap ${s.maxGap.toFixed(0)} ms, span ${seconds.toFixed(1)} s`
    );
  }
  stats.clear();
};
