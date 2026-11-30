import { useEffect, useState } from 'react';

import { useDbMutation } from '@/db/use-db-mutation';
import { useCoachIdentity } from '@/features/coach';
import { ApiError, publicUrl, SERVER_CONFIGURED } from '@/lib/api';
import { track } from '@/lib/analytics';

import { verifyCertificate } from '../api/verify';
import type { CertificateRow } from '../api/repo';
import { formatCertificateNumber, isSampleCertificateId, needsVerification, SAMPLE_CERTIFICATE_ID, SAMPLE_CERTIFICATE_NUMBER, sampleVerificationUrl, verificationProblem, type VerificationProblem } from '../lib/verification';

export type CertificateVerification = {
  /** The card is worth showing: this build has a server and the phone has a store user id. */
  show: boolean;
  /** The public address, once the server has recorded the certificate (or the sample page for the demo data's certificates). */
  url: string | null;
  sample: boolean;
  /** The server's certificate number as printed ("K7M2Q-9X4PA"), null until the certificate has one. */
  number: string | null;
  pending: boolean;
  problem: VerificationProblem | null;
  retry: () => void;
};

/**
 * Records a certificate on the server once it is on the phone (and again when the name on it changes), and gives the screen what
 * the verification card and the certificate's number line need. A failure leaves the certificate as it was.
 * `kind` is only for the analytics event; `courseId` is the course's id, 'master' or 'ai-journey'.
 */
export function useCertificateVerification(input: { courseId: string; kind: 'course' | 'master' | 'journey'; row: CertificateRow | null; learnerName: string; ready: boolean }): CertificateVerification {
  const { courseId, kind, row, learnerName, ready } = input;
  const identity = useCoachIdentity();
  const [problem, setProblem] = useState<VerificationProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const verify = useDbMutation((db, change: { learnerName: string }) => verifyCertificate(db, { courseId, learnerName: change.learnerName, identity, master: kind === 'master' }), { notify: false });

  const show = SERVER_CONFIGURED && !!identity.appUserId;
  const verifying = verify.isPending;
  const verifyNow = !!row && ready && show && needsVerification(row, learnerName);
  useEffect(() => {
    if (!verifyNow || verifying || problem) return;
    verify.mutate({ learnerName }, { onSuccess: () => track('certificate_verified', { kind }), onError: (error) => setProblem(verificationProblem(error instanceof ApiError ? error.code : 'unavailable')) });
  }, [verifyNow, verifying, problem, verify, learnerName, kind, attempt]);

  // The sample certificates of the demo data (`verify_id` 'sample') point at the sample page even when saved before this build knew a server.
  const current = row && !needsVerification(row, learnerName) ? row : null;
  const sample = isSampleCertificateId(current?.verify_id);
  const url = current ? (current.verify_url ?? (sample ? sampleVerificationUrl(publicUrl(`/c/${SAMPLE_CERTIFICATE_ID}`)) : null)) : null;
  const number = current?.verify_id ? formatCertificateNumber(sample ? SAMPLE_CERTIFICATE_NUMBER : current.verify_id) : null;

  return {
    show,
    url,
    sample,
    number,
    pending: verifying || (!problem && verifyNow),
    problem,
    retry: () => {
      setProblem(null);
      setAttempt((count) => count + 1);
    },
  };
}
