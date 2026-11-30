import { describe, expect, test } from '@jest/globals';

import { formatCertificateNumber, HOSTED_ORIGIN, isSampleCertificateId, SAMPLE_CERTIFICATE_NUMBER, needsVerification, reviewTokensFor, SAMPLE_CERTIFICATE_ID, sampleVerificationUrl, verificationProblem } from './verification';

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

  test('the sample page uses the build’s own server, else the hosted one', () => {
    expect(sampleVerificationUrl('http://192.168.1.5:8081/c/sample')).toBe('http://192.168.1.5:8081/c/sample');
    expect(sampleVerificationUrl(null)).toBe(`${HOSTED_ORIGIN}/c/sample`);
    expect(sampleVerificationUrl(null, 'sample-master')).toBe(`${HOSTED_ORIGIN}/c/sample-master`);
  });

  test('the number is printed in capitals in two groups, and anything else as it is', () => {
    expect(formatCertificateNumber('k7m2q9x4pa')).toBe('K7M2Q-9X4PA');
    expect(formatCertificateNumber('sample')).toBe('SAMPLE');
  });

  test('the sample number looks like a real one but can never be one', () => {
    expect(SAMPLE_CERTIFICATE_NUMBER).toHaveLength(10);
    expect(formatCertificateNumber(SAMPLE_CERTIFICATE_NUMBER)).toBe('SAMPL-E0001');
    // A real number is 10 characters of the server's alphabet (no 0, 1, i, l, o); this one has a 0 and a 1, so it is outside it.
    expect(SAMPLE_CERTIFICATE_NUMBER).not.toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{10}$/);
    expect(isSampleCertificateId(SAMPLE_CERTIFICATE_NUMBER)).toBe(true);
    expect(isSampleCertificateId('sample')).toBe(true);
    expect(isSampleCertificateId('k7m2q9x4pa')).toBe(false);
    expect(isSampleCertificateId(null)).toBe(false);
  });
});
