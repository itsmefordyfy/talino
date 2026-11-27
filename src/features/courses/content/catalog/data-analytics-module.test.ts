import { describe, expect, test } from '@jest/globals';

import { standardCourseProblems } from '../../lib/standard-rules';
import type { Activity } from '../../../activities/types';
import { EXPERIENCE_LEVELS, inAudience } from '../levels';
import type { Course, Lesson, Project } from '../types';
import { getSyllabus } from './syllabus';
import { DATASETS } from './courses/data-analytics-bi/datasets';

/**
 * Checks Data Analytics and Business Intelligence with AI while it is written and once it is whole (lessons live in `courses/data-analytics-bi/module-NN.ts`):
 *   CHECK_DA_MODULE=3 npx jest --no-watchman src/features/courses/content/catalog/data-analytics-module     (one module, others stubbed)
 * With no variable the whole course runs, but only once every module has lessons. Modules 1 to 10 are checked for the shared lesson rules (`standardCourseProblems`),
 * the lesson parts below, the diagrams and workflow-builder activities each must hold, and its project; module 11 for its assessment parts and the project lesson.
 */
const COURSE = 'data-analytics-bi';
const HEADINGS = { situation: 'A real situation', concept: 'How it works', example: 'Worked example', demo: 'Ask AI, then check it', ai: 'Try it yourself', next: 'Next steps' };
/** The last lessons of the course: six assessment parts (days 97 to 102) and the capstone guide (day 103). */
export const ASSESSMENT_DAYS = [97, 98, 99, 100, 101, 102];
export const PROJECT_LESSON_DAY = 103;
const PROJECT_HEADINGS = ['Define the business problem', 'Prepare and explore the data', 'Choose your KPIs and charts', 'Design the dashboard', 'Write insights and recommendations', 'If you cannot use paid software'];

/** What each module must hold: diagram blocks, chart blocks, pasted dataset blocks, workflow-builder activities (rule-checked, in `features/activities`) and a project. */
export const MODULE_REQUIREMENTS: Record<number, { diagrams: number; charts: number; csvBlocks: number; workflowBuilders: number; project: boolean }> = {
  1: { diagrams: 3, charts: 1, csvBlocks: 0, workflowBuilders: 0, project: false },
  2: { diagrams: 2, charts: 0, csvBlocks: 2, workflowBuilders: 0, project: false },
  3: { diagrams: 2, charts: 0, csvBlocks: 3, workflowBuilders: 0, project: true },
  4: { diagrams: 1, charts: 3, csvBlocks: 3, workflowBuilders: 0, project: true },
  5: { diagrams: 1, charts: 3, csvBlocks: 2, workflowBuilders: 0, project: false },
  6: { diagrams: 2, charts: 2, csvBlocks: 2, workflowBuilders: 0, project: true },
  7: { diagrams: 1, charts: 8, csvBlocks: 1, workflowBuilders: 0, project: true },
  8: { diagrams: 3, charts: 6, csvBlocks: 1, workflowBuilders: 0, project: true },
  9: { diagrams: 2, charts: 5, csvBlocks: 1, workflowBuilders: 0, project: true },
  10: { diagrams: 1, charts: 3, csvBlocks: 2, workflowBuilders: 0, project: true },
  11: { diagrams: 3, charts: 1, csvBlocks: 1, workflowBuilders: 2, project: true },
  12: { diagrams: 1, charts: 1, csvBlocks: 0, workflowBuilders: 0, project: true },
};

const activitiesOf = (lessons: Lesson[]): Activity[] => lessons.flatMap((lesson) => lesson.body.flatMap((block) => (block.type === 'activity' ? [block.activity] : [])));
const headingIndex = (lesson: Lesson, text: string) => lesson.body.findIndex((block) => block.type === 'heading' && block.text.trim() === text);

/** Every pasted csv block is real practice data: each line is the header or a row of a dataset in `datasets.ts` (a made-up illustration must be labelled "Example: ..."). */
const DATASET_LINES = new Set(Object.values(DATASETS).flatMap((dataset) => dataset.csv.split('\n')));
export function csvProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  for (const block of lesson.body) {
    if (block.type !== 'code' || block.language !== 'csv') continue;
    if (/^Example/i.test(block.label ?? '')) continue;
    const stray = block.code.split('\n').filter((line) => line.trim() !== '' && !DATASET_LINES.has(line));
    if (stray.length > 0) problems.push(`csv block "${block.label ?? ''}" has lines that are not in any dataset (label a made-up one "Example: ..."): ${stray[0]}`);
  }
  return problems;
}

/** The shape of a teaching lesson (days 1 to 96). */
export function teachingShapeProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  if (lesson.body[0]?.type !== 'paragraph') problems.push('must open with a paragraph');
  const index = { situation: headingIndex(lesson, HEADINGS.situation), concept: headingIndex(lesson, HEADINGS.concept), example: headingIndex(lesson, HEADINGS.example), demo: headingIndex(lesson, HEADINGS.demo), ai: headingIndex(lesson, HEADINGS.ai), next: headingIndex(lesson, HEADINGS.next) };
  for (const key of Object.keys(HEADINGS) as (keyof typeof HEADINGS)[]) if (index[key] < 0) problems.push(`missing the heading "${HEADINGS[key]}"`);
  const order: (keyof typeof HEADINGS)[] = ['situation', 'concept', 'example', 'demo', 'ai', 'next'];
  for (let i = 1; i < order.length; i += 1) {
    const before = index[order[i - 1]!];
    const after = index[order[i]!];
    if (before >= 0 && after >= 0 && after < before) problems.push(`"${HEADINGS[order[i]!]}" must come after "${HEADINGS[order[i - 1]!]}"`);
  }
  // "AI in Action" is a hand-written illustration: a `demo` block (always badged Illustration by the app), or text that says so.
  if (index.demo >= 0) {
    const slice = lesson.body.slice(index.demo, index.ai >= 0 ? index.ai : undefined);
    if (!slice.some((block) => block.type === 'demo')) problems.push('"AI in Action" needs a demo block (prompt, an illustrated answer, what to notice)');
  }
  if (index.example >= 0) {
    const slice = lesson.body.slice(index.example, index.demo >= 0 ? index.demo : undefined);
    if (!slice.some((block) => block.type === 'list' || block.type === 'code' || block.type === 'table' || block.type === 'diagram')) problems.push('"Worked example" needs its sample input or its steps (a list, a code block of sample data, a table or a diagram)');
  }
  if (index.ai >= 0 && !lesson.body.slice(index.ai).some((block) => block.type === 'prompt')) problems.push('"Try it yourself" needs a prompt block the learner can copy');
  if (index.next >= 0 && !lesson.body.slice(index.next).some((block) => block.type === 'list')) problems.push('"Next steps" needs a list of steps');
  const takeaways = lesson.body.findIndex((block) => block.type === 'takeaways');
  if (takeaways < 0) problems.push('no takeaways');
  else if (index.next >= 0 && takeaways < index.next) problems.push('the takeaways must come last, after "Next steps"');
  if (!lesson.body.some((block) => block.type === 'diagram' || block.type === 'visual' || block.type === 'table')) problems.push('needs a diagram, a visual or a table');
  const kinds = new Set(activitiesOf([lesson]).map((activity) => activity.kind));
  if (kinds.size < 1) problems.push('needs at least one activity');
  if (lesson.body.some((block) => block.type === 'version')) problems.push('no version notes: nothing here states a product fact (prices, plans, button tours)');
  const forbidden = activitiesOf([lesson]).filter((activity) => ['predict-output', 'fix-bug', 'code-challenge', 'sql-challenge', 'roleplay', 'message-review', 'prompt-lab', 'planning'].includes(activity.kind));
  if (forbidden.length > 0) problems.push(`activity kind not used in this course: ${forbidden.map((activity) => activity.kind).join(', ')}`);
  if (lesson.minutes < 10 || lesson.minutes > 16) problems.push('minutes should be 10 to 16');
  problems.push(...csvProblems(lesson));
  return problems;
}

/** An assessment part: a recap that teaches, an activity, and questions so that every level answers exactly five (3 shared, 2 for the level). */
export function assessmentShapeProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  if (lesson.body[0]?.type !== 'paragraph') problems.push('must open with a paragraph');
  if (headingIndex(lesson, 'What this part covers') < 0) problems.push('missing the heading "What this part covers"');
  if (!lesson.body.some((block) => block.type === 'table' || block.type === 'diagram')) problems.push('the recap needs a table or a diagram');
  if (!lesson.body.some((block) => block.type === 'activity')) problems.push('needs an activity');
  for (const level of EXPERIENCE_LEVELS) {
    const asked = lesson.quiz.filter((question) => inAudience(question.audience, level)).length;
    if (asked !== 5) problems.push(`${level} is asked ${asked} questions; an assessment part asks exactly 5`);
  }
  if (lesson.quiz.filter((question) => !question.audience).length !== 3) problems.push('an assessment part has exactly 3 shared questions');
  if (lesson.quiz.some((question) => question.choices.length !== 4)) problems.push('every assessment question has exactly four choices');
  if (lesson.minutes < 10 || lesson.minutes > 16) problems.push('minutes should be 10 to 16');
  return problems;
}

/** The final project lesson: guidance for documenting a workflow design, with the headings that structure it. */
export function projectLessonProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  if (lesson.body[0]?.type !== 'paragraph') problems.push('must open with a paragraph');
  for (const heading of PROJECT_HEADINGS) if (headingIndex(lesson, heading) < 0) problems.push(`missing the heading "${heading}"`);
  if (!lesson.body.some((block) => block.type === 'diagram')) problems.push('needs a diagram');
  if (!lesson.body.some((block) => block.type === 'prompt')) problems.push('needs a prompt block');
  if (!lesson.body.some((block) => block.type === 'activity')) problems.push('needs an activity');
  if (lesson.minutes < 10 || lesson.minutes > 30) problems.push('minutes should be 10 to 30');
  return problems;
}

export function shapeProblems(lesson: Lesson): string[] {
  if (ASSESSMENT_DAYS.includes(lesson.day)) return assessmentShapeProblems(lesson);
  if (lesson.day === PROJECT_LESSON_DAY) return projectLessonProblems(lesson);
  return teachingShapeProblems(lesson);
}

/** What the module must contain (diagrams, workflow builders, a project). */
export function requirementProblems(module: number, lessons: Lesson[], project: Project | null): string[] {
  const need = MODULE_REQUIREMENTS[module]!;
  const problems: string[] = [];
  const diagrams = lessons.reduce((sum, lesson) => sum + lesson.body.filter((block) => block.type === 'diagram').length, 0);
  if (diagrams < need.diagrams) problems.push(`module ${module} needs at least ${need.diagrams} diagram blocks, has ${diagrams}`);
  const builders = activitiesOf(lessons).filter((activity) => activity.kind === 'workflow-builder').length;
  if (builders < need.workflowBuilders) problems.push(`module ${module} needs at least ${need.workflowBuilders} workflow-builder activities, has ${builders}`);
  const charts = lessons.reduce((sum, lesson) => sum + lesson.body.filter((block) => (block.type as string) === 'chart').length, 0);
  if (charts < need.charts) problems.push(`module ${module} needs at least ${need.charts} chart blocks, has ${charts}`);
  const csv = lessons.reduce((sum, lesson) => sum + lesson.body.filter((block) => block.type === 'code' && block.language === 'csv').length, 0);
  if (csv < need.csvBlocks) problems.push(`module ${module} needs at least ${need.csvBlocks} csv code blocks (practice data), has ${csv}`);
  if (need.project && !project) problems.push(`module ${module} must have a project`);
  if (!need.project && project) problems.push(`module ${module} has a project it should not have`);
  return problems;
}

const moduleNumber = process.env.CHECK_DA_MODULE;

/** The module's lessons placed at their real days in a course whose other lessons are stubs. */
function courseWithModule(index: number): { course: Course; mine: string[]; lessons: Lesson[]; project: Project | null } {
  const syllabus = getSyllabus(COURSE)!;
  const first = (syllabus.modules ?? []).slice(0, index).reduce((sum, module) => sum + module.topics.length, 0);
  const count = syllabus.modules?.[index]?.topics.length ?? 0;
  const pad = String(index + 1).padStart(2, '0');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const loaded = require(`./courses/${COURSE}/module-${pad}`) as { lessons: Lesson[]; project: Project | null };
  expect(loaded.lessons).toHaveLength(count);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const skills = (require(`./courses/${COURSE}/skills`) as { SKILLS: Course['skills'] }).SKILLS;
  const stub = (position: number): Lesson => ({ id: `${COURSE}-${String(position + 1).padStart(2, '0')}`, day: position + 1, title: syllabus.topics[position]!, summary: 'stub', minutes: 10, skills: [], body: [], quiz: [], task: { title: 'stub', steps: [], minutes: 5 } });
  const lessons = syllabus.topics.map((_, position) => (position >= first && position < first + count ? loaded.lessons[position - first]! : stub(position)));
  const ordinal = loaded.project ? Number(/-p(\d+)$/.exec(loaded.project.id)?.[1] ?? 0) : 0;
  const projects: Project[] = loaded.project
    ? Array.from({ length: ordinal }, (_, position) => (position === ordinal - 1 ? loaded.project! : { id: `${COURSE}-p${position + 1}`, title: 'stub', summary: 'stub', outcome: 'stub', unlockAfterDay: 1, steps: [], submission: { kind: 'text', label: 'x', placeholder: 'x', hint: 'x' }, rubric: [] }))
    : [];
  const course: Course = {
    id: COURSE,
    kind: 'standard',
    title: syllabus.title,
    level: 'beginner',
    tagline: 'A tagline that is long enough to pass',
    description: 'A description long enough to pass the length check of the course rules for the course page.',
    finishLine: ['one', 'two'],
    objectives: ['Explain what a trigger is', 'Compare two workflows', 'Choose a platform'],
    audiences: ['career-changer'],
    skills,
    lessons,
    projects,
    icon: 'monitoring',
    updated: '2026-11-19',
  };
  return { course, mine: [...loaded.lessons.map((lesson) => lesson.id), ...(loaded.project ? [loaded.project.id] : [])], lessons: loaded.lessons, project: loaded.project };
}

if (moduleNumber) {
  describe(`${COURSE} module ${moduleNumber}`, () => {
    test('follows every lesson rule, has the lesson parts, the diagrams and the workflow builders it needs', () => {
      const index = Number(moduleNumber) - 1;
      const { course, mine, lessons, project } = courseWithModule(index);
      const problems = standardCourseProblems(course).filter((problem) => mine.some((id) => new RegExp(`${id}(?!\\d)`).test(problem)) || /quiz answers|longest choice/.test(problem));
      const shape = lessons.flatMap((lesson) => shapeProblems(lesson).map((problem) => `${lesson.id}: ${problem}`));
      expect([...problems, ...shape, ...requirementProblems(Number(moduleNumber), lessons, project)]).toEqual([]);
    });
  });
} else {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { dataAnalyticsBiCourse: course } = require(`./courses/${COURSE}`) as { dataAnalyticsBiCourse: Course };
  const whole = course.lessons.length === getSyllabus(COURSE)!.topics.length;
  (whole ? describe : describe.skip)(`${COURSE} (the whole course)`, () => {
    test('meets every course rule', () => {
      expect(standardCourseProblems(course)).toEqual([]);
    });
    test('every lesson has its parts', () => {
      expect(course.lessons.flatMap((lesson) => shapeProblems(lesson).map((problem) => `${lesson.id}: ${problem}`))).toEqual([]);
    });
    test('every module holds its diagrams, workflow builders and project', () => {
      const syllabus = getSyllabus(COURSE)!;
      const problems: string[] = [];
      let first = 0;
      (syllabus.modules ?? []).forEach((module, index) => {
        const lessons = course.lessons.slice(first, first + module.topics.length);
        const last = lessons[lessons.length - 1]!;
        const project = course.projects.find((candidate) => candidate.unlockAfterDay === last.day) ?? null;
        problems.push(...requirementProblems(index + 1, lessons, project));
        first += module.topics.length;
      });
      expect(problems).toEqual([]);
    });
    test('the final assessment is 30 questions per learner, five in each of six parts', () => {
      const parts = course.lessons.filter((lesson) => ASSESSMENT_DAYS.includes(lesson.day));
      expect(parts).toHaveLength(6);
      for (const level of EXPERIENCE_LEVELS) {
        expect(parts.reduce((sum, lesson) => sum + lesson.quiz.filter((question) => inAudience(question.audience, level)).length, 0)).toBe(30);
      }
    });
    test('the lessons total about 14 to 25 hours', () => {
      const hours = course.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0) / 60;
      expect(hours).toBeGreaterThanOrEqual(14);
      expect(hours).toBeLessThanOrEqual(25);
    });
  });
  test('the course skeleton is wired', () => {
    expect(course.id).toBe(COURSE);
    expect(course.modules).toHaveLength(12);
    expect(getSyllabus(COURSE)!.topics).toHaveLength(103);
  });
}
