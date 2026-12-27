/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { app, dialog, type BrowserWindow, type WebContents } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { RENDERER_CRASH_LOG_PREFIX } from '@/common/config/constants';

// 持久化文件：userData/renderer-recovery.json
const STATE_FILE = 'renderer-recovery.json';

// 同一崩溃窗口内的重载退避序列；超出后升级为整个应用重启。
export const RENDERER_RELOAD_BACKOFF_MS = [0, 1000, 3000];

// 距上次崩溃超过此时间后视作新一轮故障，重置重载计数。
export const RENDERER_CRASH_RESET_MS = 60 * 1000;

// 应用级自动重启的最小间隔；窗口内再次触发则放弃自动恢复，避免重启死循环。
export const RENDERER_RELAUNCH_THROTTLE_MS = 5 * 60 * 1000;

export type RendererCrashAction = { kind: 'reload'; delayMs: number } | { kind: 'relaunch' } | { kind: 'give-up' };

export interface RendererRecoveryPolicy {
  onCrash(reason: string): RendererCrashAction;
}

interface RecoveryState {
  lastRelaunchAt?: number;
}

function getStatePath(): string {
  return path.join(app.getPath('userData'), STATE_FILE);
}

function readState(): RecoveryState {
  try {
    const p = getStatePath();
    if (!fs.existsSync(p)) return {};
    const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'));
    return parsed && typeof parsed === 'object' ? (parsed as RecoveryState) : {};
  } catch {
    return {};
  }
}

function writeState(state: RecoveryState): void {
  try {
    fs.writeFileSync(getStatePath(), JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[RendererRecovery] Failed to write recovery state:', err);
  }
}

/**
 * Decides how to recover from a renderer `render-process-gone` event.
 *
 * Ordinary crashes get an in-place reload with backoff. A `launch-failed`
 * renderer can never be recovered by reloading (the process fails before it
 * starts — e.g. app files were replaced by an update while running), so it
 * escalates straight to an app relaunch. Relaunches are throttled through a
 * timestamp persisted in userData so a fresh process that still cannot launch
 * its renderer gives up instead of relaunch-looping.
 */
export function createRendererRecoveryPolicy(now: () => number = Date.now): RendererRecoveryPolicy {
  let attempts = 0;
  let lastCrashAt = 0;

  const escalate = (t: number): RendererCrashAction => {
    const state = readState();
    if (state.lastRelaunchAt && t - state.lastRelaunchAt < RENDERER_RELAUNCH_THROTTLE_MS) {
      return { kind: 'give-up' };
    }
    writeState({ ...state, lastRelaunchAt: t });
    return { kind: 'relaunch' };
  };

  return {
    onCrash(reason: string): RendererCrashAction {
      const t = now();
      if (t - lastCrashAt > RENDERER_CRASH_RESET_MS) attempts = 0;
      lastCrashAt = t;

      // Reloading spawns another renderer launch attempt, which hits the same
      // failure — retrying in-place would recreate the crash storm.
      if (reason === 'launch-failed') return escalate(t);

      if (attempts >= RENDERER_RELOAD_BACKOFF_MS.length) return escalate(t);
      const delayMs = RENDERER_RELOAD_BACKOFF_MS[attempts];
      attempts++;
      return { kind: 'reload', delayMs };
    },
  };
}

/**
 * Copy the renderer's crash report into the app log, so a blank or broken page
 * can be traced later. Other renderer console output is not forwarded, as it may
 * carry user data.
 */
export function logRendererCrashReports(webContents: WebContents): void {
  webContents.on('console-message', (event) => {
    if (event.message.startsWith(RENDERER_CRASH_LOG_PREFIX)) {
      console.error(event.message.slice(0, 4000));
    }
  });
}

/**
 * A frozen renderer cannot draw its own message, so ask from the main process
 * whether to reload or keep waiting. Reloading goes through the crash recovery,
 * because a hung page ignores an ordinary reload.
 */
export function offerReloadWhenUnresponsive(window: BrowserWindow, translate: (key: string) => string): void {
  let pending: AbortController | null = null;

  window.webContents.on('unresponsive', () => {
    console.warn('[Open Lecturer] Renderer became unresponsive');
    if (pending) return;
    const controller = new AbortController();
    pending = controller;

    void dialog
      .showMessageBox(window, {
        type: 'warning',
        title: translate('common.appError.hangTitle'),
        message: translate('common.appError.hangTitle'),
        detail: translate('common.appError.hangDetail'),
        buttons: [translate('common.reload'), translate('common.appError.wait')],
        defaultId: 1,
        cancelId: 1,
        signal: controller.signal,
      })
      .then(({ response }) => {
        pending = null;
        if (response === 0 && !window.isDestroyed()) window.webContents.forcefullyCrashRenderer();
      });
  });

  // The page came back on its own: take the question down.
  window.webContents.on('responsive', () => pending?.abort());
}
