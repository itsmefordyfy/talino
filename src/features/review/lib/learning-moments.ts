/** The learning screens' accomplishments as pure decisions (no store, no analytics), so they can be tested; `lib/rating-triggers` counts them. */
import type { RatingMilestone } from './rating-triggers';
import { streakMilestoneReached } from './streak-milestone';

/** A course's progress as it was just BEFORE the save (the screen's own read), the part these rules need. */
export type CourseCounts = { lessonsDone: number; lessonsTotal: number; projectsPassed: number; projectsTotal: number };

/** A milestone and the key that makes it count once. */
export type Moment = { name: RatingMilestone; key: string };

/**
 * What finishing a lesson (its quiz passed for the first time) achieved: the whole course when this was the last unit left, else a
 * plain lesson; plus the learning streak's milestone when this lesson reached one. The course counts instead of the lesson, so one
 * save never counts twice.
 */
export function lessonMoments(input: { lessonId: string; courseId: string; before: CourseCounts | null; streak: { current: number; doneToday: boolean } }): Moment[] {
  const { lessonId, courseId, before, streak } = input;
  const finishesCourse = !!before && before.lessonsTotal > 0 && before.lessonsDone + 1 === before.lessonsTotal && before.projectsPassed === before.projectsTotal;
  const moments: Moment[] = [finishesCourse ? { name: 'course_completed', key: courseId } : { name: 'lesson_completed', key: lessonId }];
  const streakDays = streakMilestoneReached(streak);
  if (streakDays !== null) moments.push({ name: 'streak_milestone', key: `streak-${streakDays}` });
  return moments;
}

/**
 * What a project passing review achieved: the whole course when it was the last unit left, else the project (strong either way).
 * Nothing for a project that had already passed, so a second pass of the same one never counts.
 */
export function projectMoment(input: { projectId: string; courseId: string; before: CourseCounts | null; alreadyPassed: boolean }): Moment | null {
  const { projectId, courseId, before, alreadyPassed } = input;
  if (alreadyPassed) return null;
  const finishesCourse = !!before && before.lessonsTotal > 0 && before.lessonsDone === before.lessonsTotal && before.projectsPassed + 1 === before.projectsTotal;
  return finishesCourse ? { name: 'course_completed', key: courseId } : { name: 'project_passed', key: projectId };
}
