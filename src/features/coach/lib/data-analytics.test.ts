import { describe, expect, test } from '@jest/globals';

import { DATA_ANALYTICS_COURSE_ID, DATA_ANALYTICS_TEACHING_INSTRUCTIONS, dataAnalyticsSuggestionKey, isDataAnalyticsLesson, isDataAnalyticsProject } from './data-analytics';

describe('the data analytics coach context', () => {
  test('lesson and project ids are recognised only for this course', () => {
    expect(DATA_ANALYTICS_COURSE_ID).toBe('data-analytics-bi');
    expect(isDataAnalyticsLesson('data-analytics-bi-07')).toBe(true);
    expect(isDataAnalyticsLesson('data-analytics-bi-103')).toBe(true);
    expect(isDataAnalyticsLesson('ai-automation-business-54')).toBe(false);
    expect(isDataAnalyticsLesson('mini-ai-data-03')).toBe(false);
    expect(isDataAnalyticsProject('data-analytics-bi-p5')).toBe(true);
    expect(isDataAnalyticsProject('data-analytics-bi-p10')).toBe(true);
    expect(isDataAnalyticsProject('data-analytics-bi-07')).toBe(false);
    expect(isDataAnalyticsProject('ai-automation-business-p5')).toBe(false);
  });

  test('suggested questions have their own set in this course and none elsewhere', () => {
    expect(dataAnalyticsSuggestionKey({ kind: 'lesson', lessonId: 'data-analytics-bi-01' }, 'lesson')).toBe('lesson-data');
    expect(dataAnalyticsSuggestionKey({ kind: 'quiz', lessonId: 'data-analytics-bi-101', questionId: null }, 'quiz')).toBe('quiz-data');
    expect(dataAnalyticsSuggestionKey({ kind: 'activity', lessonId: 'data-analytics-bi-01', activityId: 'x' }, 'activity')).toBe('activity-data');
    expect(dataAnalyticsSuggestionKey({ kind: 'project', projectId: 'data-analytics-bi-p1' }, 'project')).toBe('project-data');
    expect(dataAnalyticsSuggestionKey({ kind: 'lesson', lessonId: 'developer-01' }, 'lesson')).toBeNull();
    expect(dataAnalyticsSuggestionKey({ kind: 'resume' }, 'resume')).toBeNull();
    expect(dataAnalyticsSuggestionKey(null, 'lesson')).toBeNull();
  });

  test('the instructions never invent numbers or tool facts and ask for the learner\'s own calculation', () => {
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Never invent a number/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/show their own calculation/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Never invent what a tool offers, what it costs/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/does not run a spreadsheet, a BI tool or an AI/);
  });

  test('any AI-written analysis is unverified until the learner checks it', () => {
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/unverified until the learner has checked it/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/correlation does not show cause/);
  });

  test('real personal data and customer lists are refused', () => {
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Never ask for or accept real personal data, customer lists/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/redaction and aggregation/);
  });

  test('every one of the nine projects has its review points, and the coach does not write the project or grade it', () => {
    for (let number = 1; number <= 9; number += 1) expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toContain(`P${number} `);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Never write the learner's finished project/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/do not score or grade it/);
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Never promise a job, income/);
  });

  test('it does not write lines for the coach characters or any Filipino', () => {
    expect(DATA_ANALYTICS_TEACHING_INSTRUCTIONS).toMatch(/Do not write lines for the course's coach characters/);
  });
});
