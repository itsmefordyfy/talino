import { lessonMoments, projectMoment } from './learning-moments';
import { noteAccomplishment } from './rating-flow';

/**
 * What counts as Talino having helped (the app-specific part of the rating rules). A plain accomplishment counts toward the two
 * the prompt needs; a strong one is rare and satisfying enough to justify asking on its own (never in the first session, never
 * inside a cooldown: lib/rating-engine still decides). Only things the learner finished and saved are listed, never a screen
 * visit or a failed attempt.
 */
const MILESTONES = {
  /** A lesson finished: its quiz passed for the first time (a retry of a finished lesson counts nothing). */
  lesson_completed: { strong: false },
  /** A learning streak reached 7, 14, 30, 60 or 100 days (`lib/streak-milestone`), once for each. */
  streak_milestone: { strong: false },
  /** A mock interview finished and its report written. */
  interview_report: { strong: false },
  /** A résumé built. */
  resume_created: { strong: false },
  /** The last lesson and project of a course done: the whole course finished. */
  course_completed: { strong: true },
  /** A hands-on project passed Tali's review. */
  project_passed: { strong: true },
  /** The whole AI Builder Journey finished and its certificate issued. */
  journey_completed: { strong: true },
  /** A portfolio page published for the first time. */
  portfolio_published: { strong: true },
} as const;

export type RatingMilestone = keyof typeof MILESTONES;

/**
 * The learner finished something worth counting. `key` is the saved record's id (or the milestone's day or number), so a double
 * tap, a retry or a repeated render counts it once. Call it from the save's success handler, never from render or an effect.
 */
export function noteMilestone(name: RatingMilestone, key?: string): void {
  noteAccomplishment({ name, strong: MILESTONES[name].strong, key });
}

/** A lesson's quiz passed for the first time: counts what it achieved (a lesson or the whole course, and a streak milestone). */
export function noteLessonFinished(input: Parameters<typeof lessonMoments>[0]): void {
  for (const moment of lessonMoments(input)) noteMilestone(moment.name, moment.key);
}

/** A project passed Tali's review: counts what it achieved (the project, or the whole course when it was the last unit). */
export function noteProjectPassed(input: Parameters<typeof projectMoment>[0]): void {
  const moment = projectMoment(input);
  if (moment) noteMilestone(moment.name, moment.key);
}
