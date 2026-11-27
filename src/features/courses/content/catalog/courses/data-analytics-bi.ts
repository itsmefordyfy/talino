import type { Course, CourseModule, Lesson, Project } from '../../types';
import { DATA_ANALYTICS_MODULES } from '../syllabus-data-analytics';
import { lessons as lessons01, project as project01 } from './data-analytics-bi/module-01';
import { lessons as lessons02, project as project02 } from './data-analytics-bi/module-02';
import { lessons as lessons03, project as project03 } from './data-analytics-bi/module-03';
import { lessons as lessons04, project as project04 } from './data-analytics-bi/module-04';
import { lessons as lessons05, project as project05 } from './data-analytics-bi/module-05';
import { lessons as lessons06, project as project06 } from './data-analytics-bi/module-06';
import { lessons as lessons07, project as project07 } from './data-analytics-bi/module-07';
import { lessons as lessons08, project as project08 } from './data-analytics-bi/module-08';
import { lessons as lessons09, project as project09 } from './data-analytics-bi/module-09';
import { lessons as lessons10, project as project10 } from './data-analytics-bi/module-10';
import { lessons as lessons11, project as project11 } from './data-analytics-bi/module-11';
import { lessons as lessons12, project as project12 } from './data-analytics-bi/module-12';
import { SKILLS } from './data-analytics-bi/skills';

/**
 * Data Analytics and Business Intelligence with AI (owner's brief, 2026-11-19). Twelve modules in `data-analytics-bi/module-NN.ts`, assembled here in syllabus order
 * (lesson `day` = position in the whole course). Projects sit in modules 3, 4, 6, 7, 8, 9, 10, 11 and 12. Everything is hands-on with fictional practice datasets
 * (`data-analytics-bi/datasets.ts`, generated and tested), real charts (the `chart` lesson block) and rule-checked activities; nothing connects to a spreadsheet, BI tool or AI service,
 * and no tool price, plan or feature is stated. English only (the owner's standing rule). Briefs: docs/content/DATA_ANALYTICS_BRIEF.md, docs/content/DATA_ANALYTICS_FACTS.md.
 */
const MODULE_LESSONS: Lesson[][] = [lessons01, lessons02, lessons03, lessons04, lessons05, lessons06, lessons07, lessons08, lessons09, lessons10, lessons11, lessons12];
const MODULE_PROJECTS: (Project | null)[] = [project01, project02, project03, project04, project05, project06, project07, project08, project09, project10, project11, project12];

const lessons: Lesson[] = MODULE_LESSONS.flat();

let nextDay = 1;
const modules: CourseModule[] = DATA_ANALYTICS_MODULES.map((module) => {
  const firstDay = nextDay;
  nextDay += module.topics.length;
  return { id: module.slug, title: module.title, summary: module.summary, firstDay, lastDay: nextDay - 1 };
});

export const dataAnalyticsBiCourse: Course = {
  id: 'data-analytics-bi',
  kind: 'standard',
  title: 'Data Analytics and Business Intelligence with AI',
  level: 'beginner',
  tagline: 'Turn raw data into decisions, and check what AI tells you.',
  description:
    'Learn to turn raw data into business insight with data analytics, business intelligence and AI. Collect, clean, analyse and visualise practice datasets, use spreadsheets and basic statistics, ask an AI assistant to find trends and anomalies and learn to verify its answers, design KPI dashboards, build a simple forecast and write the recommendations a manager can act on. No programming and no previous analytics experience needed, and no paid software required to finish.',
  finishLine: [
    'Nine finished projects, from a cleaned sales dataset and a spreadsheet analysis to a KPI dashboard, a forecast and an automated weekly reporting design',
    'A capstone business intelligence report: a business problem, a cleaned dataset, the KPIs and charts that answer it, a dashboard design, insights and recommendations, and an executive summary',
    'The habit that makes AI useful in analysis: ask it, then check its numbers against the data before anyone relies on them',
  ],
  objectives: [
    'Explain data analytics and business intelligence, the kinds of data and analytics, and the process from question to decision',
    'Collect, organise and clean business data: duplicates, blanks, inconsistent text, dates and formats',
    'Analyse data in a spreadsheet with formulas, lookups, pivot tables and charts, and apply basic statistics such as averages, spread, correlation and outliers',
    'Use an AI assistant to summarise data, write formulas and find patterns and anomalies, and verify every result against the original data',
    'Choose and read the right chart, tell a data story, define KPIs and design an interactive dashboard',
    'Build a simple forecast, judge its accuracy and limits, and turn analysis into recommendations and an automated, privacy-aware weekly report',
  ],
  audiences: ['fresh-grad', 'career-changer', 'builder'],
  skills: SKILLS,
  lessons,
  projects: MODULE_PROJECTS.filter((project): project is Project => project !== null),
  modules,
  icon: 'monitoring',
  updated: '2026-11-19',
};
