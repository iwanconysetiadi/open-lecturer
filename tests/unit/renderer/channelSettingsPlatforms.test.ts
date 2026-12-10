import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Platforms the Rust core accepts on `GET /api/channel/settings/:platform`
 * (`PluginType::from_str_opt` in open-lecturer-channel). Any other value is
 * answered with 400 "Invalid platform", so the UI must not request it.
 */
const CORE_CHANNEL_PLATFORMS = ['telegram', 'lark', 'dingtalk', 'weixin', 'slack', 'discord'];

const CHANNEL_MODAL = path.resolve(
  __dirname,
  '../../../packages/desktop/src/renderer/components/settings/SettingsModal/contents/channels/ChannelModalContent.tsx'
);

describe('channel settings platforms', () => {
  it('only requests backend channel settings for platforms the core supports', () => {
    const source = readFileSync(CHANNEL_MODAL, 'utf8');
    const requested = [...source.matchAll(/useChannelModelSelection\('([a-z]+)'\)/g)].map((match) => match[1]);

    expect(requested.length).toBeGreaterThan(0);
    expect(requested.filter((platform) => !CORE_CHANNEL_PLATFORMS.includes(platform))).toEqual([]);
  });
});
