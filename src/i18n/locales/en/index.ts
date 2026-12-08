import { enAudit } from './audit';
import { enCommon } from './common';
import { enCompetitors } from './competitors';
import { enContent } from './content';
import { enContext } from './context';
import { enDashboard } from './dashboard';
import { enEnums } from './enums';
import { enKeywords } from './keywords';
import { enLayout } from './layout';
import { enMapping } from './mapping';
import { enOnPage } from './onpage';
import { enPerformance } from './performance';
import { enPlanner } from './planner';
import { enProjects } from './projects';
import { enSettings } from './settings';

export const enDictionary = {
  common: enCommon,
  enums: enEnums,
  layout: enLayout,
  context: enContext,
  dashboard: enDashboard,
  projects: enProjects,
  keywords: enKeywords,
  mapping: enMapping,
  content: enContent,
  audit: enAudit,
  onpage: enOnPage,
  competitors: enCompetitors,
  performance: enPerformance,
  planner: enPlanner,
  settings: enSettings,
};

export type TranslationDictionary = typeof enDictionary;
