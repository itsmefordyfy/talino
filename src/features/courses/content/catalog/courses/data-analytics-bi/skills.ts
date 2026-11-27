import type { Course } from '../../../types';

/** The skill meter of Data Analytics and Business Intelligence with AI: one skill per teaching module (Module 12's lessons review them), so every module builds exactly one. */
export const SKILLS: Course['skills'] = [
  { id: 'data-literacy', label: 'Data literacy' },
  { id: 'data-cleaning', label: 'Cleaning data' },
  { id: 'spreadsheet-analysis', label: 'Spreadsheet analysis' },
  { id: 'business-statistics', label: 'Business statistics' },
  { id: 'ai-analysis', label: 'AI-assisted analysis' },
  { id: 'data-visualization', label: 'Charts and data storytelling' },
  { id: 'dashboards-kpis', label: 'KPIs and dashboards' },
  { id: 'forecasting', label: 'Forecasting' },
  { id: 'business-decisions', label: 'Data-driven decisions' },
  { id: 'automated-reporting', label: 'Automated reporting' },
];
