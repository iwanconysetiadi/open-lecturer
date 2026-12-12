/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

/** Providers offered as one-click choices when adding a model provider. Values match MODEL_PLATFORMS. */
export const POPULAR_PLATFORM_VALUES = [
  'OpenAI',
  'Anthropic',
  'gemini',
  'DeepSeek',
  'OpenRouter',
  'OpenCode Go',
] as const;

/** Model families to prefer per platform, in display order. One model (the newest) is picked per family. */
const POPULAR_FAMILIES: Record<string, string[]> = {
  OpenAI: ['gpt-5', 'gpt-4.1', 'gpt-4o', 'o3', 'o4'],
  Anthropic: ['claude-opus', 'claude-sonnet', 'claude-haiku'],
  gemini: ['gemini-3', 'gemini-2.5-pro', 'gemini-2.5-flash'],
  DeepSeek: ['deepseek-chat', 'deepseek-reasoner'],
  OpenRouter: ['anthropic/claude-sonnet', 'openai/gpt-5', 'google/gemini-2.5-pro', 'deepseek/deepseek-chat'],
};

/** Not usable as a chat model, or a dated/experimental snapshot rather than a stable alias. */
const NOT_CHAT = /(embed|tts|whisper|audio|realtime|transcribe|moderation|image|dall|rerank|search|computer-use)/i;
const SNAPSHOT = /(\d{4}-\d{2}-\d{2}|-\d{8}$|-\d{4}$|preview|-exp|beta)/i;

const MAX_FALLBACK = 5;

/** Numeric version after the family name ("gpt-5.2-mini" → [5.2 parts]); dates and IDs are ignored. */
const versionAfter = (name: string, family: string): number[] =>
  (name.slice(family.length).match(/\d+/g) ?? [])
    .map(Number)
    .filter((n) => n < 100)
    .slice(0, 3);

const compareVersionsDesc = (a: number[], b: number[]): number => {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (b[i] ?? -1) - (a[i] ?? -1);
    if (diff !== 0) return diff;
  }
  return 0;
};

/**
 * Choose a short list of popular chat models from everything a provider offers, so a new user
 * starts with a handful of sensible options instead of hundreds. One newest stable model per
 * family; when no known family matches, the first few chat models are used.
 */
export const pickPopularModels = (platformValue: string, available: string[]): string[] => {
  const chat = available.filter((name) => !NOT_CHAT.test(name));
  const stable = chat.filter((name) => !SNAPSHOT.test(name));
  const pool = stable.length > 0 ? stable : chat;

  const picked: string[] = [];
  for (const family of POPULAR_FAMILIES[platformValue] ?? []) {
    const candidates = pool.filter((name) => name.toLowerCase().startsWith(family.toLowerCase()));
    if (candidates.length === 0) continue;
    const best = candidates.toSorted(
      (a, b) => compareVersionsDesc(versionAfter(a, family), versionAfter(b, family)) || a.length - b.length
    )[0];
    if (!picked.includes(best)) picked.push(best);
  }
  return picked.length > 0 ? picked : pool.slice(0, MAX_FALLBACK);
};
