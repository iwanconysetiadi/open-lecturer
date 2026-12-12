import { useEffect, useState } from 'react';

/** Public launch moment: 12 Dec 2026, 19:00 WIB (UTC+7). Downloads unlock at this time. */
export const LAUNCH_AT = Date.parse('2026-12-12T19:00:00+07:00');

/** Milliseconds left until launch, ticking every second; 0 once launched. */
export function useLaunchRemaining(): number {
  const [left, setLeft] = useState(() => Math.max(0, LAUNCH_AT - Date.now()));
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = window.setInterval(() => setLeft(Math.max(0, LAUNCH_AT - Date.now())), 1000);
    return () => window.clearInterval(id);
  }, [left <= 0]);
  return left;
}

export function splitRemaining(ms: number): { d: number; h: number; m: number; s: number } {
  const total = Math.floor(ms / 1000);
  return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}
