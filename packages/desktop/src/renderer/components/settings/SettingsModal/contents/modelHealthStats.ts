/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { IProvider } from '@/common/config/storage';

export type ModelHealthCounts = { healthy: number; failing: number };

/**
 * Count healthy and failing models of one provider. Only models that are still in the
 * provider's model list count: health entries of removed models are stale and must not
 * produce a "problem" that no listed row can show.
 */
export const countModelHealth = (provider: Pick<IProvider, 'models' | 'model_health'>): ModelHealthCounts => {
  let healthy = 0;
  let failing = 0;
  for (const model of provider.models ?? []) {
    const status = provider.model_health?.[model]?.status;
    if (status === 'healthy') healthy += 1;
    else if (status === 'unhealthy') failing += 1;
  }
  return { healthy, failing };
};
