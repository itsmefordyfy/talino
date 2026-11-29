/**
 * The verification link of a certificate (owner, 2026-11-30: brought back after the 2026-11-15 removal). The phone earns a certificate
 * by itself; the server (`/api/certificates`) then records it and answers with a number, and `/c/<number>` is the public page anyone can
 * open to check it. The pure rules are here so they can be tested without a database.
 */

/** The public sample page (`/c/sample`): a made-up certificate the Developer group and the demo data point at. Real numbers are 10 characters. */
export const SAMPLE_CERTIFICATE_ID = 'sample';

/** The review token of each of a course's projects, by project id: what the server needs to see that Tali reviewed and passed them. */
export function reviewTokensFor(projectIds: readonly string[], rows: readonly { project_id: string; review_token: string | null }[]): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const id of projectIds) {
    const token = rows.find((row) => row.project_id === id)?.review_token;
    if (token) tokens[id] = token;
  }
  return tokens;
}

/** A certificate needs sending to the server until it has a number, and again when the learner changed the name printed on it. */
export function needsVerification(row: { verify_id: string | null; learner_name: string }, learnerName: string): boolean {
  return !row.verify_id || row.learner_name !== learnerName;
}

/** The server's answer to a failed issue, as the line the learner reads (null: nothing to say, the link is simply not there). */
export type VerificationProblem = 'reviews' | 'courses' | 'course' | 'network' | 'unavailable';

export function verificationProblem(code: string): VerificationProblem {
  if (code === 'reviews_missing') return 'reviews';
  if (code === 'courses_missing') return 'courses';
  if (code === 'course_required') return 'course';
  if (code === 'network') return 'network';
  return 'unavailable';
}
