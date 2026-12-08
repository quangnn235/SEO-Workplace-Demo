import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_RUNS,
  INITIAL_CLUSTERS,
  INITIAL_COMPETITORS,
  INITIAL_COMPETITOR_GAPS,
  INITIAL_CONTENT_ITEMS,
  INITIAL_COUNTRY_PERFORMANCE,
  INITIAL_CRAWL_PAGES,
  INITIAL_ISSUES,
  INITIAL_KEYWORDS,
  INITIAL_MAPPINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ONPAGE_PROFILES,
  INITIAL_PAGE_PERFORMANCE,
  INITIAL_PERFORMANCE_BY_PROJECT,
  INITIAL_PROJECTS,
  INITIAL_QUERY_PERFORMANCE,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
} from '../data/mockSeed';
import {
  ActivityItem,
  AuditRun,
  Competitor,
  CompetitorGapKeyword,
  ContentItem,
  ContentStatus,
  CountryPerformance,
  CrawlConfig,
  CrawlPage,
  FunnelStage,
  IssueCategory,
  IssueSeverity,
  IssueStatus,
  Keyword,
  KeywordCluster,
  KeywordMappingItem,
  NavPage,
  NotificationItem,
  OnPageProfile,
  PagePerformance,
  PerformancePoint,
  Project,
  QueryPerformance,
  SearchIntent,
  SeoTask,
  TaskStatus,
  TechnicalIssue,
  ToastMessage,
  WorkspaceSettings,
} from '../types/seo';

const STORAGE_KEY = 'seo_workspace_state_v2';

interface PersistedState {
  mappingSchemaVersion?: number;
  contentSchemaVersion?: number;
  auditSchemaVersion?: number;
  performanceSchemaVersion?: number;
  plannerSchemaVersion?: number;
  activeProjectId: string;
  selectedProjectDetailId: string | null;
  activePage: NavPage;
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  projects: Project[];
  clusters: KeywordCluster[];
  keywords: Keyword[];
  mappings: KeywordMappingItem[];
  contentItems: ContentItem[];
  issues: TechnicalIssue[];
  auditRuns: AuditRun[];
  crawlPages: CrawlPage[];
  onPageProfiles: OnPageProfile[];
  competitors: Competitor[];
  competitorGaps: CompetitorGapKeyword[];
  performanceByProject: Record<string, PerformancePoint[]>;
  queryPerformance: QueryPerformance[];
  pagePerformance: PagePerformance[];
  countryPerformance: CountryPerformance[];
  tasks: SeoTask[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  settings: WorkspaceSettings;
}

const EMPTY_FALLBACK_PROJECT: Project = {
  id: '',
  name: 'No Website Selected',
  websiteUrl: 'https://example.com',
  domain: 'no-website.local',
  description: 'Create a new SEO project or restore demo data to begin tracking.',
  status: 'Paused',
  targetCountry: 'United States',
  targetLanguage: 'English',
  industry: 'General',
  websiteType: 'SaaS',
  competitorWebsites: [],
  gscConnected: false,
  lastCrawled: '—',
  createdAt: '—',
  organicClicks30d: 0,
  organicImpressions30d: 0,
  avgCtr: 0,
  avgPosition: 0,
  clicksDeltaPct: 0,
  impressionsDeltaPct: 0,
};

function normalizeProject(p: Project): Project {
  return {
    ...p,
    websiteUrl: p.websiteUrl || `https://${p.domain}`,
    description: p.description || `${p.name} organic search workspace.`,
    industry: p.industry || p.websiteType,
    competitorWebsites: Array.isArray(p.competitorWebsites) ? p.competitorWebsites : [],
  };
}

const SEED_KEYWORD_BY_ID = new Map(INITIAL_KEYWORDS.map((k) => [k.id, k]));

function normalizeKeyword(k: Keyword): Keyword {
  const seed = SEED_KEYWORD_BY_ID.get(k.id);
  return {
    ...k,
    searchVolume: k.searchVolume === undefined ? (seed?.searchVolume ?? null) : k.searchVolume,
    difficulty: k.difficulty === undefined ? (seed?.difficulty ?? null) : k.difficulty,
    cpc: k.cpc === undefined ? (seed?.cpc ?? null) : k.cpc,
    brandType: k.brandType ?? seed?.brandType ?? 'Non-Brand',
    keywordRole: k.keywordRole ?? seed?.keywordRole ?? 'Primary',
    priority: k.priority ?? seed?.priority ?? 'Medium',
    status: k.status ?? seed?.status ?? 'Targeting',
    notes: k.notes ?? seed?.notes ?? '',
    isDemoData: k.isDemoData ?? seed?.isDemoData ?? false,
  };
}

const SEED_MAPPING_BY_ID = new Map(INITIAL_MAPPINGS.map((m) => [m.id, m]));

function normalizeMapping(m: KeywordMappingItem): KeywordMappingItem {
  const primaries =
    Array.isArray(m.primaryKeywords) && m.primaryKeywords.length > 0
      ? m.primaryKeywords
      : m.primaryKeyword
      ? [m.primaryKeyword]
      : [];
  const primarySet = new Set(primaries.map((p) => p.toLowerCase()));
  const secondaries = Array.isArray(m.secondaryKeywords)
    ? m.secondaryKeywords.filter((s) => s.trim() && !primarySet.has(s.trim().toLowerCase()))
    : [];
  return {
    ...m,
    primaryKeyword: primaries[0] ?? '',
    primaryKeywords: primaries,
    secondaryKeywords: secondaries,
  };
}

const SEED_CONTENT_BY_ID = new Map(INITIAL_CONTENT_ITEMS.map((c) => [c.id, c]));

function normalizeContentStatus(raw: string): ContentStatus {
  if (raw === 'Brief Ready') return 'Brief';
  if (raw === 'Drafting') return 'Writing';
  if (raw === 'In Review') return 'Review';
  if (
    raw === 'Idea' ||
    raw === 'Brief' ||
    raw === 'Writing' ||
    raw === 'Review' ||
    raw === 'Published' ||
    raw === 'Updating' ||
    raw === 'Archived'
  ) {
    return raw;
  }
  return 'Brief';
}

function normalizeContentItem(c: ContentItem): ContentItem {
  const seed = SEED_CONTENT_BY_ID.get(c.id);
  const status = normalizeContentStatus(String(c.status));
  return {
    ...c,
    status,
    clusterId: c.clusterId === undefined ? (seed?.clusterId ?? null) : c.clusterId,
    contentType: c.contentType ?? seed?.contentType ?? 'Guide',
    priority: c.priority ?? seed?.priority ?? 'Medium',
    publishedDate:
      c.publishedDate === undefined
        ? seed?.publishedDate ?? (status === 'Published' ? c.updatedAt : null)
        : c.publishedDate,
    targetAudience: c.targetAudience ?? seed?.targetAudience ?? '',
    contentObjective: c.contentObjective ?? seed?.contentObjective ?? '',
    editorialNotes: c.editorialNotes ?? seed?.editorialNotes ?? '',
    secondaryKeywords: Array.isArray(c.secondaryKeywords) ? c.secondaryKeywords : [],
    internalLinks: Array.isArray(c.internalLinks) ? c.internalLinks : [],
    outline: Array.isArray(c.outline) ? c.outline : [],
  };
}

const SEED_ISSUE_BY_ID = new Map(INITIAL_ISSUES.map((i) => [i.id, i]));

function normalizeIssueSeverity(raw: string): IssueSeverity {
  if (raw === 'Warning') return 'High';
  if (raw === 'Critical' || raw === 'High' || raw === 'Medium' || raw === 'Low' || raw === 'Notice') {
    return raw;
  }
  return 'Medium';
}

function normalizeIssueCategory(raw: string): IssueCategory {
  if (raw === 'Crawlability') return 'Indexability';
  if (raw === 'Meta & Content') return 'Metadata';
  if (raw === 'Performance') return 'Content';
  if (raw === 'Links') return 'Internal Linking';
  if (raw === 'Schema') return 'Structured Data';
  if (
    raw === 'Indexability' ||
    raw === 'Metadata' ||
    raw === 'Content' ||
    raw === 'Internal Linking' ||
    raw === 'HTTP Status' ||
    raw === 'Canonical' ||
    raw === 'Images' ||
    raw === 'Structured Data'
  ) {
    return raw;
  }
  return 'Indexability';
}

const SEED_TASK_BY_ID = new Map(INITIAL_TASKS.map((t) => [t.id, t]));

function normalizeTaskStatus(raw: string): TaskStatus {
  if (raw === 'Review') return 'In Progress';
  if (
    raw === 'Backlog' ||
    raw === 'To Do' ||
    raw === 'In Progress' ||
    raw === 'Done' ||
    raw === 'Cancelled'
  ) {
    return raw;
  }
  return 'To Do';
}

function normalizeTaskPriority(raw: string): SeoTask['priority'] {
  if (raw === 'Critical' || raw === 'High' || raw === 'Medium' || raw === 'Low') return raw;
  return 'Medium';
}

function normalizeTask(t: SeoTask, preferSeed = false): SeoTask {
  const seed = SEED_TASK_BY_ID.get(t.id);
  if (preferSeed && seed) {
    return seed;
  }
  const relatedUrl = t.relatedUrl ?? seed?.relatedUrl ?? t.linkedRef ?? '';
  return {
    ...t,
    status: normalizeTaskStatus(String(t.status)),
    priority: normalizeTaskPriority(String(t.priority)),
    createdAt: t.createdAt ?? seed?.createdAt ?? '2026-12-01',
    relatedUrl,
    relatedKeyword: t.relatedKeyword ?? seed?.relatedKeyword ?? '',
    relatedContentId:
      t.relatedContentId === undefined ? (seed?.relatedContentId ?? null) : t.relatedContentId,
    relatedIssueId:
      t.relatedIssueId === undefined ? (seed?.relatedIssueId ?? null) : t.relatedIssueId,
    linkedRef: t.linkedRef ?? relatedUrl,
  };
}

function normalizeTargetUrlPath(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.startsWith('/')
    ? trimmed
    : `/${trimmed}`;
}

function syncKeywordToMappings(
  mappings: KeywordMappingItem[],
  projectId: string,
  term: string,
  role: Keyword['keywordRole'],
  nextUrlRaw: string | null,
  prevTerm?: string,
  prevUrlRaw?: string | null,
  homepageLabel = 'Homepage'
): KeywordMappingItem[] {
  const cleanTerm = term.trim();
  const cleanOldTerm = (prevTerm ?? term).trim();
  if (!projectId || !cleanTerm) return mappings;

  const oldTermLower = cleanOldTerm.toLowerCase();
  const nextUrl = nextUrlRaw ? normalizeTargetUrlPath(nextUrlRaw) : '';
  const prevUrl = prevUrlRaw ? normalizeTargetUrlPath(prevUrlRaw) : '';

  let nextMappings = mappings.map((m) => {
    if (m.projectId !== projectId) return m;
    const isOldUrl = prevUrl && m.targetUrl.toLowerCase() === prevUrl.toLowerCase();
    const isSameAsNext = nextUrl && m.targetUrl.toLowerCase() === nextUrl.toLowerCase();
    if (!isOldUrl || (isSameAsNext && cleanOldTerm.toLowerCase() === cleanTerm.toLowerCase())) {
      return m;
    }
    const nextPrims = (m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : [])).filter(
      (p) => p.toLowerCase() !== oldTermLower
    );
    const nextSecs = m.secondaryKeywords.filter((s) => s.toLowerCase() !== oldTermLower);
    return normalizeMapping({
      ...m,
      primaryKeyword: nextPrims[0] ?? '',
      primaryKeywords: nextPrims,
      secondaryKeywords: nextSecs,
      status:
        nextPrims.length === 0 && nextSecs.length === 0
          ? 'Unmapped'
          : nextPrims.length <= 1 && m.status === 'Cannibalization Risk'
          ? 'Mapped'
          : m.status,
    });
  });

  if (!nextUrl) {
    return nextMappings;
  }

  const termLower = cleanTerm.toLowerCase();
  const existingIdx = nextMappings.findIndex(
    (m) => m.projectId === projectId && m.targetUrl.toLowerCase() === nextUrl.toLowerCase()
  );

  if (existingIdx !== -1) {
    const current = normalizeMapping(nextMappings[existingIdx]);
    let prims = (current.primaryKeywords ?? []).filter((p) => p.toLowerCase() !== oldTermLower);
    let secs = current.secondaryKeywords.filter((s) => s.toLowerCase() !== oldTermLower);

    if (role === 'Primary') {
      secs = secs.filter((s) => s.toLowerCase() !== termLower);
      if (!prims.some((p) => p.toLowerCase() === termLower)) {
        prims = [...prims, cleanTerm];
      }
    } else {
      prims = prims.filter((p) => p.toLowerCase() !== termLower);
      if (!secs.some((s) => s.toLowerCase() === termLower)) {
        secs = [...secs, cleanTerm];
      }
    }

    nextMappings[existingIdx] = normalizeMapping({
      ...current,
      primaryKeyword: prims[0] ?? '',
      primaryKeywords: prims,
      secondaryKeywords: secs,
      status:
        prims.length > 1
          ? 'Cannibalization Risk'
          : current.status === 'Unmapped'
          ? 'Mapped'
          : current.status,
    });
    return nextMappings;
  }

  const derivedTitle =
    nextUrl === '/'
      ? homepageLabel
      : nextUrl
          .split('/')
          .filter(Boolean)
          .pop()
          ?.replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()) || nextUrl;

  const created: KeywordMappingItem = {
    id: `map-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    projectId,
    targetUrl: nextUrl,
    pageTitle: derivedTitle,
    primaryKeyword: role === 'Primary' ? cleanTerm : '',
    primaryKeywords: role === 'Primary' ? [cleanTerm] : [],
    secondaryKeywords: role === 'Secondary' ? [cleanTerm] : [],
    pageType: 'Landing Page',
    funnelStage: 'MOFU',
    status: 'Mapped',
    monthlyTrafficEst: 650,
    notes: '',
  };
  return [created, ...nextMappings];
}

function normalizeIssue(issue: TechnicalIssue): TechnicalIssue {
  const seed = SEED_ISSUE_BY_ID.get(issue.id);
  const severity = normalizeIssueSeverity(String(issue.severity));
  const category = normalizeIssueCategory(String(issue.category));
  return {
    ...issue,
    severity,
    category,
    whyItMatters:
      issue.whyItMatters ??
      seed?.whyItMatters ??
      'Resolving this technical issue improves crawl efficiency, indexation clarity, and organic ranking stability.',
    affectedUrls:
      Array.isArray(issue.affectedUrls) && issue.affectedUrls.length > 0
        ? issue.affectedUrls
        : seed?.affectedUrls ?? [
            {
              url: issue.sampleUrl || '/',
              httpStatus: category === 'HTTP Status' ? 404 : 200,
              urlStatus: issue.status === 'Fixed' ? 'Resolved' : 'Needs Inspection',
            },
          ],
  };
}

function calculateHealthScoreFromIssues(issues: TechnicalIssue[]): number {
  const weights: Record<IssueSeverity, number> = {
    Critical: 9,
    High: 5,
    Medium: 3,
    Low: 1,
    Notice: 0,
  };
  const penalty = issues
    .filter((i) => i.status !== 'Fixed')
    .reduce((sum, i) => sum + weights[i.severity], 0);
  return Math.max(25, Math.min(100, 100 - penalty));
}

function getDefaultState(): PersistedState {
  return {
    mappingSchemaVersion: 3,
    contentSchemaVersion: 4,
    auditSchemaVersion: 5,
    performanceSchemaVersion: 6,
    plannerSchemaVersion: 7,
    activeProjectId: INITIAL_PROJECTS[0].id,
    selectedProjectDetailId: null,
    activePage: 'dashboard',
    theme: 'light',
    sidebarCollapsed: false,
    projects: INITIAL_PROJECTS,
    clusters: INITIAL_CLUSTERS,
    keywords: INITIAL_KEYWORDS,
    mappings: INITIAL_MAPPINGS,
    contentItems: INITIAL_CONTENT_ITEMS,
    issues: INITIAL_ISSUES,
    auditRuns: INITIAL_AUDIT_RUNS,
    crawlPages: INITIAL_CRAWL_PAGES,
    onPageProfiles: INITIAL_ONPAGE_PROFILES,
    competitors: INITIAL_COMPETITORS,
    competitorGaps: INITIAL_COMPETITOR_GAPS,
    performanceByProject: INITIAL_PERFORMANCE_BY_PROJECT,
    queryPerformance: INITIAL_QUERY_PERFORMANCE,
    pagePerformance: INITIAL_PAGE_PERFORMANCE,
    countryPerformance: INITIAL_COUNTRY_PERFORMANCE,
    tasks: INITIAL_TASKS,
    activities: INITIAL_ACTIVITIES,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
  };
}

function getEmptyState(): PersistedState {
  return {
    mappingSchemaVersion: 3,
    contentSchemaVersion: 4,
    auditSchemaVersion: 5,
    performanceSchemaVersion: 6,
    plannerSchemaVersion: 7,
    activeProjectId: '',
    selectedProjectDetailId: null,
    activePage: 'settings',
    theme: 'light',
    sidebarCollapsed: false,
    projects: [],
    clusters: [],
    keywords: [],
    mappings: [],
    contentItems: [],
    issues: [],
    auditRuns: [],
    crawlPages: [],
    onPageProfiles: [],
    competitors: [],
    competitorGaps: [],
    performanceByProject: {},
    queryPerformance: [],
    pagePerformance: [],
    countryPerformance: [],
    tasks: [],
    activities: [],
    notifications: [],
    settings: INITIAL_SETTINGS,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fallback = getDefaultState();
    const isExplicitEmptyWorkspace =
      Array.isArray(parsed.projects) && parsed.projects.length === 0;
    if (isExplicitEmptyWorkspace) {
      return {
        ...getEmptyState(),
        ...parsed,
        projects: [],
        activeProjectId: '',
        selectedProjectDetailId: null,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
        settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
      };
    }
    const projects =
      parsed.projects && parsed.projects.length > 0
        ? parsed.projects.map(normalizeProject)
        : fallback.projects;
    const keywords =
      parsed.keywords && Array.isArray(parsed.keywords)
        ? parsed.keywords.map(normalizeKeyword)
        : fallback.keywords;
    let mappings =
      parsed.mappings && Array.isArray(parsed.mappings)
        ? parsed.mappings.map((m) => {
            const seed = SEED_MAPPING_BY_ID.get(m.id);
            if ((parsed.mappingSchemaVersion ?? 0) < 3 && seed) {
              return normalizeMapping(seed);
            }
            return normalizeMapping(m);
          })
        : fallback.mappings;
    if ((parsed.mappingSchemaVersion ?? 0) < 3) {
      const existingIds = new Set(mappings.map((m) => m.id));
      const newSeeds = INITIAL_MAPPINGS.filter((s) => !existingIds.has(s.id));
      mappings = [...mappings, ...newSeeds];
    }

    let contentItems =
      parsed.contentItems && Array.isArray(parsed.contentItems)
        ? parsed.contentItems.map((c) => {
            const seed = SEED_CONTENT_BY_ID.get(c.id);
            if ((parsed.contentSchemaVersion ?? 0) < 4 && seed) {
              return normalizeContentItem(seed);
            }
            return normalizeContentItem(c);
          })
        : fallback.contentItems;
    if ((parsed.contentSchemaVersion ?? 0) < 4) {
      const existingContentIds = new Set(contentItems.map((c) => c.id));
      const newContentSeeds = INITIAL_CONTENT_ITEMS.filter((s) => !existingContentIds.has(s.id));
      contentItems = [...contentItems, ...newContentSeeds];
    }

    let issues =
      parsed.issues && Array.isArray(parsed.issues)
        ? parsed.issues.map((i) => {
            const seed = SEED_ISSUE_BY_ID.get(i.id);
            if ((parsed.auditSchemaVersion ?? 0) < 5 && seed) {
              return normalizeIssue(seed);
            }
            return normalizeIssue(i);
          })
        : fallback.issues;
    if ((parsed.auditSchemaVersion ?? 0) < 5) {
      const existingIssueIds = new Set(issues.map((i) => i.id));
      const newIssueSeeds = INITIAL_ISSUES.filter((s) => !existingIssueIds.has(s.id));
      issues = [...issues, ...newIssueSeeds];
    }

    const auditRuns =
      parsed.auditRuns && Array.isArray(parsed.auditRuns) && (parsed.auditSchemaVersion ?? 0) >= 5
        ? parsed.auditRuns
        : fallback.auditRuns;

    const needsPerfUpgrade = (parsed.performanceSchemaVersion ?? 0) < 6;
    const performanceByProject: Record<string, PerformancePoint[]> = {
      ...(parsed.performanceByProject ?? {}),
    };
    if (needsPerfUpgrade) {
      Object.entries(INITIAL_PERFORMANCE_BY_PROJECT).forEach(([pid, series]) => {
        performanceByProject[pid] = series;
      });
    } else {
      Object.entries(INITIAL_PERFORMANCE_BY_PROJECT).forEach(([pid, series]) => {
        if (!performanceByProject[pid] || performanceByProject[pid].length < 90) {
          performanceByProject[pid] = series;
        }
      });
    }

    const seedQueryById = new Map(INITIAL_QUERY_PERFORMANCE.map((q) => [q.id, q]));
    let queryPerformance =
      parsed.queryPerformance && Array.isArray(parsed.queryPerformance)
        ? parsed.queryPerformance.map((q) =>
            needsPerfUpgrade && seedQueryById.has(q.id) ? seedQueryById.get(q.id)! : q
          )
        : fallback.queryPerformance;
    if (needsPerfUpgrade) {
      const existingQIds = new Set(queryPerformance.map((q) => q.id));
      queryPerformance = [
        ...queryPerformance,
        ...INITIAL_QUERY_PERFORMANCE.filter((q) => !existingQIds.has(q.id)),
      ];
    }

    const seedPageById = new Map(INITIAL_PAGE_PERFORMANCE.map((p) => [p.id, p]));
    let pagePerformance =
      parsed.pagePerformance && Array.isArray(parsed.pagePerformance)
        ? parsed.pagePerformance.map((p) => {
            if (needsPerfUpgrade && seedPageById.has(p.id)) {
              return seedPageById.get(p.id)!;
            }
            return {
              ...p,
              impressionsChangePct:
                p.impressionsChangePct ?? seedPageById.get(p.id)?.impressionsChangePct ?? 12.4,
            };
          })
        : fallback.pagePerformance;
    if (needsPerfUpgrade) {
      const existingPIds = new Set(pagePerformance.map((p) => p.id));
      pagePerformance = [
        ...pagePerformance,
        ...INITIAL_PAGE_PERFORMANCE.filter((p) => !existingPIds.has(p.id)),
      ];
    }

    const countryPerformance =
      parsed.countryPerformance && Array.isArray(parsed.countryPerformance) && !needsPerfUpgrade
        ? parsed.countryPerformance
        : fallback.countryPerformance;

    const needsPlannerUpgrade = (parsed.plannerSchemaVersion ?? 0) < 7;

    let tasks: SeoTask[] =
      parsed.tasks && Array.isArray(parsed.tasks)
        ? parsed.tasks.map((t) => normalizeTask(t, needsPlannerUpgrade))
        : fallback.tasks;

    if (needsPlannerUpgrade) {
      const existingTaskIds = new Set(tasks.map((t) => t.id));
      tasks = [...tasks, ...INITIAL_TASKS.filter((t) => !existingTaskIds.has(t.id))];
    }

    return {
      ...fallback,
      ...parsed,
      mappingSchemaVersion: 3,
      contentSchemaVersion: 4,
      auditSchemaVersion: 5,
      performanceSchemaVersion: 6,
      plannerSchemaVersion: 7,
      projects,
      keywords,
      mappings,
      contentItems,
      issues,
      auditRuns,
      performanceByProject,
      queryPerformance,
      pagePerformance,
      countryPerformance,
      tasks,
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return getDefaultState();
  }
}

export type CreateProjectInput = Omit<
  Project,
  | 'id'
  | 'createdAt'
  | 'lastCrawled'
  | 'organicClicks30d'
  | 'organicImpressions30d'
  | 'avgCtr'
  | 'avgPosition'
  | 'clicksDeltaPct'
  | 'impressionsDeltaPct'
>;

export type AddTaskInput = {
  projectId?: string;
  title: string;
  description: string;
  category: SeoTask['category'];
  priority: SeoTask['priority'];
  status: TaskStatus;
  dueDate: string;
  createdAt?: string;
  relatedUrl?: string;
  relatedKeyword?: string;
  relatedContentId?: string | null;
  relatedIssueId?: string | null;
  linkedRef?: string;
  assignee: string;
};

export interface ImportWorkspaceResult {
  ok: boolean;
  error?: string;
  counts?: {
    projects: number;
    keywords: number;
    contentItems: number;
    issues: number;
    tasks: number;
  };
}

interface WorkspaceContextValue {
  activeProjectId: string;
  activeProject: Project;
  hasProjects: boolean;
  selectedProjectDetailId: string | null;
  activePage: NavPage;
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  projects: Project[];
  projectKeywords: Keyword[];
  projectClusters: KeywordCluster[];
  projectMappings: KeywordMappingItem[];
  projectContentItems: ContentItem[];
  projectIssues: TechnicalIssue[];
  projectAuditRuns: AuditRun[];
  projectCrawlPages: CrawlPage[];
  projectOnPageProfiles: OnPageProfile[];
  projectCompetitors: Competitor[];
  projectCompetitorGaps: CompetitorGapKeyword[];
  projectPerformance: PerformancePoint[];
  projectQueryPerformance: QueryPerformance[];
  projectPagePerformance: PagePerformance[];
  projectCountryPerformance: CountryPerformance[];
  projectTasks: SeoTask[];
  projectActivities: ActivityItem[];

  allClusters: KeywordCluster[];
  allKeywords: Keyword[];
  allMappings: KeywordMappingItem[];
  allContentItems: ContentItem[];
  allIssues: TechnicalIssue[];
  allCrawlPages: CrawlPage[];
  allCompetitors: Competitor[];
  allQueryPerformance: QueryPerformance[];
  allPagePerformance: PagePerformance[];
  performanceByProject: Record<string, PerformancePoint[]>;
  allTasks: SeoTask[];
  allActivities: ActivityItem[];
  notifications: NotificationItem[];
  settings: WorkspaceSettings;
  toasts: ToastMessage[];

  setActivePage: (page: NavPage) => void;
  setActiveProjectId: (id: string) => void;
  setSelectedProjectDetailId: (id: string | null) => void;
  openProjectDetail: (id: string) => void;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  // Project CRUD
  createProject: (input: CreateProjectInput) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  // Keywords & Clusters
  addKeyword: (input: Omit<Keyword, 'id' | 'projectId' | 'updatedAt'>, targetProjectId?: string) => void;
  updateKeyword: (id: string, updates: Partial<Keyword>) => void;
  deleteKeyword: (id: string) => void;
  bulkDeleteKeywords: (keywordIds: string[]) => void;
  bulkAssignCluster: (keywordIds: string[], clusterId: string | null) => void;
  bulkUpdateKeywordsIntent: (keywordIds: string[], intent: SearchIntent) => void;
  importKeywords: (
    rows: Array<
      Omit<Keyword, 'id' | 'projectId' | 'updatedAt' | 'clusterId'> & {
        groupName?: string | null;
      }
    >,
    createMissingGroups?: boolean
  ) => number;
  addCluster: (name: string, pillarTopic: string, targetProjectId?: string) => KeywordCluster;
  renameCluster: (clusterId: string, name: string, pillarTopic?: string) => void;
  deleteCluster: (clusterId: string) => void;

  // Keyword Mapping
  addMapping: (input: Omit<KeywordMappingItem, 'id' | 'projectId'>) => void;
  updateMapping: (id: string, updates: Partial<KeywordMappingItem>) => void;
  deleteMapping: (id: string) => void;
  assignKeywordToUrl: (input: {
    keywordTerm: string;
    targetUrl: string;
    role: 'Primary' | 'Secondary';
    replaceFromUrl?: string | null;
    keepExistingPrimary?: boolean;
    pageTitle?: string;
    pageType?: KeywordMappingItem['pageType'];
    funnelStage?: FunnelStage;
  }) => void;
  assignKeywordsBulkToUrl: (input: {
    mappingId?: string;
    targetUrl: string;
    pageTitle: string;
    pageType: KeywordMappingItem['pageType'];
    funnelStage: FunnelStage;
    primaryKeyword: string | null;
    secondaryKeywords: string[];
    status?: KeywordMappingItem['status'];
    notes?: string;
  }) => void;
  setSolePrimaryForUrl: (mappingId: string, keywordTerm: string) => void;
  removeKeywordFromMapping: (mappingId: string, keywordTerm: string) => void;

  // Content Studio
  addContentItem: (
    input: Omit<ContentItem, 'id' | 'projectId' | 'updatedAt'>,
    targetProjectId?: string
  ) => ContentItem;
  updateContentItem: (id: string, updates: Partial<ContentItem>) => void;
  deleteContentItem: (id: string) => void;

  // Technical Audit & On-page
  updateIssueStatus: (id: string, status: IssueStatus) => void;
  runSimulatedCrawl: (targetProjectId?: string, config?: CrawlConfig) => AuditRun;
  saveOnPageProfile: (profile: OnPageProfile) => void;

  // Competitors
  addCompetitor: (input: Omit<Competitor, 'id' | 'projectId'>) => void;
  deleteCompetitor: (id: string) => void;
  importGapKeywordToResearch: (gapId: string) => void;

  // Planner Tasks
  pendingIssueTaskDraft: TechnicalIssue | null;
  openTaskModalFromIssue: (issue: TechnicalIssue) => void;
  clearPendingIssueTaskDraft: () => void;
  addTask: (input: AddTaskInput) => SeoTask;
  updateTask: (id: string, updates: Partial<SeoTask>) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;

  // Notifications & Settings
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (updates: Partial<WorkspaceSettings>) => void;
  exportWorkspaceJson: () => string;
  importWorkspaceData: (jsonText: string) => ImportWorkspaceResult;
  resetDemoData: () => void;
  clearLocalData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t, tEnum } = useI18n();
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingIssueTaskDraft, setPendingIssueTaskDraft] = useState<TechnicalIssue | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hasProjects = state.projects.length > 0;

  const activeProject = useMemo(() => {
    const found = state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0];
    if (found) return found;
    return {
      ...EMPTY_FALLBACK_PROJECT,
      name: t('context.fallbackProject.name'),
      description: t('context.fallbackProject.description'),
      industry: t('context.fallbackProject.industry'),
    };
  }, [state.projects, state.activeProjectId, t]);

  const setActivePage = useCallback((page: NavPage) => {
    setState((prev) => ({
      ...prev,
      activePage: page,
      selectedProjectDetailId: page === 'projects' ? prev.selectedProjectDetailId : null,
    }));
  }, []);

  const setActiveProjectId = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        return { ...prev, activeProjectId: id };
      });
      const target = state.projects.find((p) => p.id === id);
      if (target) {
        showToast(t('context.toasts.switchedProject', { name: target.name }), 'info');
      }
    },
    [state.projects, showToast, t]
  );

  const setSelectedProjectDetailId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, selectedProjectDetailId: id }));
  }, []);

  const openProjectDetail = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      activePage: 'projects',
      selectedProjectDetailId: id,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  }, []);

  const setTheme = useCallback((theme: 'light' | 'dark') => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setState((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setState((prev) => ({ ...prev, sidebarCollapsed: collapsed }));
  }, []);

  const appendActivity = (
    prev: PersistedState,
    projectId: string,
    action: string,
    target: string,
    module: NavPage
  ): ActivityItem[] => {
    const entry: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      action,
      target,
      timestamp: 'Just now',
      actor: prev.settings.profileName,
      module,
    };
    return [entry, ...prev.activities].slice(0, 40);
  };

  const createProject: WorkspaceContextValue['createProject'] = useCallback(
    (input) => {
      const id = `proj-${Date.now()}`;
      const today = new Date().toISOString().slice(0, 10);
      const newProject: Project = {
        ...input,
        id,
        createdAt: today,
        lastCrawled: today,
        organicClicks30d: 2480,
        organicImpressions30d: 78400,
        avgCtr: 3.16,
        avgPosition: 15.2,
        clicksDeltaPct: 8.4,
        impressionsDeltaPct: 12.1,
      };

      const starterSeries: PerformancePoint[] = Array.from({ length: 180 }, (_, idx) => {
        const d = new Date('2026-06-11');
        d.setDate(d.getDate() + idx);
        const offset = idx - 90;
        const clicks = Math.max(20, 65 + Math.round(offset * 0.45 + Math.sin(offset * 0.4) * 8));
        const impressions = Math.max(600, 2100 + offset * 14 + Math.round(Math.sin(offset * 0.4) * 180));
        return {
          date: d.toISOString().slice(0, 10),
          clicks,
          impressions,
          ctr: Number(((clicks / impressions) * 100).toFixed(2)),
          position: Number(Math.max(4, 15.8 - offset * 0.03).toFixed(1)),
        };
      });

      const starterCluster: KeywordCluster = {
        id: `cl-${Date.now()}`,
        projectId: id,
        name: t('context.misc.starterClusterName'),
        pillarTopic: input.industry || input.name,
      };

      const starterKeyword: Keyword = {
        id: `kw-${Date.now()}`,
        projectId: id,
        term: `${input.name.toLowerCase()} ${input.industry.toLowerCase()}`.trim(),
        searchVolume: 1600,
        difficulty: 34,
        cpc: 5.2,
        intent: 'Commercial',
        brandType: 'Non-Brand',
        keywordRole: 'Primary',
        clusterId: starterCluster.id,
        currentPosition: 9,
        previousPosition: 12,
        targetUrl: '/',
        priority: 'High',
        status: 'Targeting',
        notes: t('context.misc.starterNote'),
        isDemoData: true,
        starred: true,
        updatedAt: today,
      };

      const starterSiteTitle = t('context.misc.starterSiteTitle', { name: input.name });
      const starterCrawl: CrawlPage = {
        id: `cp-${Date.now()}`,
        projectId: id,
        url: '/',
        statusCode: 200,
        indexable: true,
        title: starterSiteTitle,
        titleLength: starterSiteTitle.length,
        metaDescLength: 138,
        h1Count: 1,
        wordCount: 920,
        loadTimeMs: 460,
        canonicalStatus: 'Valid',
        depth: 0,
      };

      const starterIssue: TechnicalIssue = {
        id: `iss-${Date.now()}`,
        projectId: id,
        title: t('context.misc.starterSitemapTitle'),
        description: t('context.misc.starterSitemapDesc', { domain: input.domain }),
        whyItMatters: t('context.misc.starterSitemapWhy'),
        recommendation: t('context.misc.starterSitemapRec'),
        severity: 'Notice',
        category: 'Indexability',
        affectedUrlsCount: 1,
        sampleUrl: '/sitemap.xml',
        affectedUrls: [
          { url: '/sitemap.xml', httpStatus: 200, urlStatus: 'Pending Verification' },
        ],
        status: 'Open',
        detectedAt: today,
      };

      const starterAuditRun: AuditRun = {
        id: `aud-${Date.now()}`,
        projectId: id,
        crawlDate: `${today} 09:00`,
        crawledUrlsCount: 1,
        totalIssuesCount: 1,
        healthScore: 98,
        durationSec: 12,
        status: 'Completed',
        config: {
          startingUrl: input.websiteUrl,
          maxUrls: state.settings.defaultMaxCrawlUrls || 500,
          crawlDepth: state.settings.defaultCrawlDepth || 4,
          respectRobotsTxt: state.settings.defaultRespectRobotsTxt,
          includeSubdomains: false,
          requestDelayMs: 250,
        },
        issuesSnapshot: [
          {
            issueId: starterIssue.id,
            title: starterIssue.title,
            severity: starterIssue.severity,
            category: starterIssue.category,
            affectedUrlsCount: 1,
            status: 'Open',
          },
        ],
      };

      const starterCompetitors: Competitor[] = input.competitorWebsites.map((compDomain, idx) => ({
        id: `comp-${Date.now()}-${idx}`,
        projectId: id,
        domain: compDomain,
        name: compDomain.split('.')[0].replace(/^./, (c) => c.toUpperCase()),
        domainRating: 68 + idx * 4,
        estMonthlyTraffic: 95000 + idx * 32000,
        rankingKeywords: 9400 + idx * 2800,
        commonKeywords: 420 + idx * 140,
        visibilityShare: 24 + idx * 5,
      }));

      const starterQueries: QueryPerformance[] = [
        {
          id: `qp-${Date.now()}-1`,
          projectId: id,
          query: input.name.toLowerCase(),
          clicks: 940,
          impressions: 12800,
          ctr: 7.34,
          position: 1.8,
          positionChange: 0.4,
          device: 'Desktop',
        },
        {
          id: `qp-${Date.now()}-2`,
          projectId: id,
          query: `${input.industry.toLowerCase()} solutions`,
          clicks: 520,
          impressions: 24400,
          ctr: 2.13,
          position: 9.6,
          positionChange: 1.9,
          device: 'Desktop',
        },
        {
          id: `qp-${Date.now()}-3`,
          projectId: id,
          query: `best ${input.industry.toLowerCase()} guide`,
          clicks: 310,
          impressions: 17200,
          ctr: 1.8,
          position: 13.4,
          positionChange: 1.1,
          device: 'Mobile',
        },
      ];

      const starterPages: PagePerformance[] = [
        {
          id: `pp-${Date.now()}-1`,
          projectId: id,
          url: '/',
          clicks: 1640,
          impressions: 42100,
          ctr: 3.9,
          position: 7.4,
          clicksChangePct: 11.2,
          impressionsChangePct: 24.6,
        },
        {
          id: `pp-${Date.now()}-2`,
          projectId: id,
          url: '/solutions',
          clicks: 490,
          impressions: 19600,
          ctr: 2.5,
          position: 10.8,
          clicksChangePct: -4.2,
          impressionsChangePct: 15.8,
        },
      ];

      const starterCountries: CountryPerformance[] = [
        {
          id: `cp-${Date.now()}-1`,
          projectId: id,
          country: input.targetCountry || 'United States',
          countryCode: 'US',
          clicks: 1480,
          impressions: 38200,
          ctr: 3.87,
          position: 6.9,
          sharePct: 68.5,
        },
        {
          id: `cp-${Date.now()}-2`,
          projectId: id,
          country: 'United Kingdom',
          countryCode: 'GB',
          clicks: 420,
          impressions: 12100,
          ctr: 3.47,
          position: 8.2,
          sharePct: 19.4,
        },
        {
          id: `cp-${Date.now()}-3`,
          projectId: id,
          country: 'Canada',
          countryCode: 'CA',
          clicks: 260,
          impressions: 8400,
          ctr: 3.1,
          position: 9.4,
          sharePct: 12.1,
        },
      ];

      setState((prev) => ({
        ...prev,
        projects: [newProject, ...prev.projects],
        activeProjectId: id,
        clusters: [starterCluster, ...prev.clusters],
        keywords: [starterKeyword, ...prev.keywords],
        crawlPages: [starterCrawl, ...prev.crawlPages],
        issues: [starterIssue, ...prev.issues],
        auditRuns: [starterAuditRun, ...prev.auditRuns],
        competitors: [...starterCompetitors, ...prev.competitors],
        queryPerformance: [...starterQueries, ...prev.queryPerformance],
        pagePerformance: [...starterPages, ...prev.pagePerformance],
        countryPerformance: [...starterCountries, ...prev.countryPerformance],
        performanceByProject: { ...prev.performanceByProject, [id]: starterSeries },
        activities: appendActivity(prev, id, 'context.activities.createdProject', `${input.name} (${input.domain})`, 'projects'),
      }));

      showToast(t('context.toasts.createdProject', { name: input.name }));
      return newProject;
    },
    [showToast, state.settings.defaultCrawlDepth, state.settings.defaultMaxCrawlUrls, state.settings.defaultRespectRobotsTxt, t]
  );

  const updateProject = useCallback(
    (id: string, updates: Partial<Project>) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        activities: appendActivity(prev, id, 'context.activities.updatedProject', updates.name ?? id, 'projects'),
      }));
      showToast(t('context.toasts.updatedProject', { name: updates.name ?? '' }));
    },
    [showToast, t]
  );

  const deleteProject = useCallback(
    (id: string) => {
      if (state.projects.length <= 1) {
        showToast(t('context.toasts.keepAtLeastOneProject'), 'warning');
        return;
      }
      setState((prev) => {
        if (prev.projects.length <= 1) {
          return prev;
        }
        const remaining = prev.projects.filter((p) => p.id !== id);
        const nextActiveId = prev.activeProjectId === id ? remaining[0].id : prev.activeProjectId;
        const nextDetailId = prev.selectedProjectDetailId === id ? null : prev.selectedProjectDetailId;
        const { [id]: _removedPerformance, ...remainingPerformanceByProject } =
          prev.performanceByProject;
        return {
          ...prev,
          projects: remaining,
          activeProjectId: nextActiveId,
          selectedProjectDetailId: nextDetailId,
          keywords: prev.keywords.filter((k) => k.projectId !== id),
          clusters: prev.clusters.filter((c) => c.projectId !== id),
          mappings: prev.mappings.filter((m) => m.projectId !== id),
          contentItems: prev.contentItems.filter((c) => c.projectId !== id),
          issues: prev.issues.filter((i) => i.projectId !== id),
          auditRuns: prev.auditRuns.filter((r) => r.projectId !== id),
          crawlPages: prev.crawlPages.filter((c) => c.projectId !== id),
          onPageProfiles: prev.onPageProfiles.filter((o) => o.projectId !== id),
          tasks: prev.tasks.filter((tItem) => tItem.projectId !== id),
          competitors: prev.competitors.filter((c) => c.projectId !== id),
          competitorGaps: prev.competitorGaps.filter((g) => g.projectId !== id),
          performanceByProject: remainingPerformanceByProject,
          queryPerformance: prev.queryPerformance.filter((q) => q.projectId !== id),
          pagePerformance: prev.pagePerformance.filter((p) => p.projectId !== id),
          countryPerformance: prev.countryPerformance.filter((c) => c.projectId !== id),
          activities: prev.activities.filter((a) => a.projectId !== id),
          notifications: prev.notifications.filter((n) => n.projectId !== id),
        };
      });
      showToast(t('context.toasts.deletedProject', { name: '' }));
    },
    [showToast, state.projects.length, t]
  );

  const addKeyword: WorkspaceContextValue['addKeyword'] = useCallback(
    (input, targetProjectId) => {
      const today = new Date().toISOString().slice(0, 10);
      const pidTarget = targetProjectId ?? state.activeProjectId;
      if (!pidTarget) {
        showToast(t('context.toasts.selectProjectBeforeKeywords'), 'warning');
        return;
      }
      const normalizedUrl = input.targetUrl ? normalizeTargetUrlPath(input.targetUrl) : null;
      const homepageLabel = t('context.csvKeywords.homepageTitle');
      setState((prev) => {
        const pid = targetProjectId ?? prev.activeProjectId;
        if (!pid) return prev;
        const kw: Keyword = {
          ...input,
          targetUrl: normalizedUrl,
          id: `kw-${Date.now()}`,
          projectId: pid,
          updatedAt: today,
        };
        const nextMappings = normalizedUrl
          ? syncKeywordToMappings(
              prev.mappings,
              pid,
              kw.term,
              kw.keywordRole,
              normalizedUrl,
              undefined,
              undefined,
              homepageLabel
            )
          : prev.mappings;
        return {
          ...prev,
          keywords: [kw, ...prev.keywords],
          mappings: nextMappings,
          activities: appendActivity(prev, pid, 'context.activities.addedKeyword', input.term, 'keyword-research'),
        };
      });
      showToast(t('context.toasts.addedKeyword', { term: input.term }));
    },
    [showToast, state.activeProjectId, t]
  );

  const updateKeyword = useCallback((id: string, updates: Partial<Keyword>) => {
    const today = new Date().toISOString().slice(0, 10);
    const isStarOnly = Object.keys(updates).length === 1 && 'starred' in updates;
    const homepageLabel = t('context.csvKeywords.homepageTitle');
    setState((prev) => {
      const existing = prev.keywords.find((k) => k.id === id);
      if (!existing) return prev;

      const normalizedUpdates: Partial<Keyword> =
        updates.targetUrl !== undefined
          ? {
              ...updates,
              targetUrl: updates.targetUrl ? normalizeTargetUrlPath(updates.targetUrl) : null,
            }
          : updates;

      const nextKeywords = prev.keywords.map((k) =>
        k.id === id
          ? {
              ...k,
              ...normalizedUpdates,
              updatedAt: isStarOnly ? k.updatedAt : normalizedUpdates.updatedAt ?? today,
            }
          : k
      );

      const nextTerm = (normalizedUpdates.term ?? existing.term).trim();
      const nextRole = normalizedUpdates.keywordRole ?? existing.keywordRole;
      const nextUrl =
        normalizedUpdates.targetUrl !== undefined ? normalizedUpdates.targetUrl : existing.targetUrl;

      const targetUrlChanged =
        normalizedUpdates.targetUrl !== undefined && nextUrl !== existing.targetUrl;
      const existingTermWasMapped = prev.mappings.some(
        (m) =>
          m.projectId === existing.projectId &&
          ((m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : [])).some(
            (p) => p.toLowerCase() === existing.term.toLowerCase()
          ) ||
            m.secondaryKeywords.some((s) => s.toLowerCase() === existing.term.toLowerCase()))
      );
      const mappedMetaChanged =
        existingTermWasMapped &&
        (nextTerm.toLowerCase() !== existing.term.toLowerCase() ||
          nextRole !== existing.keywordRole);

      const nextMappings =
        targetUrlChanged || mappedMetaChanged
          ? syncKeywordToMappings(
              prev.mappings,
              existing.projectId,
              nextTerm,
              nextRole,
              nextUrl,
              existing.term,
              existing.targetUrl,
              homepageLabel
            )
          : prev.mappings;

      return {
        ...prev,
        keywords: nextKeywords,
        mappings: nextMappings,
      };
    });
  }, [t]);

  const deleteKeyword = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        keywords: prev.keywords.filter((k) => k.id !== id),
      }));
      showToast(t('context.toasts.deletedKeyword'));
    },
    [showToast, t]
  );

  const bulkDeleteKeywords = useCallback(
    (keywordIds: string[]) => {
      if (keywordIds.length === 0) return;
      setState((prev) => ({
        ...prev,
        keywords: prev.keywords.filter((k) => !keywordIds.includes(k.id)),
        activities: appendActivity(
          prev,
          prev.activeProjectId,
          'context.activities.deletedKeywords',
          String(keywordIds.length),
          'keyword-research'
        ),
      }));
      showToast(t('context.toasts.deletedKeywordsBulk', { count: keywordIds.length }));
    },
    [showToast, t]
  );

  const bulkAssignCluster = useCallback(
    (keywordIds: string[], clusterId: string | null) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        keywords: prev.keywords.map((k) =>
          keywordIds.includes(k.id) ? { ...k, clusterId, updatedAt: today } : k
        ),
      }));
      showToast(t('context.toasts.updatedGroupBulk', { count: keywordIds.length }));
    },
    [showToast, t]
  );

  const bulkUpdateKeywordsIntent = useCallback(
    (keywordIds: string[], intent: SearchIntent) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        keywords: prev.keywords.map((k) =>
          keywordIds.includes(k.id) ? { ...k, intent, updatedAt: today } : k
        ),
      }));
      showToast(
        t('context.toasts.updatedIntentBulk', {
          intent: tEnum('searchIntent', intent),
          count: keywordIds.length,
        })
      );
    },
    [showToast, t, tEnum]
  );

  const importKeywords: WorkspaceContextValue['importKeywords'] = useCallback(
    (rows, createMissingGroups = true) => {
      if (!state.activeProjectId || rows.length === 0) return 0;
      const today = new Date().toISOString().slice(0, 10);
      const homepageLabel = t('context.csvKeywords.homepageTitle');
      let importedCount = 0;
      setState((prev) => {
        const pid = prev.activeProjectId;
        if (!pid) return prev;
        const projectClusters = prev.clusters.filter((c) => c.projectId === pid);
        const clusterByName = new Map(
          projectClusters.map((c) => [c.name.trim().toLowerCase(), c.id])
        );
        const addedClusters: KeywordCluster[] = [];
        let nextMappings = prev.mappings;

        const newKeywords: Keyword[] = rows.map((row, index) => {
          let resolvedClusterId: string | null = null;
          const groupLabel = row.groupName?.trim();
          if (groupLabel && groupLabel.toLowerCase() !== 'ungrouped') {
            const key = groupLabel.toLowerCase();
            if (clusterByName.has(key)) {
              resolvedClusterId = clusterByName.get(key) ?? null;
            } else if (createMissingGroups) {
              const newCluster: KeywordCluster = {
                id: `cl-imp-${Date.now()}-${index}`,
                projectId: pid,
                name: groupLabel,
                pillarTopic: groupLabel,
              };
              addedClusters.push(newCluster);
              clusterByName.set(key, newCluster.id);
              resolvedClusterId = newCluster.id;
            }
          }

          const { groupName: _ignored, ...rest } = row;
          const normalizedUrl = rest.targetUrl ? normalizeTargetUrlPath(rest.targetUrl) : null;
          if (normalizedUrl) {
            nextMappings = syncKeywordToMappings(
              nextMappings,
              pid,
              rest.term,
              rest.keywordRole,
              normalizedUrl,
              undefined,
              undefined,
              homepageLabel
            );
          }
          return {
            ...rest,
            targetUrl: normalizedUrl,
            id: `kw-imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
            projectId: pid,
            clusterId: resolvedClusterId,
            isDemoData: false,
            updatedAt: today,
          };
        });

        importedCount = newKeywords.length;
        return {
          ...prev,
          clusters: [...prev.clusters, ...addedClusters],
          keywords: [...newKeywords, ...prev.keywords],
          mappings: nextMappings,
          activities: appendActivity(
            prev,
            pid,
            'context.activities.importedKeywords',
            String(newKeywords.length),
            'keyword-research'
          ),
        };
      });
      showToast(t('context.toasts.importedKeywords', { count: rows.length }));
      return importedCount || rows.length;
    },
    [showToast, state.activeProjectId, t]
  );

  const addCluster = useCallback(
    (name: string, pillarTopic: string, targetProjectId?: string) => {
      const pid = targetProjectId ?? state.activeProjectId;
      const newCluster: KeywordCluster = {
        id: `cl-${Date.now()}`,
        projectId: pid,
        name,
        pillarTopic,
      };
      if (!pid) {
        showToast(t('context.toasts.selectProjectBeforeGroups'), 'warning');
        return newCluster;
      }
      setState((prev) => ({
        ...prev,
        clusters: [...prev.clusters, newCluster],
        activities: appendActivity(prev, pid, 'context.activities.createdGroup', name, 'keyword-research'),
      }));
      showToast(t('context.toasts.createdGroup', { name }));
      return newCluster;
    },
    [state.activeProjectId, showToast, t]
  );

  const renameCluster = useCallback(
    (clusterId: string, name: string, pillarTopic?: string) => {
      setState((prev) => ({
        ...prev,
        clusters: prev.clusters.map((c) =>
          c.id === clusterId
            ? { ...c, name, pillarTopic: pillarTopic !== undefined ? pillarTopic : c.pillarTopic }
            : c
        ),
      }));
      showToast(t('context.toasts.updatedGroup', { name }));
    },
    [showToast, t]
  );

  const deleteCluster = useCallback(
    (clusterId: string) => {
      setState((prev) => ({
        ...prev,
        clusters: prev.clusters.filter((c) => c.id !== clusterId),
        keywords: prev.keywords.map((k) =>
          k.clusterId === clusterId ? { ...k, clusterId: null } : k
        ),
        contentItems: prev.contentItems.map((c) =>
          c.clusterId === clusterId ? { ...c, clusterId: null } : c
        ),
      }));
      showToast(t('context.toasts.deletedGroup', { name: '' }));
    },
    [showToast, t]
  );

  const addMapping: WorkspaceContextValue['addMapping'] = useCallback(
    (input) => {
      if (!state.activeProjectId) return;
      setState((prev) => {
        if (!prev.activeProjectId) return prev;
        const primaries =
          input.primaryKeywords && input.primaryKeywords.length > 0
            ? input.primaryKeywords
            : input.primaryKeyword
            ? [input.primaryKeyword]
            : [];
        const item: KeywordMappingItem = normalizeMapping({
          ...input,
          primaryKeyword: primaries[0] ?? '',
          primaryKeywords: primaries,
          id: `map-${Date.now()}`,
          projectId: prev.activeProjectId,
        });
        return {
          ...prev,
          mappings: [item, ...prev.mappings],
          activities: appendActivity(
            prev,
            prev.activeProjectId,
            'context.activities.mappedKeywordsToUrl',
            `${item.primaryKeyword || 'URL'} -> ${item.targetUrl}`,
            'keyword-mapping'
          ),
        };
      });
      showToast(t('context.toasts.savedMapping'));
    },
    [showToast, state.activeProjectId, t]
  );

  const updateMapping = useCallback(
    (id: string, updates: Partial<KeywordMappingItem>) => {
      setState((prev) => ({
        ...prev,
        mappings: prev.mappings.map((m) => {
          if (m.id !== id) return m;
          const merged = { ...m, ...updates };
          if (updates.primaryKeyword !== undefined && updates.primaryKeywords === undefined) {
            merged.primaryKeywords = updates.primaryKeyword ? [updates.primaryKeyword] : [];
          }
          return normalizeMapping(merged);
        }),
      }));
      showToast(t('context.toasts.updatedMapping'));
    },
    [showToast, t]
  );

  const deleteMapping = useCallback(
    (id: string) => {
      setState((prev) => {
        const removed = prev.mappings.find((m) => m.id === id);
        const remaining = prev.mappings.filter((m) => m.id !== id);
        return {
          ...prev,
          mappings: remaining,
          keywords: removed
            ? prev.keywords.map((k) =>
                k.projectId === removed.projectId && k.targetUrl === removed.targetUrl
                  ? { ...k, targetUrl: null }
                  : k
              )
            : prev.keywords,
        };
      });
      showToast(t('context.toasts.removedUrlMapping'));
    },
    [showToast, t]
  );

  const assignKeywordToUrl: WorkspaceContextValue['assignKeywordToUrl'] = useCallback(
    ({
      keywordTerm,
      targetUrl,
      role,
      replaceFromUrl,
      keepExistingPrimary = false,
      pageTitle,
      pageType = 'Landing Page',
      funnelStage = 'MOFU',
    }) => {
      const cleanTerm = keywordTerm.trim();
      const rawUrl = targetUrl.trim();
      const cleanUrl = /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : rawUrl.startsWith('/')
        ? rawUrl
        : `/${rawUrl}`;
      if (!cleanTerm || cleanUrl.length < 1) return;

      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const pid = prev.activeProjectId;
        const termLower = cleanTerm.toLowerCase();

        // 1. Remove from replaceFromUrl if changing target URL
        let nextMappings = prev.mappings.map((m) => {
          if (
            m.projectId === pid &&
            replaceFromUrl &&
            m.targetUrl.toLowerCase() === replaceFromUrl.toLowerCase() &&
            cleanUrl.toLowerCase() !== replaceFromUrl.toLowerCase()
          ) {
            const prims = (m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : [])).filter(
              (t) => t.toLowerCase() !== termLower
            );
            const secs = m.secondaryKeywords.filter((t) => t.toLowerCase() !== termLower);
            return normalizeMapping({
              ...m,
              primaryKeywords: prims,
              primaryKeyword: prims[0] ?? '',
              secondaryKeywords: secs,
            });
          }
          return m;
        });

        // 2. Find or create mapping for targetUrl
        const existingIdx = nextMappings.findIndex(
          (m) => m.projectId === pid && m.targetUrl.toLowerCase() === cleanUrl.toLowerCase()
        );

        if (existingIdx !== -1) {
          const current = normalizeMapping(nextMappings[existingIdx]);
          let prims = [...(current.primaryKeywords ?? [])];
          let secs = [...current.secondaryKeywords];

          if (role === 'Primary') {
            secs = secs.filter((s) => s.toLowerCase() !== termLower);
            if (keepExistingPrimary) {
              if (!prims.some((p) => p.toLowerCase() === termLower)) {
                prims.push(cleanTerm);
              }
            } else {
              // Demote existing primary keywords on this URL to secondary
              prims.forEach((oldP) => {
                if (
                  oldP.toLowerCase() !== termLower &&
                  !secs.some((s) => s.toLowerCase() === oldP.toLowerCase())
                ) {
                  secs.unshift(oldP);
                }
              });
              prims = [cleanTerm];
            }
          } else {
            prims = prims.filter((p) => p.toLowerCase() !== termLower);
            if (!secs.some((s) => s.toLowerCase() === termLower)) {
              secs.push(cleanTerm);
            }
          }

          nextMappings[existingIdx] = normalizeMapping({
            ...current,
            primaryKeyword: prims[0] ?? '',
            primaryKeywords: prims,
            secondaryKeywords: secs,
            status: prims.length > 1 ? 'Cannibalization Risk' : current.status === 'Unmapped' ? 'Mapped' : current.status,
          });
        } else {
          const derivedTitle =
            pageTitle?.trim() ||
            (cleanUrl === '/'
              ? t('context.csvKeywords.homepageTitle')
              : cleanUrl
                  .split('/')
                  .filter(Boolean)
                  .pop()
                  ?.replace(/[-_]+/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase()) || cleanUrl);

          const newMapping: KeywordMappingItem = {
            id: `map-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            projectId: pid,
            targetUrl: cleanUrl,
            pageTitle: derivedTitle,
            primaryKeyword: role === 'Primary' ? cleanTerm : '',
            primaryKeywords: role === 'Primary' ? [cleanTerm] : [],
            secondaryKeywords: role === 'Secondary' ? [cleanTerm] : [],
            pageType,
            funnelStage,
            status: 'Mapped',
            monthlyTrafficEst: 750,
            notes: '',
          };
          nextMappings = [newMapping, ...nextMappings];
        }

        // Sync matching keyword record's targetUrl & role
        const nextKeywords = prev.keywords.map((k) => {
          if (k.projectId !== pid || k.term.toLowerCase() !== termLower) return k;
          return {
            ...k,
            targetUrl: cleanUrl,
            keywordRole: role,
            updatedAt: today,
          };
        });

        return {
          ...prev,
          mappings: nextMappings,
          keywords: nextKeywords,
          activities: appendActivity(
            prev,
            pid,
            replaceFromUrl ? 'context.activities.changedTargetUrl' : 'context.activities.mappedKeywordsToUrl',
            `${cleanTerm} -> ${cleanUrl}`,
            'keyword-mapping'
          ),
        };
      });

      showToast(
        replaceFromUrl
          ? t('context.toasts.movedTargetUrl', { term: cleanTerm, url: cleanUrl })
          : t('context.toasts.assignedTargetUrl', {
              term: cleanTerm,
              role: tEnum('keywordRole', role),
              url: cleanUrl,
            })
      );
    },
    [showToast, t, tEnum]
  );

  const assignKeywordsBulkToUrl: WorkspaceContextValue['assignKeywordsBulkToUrl'] = useCallback(
    ({
      mappingId,
      targetUrl,
      pageTitle,
      pageType,
      funnelStage,
      primaryKeyword,
      secondaryKeywords,
      status = 'Mapped',
      notes = '',
    }) => {
      const rawUrl = targetUrl.trim();
      const cleanUrl = /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : rawUrl.startsWith('/')
        ? rawUrl
        : `/${rawUrl}`;
      const cleanPrimary = primaryKeyword?.trim() || null;
      const cleanSecondaries = Array.from(
        new Set(
          secondaryKeywords
            .map((s) => s.trim())
            .filter(
              (s) => s.length > 0 && (!cleanPrimary || s.toLowerCase() !== cleanPrimary.toLowerCase())
            )
        )
      );

      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const pid = prev.activeProjectId;
        const existing = mappingId
          ? prev.mappings.find((m) => m.id === mappingId)
          : prev.mappings.find(
              (m) => m.projectId === pid && m.targetUrl.toLowerCase() === cleanUrl.toLowerCase()
            );

        const nextItem: KeywordMappingItem = normalizeMapping({
          id: existing?.id ?? `map-${Date.now()}`,
          projectId: pid,
          targetUrl: cleanUrl,
          pageTitle: pageTitle.trim() || cleanUrl,
          primaryKeyword: cleanPrimary ?? '',
          primaryKeywords: cleanPrimary ? [cleanPrimary] : [],
          secondaryKeywords: cleanSecondaries,
          pageType,
          funnelStage,
          status: !cleanPrimary && cleanSecondaries.length === 0 ? 'Unmapped' : status,
          monthlyTrafficEst: existing?.monthlyTrafficEst ?? 850,
          notes: notes.trim(),
        });

        const nextMappings = existing
          ? prev.mappings.map((m) => (m.id === existing.id ? nextItem : m))
          : [nextItem, ...prev.mappings];

        const secLowerSet = new Set(cleanSecondaries.map((s) => s.toLowerCase()));
        const nextKeywords = prev.keywords.map((k) => {
          if (k.projectId !== pid) return k;
          const lower = k.term.toLowerCase();
          if (cleanPrimary && lower === cleanPrimary.toLowerCase()) {
            return { ...k, targetUrl: cleanUrl, keywordRole: 'Primary' as const, updatedAt: today };
          }
          if (secLowerSet.has(lower)) {
            return { ...k, targetUrl: cleanUrl, keywordRole: 'Secondary' as const, updatedAt: today };
          }
          return k;
        });

        return {
          ...prev,
          mappings: nextMappings,
          keywords: nextKeywords,
          activities: appendActivity(
            prev,
            pid,
            'context.activities.updatedMappingStatus',
            `${cleanUrl} (${(cleanPrimary ? 1 : 0) + cleanSecondaries.length})`,
            'keyword-mapping'
          ),
        };
      });

      showToast(t('context.toasts.savedUrlMapping', { url: cleanUrl }));
    },
    [showToast, t]
  );

  const setSolePrimaryForUrl = useCallback(
    (mappingId: string, keywordTerm: string) => {
      const cleanTerm = keywordTerm.trim();
      const lower = cleanTerm.toLowerCase();
      setState((prev) => ({
        ...prev,
        mappings: prev.mappings.map((m) => {
          if (m.id !== mappingId) return m;
          const existingPrims = m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : []);
          const demoted = existingPrims.filter((p) => p.toLowerCase() !== lower);
          const nextSecondaries = Array.from(
            new Set([
              ...demoted,
              ...m.secondaryKeywords.filter((s) => s.toLowerCase() !== lower),
            ])
          );
          return normalizeMapping({
            ...m,
            primaryKeyword: cleanTerm,
            primaryKeywords: [cleanTerm],
            secondaryKeywords: nextSecondaries,
            status: m.status === 'Cannibalization Risk' ? 'Mapped' : m.status,
          });
        }),
        keywords: prev.keywords.map((k) =>
          k.projectId === prev.activeProjectId && k.term.toLowerCase() === lower
            ? { ...k, keywordRole: 'Primary' }
            : k
        ),
      }));
      showToast(t('context.toasts.setPrimaryKeyword', { term: cleanTerm, url: '' }));
    },
    [showToast, t]
  );

  const removeKeywordFromMapping = useCallback(
    (mappingId: string, keywordTerm: string) => {
      const lower = keywordTerm.trim().toLowerCase();
      setState((prev) => {
        const targetMap = prev.mappings.find((m) => m.id === mappingId);
        if (!targetMap) return prev;
        const nextMappings = prev.mappings.map((m) => {
          if (m.id !== mappingId) return m;
          const nextPrims = (m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : [])).filter(
            (p) => p.toLowerCase() !== lower
          );
          const nextSecs = m.secondaryKeywords.filter((s) => s.toLowerCase() !== lower);
          return normalizeMapping({
            ...m,
            primaryKeyword: nextPrims[0] ?? '',
            primaryKeywords: nextPrims,
            secondaryKeywords: nextSecs,
            status:
              nextPrims.length === 0 && nextSecs.length === 0
                ? 'Unmapped'
                : nextPrims.length <= 1 && m.status === 'Cannibalization Risk'
                ? 'Mapped'
                : m.status,
          });
        });

        // Check if keyword still exists on any other mapping in this project
        const stillMapped = nextMappings.find(
          (m) =>
            m.projectId === targetMap.projectId &&
            ((m.primaryKeywords ?? (m.primaryKeyword ? [m.primaryKeyword] : [])).some(
              (p) => p.toLowerCase() === lower
            ) ||
              m.secondaryKeywords.some((s) => s.toLowerCase() === lower))
        );

        return {
          ...prev,
          mappings: nextMappings,
          keywords: prev.keywords.map((k) => {
            if (k.projectId !== targetMap.projectId || k.term.toLowerCase() !== lower) return k;
            return {
              ...k,
              targetUrl: stillMapped ? stillMapped.targetUrl : null,
            };
          }),
        };
      });
      showToast(t('context.toasts.removedMappingForKeyword', { term: keywordTerm }));
    },
    [showToast, t]
  );

  const addContentItem: WorkspaceContextValue['addContentItem'] = useCallback(
    (input, targetProjectId) => {
      const today = new Date().toISOString().slice(0, 10);
      const pid = targetProjectId ?? state.activeProjectId;
      const item: ContentItem = {
        ...input,
        id: `cnt-${Date.now()}`,
        projectId: pid,
        updatedAt: today,
      };
      setState((prev) => ({
        ...prev,
        contentItems: [item, ...prev.contentItems],
        activities: appendActivity(prev, pid, 'context.activities.createdContentBrief', input.title, 'content-studio'),
      }));
      showToast(t('context.toasts.createdContent', { title: input.title }));
      return item;
    },
    [state.activeProjectId, showToast, t]
  );

  const updateContentItem = useCallback(
    (id: string, updates: Partial<ContentItem>) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        contentItems: prev.contentItems.map((c) => {
          if (c.id !== id) return c;
          const nextStatus = updates.status ?? c.status;
          const nextPublishedDate =
            updates.publishedDate !== undefined
              ? updates.publishedDate
              : nextStatus === 'Published' && !c.publishedDate
              ? today
              : c.publishedDate;
          return {
            ...c,
            ...updates,
            publishedDate: nextPublishedDate,
            updatedAt: today,
          };
        }),
      }));
      showToast(t('context.toasts.updatedContent'));
    },
    [showToast, t]
  );

  const deleteContentItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        contentItems: prev.contentItems.filter((c) => c.id !== id),
        tasks: prev.tasks.map((taskItem) =>
          taskItem.relatedContentId === id ? { ...taskItem, relatedContentId: null } : taskItem
        ),
      }));
      showToast(t('context.toasts.deletedContent'));
    },
    [showToast, t]
  );

  const updateIssueStatus = useCallback(
    (id: string, status: IssueStatus) => {
      const activityKey =
        status === 'Fixed'
          ? 'context.activities.markedIssueFixed'
          : status === 'In Progress'
          ? 'context.activities.markedIssueInProgress'
          : 'context.activities.markedIssueOpen';
      setState((prev) => {
        const issue = prev.issues.find((i) => i.id === id);
        const pid = issue?.projectId ?? prev.activeProjectId;
        return {
          ...prev,
          issues: prev.issues.map((i) => (i.id === id ? { ...i, status } : i)),
          activities: issue
            ? appendActivity(prev, pid, activityKey, issue.title, 'technical-audit')
            : prev.activities,
        };
      });
      showToast(t('context.toasts.issueStatusUpdated', { status: tEnum('issueStatus', status) }));
    },
    [showToast, t, tEnum]
  );

  const runSimulatedCrawl = useCallback(
    (targetProjectId?: string, config?: CrawlConfig): AuditRun => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 5);
      const pid = targetProjectId ?? activeProject.id;
      const targetProj = state.projects.find((p) => p.id === pid) ?? activeProject;
      const projIssues = state.issues.filter((i) => i.projectId === pid);
      const prevRun = state.auditRuns.find((r) => r.projectId === pid);

      const resolvedConfig: CrawlConfig = config ?? {
        startingUrl: targetProj.websiteUrl || `https://${targetProj.domain}`,
        maxUrls: state.settings.defaultMaxCrawlUrls || 500,
        crawlDepth: state.settings.defaultCrawlDepth || 5,
        respectRobotsTxt: state.settings.defaultRespectRobotsTxt,
        includeSubdomains: false,
        requestDelayMs: 250,
      };

      const baseUrlCount =
        prevRun?.crawledUrlsCount ??
        Math.max(state.crawlPages.filter((c) => c.projectId === pid).length * 45, 180);
      const simulatedCrawledCount = Math.min(
        resolvedConfig.maxUrls,
        Math.max(12, Math.round(baseUrlCount * (resolvedConfig.includeSubdomains ? 1.08 : 1.02)))
      );

      const openIssues = projIssues.filter((i) => i.status !== 'Fixed');
      const healthScore = calculateHealthScoreFromIssues(projIssues);
      const durationSec = Math.max(
        14,
        Math.round(simulatedCrawledCount / 14 + resolvedConfig.requestDelayMs / 25)
      );

      const newRun: AuditRun = {
        id: `aud-${Date.now()}`,
        projectId: pid,
        crawlDate: `${today} ${timeStr}`,
        crawledUrlsCount: simulatedCrawledCount,
        totalIssuesCount: openIssues.length,
        healthScore,
        durationSec,
        status: openIssues.some((i) => i.severity === 'Critical')
          ? 'Completed with Warnings'
          : 'Completed',
        config: resolvedConfig,
        issuesSnapshot: openIssues.map((i) => ({
          issueId: i.id,
          title: i.title,
          severity: i.severity,
          category: i.category,
          affectedUrlsCount: i.affectedUrlsCount,
          status: i.status,
        })),
      };

      if (!pid) {
        return newRun;
      }

      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === pid ? { ...p, lastCrawled: today } : p)),
        auditRuns: [newRun, ...prev.auditRuns],
        activities: appendActivity(
          prev,
          pid,
          'context.activities.completedCrawl',
          `${targetProj.domain} (${simulatedCrawledCount} URLs)`,
          'technical-audit'
        ),
      }));
      showToast(
        t('context.toasts.crawlFinished', {
          domain: targetProj.domain,
          urls: simulatedCrawledCount,
          score: healthScore,
        })
      );
      return newRun;
    },
    [
      activeProject,
      state.projects,
      state.issues,
      state.auditRuns,
      state.crawlPages,
      state.settings.defaultCrawlDepth,
      state.settings.defaultMaxCrawlUrls,
      state.settings.defaultRespectRobotsTxt,
      showToast,
      t,
    ]
  );

  const saveOnPageProfile = useCallback(
    (profile: OnPageProfile) => {
      if (!state.activeProjectId && !profile.projectId) return;
      setState((prev) => {
        const pid = profile.projectId || prev.activeProjectId;
        if (!pid) return prev;
        const exists = prev.onPageProfiles.some((o) => o.id === profile.id);
        return {
          ...prev,
          onPageProfiles: exists
            ? prev.onPageProfiles.map((o) => (o.id === profile.id ? profile : o))
            : [profile, ...prev.onPageProfiles],
          activities: appendActivity(prev, pid, 'context.activities.updatedOnPage', profile.url, 'onpage-checker'),
        };
      });
      showToast(t('context.toasts.savedOnPage', { url: profile.url }));
    },
    [showToast, state.activeProjectId, t]
  );

  const addCompetitor: WorkspaceContextValue['addCompetitor'] = useCallback(
    (input) => {
      if (!state.activeProjectId) return;
      setState((prev) => {
        if (!prev.activeProjectId) return prev;
        return {
          ...prev,
          competitors: [
            ...prev.competitors,
            { ...input, id: `comp-${Date.now()}`, projectId: prev.activeProjectId },
          ],
          projects: prev.projects.map((p) =>
            p.id === prev.activeProjectId && !p.competitorWebsites.includes(input.domain)
              ? { ...p, competitorWebsites: [...p.competitorWebsites, input.domain] }
              : p
          ),
          activities: appendActivity(
            prev,
            prev.activeProjectId,
            'context.activities.addedCompetitor',
            input.domain,
            'competitor-analysis'
          ),
        };
      });
      showToast(t('context.toasts.addedCompetitor', { name: input.domain }));
    },
    [showToast, state.activeProjectId, t]
  );

  const deleteCompetitor = useCallback(
    (id: string) => {
      setState((prev) => {
        const comp = prev.competitors.find((c) => c.id === id);
        return {
          ...prev,
          competitors: prev.competitors.filter((c) => c.id !== id),
          projects: comp
            ? prev.projects.map((p) =>
                p.id === comp.projectId
                  ? {
                      ...p,
                      competitorWebsites: p.competitorWebsites.filter((d) => d !== comp.domain),
                    }
                  : p
              )
            : prev.projects,
        };
      });
      showToast(t('context.toasts.removedCompetitor'));
    },
    [showToast, t]
  );

  const importGapKeywordToResearch = useCallback(
    (gapId: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const gap = prev.competitorGaps.find((g) => g.id === gapId);
        if (!gap || gap.addedToResearch) return prev;
        const newKw: Keyword = {
          id: `kw-gap-${Date.now()}`,
          projectId: prev.activeProjectId,
          term: gap.term,
          searchVolume: gap.searchVolume,
          difficulty: gap.difficulty,
          cpc: 6.2,
          intent: gap.intent,
          brandType: 'Non-Brand',
          keywordRole: 'Primary',
          clusterId: prev.clusters.find((c) => c.projectId === prev.activeProjectId)?.id ?? null,
          currentPosition: gap.ourRank,
          previousPosition: gap.ourRank,
          targetUrl: null,
          priority: 'High',
          status: 'New',
          notes: t('context.misc.gapImportedNote', { domain: gap.competitorDomain }),
          isDemoData: true,
          starred: true,
          updatedAt: today,
        };
        return {
          ...prev,
          keywords: [newKw, ...prev.keywords],
          competitorGaps: prev.competitorGaps.map((g) => (g.id === gapId ? { ...g, addedToResearch: true } : g)),
          activities: appendActivity(prev, prev.activeProjectId, 'context.activities.importedGapKeyword', gap.term, 'keyword-research'),
        };
      });
      showToast(t('context.toasts.importedGapKeyword', { term: '' }));
    },
    [showToast, t]
  );

  const openTaskModalFromIssue = useCallback((issue: TechnicalIssue) => {
    setPendingIssueTaskDraft(issue);
    setState((prev) => ({ ...prev, activePage: 'seo-planner' }));
  }, []);

  const clearPendingIssueTaskDraft = useCallback(() => {
    setPendingIssueTaskDraft(null);
  }, []);

  const addTask: WorkspaceContextValue['addTask'] = useCallback(
    (input) => {
      const today = new Date().toISOString().slice(0, 10);
      const targetProjectId = input.projectId || state.activeProjectId;
      const relatedUrl = (input.relatedUrl ?? input.linkedRef ?? '').trim();
      const relatedKeyword = (input.relatedKeyword ?? '').trim();
      const created: SeoTask = {
        id: `tsk-${Date.now()}`,
        projectId: targetProjectId,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        status: input.status,
        dueDate: input.dueDate,
        createdAt: input.createdAt ?? today,
        relatedUrl,
        relatedKeyword,
        relatedContentId: input.relatedContentId ?? null,
        relatedIssueId: input.relatedIssueId ?? null,
        linkedRef: (input.linkedRef ?? relatedUrl) || relatedKeyword,
        assignee: input.assignee,
      };
      setState((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
        activities: appendActivity(prev, targetProjectId, 'context.activities.createdTask', input.title, 'seo-planner'),
      }));
      showToast(t('context.toasts.addedTask', { title: input.title }));
      return created;
    },
    [state.activeProjectId, showToast, t]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<SeoTask>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((taskItem) => {
          if (taskItem.id !== id) return taskItem;
          const nextUrl = updates.relatedUrl !== undefined ? updates.relatedUrl : taskItem.relatedUrl;
          const nextKw = updates.relatedKeyword !== undefined ? updates.relatedKeyword : taskItem.relatedKeyword;
          return {
            ...taskItem,
            ...updates,
            linkedRef: updates.linkedRef ?? (nextUrl || nextKw || taskItem.linkedRef),
          };
        }),
      }));
      showToast(t('context.toasts.updatedTask'));
    },
    [showToast, t]
  );

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((taskItem) => (taskItem.id === id ? { ...taskItem, status } : taskItem)),
      }));
      showToast(t('context.toasts.movedTask', { status: tEnum('taskStatus', status) }));
    },
    [showToast, t, tEnum]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((taskItem) => taskItem.id !== id),
      }));
      showToast(t('context.toasts.deletedTask'));
    },
    [showToast, t]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast(t('context.toasts.markedAllNotificationsRead'), 'info');
  }, [showToast, t]);

  const updateSettings = useCallback(
    (updates: Partial<WorkspaceSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
      showToast(t('context.toasts.savedSettings'));
    },
    [showToast, t]
  );

  const exportWorkspaceJson = useCallback(() => {
    const payload = {
      appName: 'SEO Workspace',
      exportVersion: 2,
      exportedAt: new Date().toISOString(),
      ...state,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  const importWorkspaceData = useCallback(
    (jsonText: string): ImportWorkspaceResult => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedState> & Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            ok: false,
            error: t('context.importErrors.invalidJson'),
          };
        }
        if (!Array.isArray(parsed.projects)) {
          return {
            ok: false,
            error: t('context.importErrors.missingFields'),
          };
        }

        const projects = parsed.projects
          .filter((p): p is Project => Boolean(p && typeof p === 'object' && p.name && p.domain))
          .map(normalizeProject);

        if (parsed.projects.length > 0 && projects.length === 0) {
          return {
            ok: false,
            error: t('context.importErrors.invalidProjectsArray'),
          };
        }

        const isObjectItem = (v: unknown): v is Record<string, unknown> =>
          Boolean(v && typeof v === 'object' && !Array.isArray(v));

        const keywords = Array.isArray(parsed.keywords)
          ? parsed.keywords.filter(isObjectItem).map((k) => normalizeKeyword(k as unknown as Keyword))
          : [];
        const clusters = Array.isArray(parsed.clusters)
          ? (parsed.clusters.filter(isObjectItem) as unknown as KeywordCluster[])
          : [];
        const mappings = Array.isArray(parsed.mappings)
          ? parsed.mappings
              .filter(isObjectItem)
              .map((m) => normalizeMapping(m as unknown as KeywordMappingItem))
          : [];
        const contentItems = Array.isArray(parsed.contentItems)
          ? parsed.contentItems
              .filter(isObjectItem)
              .map((c) => normalizeContentItem(c as unknown as ContentItem))
          : [];
        const issues = Array.isArray(parsed.issues)
          ? parsed.issues
              .filter(isObjectItem)
              .map((i) => normalizeIssue(i as unknown as TechnicalIssue))
          : [];
        const auditRuns = Array.isArray(parsed.auditRuns)
          ? (parsed.auditRuns.filter(isObjectItem) as unknown as AuditRun[])
          : [];
        const crawlPages = Array.isArray(parsed.crawlPages)
          ? (parsed.crawlPages.filter(isObjectItem) as unknown as CrawlPage[])
          : [];
        const onPageProfiles = Array.isArray(parsed.onPageProfiles)
          ? (parsed.onPageProfiles.filter(isObjectItem) as unknown as OnPageProfile[])
          : [];
        const competitors = Array.isArray(parsed.competitors)
          ? (parsed.competitors.filter(isObjectItem) as unknown as Competitor[])
          : [];
        const competitorGaps = Array.isArray(parsed.competitorGaps)
          ? (parsed.competitorGaps.filter(isObjectItem) as unknown as CompetitorGapKeyword[])
          : [];
        const performanceByProject: Record<string, PerformancePoint[]> = {};
        if (
          parsed.performanceByProject &&
          typeof parsed.performanceByProject === 'object' &&
          !Array.isArray(parsed.performanceByProject)
        ) {
          Object.entries(parsed.performanceByProject as Record<string, unknown>).forEach(
            ([k, val]) => {
              if (Array.isArray(val)) {
                performanceByProject[k] = val as PerformancePoint[];
              }
            }
          );
        }
        const queryPerformance = Array.isArray(parsed.queryPerformance)
          ? (parsed.queryPerformance.filter(isObjectItem) as unknown as QueryPerformance[])
          : [];
        const pagePerformance = Array.isArray(parsed.pagePerformance)
          ? (parsed.pagePerformance.filter(isObjectItem) as unknown as PagePerformance[])
          : [];
        const countryPerformance = Array.isArray(parsed.countryPerformance)
          ? (parsed.countryPerformance.filter(isObjectItem) as unknown as CountryPerformance[])
          : [];
        const tasks = Array.isArray(parsed.tasks)
          ? parsed.tasks.filter(isObjectItem).map((taskItem) => normalizeTask(taskItem as unknown as SeoTask, false))
          : [];
        const activities = Array.isArray(parsed.activities)
          ? (parsed.activities.filter(isObjectItem) as unknown as ActivityItem[])
          : [];
        const notifications = Array.isArray(parsed.notifications)
          ? (parsed.notifications.filter(isObjectItem) as unknown as NotificationItem[])
          : [];

        const validProjectIds = new Set(projects.map((p) => p.id));
        const activeProjectId =
          typeof parsed.activeProjectId === 'string' && validProjectIds.has(parsed.activeProjectId)
            ? parsed.activeProjectId
            : projects[0]?.id ?? '';

        const nextState: PersistedState = {
          mappingSchemaVersion: 3,
          contentSchemaVersion: 4,
          auditSchemaVersion: 5,
          performanceSchemaVersion: 6,
          plannerSchemaVersion: 7,
          activeProjectId,
          selectedProjectDetailId: null,
          activePage: 'settings',
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
          projects,
          clusters,
          keywords,
          mappings,
          contentItems,
          issues,
          auditRuns,
          crawlPages,
          onPageProfiles,
          competitors,
          competitorGaps,
          performanceByProject,
          queryPerformance,
          pagePerformance,
          countryPerformance,
          tasks,
          activities,
          notifications,
          settings: {
            ...INITIAL_SETTINGS,
            ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
          },
        };

        setState(nextState);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
        showToast(
          t('context.toasts.importedSummary', {
            projects: projects.length,
            keywords: keywords.length,
          })
        );
        return {
          ok: true,
          counts: {
            projects: projects.length,
            keywords: keywords.length,
            contentItems: contentItems.length,
            issues: issues.length,
            tasks: tasks.length,
          },
        };
      } catch {
        return {
          ok: false,
          error: t('context.importErrors.parseError'),
        };
      }
    },
    [showToast, t]
  );

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToast(t('context.toasts.resetDemo'), 'info');
  }, [showToast, t]);

  const clearLocalData = useCallback(() => {
    const empty: PersistedState = {
      ...getEmptyState(),
      theme: state.theme,
      sidebarCollapsed: state.sidebarCollapsed,
      activePage: state.activePage,
    };
    setState(empty);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    showToast(t('context.toasts.clearedData'), 'warning');
  }, [showToast, state.activePage, state.sidebarCollapsed, state.theme, t]);

  const pid = activeProject.id;

  const value: WorkspaceContextValue = {
    activeProjectId: pid,
    activeProject,
    hasProjects,
    selectedProjectDetailId: state.selectedProjectDetailId,
    activePage: state.activePage,
    theme: state.theme,
    sidebarCollapsed: state.sidebarCollapsed,
    projects: state.projects,
    projectKeywords: state.keywords.filter((k) => k.projectId === pid),
    projectClusters: state.clusters.filter((c) => c.projectId === pid),
    projectMappings: state.mappings.filter((m) => m.projectId === pid),
    projectContentItems: state.contentItems.filter((c) => c.projectId === pid),
    projectIssues: state.issues.filter((i) => i.projectId === pid),
    projectAuditRuns: state.auditRuns.filter((r) => r.projectId === pid),
    projectCrawlPages: state.crawlPages.filter((c) => c.projectId === pid),
    projectOnPageProfiles: state.onPageProfiles.filter((o) => o.projectId === pid),
    projectCompetitors: state.competitors.filter((c) => c.projectId === pid),
    projectCompetitorGaps: state.competitorGaps.filter((g) => g.projectId === pid),
    projectPerformance: hasProjects
      ? state.performanceByProject[pid] ?? INITIAL_PERFORMANCE_BY_PROJECT['proj-peakrank']
      : [],
    projectQueryPerformance: state.queryPerformance.filter((q) => q.projectId === pid),
    projectPagePerformance: state.pagePerformance.filter((p) => p.projectId === pid),
    projectCountryPerformance: state.countryPerformance.filter((c) => c.projectId === pid),
    projectTasks: state.tasks.filter((t) => t.projectId === pid),
    projectActivities: state.activities.filter((a) => a.projectId === pid),
    allClusters: state.clusters,
    allKeywords: state.keywords,
    allMappings: state.mappings,
    allContentItems: state.contentItems,
    allIssues: state.issues,
    allCrawlPages: state.crawlPages,
    allCompetitors: state.competitors,
    allQueryPerformance: state.queryPerformance,
    allPagePerformance: state.pagePerformance,
    performanceByProject: state.performanceByProject,
    allTasks: state.tasks,
    allActivities: state.activities,
    notifications: state.notifications,
    settings: state.settings,
    toasts,

    setActivePage,
    setActiveProjectId,
    setSelectedProjectDetailId,
    openProjectDetail,
    toggleTheme,
    setTheme,
    toggleSidebar,
    setSidebarCollapsed,
    showToast,
    dismissToast,
    createProject,
    updateProject,
    deleteProject,
    addKeyword,
    updateKeyword,
    deleteKeyword,
    bulkDeleteKeywords,
    bulkAssignCluster,
    bulkUpdateKeywordsIntent,
    importKeywords,
    addCluster,
    renameCluster,
    deleteCluster,
    addMapping,
    updateMapping,
    deleteMapping,
    assignKeywordToUrl,
    assignKeywordsBulkToUrl,
    setSolePrimaryForUrl,
    removeKeywordFromMapping,
    addContentItem,
    updateContentItem,
    deleteContentItem,
    updateIssueStatus,
    runSimulatedCrawl,
    saveOnPageProfile,
    addCompetitor,
    deleteCompetitor,
    importGapKeywordToResearch,
    addTask,
    pendingIssueTaskDraft,
    openTaskModalFromIssue,
    clearPendingIssueTaskDraft,
    updateTask,
    updateTaskStatus,
    deleteTask,
    markNotificationRead,
    markAllNotificationsRead,
    updateSettings,
    exportWorkspaceJson,
    importWorkspaceData,
    resetDemoData,
    clearLocalData,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
