/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('signalRendererReady', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('tells the main process only once', async () => {
    const signalRendererReady = vi.fn();
    vi.stubGlobal('window', { electronAPI: { signalRendererReady } });
    const mod = await import('@/renderer/utils/ui/rendererReady');

    mod.signalRendererReady();
    mod.signalRendererReady();

    expect(signalRendererReady).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('does nothing outside Electron', async () => {
    vi.stubGlobal('window', {});
    const mod = await import('@/renderer/utils/ui/rendererReady');

    expect(() => mod.signalRendererReady()).not.toThrow();
    vi.unstubAllGlobals();
  });
});
