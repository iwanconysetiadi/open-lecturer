/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  describeDevTaskbarEntry,
  registerWindowsAppUserModelId,
  WINDOWS_APP_USER_MODEL_ID,
} from '@/process/startup/windowsAppUserModelId';

const makeApp = (isPackaged: boolean) => ({
  isPackaged,
  setAppUserModelId: vi.fn(),
});

describe('registerWindowsAppUserModelId', () => {
  it('registers the electron-builder appId on packaged win32 builds', () => {
    const app = makeApp(true);
    registerWindowsAppUserModelId({ app, platform: 'win32', execPath: 'C:\\app\\Open Lecturer.exe' });
    expect(app.setAppUserModelId).toHaveBeenCalledTimes(1);
    expect(app.setAppUserModelId).toHaveBeenCalledWith(WINDOWS_APP_USER_MODEL_ID);
  });

  it('registers process.execPath on win32 development builds', () => {
    const app = makeApp(false);
    registerWindowsAppUserModelId({ app, platform: 'win32', execPath: 'C:\\dev\\electron.exe' });
    expect(app.setAppUserModelId).toHaveBeenCalledTimes(1);
    expect(app.setAppUserModelId).toHaveBeenCalledWith('C:\\dev\\electron.exe');
  });

  it('does not register on non-win32 platforms', () => {
    const app = makeApp(true);
    registerWindowsAppUserModelId({ app, platform: 'darwin', execPath: '/usr/local/bin/electron' });
    expect(app.setAppUserModelId).not.toHaveBeenCalled();
  });

  it('stays in sync with the appId in electron-builder.yml', () => {
    const ymlPath = path.resolve(__dirname, '../../../../packages/desktop/electron-builder.yml');
    const yml = fs.readFileSync(ymlPath, 'utf8');
    const match = yml.match(/^appId:\s*(\S+)\s*$/m);
    expect(match?.[1]).toBe(WINDOWS_APP_USER_MODEL_ID);
  });
});

describe('describeDevTaskbarEntry', () => {
  const base = {
    platform: 'win32' as NodeJS.Platform,
    isPackaged: false,
    execPath: 'C:\\dev\\electron.exe',
    appPath: 'D:\\work\\desktop',
    iconPath: 'D:\\work\\resources\\app.ico',
  };

  it('names a development window and gives it the app icon instead of the Electron one', () => {
    expect(describeDevTaskbarEntry(base)).toEqual({
      appId: `${WINDOWS_APP_USER_MODEL_ID}.dev`,
      appIconPath: base.iconPath,
      appIconIndex: 0,
      relaunchCommand: '"C:\\dev\\electron.exe" "D:\\work\\desktop"',
      relaunchDisplayName: 'Open Lecturer (Dev)',
    });
  });

  it('leaves installed builds and other platforms alone', () => {
    expect(describeDevTaskbarEntry({ ...base, isPackaged: true })).toBeNull();
    expect(describeDevTaskbarEntry({ ...base, platform: 'linux' })).toBeNull();
  });
});
