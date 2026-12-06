import { describe, expect, it, vi } from 'vitest';
import type { BrowserWindow } from 'electron';

vi.mock('electron', () => ({
  app: { on: vi.fn(), quit: vi.fn() },
  BrowserWindow: { getAllWindows: () => [] },
}));

import { setZoomFactor, setupZoomForWindow } from '@process/utils/zoom';

function createWindow() {
  const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const setZoom = vi.fn();
  const win = {
    webContents: {
      setZoomFactor: setZoom,
      on: (event: string, callback: (...args: unknown[]) => void) => {
        const current = listeners.get(event) ?? [];
        current.push(callback);
        listeners.set(event, current);
      },
    },
  } as unknown as BrowserWindow;

  return { win, setZoom, listeners };
}

describe('setupZoomForWindow', () => {
  it('reapplies the stored zoom factor after a renderer reload', () => {
    const { win, setZoom, listeners } = createWindow();

    setupZoomForWindow(win);
    expect(setZoom).toHaveBeenCalledWith(0.95);

    setZoomFactor(1.1);
    listeners.get('did-finish-load')?.[0]?.();

    expect(setZoom).toHaveBeenLastCalledWith(1.1);
    expect(setZoom).toHaveBeenCalledTimes(2);
  });
});
