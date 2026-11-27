import { describe, expect, test } from '@jest/globals';

import { lessonMoments, projectMoment } from './learning-moments';
import { STREAK_MILESTONES, streakAfterLesson, streakMilestoneReached } from './streak-milestone';

const idle = { current: 0, doneToday: false };
const counts = (lessonsDone: number, lessonsTotal: number, projectsPassed: number, projectsTotal: number) => ({ lessonsDone, lessonsTotal, projectsPassed, projectsTotal });

describe('streak milestones', () => {
  test('today joins the days up to yesterday, and a lesson on a day already done changes nothing', () => {
    expect(streakAfterLesson({ current: 4, doneToday: false })).toBe(5);
    expect(streakAfterLesson({ current: 5, doneToday: true })).toBe(5);
    expect(streakAfterLesson(idle)).toBe(1);
  });
  test('a milestone is met by the first lesson of the day that reaches it, once', () => {
    expect(streakMilestoneReached({ current: 6, doneToday: false })).toBe(7);
    expect(streakMilestoneReached({ current: 7, doneToday: true })).toBeNull();
    expect(streakMilestoneReached({ current: 7, doneToday: false })).toBeNull();
    expect(STREAK_MILESTONES.map((days) => streakMilestoneReached({ current: days - 1, doneToday: false }))).toEqual([...STREAK_MILESTONES]);
  });
});

describe('lessonMoments', () => {
  test('an ordinary lesson counts as a plain lesson', () => {
    expect(lessonMoments({ lessonId: 'l1', courseId: 'c1', before: counts(0, 10, 0, 2), streak: idle })).toEqual([{ name: 'lesson_completed', key: 'l1' }]);
  });
  test('the last lesson of a course with no projects left finishes the course instead', () => {
    expect(lessonMoments({ lessonId: 'l10', courseId: 'c1', before: counts(9, 10, 2, 2), streak: idle })).toEqual([{ name: 'course_completed', key: 'c1' }]);
  });
  test('the last lesson with a project still to pass is only a lesson', () => {
    expect(lessonMoments({ lessonId: 'l10', courseId: 'c1', before: counts(9, 10, 1, 2), streak: idle })[0]).toEqual({ name: 'lesson_completed', key: 'l10' });
  });
  test('a course with no lessons never completes, and an unknown course counts as a lesson', () => {
    expect(lessonMoments({ lessonId: 'l', courseId: 'c', before: counts(0, 0, 0, 0), streak: idle })[0].name).toBe('lesson_completed');
    expect(lessonMoments({ lessonId: 'l', courseId: 'c', before: null, streak: idle })[0].name).toBe('lesson_completed');
  });
  test('adds the streak milestone the lesson reached', () => {
    expect(lessonMoments({ lessonId: 'l', courseId: 'c', before: counts(0, 10, 0, 0), streak: { current: 29, doneToday: false } })).toEqual([
      { name: 'lesson_completed', key: 'l' },
      { name: 'streak_milestone', key: 'streak-30' },
    ]);
  });
});

describe('projectMoment', () => {
  test('a project passed counts as a project', () => {
    expect(projectMoment({ projectId: 'p1', courseId: 'c1', before: counts(10, 10, 0, 3), alreadyPassed: false })).toEqual({ name: 'project_passed', key: 'p1' });
  });
  test('the last unit of a course finishes the course instead', () => {
    expect(projectMoment({ projectId: 'p3', courseId: 'c1', before: counts(10, 10, 2, 3), alreadyPassed: false })).toEqual({ name: 'course_completed', key: 'c1' });
  });
  test('a project that had already passed counts nothing, and neither does one with lessons still to do finish the course', () => {
    expect(projectMoment({ projectId: 'p1', courseId: 'c1', before: counts(10, 10, 3, 3), alreadyPassed: true })).toBeNull();
    expect(projectMoment({ projectId: 'p3', courseId: 'c1', before: counts(8, 10, 2, 3), alreadyPassed: false })?.name).toBe('project_passed');
  });
});
