/**
 * The verification link of a certificate (owner, 2026-11-30: brought back after the 2026-11-15 removal). The phone earns a certificate
 * by itself; the server (`/api/certificates`) then records it and answers with a number, and `/c/<number>` is the public page anyone can
 * open to check it. The pure rules are here so they can be tested without a database.
 */

/** The hosted server. Only the sample page falls back to it (it is public and shows no real data), so a development build that knows no server address of its own can still open it. */
export const HOSTED_ORIGIN = 'https://talino.expo.app';

/** The sample pages, one per kind of certificate: the course certificate (`/c/sample`), Talino Master and the AI Expert Engineer certificate. */
export const SAMPLE_CERTIFICATES = [
  { id: 'sample', kind: 'course' },
  { id: 'sample-master', kind: 'master' },
  { id: 'sample-engineer', kind: 'journey' },
] as const;

export type SampleCertificateKind = (typeof SAMPLE_CERTIFICATES)[number]['kind'];

/** A sample page's address: this build's own server when it knows one (`own`, from `publicUrl`), else the hosted one. */
export function sampleVerificationUrl(own: string | null, id: string = SAMPLE_CERTIFICATE_ID): string {
  return own ?? `${HOSTED_ORIGIN}/c/${id}`;
}

/**
 * The number every sample certificate prints ("SAMPL-E0001"): it looks like a real one (10 characters) but can never be one. Real numbers
 * are made from an alphabet without 0, 1, i, l and o (`randomId` in lib/server/table.ts), and this one has a 0 and a 1, so no real
 * certificate in production can ever have it, and a sample is never mistaken for a verified record.
 */
export const SAMPLE_CERTIFICATE_NUMBER = 'sample0001';

/** The id of a sample certificate: the old marker the demo data used before the sample had a number, or the sample number. */
export const isSampleCertificateId = (id: string | null | undefined): boolean => id === SAMPLE_CERTIFICATE_ID || id === SAMPLE_CERTIFICATE_NUMBER;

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

/** The number the server gave a certificate, as printed on it: capitals in two groups ("K7M2Q-9X4PA"). The stored id is the same text in lower case. */
export function formatCertificateNumber(id: string): string {
  const text = id.toUpperCase();
  return text.length === 10 ? `${text.slice(0, 5)}-${text.slice(5)}` : text;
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
