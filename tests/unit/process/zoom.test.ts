import { describe, expect, it, vi } from 'vitest';
import type { BrowserWindow } from 'electron';

vi.mock('electron', () => ({
  app: { on: vi.fn(), quit: vi.fn() },
  BrowserWindow: { getAllWindows: () => [] },
}));

import { initializeZoomFactor, setZoomFactor, setupZoomForWindow } from '@process/utils/zoom';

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
    expect(setZoom).toHaveBeenCalledWith(1);

    setZoomFactor(1.1);
    listeners.get('did-finish-load')?.[0]?.();

    expect(setZoom).toHaveBeenLastCalledWith(1.1);
    expect(setZoom).toHaveBeenCalledTimes(2);
  });

  it('reapplies the stored zoom after an in-page route change', () => {
    const { win, setZoom, listeners } = createWindow();

    setupZoomForWindow(win);
    setZoomFactor(1.1);
    listeners.get('did-navigate-in-page')?.[0]?.();

    expect(setZoom).toHaveBeenLastCalledWith(1.1);
  });

  it('treats the legacy 95% value as unset and keeps explicit choices', () => {
    expect(initializeZoomFactor(0.95)).toBe(1);
    expect(initializeZoomFactor(1.15)).toBe(1.15);
  });
});
