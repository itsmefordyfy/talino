import { describe, expect, test } from '@jest/globals';

import { isoDay, parseSavedPerson, personUpdate } from './analytics-person';

const today = new Date('2026-11-24T23:30:00Z');
const current = { platform: 'ios', app_version: '1.0', plan: 'free' as const };

describe('personUpdate', () => {
  test('the first launch sets everything and records the first day', () => {
    const update = personUpdate(null, current, 'talino', today);
    expect(update?.set).toEqual({ platform: 'ios', plan: 'free', app_version: '1.0' });
    expect(update?.setOnce).toEqual({ first_app: 'talino', first_seen_date: '2026-11-24' });
    expect(update?.saved.first_seen_date).toBe('2026-11-24');
  });

  test('nothing is sent when nothing changed', () => {
    const first = personUpdate(null, current, 'talino', today);
    expect(personUpdate(first?.saved ?? null, current, 'talino', new Date('2026-12-01T00:00:00Z'))).toBeNull();
  });

  test('a new version or plan sends again and keeps the first day', () => {
    const first = personUpdate(null, current, 'talino', today);
    const later = new Date('2026-12-01T00:00:00Z');
    const update = personUpdate(first?.saved ?? null, { ...current, app_version: '1.1', plan: 'pro' }, 'talino', later);
    expect(update?.set).toEqual({ platform: 'ios', plan: 'pro', app_version: '1.1' });
    expect(update?.setOnce.first_seen_date).toBe('2026-11-24');
  });

  test('carries only the install facts, nothing typed by the learner', () => {
    const keys = Object.keys({ ...personUpdate(null, current, 'talino', today)?.set, ...personUpdate(null, current, 'talino', today)?.setOnce }).sort();
    expect(keys).toEqual(['app_version', 'first_app', 'first_seen_date', 'plan', 'platform']);
  });
});

describe('parseSavedPerson', () => {
  test('reads a saved value back and rejects damaged ones', () => {
    const saved = personUpdate(null, current, 'talino', today)?.saved;
    expect(parseSavedPerson(JSON.stringify(saved))).toEqual(saved);
    expect(parseSavedPerson(null)).toBeNull();
    expect(parseSavedPerson('{oops')).toBeNull();
    expect(parseSavedPerson(JSON.stringify({ platform: 'ios', plan: 'gold', first_seen_date: 'x' }))).toBeNull();
  });
});

test('isoDay is the UTC day', () => {
  expect(isoDay(new Date('2026-01-05T23:59:00Z'))).toBe('2026-01-05');
});
