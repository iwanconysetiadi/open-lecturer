/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';

const STORAGE_KEY = 'openlecturer:getting-started.v1';

export type GettingStartedStatus = 'pending' | 'skipped' | 'done';

type StoredState = { status: GettingStartedStatus; step: number };

const DEFAULT_STATE: StoredState = { status: 'pending', step: 0 };

const readState = (): StoredState => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<StoredState> | null;
    if (!parsed) return DEFAULT_STATE;
    const status = parsed.status === 'done' || parsed.status === 'skipped' ? parsed.status : 'pending';
    const step = typeof parsed.step === 'number' && parsed.step >= 0 ? Math.floor(parsed.step) : 0;
    return { status, step };
  } catch {
    return DEFAULT_STATE;
  }
};

const writeState = (state: StoredState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); the wizard then simply is not remembered.
  }
};

/** True until the user has finished or skipped the wizard once. */
export const needsGettingStarted = (): boolean => readState().status === 'pending';

/** Reopen the wizard from the beginning (Help menu). */
export const resetGettingStarted = (): void => writeState(DEFAULT_STATE);

export const STEP_COUNT = 6;

/** Wizard progress, persisted so a skipped run resumes at the same step. */
export const useGettingStartedState = () => {
  const [state, setState] = useState<StoredState>(readState);

  const update = useCallback((next: StoredState) => {
    writeState(next);
    setState(next);
  }, []);

  const goTo = useCallback(
    (step: number) => update({ status: 'pending', step: Math.min(Math.max(step, 0), STEP_COUNT - 1) }),
    [update]
  );
  const skip = useCallback(() => update({ status: 'skipped', step: state.step }), [state.step, update]);
  const finish = useCallback(() => update({ status: 'done', step: STEP_COUNT - 1 }), [update]);

  return { step: state.step, status: state.status, goTo, skip, finish };
};
