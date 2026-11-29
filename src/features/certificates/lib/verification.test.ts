import { describe, expect, test } from '@jest/globals';

import { needsVerification, reviewTokensFor, SAMPLE_CERTIFICATE_ID, verificationProblem } from './verification';

describe('verification rules', () => {
  test('review tokens are picked by the course’s own project ids and skip a missing token', () => {
    const rows = [
      { project_id: 'a-p1', review_token: 'tok1' },
      { project_id: 'a-p2', review_token: null },
      { project_id: 'b-p1', review_token: 'other' },
    ];
    expect(reviewTokensFor(['a-p1', 'a-p2'], rows)).toEqual({ 'a-p1': 'tok1' });
    expect(reviewTokensFor([], rows)).toEqual({});
  });

  test('a certificate is sent until it has a number, and again when the name changed', () => {
    expect(needsVerification({ verify_id: null, learner_name: 'Ana' }, 'Ana')).toBe(true);
    expect(needsVerification({ verify_id: 'abc234', learner_name: 'Ana' }, 'Ana')).toBe(false);
    expect(needsVerification({ verify_id: 'abc234', learner_name: 'Ana' }, 'Ana Cruz')).toBe(true);
  });

  test('server answers map to the line the learner reads', () => {
    expect(verificationProblem('reviews_missing')).toBe('reviews');
    expect(verificationProblem('courses_missing')).toBe('courses');
    expect(verificationProblem('course_required')).toBe('course');
    expect(verificationProblem('network')).toBe('network');
    expect(verificationProblem('anything else')).toBe('unavailable');
  });

  test('the sample id can never be a real number (those are 10 characters)', () => {
    expect(SAMPLE_CERTIFICATE_ID).toMatch(/^[a-z2-9]{6,16}$/);
    expect(SAMPLE_CERTIFICATE_ID.length).toBeLessThan(10);
  });
});
