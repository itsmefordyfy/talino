import { useSyncExternalStore } from 'react';

/**
 * Whether the first look for a backup has had its say. A reinstall launches with no saved settings, so the welcome would mount at once and
 * flash for a moment before a restored backup marks the learner as onboarded. Until the first look settles (a backup merged in, nothing
 * found, nothing due, or `FIRST_LOOK_CAP_MS` passing) the app holds the splash instead of drawing the welcome. The cap means a slow iCloud
 * delays a brand new learner by a couple of seconds at most, once; a restore that lands later still works, it just shows the welcome first.
 */
export const FIRST_LOOK_CAP_MS = 2500;

let settled = false;
const listeners = new Set<() => void>();

export function settleFirstLook(): void {
  if (settled) return;
  settled = true;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True once the first look is over. A launch that is not a fresh install settles at once (see `CloudAutoRestore`). */
export function useFirstLookSettled(): boolean {
  return useSyncExternalStore(subscribe, () => settled, () => true);
}

/** For tests. */
export function resetFirstLook(): void {
  settled = false;
}
