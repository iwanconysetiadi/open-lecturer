import { describe, expect, it } from 'vitest';
import { supplementImageModels } from '@/renderer/hooks/agent/useConfigModelListWithImage';

describe('supplementImageModels', () => {
  it('adds a Gemini image model when the official endpoint is written out explicitly', () => {
    const [provider] = supplementImageModels([
      { platform: 'gemini', base_url: 'https://generativelanguage.googleapis.com', models: ['gemini-2.5-flash'] },
    ]);
    expect(provider.models).toContain('gemini-2.5-flash-image');
  });

  it('still adds it when the base URL is blank', () => {
    const [provider] = supplementImageModels([{ platform: 'gemini', base_url: '', models: ['gemini-2.5-flash'] }]);
    expect(provider.models).toContain('gemini-2.5-flash-image');
  });

  it('does not add one to a Gemini-compatible proxy or when an image model already exists', () => {
    const [proxy, ready] = supplementImageModels([
      { platform: 'gemini', base_url: 'https://my-proxy.example.com', models: ['gemini-2.5-flash'] },
      { platform: 'gemini', base_url: '', models: ['gemini-3-pro-image'] },
    ]);
    expect(proxy.models).toEqual(['gemini-2.5-flash']);
    expect(ready.models).toEqual(['gemini-3-pro-image']);
  });

  it('does not mutate its input', () => {
    const input = [{ platform: 'gemini', base_url: '', models: ['gemini-2.5-flash'] }];
    supplementImageModels(input);
    expect(input[0].models).toEqual(['gemini-2.5-flash']);
  });
});
