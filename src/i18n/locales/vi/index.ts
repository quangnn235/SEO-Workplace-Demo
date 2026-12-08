import { DeepStringRecord } from '../../types';
import { TranslationDictionary } from '../en';
import { viAudit } from './audit';
import { viCommon } from './common';
import { viCompetitors } from './competitors';
import { viContent } from './content';
import { viContext } from './context';
import { viDashboard } from './dashboard';
import { viEnums } from './enums';
import { viKeywords } from './keywords';
import { viLayout } from './layout';
import { viMapping } from './mapping';
import { viOnPage } from './onpage';
import { viPerformance } from './performance';
import { viPlanner } from './planner';
import { viProjects } from './projects';
import { viSettings } from './settings';

export const viDictionary: DeepStringRecord<TranslationDictionary> = {
  common: viCommon,
  enums: viEnums,
  layout: viLayout,
  context: viContext,
  dashboard: viDashboard,
  projects: viProjects,
  keywords: viKeywords,
  mapping: viMapping,
  content: viContent,
  audit: viAudit,
  onpage: viOnPage,
  competitors: viCompetitors,
  performance: viPerformance,
  planner: viPlanner,
  settings: viSettings,
};
