import { describe, expect, test } from '@jest/globals';

import { CALM_PATHS, isCalm, type CalmInputs } from './calm-screens';

const calm: CalmInputs = { pathname: '/', onboarded: true, appActive: true, overlayShowing: false, celebrating: false };

describe('isCalm', () => {
  test('Home, Courses and Me are calm when nothing else is going on', () => {
    for (const pathname of CALM_PATHS) expect(isCalm({ ...calm, pathname })).toBe(true);
  });
  test('every screen where the learner is working or deciding is not', () => {
    for (const pathname of ['/lesson/abc', '/course/abc', '/tali', '/interview/new', '/interview/abc', '/project/abc', '/practice', '/career', '/paywall', '/subscription', '/certificate/abc', '/mission-complete', '/whats-new', '/settings', '/resume/create', '/portfolio', '/slot', '/onboarding', '/journey/customize']) {
      expect(isCalm({ ...calm, pathname })).toBe(false);
    }
  });
  test('onboarding shares the Home path, so the welcome must be done', () => {
    expect(isCalm({ ...calm, onboarded: false })).toBe(false);
  });
  test('an inactive app, an open sheet or badge card, or the Pro celebration is not calm', () => {
    expect(isCalm({ ...calm, appActive: false })).toBe(false);
    expect(isCalm({ ...calm, overlayShowing: true })).toBe(false);
    expect(isCalm({ ...calm, celebrating: true })).toBe(false);
  });
});
