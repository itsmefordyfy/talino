/** The part of the learning streak (`features/courses`' `computeStreak`) this needs. */
type Streak = { current: number; doneToday: boolean };

/** The streak lengths worth marking: a week, a fortnight, a month, two months, a hundred days. */
export const STREAK_MILESTONES: readonly number[] = [7, 14, 30, 60, 100];

/**
 * The learning streak once a lesson has just been finished, from the streak as it was before: a lesson on a day already done changes
 * nothing, otherwise today joins the days up to yesterday (or starts again at 1 when the streak had lapsed).
 */
export function streakAfterLesson(before: Pick<Streak, 'current' | 'doneToday'>): number {
  return before.doneToday ? before.current : before.current + 1;
}

/** The milestone this lesson reached, or null: only the first lesson of a day moves the streak, so a milestone is met once. */
export function streakMilestoneReached(before: Pick<Streak, 'current' | 'doneToday'>): number | null {
  if (before.doneToday) return null;
  const after = streakAfterLesson(before);
  return STREAK_MILESTONES.includes(after) ? after : null;
}
