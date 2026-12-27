/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { countModelHealth } from '@/renderer/components/settings/SettingsModal/contents/modelHealthStats';

const health = (status: 'healthy' | 'unhealthy') => ({ status, last_check: 1 });

describe('countModelHealth', () => {
  it('counts the unhealthy models that are listed', () => {
    const counts = countModelHealth({
      models: ['gemini-3.8-flash', 'gemini-2.5-pro', 'gemini-2.5-flash'],
      model_health: {
        'gemini-2.5-pro': health('unhealthy'),
        'gemini-3.8-flash': health('unhealthy'),
        'gemini-2.5-flash': health('healthy'),
      },
    });
    expect(counts).toEqual({ healthy: 1, failing: 2 });
  });

  it('ignores stale health entries of models that are no longer listed', () => {
    const counts = countModelHealth({
      models: ['hy4-flash', 'deepseek-v4.1-flash:netra'],
      model_health: {
        'deepseek-v4.1-flash:night': health('unhealthy'),
        'hy4-flash': health('healthy'),
        'deepseek-v4.1-flash:netra': health('healthy'),
      },
    });
    expect(counts).toEqual({ healthy: 2, failing: 0 });
  });

  it('returns zero counts when there is no model list or health data', () => {
    expect(countModelHealth({})).toEqual({ healthy: 0, failing: 0 });
    expect(countModelHealth({ models: ['a'] })).toEqual({ healthy: 0, failing: 0 });
  });
});
