import { ProjectStatus, WebsiteType } from '../types/seo';

export const TARGET_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Canada',
  'Germany',
  'Australia',
  'France',
  'Singapore',
  'Japan',
  'Vietnam',
] as const;

export const TARGET_LANGUAGES = [
  'English',
  'Vietnamese',
  'German',
  'French',
  'Spanish',
  'Japanese',
] as const;

export const WEBSITE_TYPES: WebsiteType[] = [
  'SEO Agency',
  'E-commerce',
  'Tech Blog',
  'SaaS',
  'Editorial',
  'Lead Gen',
  'Marketplace',
];

export const PROJECT_STATUSES: ProjectStatus[] = ['Active', 'Needs Review', 'Paused'];
