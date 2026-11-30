import { describe, expect, test } from '@jest/globals';

import { canRedo, canUndo, change, redo, startHistory, undo } from './history';

describe('undo and redo', () => {
  test('each change is a step; undo and redo walk them and a new change drops the redo steps', () => {
    let h = startHistory('a');
    h = change(h, 'b', { now: 0 });
    h = change(h, 'c', { now: 10 });
    expect(h.present).toBe('c');
    h = undo(h);
    expect(h.present).toBe('b');
    expect(canRedo(h)).toBe(true);
    h = redo(h);
    expect(h.present).toBe('c');
    h = undo(undo(h));
    expect(h.present).toBe('a');
    expect(canUndo(h)).toBe(false);
    expect(undo(h)).toBe(h);
    h = change(h, 'z', { now: 20 });
    expect(canRedo(h)).toBe(false);
  });

  test('typing in one field within a second is one step, a pause or another field is a new one', () => {
    let h = startHistory('');
    h = change(h, 'H', { key: 'title', now: 0 });
    h = change(h, 'Hi', { key: 'title', now: 300 });
    h = change(h, 'Hi!', { key: 'title', now: 600 });
    expect(h.past).toEqual(['']);
    h = change(h, 'Hi!!', { key: 'title', now: 5000 });
    expect(h.past).toEqual(['', 'Hi!']);
    h = change(h, 'Hi!!x', { key: 'other', now: 5100 });
    expect(h.past).toHaveLength(3);
  });

  test('an unchanged value is not a step, and history is capped', () => {
    let h = startHistory({ x: 1 });
    expect(change(h, { x: 1 })).toBe(h);
    for (let i = 0; i < 150; i += 1) h = change(h, { x: i + 2 }, { now: i * 5000 });
    expect(h.past).toHaveLength(100);
  });
});
