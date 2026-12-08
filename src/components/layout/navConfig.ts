import {
  Activity,
  CheckSquare,
  FileSearch,
  FileText,
  FolderKanban,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  LineChart,
  LucideIcon,
  Settings,
  Swords,
} from 'lucide-react';
import { NavPage } from '../../types/seo';

export interface NavItemConfig {
  id: NavPage;
  labelKey: string;
  icon: LucideIcon;
  sectionKey: string;
}

export interface NavSectionConfig {
  id: string;
  titleKey: string;
  items: NavItemConfig[];
}

export const NAV_SECTIONS: NavSectionConfig[] = [
  {
    id: 'workspace',
    titleKey: 'layout.nav.sections.workspace',
    items: [
      { id: 'dashboard', labelKey: 'layout.nav.items.dashboard', icon: LayoutDashboard, sectionKey: 'layout.nav.sections.workspace' },
      { id: 'projects', labelKey: 'layout.nav.items.projects', icon: FolderKanban, sectionKey: 'layout.nav.sections.workspace' },
    ],
  },
  {
    id: 'seoManagement',
    titleKey: 'layout.nav.sections.seoManagement',
    items: [
      { id: 'keyword-research', labelKey: 'layout.nav.items.keyword-research', icon: KeyRound, sectionKey: 'layout.nav.sections.seoManagement' },
      { id: 'keyword-mapping', labelKey: 'layout.nav.items.keyword-mapping', icon: GitBranch, sectionKey: 'layout.nav.sections.seoManagement' },
      { id: 'content-studio', labelKey: 'layout.nav.items.content-studio', icon: FileText, sectionKey: 'layout.nav.sections.seoManagement' },
    ],
  },
  {
    id: 'seoAnalysis',
    titleKey: 'layout.nav.sections.seoAnalysis',
    items: [
      { id: 'technical-audit', labelKey: 'layout.nav.items.technical-audit', icon: Activity, sectionKey: 'layout.nav.sections.seoAnalysis' },
      { id: 'onpage-checker', labelKey: 'layout.nav.items.onpage-checker', icon: FileSearch, sectionKey: 'layout.nav.sections.seoAnalysis' },
      { id: 'competitor-analysis', labelKey: 'layout.nav.items.competitor-analysis', icon: Swords, sectionKey: 'layout.nav.sections.seoAnalysis' },
      { id: 'seo-performance', labelKey: 'layout.nav.items.seo-performance', icon: LineChart, sectionKey: 'layout.nav.sections.seoAnalysis' },
    ],
  },
  {
    id: 'productivity',
    titleKey: 'layout.nav.sections.productivity',
    items: [
      { id: 'seo-planner', labelKey: 'layout.nav.items.seo-planner', icon: CheckSquare, sectionKey: 'layout.nav.sections.productivity' },
    ],
  },
  {
    id: 'system',
    titleKey: 'layout.nav.sections.system',
    items: [
      { id: 'settings', labelKey: 'layout.nav.items.settings', icon: Settings, sectionKey: 'layout.nav.sections.system' },
    ],
  },
];
