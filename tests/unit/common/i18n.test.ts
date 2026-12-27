/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { normalizeLanguageCode, DEFAULT_LANGUAGE } from '@/common/config/i18n';
import { createInstance } from 'i18next';
import i18nConfig from '@/common/config/i18n-config.json';
import indonesian from '@renderer/services/i18n/locales/id-ID';
import english from '@renderer/services/i18n/locales/en-US';

const completedModules = [
  'agentMode',
  'update',
  'fileSelection',
  'preview',
  'messages',
  'mcp',
  'acp',
  'codex',
  'tools',
  'google',
  'cron',
  'guid',
  'agent',
  'team',
  'pet',
] as const;

function translationStrings(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value };
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, child]) =>
      Object.entries(translationStrings(child, prefix ? `${prefix}.${key}` : key))
    )
  );
}

function interpolationTokens(values: Record<string, string>) {
  return Object.entries(values)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([key, text]) => [key, [...text.matchAll(/{{.*?}}/g)].map(([token]) => token).toSorted()]);
}

describe('Indonesian locale modules', () => {
  it('registers every configured module in the runtime locale index', () => {
    expect(Object.keys(indonesian).toSorted()).toEqual(i18nConfig.modules.toSorted());
  });

  it.each(completedModules)('preserves all reference keys and placeholders in %s', (module) => {
    const reference = translationStrings(english[module]);
    const localized = translationStrings(indonesian[module]);
    expect(Object.keys(localized).toSorted()).toEqual(Object.keys(reference).toSorted());
    expect(interpolationTokens(localized)).toEqual(interpolationTokens(reference));
    expect(Object.values(localized).every((text) => text.trim().length > 0)).toBe(true);
  });

  it('loads Indonesian messages and interpolates dynamic values', async () => {
    const instance = createInstance();
    await instance.init({
      lng: 'id-ID',
      fallbackLng: 'en-US',
      resources: { 'id-ID': { translation: indonesian }, 'en-US': { translation: english } },
    });
    expect(instance.t('fileSelection.selectFile')).toBe('Pilih File');
    expect(instance.t('messages.export.saveSuccess', { path: 'results.csv' })).toBe(
      'Percakapan diekspor ke: results.csv'
    );
    expect(instance.t('team.work.queued', { count: 3 })).toBe('3 dalam antrean');
  });

  it('keeps the English fallback for an untranslated existing key', async () => {
    // Indonesian is fully translated now, so simulate a key that has not been translated yet.
    const { title: _omitted, ...untranslatedWelcome } = indonesian.conversation.welcome;
    const partialIndonesian = {
      ...indonesian,
      conversation: { ...indonesian.conversation, welcome: untranslatedWelcome },
    };
    const instance = createInstance();
    await instance.init({
      lng: 'id-ID',
      fallbackLng: 'en-US',
      resources: { 'id-ID': { translation: partialIndonesian }, 'en-US': { translation: english } },
    });
    expect(instance.t('conversation.welcome.title')).toBe(english.conversation.welcome.title);
  });
});

describe('i18n', () => {
  describe('normalizeLanguageCode', () => {
    it('passes through exact supported tags', () => {
      expect(normalizeLanguageCode('en-US')).toBe('en-US');
      expect(normalizeLanguageCode('zh-CN')).toBe('zh-CN');
      expect(normalizeLanguageCode('de-DE')).toBe('de-DE');
      expect(normalizeLanguageCode('fa-IR')).toBe('fa-IR');
    });

    it('normalizes underscores to hyphens', () => {
      expect(normalizeLanguageCode('de_DE')).toBe('de-DE');
      expect(normalizeLanguageCode('fa_IR')).toBe('fa-IR');
      expect(normalizeLanguageCode('pt_BR')).toBe('pt-BR');
    });

    it('resolves base language codes to their supported region', () => {
      expect(normalizeLanguageCode('zh')).toBe('zh-CN');
    });

    it('maps Traditional-script regions and Hant tags to zh-TW, not Simplified', () => {
      expect(normalizeLanguageCode('zh-HK')).toBe('zh-TW');
      expect(normalizeLanguageCode('zh-MO')).toBe('zh-TW');
      expect(normalizeLanguageCode('zh_HK')).toBe('zh-TW');
      expect(normalizeLanguageCode('zh-Hant')).toBe('zh-TW');
      expect(normalizeLanguageCode('zh-Hant-HK')).toBe('zh-TW');
      expect(normalizeLanguageCode('zh-Hans-SG')).toBe('zh-CN');
      expect(normalizeLanguageCode('zh-SG')).toBe('zh-CN');
      expect(normalizeLanguageCode('ja')).toBe('ja-JP');
      expect(normalizeLanguageCode('ko')).toBe('ko-KR');
      expect(normalizeLanguageCode('tr')).toBe('tr-TR');
      expect(normalizeLanguageCode('ru')).toBe('ru-RU');
      expect(normalizeLanguageCode('uk')).toBe('uk-UA');
      expect(normalizeLanguageCode('pt')).toBe('pt-BR');
      expect(normalizeLanguageCode('de')).toBe('de-DE');
      expect(normalizeLanguageCode('es')).toBe('es-ES');
      expect(normalizeLanguageCode('fr')).toBe('fr-FR');
      expect(normalizeLanguageCode('fa')).toBe('fa-IR');
    });

    it('resolves German regional variants to de-DE', () => {
      expect(normalizeLanguageCode('de-AT')).toBe('de-DE');
      expect(normalizeLanguageCode('de-CH')).toBe('de-DE');
    });

    it('falls back to the default language for unsupported codes', () => {
      expect(normalizeLanguageCode('it')).toBe(DEFAULT_LANGUAGE);
      expect(normalizeLanguageCode('')).toBe(DEFAULT_LANGUAGE);
    });
  });
});
