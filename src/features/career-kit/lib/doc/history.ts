/**
 * Undo and redo for the editor. Typing a sentence is many small changes, so changes that carry the same `key` within a second of each
 * other fold into one step; everything else (a colour, moving a section) is a step of its own. Pure: the screen holds the state.
 */
export type History<T> = { past: T[]; present: T; future: T[]; key: string | null; at: number };

export const HISTORY_LIMIT = 100;
/** How long after a typing change the next one still counts as the same step. */
export const COALESCE_MS = 1000;

export function startHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], key: null, at: 0 };
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function change<T>(history: History<T>, next: T, options: { key?: string; now?: number } = {}): History<T> {
  if (same(history.present, next)) return history;
  const now = options.now ?? Date.now();
  const folds = options.key !== undefined && options.key === history.key && now - history.at < COALESCE_MS && history.past.length > 0;
  if (folds) return { ...history, present: next, future: [], at: now };
  const past = [...history.past, history.present].slice(-HISTORY_LIMIT);
  return { past, present: next, future: [], key: options.key ?? null, at: now };
}

export const canUndo = <T,>(history: History<T>): boolean => history.past.length > 0;
export const canRedo = <T,>(history: History<T>): boolean => history.future.length > 0;

export function undo<T>(history: History<T>): History<T> {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future], key: null, at: 0 };
}

export function redo<T>(history: History<T>): History<T> {
  const [next, ...rest] = history.future;
  if (next === undefined) return history;
  return { past: [...history.past, history.present], present: next, future: rest, key: null, at: 0 };
}
