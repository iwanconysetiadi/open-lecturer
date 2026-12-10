/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { getPlatformServices } from '@/common/platform';

/**
 * Returns baseName unchanged in release builds, or baseName + '-dev' in dev builds.
 * When OPEN_LECTURER_MULTI_INSTANCE=1, appends '-2' to isolate the second dev instance.
 * Used to isolate symlink and directory names between environments.
 *
 * @example
 * getEnvAwareName('.openlecturer')        // release → '.openlecturer',        dev → '.open-lecturer-dev'
 * getEnvAwareName('.open-lecturer-config') // release → '.open-lecturer-config', dev → '.open-lecturer-config-dev'
 * // with OPEN_LECTURER_MULTI_INSTANCE=1:  dev → '.open-lecturer-dev-2'
 */
export function getEnvAwareName(baseName: string): string {
  if (getPlatformServices().paths.isPackaged() === true) return baseName;
  const suffix = process.env.OPEN_LECTURER_MULTI_INSTANCE === '1' ? '-dev-2' : '-dev';
  return `${baseName}${suffix}`;
}
