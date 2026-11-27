import { describe, expect, test } from '@jest/globals';

import { analyticsAllowed, analyticsEnvironment, isActivityEvent } from './analytics-policy';

describe('analytics policy', () => {
  test('off in the EU, EEA, UK and Switzerland (any case), on everywhere else', () => {
    for (const region of ['DE', 'FR', 'GB', 'CH', 'NO', 'IS', 'LI', 'SE', 'gb', 'de']) expect(analyticsAllowed(region)).toBe(false);
    for (const region of ['PH', 'US', 'JP', 'ph', 'AU']) expect(analyticsAllowed(region)).toBe(true);
  });

  test('an unknown region counts as allowed', () => {
    for (const region of [null, undefined, '']) expect(analyticsAllowed(region)).toBe(true);
  });

  test('a store build is production, anything else is preview', () => {
    expect(analyticsEnvironment(true)).toBe('production');
    expect(analyticsEnvironment(false)).toBe('preview');
  });

  test('passive events are not activity', () => {
    const passive = new Set(['paywall_viewed']);
    expect(isActivityEvent('paywall_viewed', passive)).toBe(false);
    expect(isActivityEvent('quiz_submitted', passive)).toBe(true);
  });
});
