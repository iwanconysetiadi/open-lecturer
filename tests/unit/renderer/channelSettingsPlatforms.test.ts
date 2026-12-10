import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Platforms the Rust core accepts on `GET /api/channel/settings/:platform`
 * (`PluginType::from_str_opt` in open-lecturer-channel). Any other value is
 * answered with 400 "Invalid platform", so the UI must not request it.
 */
const CORE_CHANNEL_PLATFORMS = new Set(['telegram', 'lark', 'dingtalk', 'weixin', 'slack', 'discord']);

const CHANNEL_MODAL = path.resolve(
  __dirname,
  '../../../packages/desktop/src/renderer/components/settings/SettingsModal/contents/channels/ChannelModalContent.tsx'
);

const CONFIG_MIGRATION = path.resolve(__dirname, '../../../packages/desktop/src/common/config/configMigration.ts');

describe('channel settings platforms', () => {
  it('only migrates legacy channel settings for platforms the core supports', () => {
    const source = readFileSync(CONFIG_MIGRATION, 'utf8');
    const declaration = source.match(/const LEGACY_CHANNEL_PLATFORMS = \[([^\]]+)\]/);
    expect(declaration).not.toBeNull();
    const platforms = [...declaration![1].matchAll(/'([a-z]+)'/g)].map((match) => match[1]);

    expect(platforms.length).toBeGreaterThan(0);
    expect(platforms.filter((platform) => !CORE_CHANNEL_PLATFORMS.has(platform))).toEqual([]);
  });

  it('only requests backend channel settings for platforms the core supports', () => {
    const source = readFileSync(CHANNEL_MODAL, 'utf8');
    const requested = [...source.matchAll(/useChannelModelSelection\('([a-z]+)'\)/g)].map((match) => match[1]);

    expect(requested.length).toBeGreaterThan(0);
    expect(requested.filter((platform) => !CORE_CHANNEL_PLATFORMS.has(platform))).toEqual([]);
  });
});
