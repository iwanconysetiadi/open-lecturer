import { describe, expect, it } from 'vitest';
import { pickPopularModels, POPULAR_PLATFORM_VALUES } from '@/renderer/utils/model/popularModels';

describe('pickPopularModels', () => {
  it('picks one newest stable model per family and skips non-chat and dated snapshots', () => {
    const picked = pickPopularModels('OpenAI', [
      'gpt-5',
      'gpt-5.2',
      'gpt-5.2-mini',
      'gpt-5-2025-08-07',
      'gpt-4o',
      'gpt-4o-mini',
      'gpt-4o-audio-preview',
      'text-embedding-3-large',
      'dall-e-3',
      'o3',
      'o3-mini',
      'whisper-1',
    ]);
    expect(picked).toEqual(['gpt-5.2', 'gpt-4o', 'o3']);
  });

  it('prefers the newest version of each Claude family', () => {
    const picked = pickPopularModels('Anthropic', [
      'claude-sonnet-4-0',
      'claude-sonnet-4-5',
      'claude-sonnet-4-20250514',
      'claude-opus-4-1',
      'claude-haiku-4-5',
      'claude-3-haiku-20240307',
    ]);
    expect(picked).toEqual(['claude-opus-4-1', 'claude-sonnet-4-5', 'claude-haiku-4-5']);
  });

  it('falls back to the first few chat models when no known family matches', () => {
    const picked = pickPopularModels('OpenRouter', [
      'vendor/a',
      'vendor/b',
      'vendor/c',
      'vendor/d',
      'vendor/e',
      'vendor/f',
    ]);
    expect(picked).toEqual(['vendor/a', 'vendor/b', 'vendor/c', 'vendor/d', 'vendor/e']);
  });

  it('returns nothing when the provider has no chat model', () => {
    expect(pickPopularModels('OpenAI', ['gpt-image-1', 'text-embedding-3-small'])).toEqual([]);
  });

  it('keeps a short, fixed list of popular platforms', () => {
    expect(POPULAR_PLATFORM_VALUES.length).toBeLessThanOrEqual(6);
  });
});
