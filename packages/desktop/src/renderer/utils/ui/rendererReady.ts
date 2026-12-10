/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

let signaled = false;

/**
 * Tell the main process the renderer has rendered its first real screen so the
 * startup splash can be replaced by the main window. Idempotent.
 */
export function signalRendererReady(): void {
  if (signaled) return;
  signaled = true;
  window.electronAPI?.signalRendererReady?.();
}

/**
 * Signal readiness after fonts are loaded and two animation frames have painted,
 * so the splash does not drop before the shell is actually visible.
 */
export function signalRendererReadyWhenPainted(): void {
  const fonts: Promise<unknown> | undefined = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
  void Promise.resolve(fonts)
    .catch((): void => undefined)
    .then((): void => {
      requestAnimationFrame(() => requestAnimationFrame(signalRendererReady));
    });
}
