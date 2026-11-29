import type { SQLiteDatabase } from 'expo-sqlite';

import { CAREER_COURSES, getCourse, readProjectRows } from '@/features/courses/data';

import { reviewTokensFor } from '../lib/verification';
import { issueCertificate } from './client';
import { saveVerification } from './repo';

export type VerifyIdentity = { appUserId: string | null; entitlements: string[] };

async function issueOne(db: SQLiteDatabase, courseId: string, learnerName: string, identity: VerifyIdentity): Promise<{ id: string; url: string | null }> {
  const projects = getCourse(courseId)?.projects ?? [];
  const reviewTokens = reviewTokensFor(
    projects.map((project) => project.id),
    await readProjectRows(db),
  );
  const issued = await issueCertificate({ courseId, learnerName, appUserId: identity.appUserId ?? '', entitlements: identity.entitlements, reviewTokens });
  await saveVerification(db, courseId, issued.id, issued.url, learnerName);
  return issued;
}

/**
 * Records a certificate on the server and keeps its number and public address on the phone. Talino Master needs every career
 * course's certificate on the server first (it checks), so those are sent before it; a course certificate earned before verification
 * came back is sent the first time its screen opens. Throws `ApiError` (`reviews_missing`, `course_required`, `network`, ...).
 */
export async function verifyCertificate(db: SQLiteDatabase, input: { courseId: string; learnerName: string; identity: VerifyIdentity; master: boolean }): Promise<{ id: string; url: string | null }> {
  if (input.master) for (const career of CAREER_COURSES) await issueOne(db, career.id, input.learnerName, input.identity);
  return issueOne(db, input.courseId, input.learnerName, input.identity);
}
