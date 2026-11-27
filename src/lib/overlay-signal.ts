import { useEffect, useSyncExternalStore } from 'react';

let showing = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Says an overlay the screen's route doesn't show (a `Modal` such as the action sheet, a picker dialog, the new-badge card) is
 * open while `active`. Kept outside React state, so the components that draw overlays need no provider. The rating prompt reads
 * it (`useOverlayShowing`) and never opens on top of one.
 */
export function useRegisterOverlay(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    showing += 1;
    emit();
    return () => {
      showing -= 1;
      emit();
    };
  }, [active]);
}

/** Whether any overlay registered with `useRegisterOverlay` is open right now. */
export function useOverlayShowing(): boolean {
  return useSyncExternalStore(subscribe, () => showing > 0, () => false);
}
