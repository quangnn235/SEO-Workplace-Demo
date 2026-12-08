import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Play,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  PROJECT_STATUSES,
  TARGET_COUNTRIES,
  TARGET_LANGUAGES,
  WEBSITE_TYPES,
} from '../../data/workspaceConstants';
import {
  ContentItem,
  ContentStatus,
  CrawlPage,
  Keyword,
  Project,
  ProjectStatus,
  SearchIntent,
  TechnicalIssue,
  WebsiteType,
} from '../../types/seo';
import { ColumnDef, DataTable } from '../ui/DataTable';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StatusLabel } from '../ui/StateViews';

type DetailTab = 'overview' | 'keywords' | 'content' | 'audit' | 'performance' | 'settings';

const INTENTS: SearchIntent[] = ['Informational', 'Navigational', 'Commercial', 'Transactional', 'Unknown'];
const CONTENT_STATUSES: ContentStatus[] = [
  'Idea',
  'Brief',
  'Writing',
  'Review',
  'Published',
  'Updating',
  'Archived',
];

function statusTone(status: ProjectStatus) {
  if (status === 'Active') return 'success';
  if (status === 'Needs Review') return 'warning';
  return 'neutral';
}

interface ProjectDetailViewProps {
  project: Project;
  onBack: () => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, onBack }) => {
  const {
    activeProjectId,
    setActiveProjectId,
    projects,
    allKeywords,
    allClusters,
    allContentItems,
    allIssues,
    allCrawlPages,
    allCompetitors,
    allQueryPerformance,
    allPagePerformance,
    performanceByProject,
    allTasks,
    allActivities,
    settings,
    addKeyword,
    deleteKeyword,
    addContentItem,
    updateContentItem,
    deleteContentItem,
    updateIssueStatus,
    runSimulatedCrawl,
    updateProject,
    deleteProject,
    showToast,
  } = useWorkspace();

  const {
    t,
    tEnum,
    tCountry,
    tSeoLanguage,
    tActivityAction,
    tRelativeTime,
    formatNumber,
  } = useI18n();

  const [tab, setTab] = useState<DetailTab>('overview');

  // Isolated datasets strictly filtered to this project.id
  const keywords = useMemo(
    () => allKeywords.filter((k) => k.projectId === project.id),
    [allKeywords, project.id]
  );
  const clusters = useMemo(
    () => allClusters.filter((c) => c.projectId === project.id),
    [allClusters, project.id]
  );
  const contentItems = useMemo(
    () => allContentItems.filter((c) => c.projectId === project.id),
    [allContentItems, project.id]
  );
  const issues = useMemo(
    () => allIssues.filter((i) => i.projectId === project.id),
    [allIssues, project.id]
  );
  const crawlPages = useMemo(
    () => allCrawlPages.filter((p) => p.projectId === project.id),
    [allCrawlPages, project.id]
  );
  const competitors = useMemo(
    () => allCompetitors.filter((c) => c.projectId === project.id),
    [allCompetitors, project.id]
  );
  const queries = useMemo(
    () => allQueryPerformance.filter((q) => q.projectId === project.id),
    [allQueryPerformance, project.id]
  );
  const pages = useMemo(
    () => allPagePerformance.filter((p) => p.projectId === project.id),
    [allPagePerformance, project.id]
  );
  const tasks = useMemo(
    () => allTasks.filter((t) => t.projectId === project.id),
    [allTasks, project.id]
  );
  const activities = useMemo(
    () => allActivities.filter((a) => a.projectId === project.id),
    [allActivities, project.id]
  );
  const perfSeries = useMemo(
    () => performanceByProject[project.id] ?? [],
    [performanceByProject, project.id]
  );

  // Keywords Tab state
  const [intentFilter, setIntentFilter] = useState<string>('All');
  const [kwModalOpen, setKwModalOpen] = useState(false);
  const [kwTerm, setKwTerm] = useState('');
  const [kwVol, setKwVol] = useState('');
  const [kwKd, setKwKd] = useState('');
  const [kwIntent, setKwIntent] = useState<SearchIntent>('Commercial');
  const [kwError, setKwError] = useState('');
  const [deleteKwTarget, setDeleteKwTarget] = useState<Keyword | null>(null);

  // Content Tab state
  const [contentStatusFilter, setContentStatusFilter] = useState<string>('All');
  const [cntModalOpen, setCntModalOpen] = useState(false);
  const [cntTitle, setCntTitle] = useState('');
  const [cntKeyword, setCntKeyword] = useState('');
  const [cntWords, setCntWords] = useState('1800');
  const [cntError, setCntError] = useState('');
  const [deleteCntTarget, setDeleteCntTarget] = useState<ContentItem | null>(null);

  // Audit Tab state
  const [auditSubTab, setAuditSubTab] = useState<'issues' | 'urls'>('issues');
  const [crawling, setCrawling] = useState(false);

  // Performance Tab state
  const [perfDays, setPerfDays] = useState<7 | 28 | 90>(28);
  const [perfSubTab, setPerfSubTab] = useState<'queries' | 'pages'>('queries');

  // Settings Tab state
  const [formName, setFormName] = useState(project.name);
  const [formUrl, setFormUrl] = useState(project.websiteUrl);
  const [formDomain, setFormDomain] = useState(project.domain);
  const [formDesc, setFormDesc] = useState(project.description);
  const [formCountry, setFormCountry] = useState(project.targetCountry);
  const [formLanguage, setFormLanguage] = useState(project.targetLanguage);
  const [formIndustry, setFormIndustry] = useState(project.industry);
  const [formType, setFormType] = useState<WebsiteType>(project.websiteType);
  const [formStatus, setFormStatus] = useState<ProjectStatus>(project.status);
  const [formCompetitors, setFormCompetitors] = useState(project.competitorWebsites.join(', '));
  const [formGsc, setFormGsc] = useState(project.gscConnected);
  const [settingsError, setSettingsError] = useState('');
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);

  const crawlTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (crawlTimerRef.current !== null) {
        window.clearTimeout(crawlTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setFormName(project.name);
    setFormUrl(project.websiteUrl);
    setFormDomain(project.domain);
    setFormDesc(project.description);
    setFormCountry(project.targetCountry);
    setFormLanguage(project.targetLanguage);
    setFormIndustry(project.industry);
    setFormType(project.websiteType);
    setFormStatus(project.status);
    setFormCompetitors(project.competitorWebsites.join(', '));
    setFormGsc(project.gscConnected);
    setSettingsError('');
    setKwError('');
    setCntError('');
    setDeleteKwTarget(null);
    setDeleteCntTarget(null);
    setDeleteProjectOpen(false);
    setCrawling(false);
    if (crawlTimerRef.current !== null) {
      window.clearTimeout(crawlTimerRef.current);
      crawlTimerRef.current = null;
    }
  }, [project]);

  const isActive = project.id === activeProjectId;
  const openIssues = issues.filter((i) => i.status !== 'Fixed');

  const filteredKeywords = useMemo(() => {
    if (intentFilter === 'All') return keywords;
    return keywords.filter((k) => k.intent === intentFilter);
  }, [keywords, intentFilter]);

  const filteredContent = useMemo(() => {
    if (contentStatusFilter === 'All') return contentItems;
    return contentItems.filter((c) => c.status === contentStatusFilter);
  }, [contentItems, contentStatusFilter]);

  const slicedPerf = useMemo(
    () =>
      perfSeries.slice(-perfDays).map((pt) => ({
        ...pt,
        shortDate: pt.date.slice(5),
      })),
    [perfSeries, perfDays]
  );

  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (kwTerm.trim().length < 2) {
      setKwError(t('projects.detail.keywordsTab.termError'));
      return;
    }
    const vol = kwVol.trim() ? Math.max(0, Number(kwVol) || 0) : null;
    const kd = kwKd.trim() ? Math.min(100, Math.max(0, Number(kwKd) || 0)) : null;
    addKeyword(
      {
        term: kwTerm.trim(),
        searchVolume: vol,
        difficulty: kd,
        cpc: null,
        intent: kwIntent,
        brandType: 'Non-Brand',
        keywordRole: 'Primary',
        clusterId: clusters[0]?.id ?? null,
        currentPosition: null,
        previousPosition: null,
        targetUrl: null,
        priority: 'Medium',
        status: 'New',
        notes: '',
        isDemoData: false,
        starred: false,
      },
      project.id
    );
    setKwModalOpen(false);
    setKwTerm('');
    setKwVol('');
    setKwKd('');
    setKwError('');
  };

  const handleAddContent = (e: React.FormEvent) => {
    e.preventDefault();
    if (cntTitle.trim().length < 3 || cntKeyword.trim().length < 2) {
      setCntError(t('projects.detail.contentTab.formError'));
      return;
    }
    const slug = `/guides/${cntTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}`;
    addContentItem(
      {
        title: cntTitle.trim(),
        slug,
        targetKeyword: cntKeyword.trim(),
        secondaryKeywords: [],
        clusterId: null,
        contentType: 'Guide',
        status: 'Brief',
        priority: 'Medium',
        assignee: settings.profileName,
        dueDate: '2026-12-22',
        publishedDate: null,
        targetWordCount: Number(cntWords) || 1800,
        currentWordCount: 0,
        searchIntent: 'Informational',
        targetAudience: '',
        contentObjective: '',
        h1: cntTitle.trim(),
        metaTitle: `${cntTitle.trim()} | ${project.name}`,
        metaDescription: t('projects.detail.contentTab.defaultMetaDesc', {
          keyword: cntKeyword.trim(),
          project: project.name,
        }),
        internalLinks: ['/'],
        outline: [],
        editorialNotes: '',
        ctaGoal: 'Learn More',
      },
      project.id
    );
    setCntModalOpen(false);
    setCntTitle('');
    setCntKeyword('');
    setCntError('');
  };

  const handleRunCrawl = () => {
    if (crawlTimerRef.current !== null) {
      window.clearTimeout(crawlTimerRef.current);
    }
    setCrawling(true);
    crawlTimerRef.current = window.setTimeout(() => {
      crawlTimerRef.current = null;
      runSimulatedCrawl(project.id);
      setCrawling(false);
    }, 750);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const rawUrl = formUrl.trim();
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleanDomain = (formDomain.trim() || normalizedUrl)
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (cleanName.length < 2) {
      setSettingsError(t('projects.detail.settingsTab.errors.nameTooShort'));
      return;
    }
    if (!cleanDomain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanDomain)) {
      setSettingsError(t('projects.detail.settingsTab.errors.domainInvalid'));
      return;
    }
    const parsedCompetitors = formCompetitors
      .split(',')
      .map((s) =>
        s
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/.*$/, '')
      )
      .filter(Boolean);

    setSettingsError('');
    updateProject(project.id, {
      name: cleanName,
      websiteUrl: normalizedUrl,
      domain: cleanDomain,
      description: formDesc.trim(),
      targetCountry: formCountry,
      targetLanguage: formLanguage,
      industry: formIndustry.trim() || formType,
      websiteType: formType,
      status: formStatus,
      competitorWebsites: parsedCompetitors,
      gscConnected: formGsc,
    });
  };

  const kwColumns: ColumnDef<Keyword>[] = [
    {
      key: 'term',
      header: t('projects.detail.keywordsTab.colKeyword'),
      sortable: true,
      sortValue: (k) => k.term,
      render: (k) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100">{k.term}</div>
          {k.targetUrl && (
            <div className="font-mono text-xs text-slate-400">{k.targetUrl}</div>
          )}
        </div>
      ),
    },
    {
      key: 'intent',
      header: t('projects.detail.keywordsTab.colIntent'),
      sortable: true,
      sortValue: (k) => k.intent,
      render: (k) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {tEnum('searchIntent', k.intent)}
        </span>
      ),
    },
    {
      key: 'vol',
      header: t('projects.detail.keywordsTab.colVolume'),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.searchVolume ?? -1,
      render: (k) => (
        <span className="font-medium tabular-nums">
          {k.searchVolume !== null ? formatNumber(k.searchVolume) : '—'}
        </span>
      ),
    },
    {
      key: 'kd',
      header: t('projects.detail.keywordsTab.colKd'),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.difficulty ?? -1,
      render: (k) => (
        <span className="tabular-nums">
          {k.difficulty !== null ? k.difficulty : '—'}
        </span>
      ),
    },
    {
      key: 'pos',
      header: t('projects.detail.keywordsTab.colPosition'),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.currentPosition ?? 999,
      render: (k) => (
        <span className="font-semibold tabular-nums">
          {k.currentPosition !== null ? `#${k.currentPosition}` : '—'}
        </span>
      ),
    },
    {
      key: 'del',
      header: '',
      align: 'right',
      render: (k) => (
        <button
          type="button"
          onClick={() => setDeleteKwTarget(k)}
          aria-label={t('projects.detail.keywordsTab.removeAria', { term: k.term })}
          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  const contentColumns: ColumnDef<ContentItem>[] = [
    {
      key: 'title',
      header: t('projects.detail.contentTab.colTitleUrl'),
      sortable: true,
      sortValue: (c) => c.title,
      render: (c) => (
        <div className="max-w-sm">
          <div className="font-medium text-slate-900 dark:text-slate-100">{c.title}</div>
          <div className="font-mono text-xs text-slate-400">{c.slug}</div>
        </div>
      ),
    },
    {
      key: 'kw',
      header: t('projects.detail.contentTab.colTargetKeyword'),
      render: (c) => <span className="text-xs text-slate-700 dark:text-slate-300">{c.targetKeyword}</span>,
    },
    {
      key: 'status',
      header: t('projects.detail.contentTab.colStage'),
      render: (c) => (
        <select
          value={c.status}
          onChange={(e) => updateContentItem(c.id, { status: e.target.value as ContentStatus })}
          aria-label={t('projects.detail.contentTab.updateStageAria', { title: c.title })}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {CONTENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {tEnum('contentStatus', s)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'words',
      header: t('projects.detail.contentTab.colWords'),
      align: 'right',
      render: (c) => (
        <span className="tabular-nums text-xs text-slate-500">
          {formatNumber(c.currentWordCount)} / {formatNumber(c.targetWordCount)}
        </span>
      ),
    },
    {
      key: 'del',
      header: '',
      align: 'right',
      render: (c) => (
        <button
          type="button"
          onClick={() => setDeleteCntTarget(c)}
          aria-label={t('projects.detail.contentTab.deleteAria', { title: c.title })}
          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  const issueColumns: ColumnDef<TechnicalIssue>[] = [
    {
      key: 'title',
      header: t('projects.detail.auditTab.colIssueUrl'),
      render: (i) => (
        <div className="max-w-md">
          <div className="font-medium text-slate-900 dark:text-slate-100">{i.title}</div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">{i.sampleUrl}</div>
        </div>
      ),
    },
    {
      key: 'severity',
      header: t('projects.detail.auditTab.colSeverity'),
      render: (i) => (
        <StatusLabel
          tone={
            i.severity === 'Critical'
              ? 'danger'
              : i.severity === 'High' || i.severity === 'Medium'
              ? 'warning'
              : i.severity === 'Notice'
              ? 'info'
              : 'neutral'
          }
          label={tEnum('issueSeverity', i.severity)}
        />
      ),
    },
    {
      key: 'urls',
      header: t('projects.detail.auditTab.colUrls'),
      align: 'right',
      render: (i) => <span className="tabular-nums">{formatNumber(i.affectedUrlsCount)}</span>,
    },
    {
      key: 'status',
      header: t('projects.detail.auditTab.colStatus'),
      render: (i) => (
        <StatusLabel
          tone={i.status === 'Fixed' ? 'success' : i.status === 'In Progress' ? 'info' : 'warning'}
          label={tEnum('issueStatus', i.status)}
        />
      ),
    },
    {
      key: 'action',
      header: t('projects.detail.auditTab.colAction'),
      align: 'right',
      render: (i) =>
        i.status !== 'Fixed' ? (
          <button
            type="button"
            onClick={() => updateIssueStatus(i.id, 'Fixed')}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            {t('projects.detail.auditTab.markFixed')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => updateIssueStatus(i.id, 'Open')}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400"
          >
            {t('projects.detail.auditTab.reopen')}
          </button>
        ),
    },
  ];

  const crawlColumns: ColumnDef<CrawlPage>[] = [
    {
      key: 'url',
      header: t('projects.detail.auditTab.colCrawledUrl'),
      render: (c) => (
        <div>
          <div className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">{c.url}</div>
          <div className="text-xs text-slate-500">{c.title}</div>
        </div>
      ),
    },
    {
      key: 'code',
      header: t('projects.detail.auditTab.colHttp'),
      align: 'right',
      render: (c) => <span className="font-mono text-xs tabular-nums">{c.statusCode}</span>,
    },
    {
      key: 'idx',
      header: t('projects.detail.auditTab.colIndexable'),
      render: (c) => (
        <StatusLabel
          tone={c.indexable ? 'success' : 'neutral'}
          label={
            c.indexable
              ? t('projects.detail.auditTab.indexableYes')
              : t('projects.detail.auditTab.indexableNo')
          }
        />
      ),
    },
    {
      key: 'load',
      header: t('projects.detail.auditTab.colLoadTime'),
      align: 'right',
      render: (c) => <span className="tabular-nums text-xs">{formatNumber(c.loadTimeMs)} ms</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Detail Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('projects.detail.backToProjects')}
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {project.name}
            </h1>
            <StatusLabel tone={statusTone(project.status)} label={tEnum('projectStatus', project.status)} />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-mono text-blue-600 dark:text-blue-400">
              {project.websiteUrl}
              <ExternalLink className="h-3 w-3" />
            </span>
            <span aria-hidden="true">·</span>
            <span>{tEnum('websiteType', project.websiteType)}</span>
            <span aria-hidden="true">·</span>
            <span>{project.industry}</span>
            <span aria-hidden="true">·</span>
            <span>
              {tCountry(project.targetCountry)} ({tSeoLanguage(project.targetLanguage)})
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{t('projects.detail.created', { date: project.createdAt })}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Check className="h-3.5 w-3.5" />
              {t('projects.detail.activeProjectBadge')}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setActiveProjectId(project.id)}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
            >
              {t('projects.detail.setActiveProject')}
            </button>
          )}
        </div>
      </div>

      {/* 6 Project Detail Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            { id: 'overview', label: t('projects.detail.tabs.overview') },
            { id: 'keywords', label: t('projects.detail.tabs.keywords', { count: keywords.length }) },
            { id: 'content', label: t('projects.detail.tabs.content', { count: contentItems.length }) },
            { id: 'audit', label: t('projects.detail.tabs.audit', { count: openIssues.length }) },
            { id: 'performance', label: t('projects.detail.tabs.performance') },
            { id: 'settings', label: t('projects.detail.tabs.settings') },
          ] as const
        ).map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === tabItem.id
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.overview.kpis.clicks30d')}
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                {formatNumber(project.organicClicks30d)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.overview.kpis.keywordsTracked')}
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                {formatNumber(keywords.length)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.overview.kpis.contentItems')}
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                {formatNumber(contentItems.length)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.overview.kpis.openIssues')}
              </div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                {formatNumber(openIssues.length)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('projects.detail.overview.propertyProfile')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {project.description}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.websiteUrl')}</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    {project.websiteUrl}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.domain')}</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    {project.domain}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.industryType')}</dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {project.industry} · {tEnum('websiteType', project.websiteType)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.targetMarket')}</dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {tCountry(project.targetCountry)} · {tSeoLanguage(project.targetLanguage)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.createdDate')}</dt>
                  <dd className="mt-0.5 tabular-nums text-slate-800 dark:text-slate-200">
                    {project.createdAt}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">{t('projects.detail.overview.lastCrawl')}</dt>
                  <dd className="mt-0.5 tabular-nums text-slate-800 dark:text-slate-200">
                    {tRelativeTime(project.lastCrawled)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('projects.detail.overview.competitorsHeading', {
                    count: project.competitorWebsites.length,
                  })}
                </h2>
                {project.competitorWebsites.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    {t('projects.detail.overview.noCompetitors')}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {project.competitorWebsites.map((dom) => {
                      const match = competitors.find((c) => c.domain === dom);
                      return (
                        <li key={dom} className="flex items-center justify-between py-2 text-xs">
                          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                            {dom}
                          </span>
                          <span className="tabular-nums text-slate-500">
                            {match
                              ? t('projects.detail.overview.competitorStats', {
                                  dr: match.domainRating,
                                  visits: (match.estMonthlyTraffic / 1000).toFixed(0),
                                })
                              : t('projects.detail.overview.trackedDomain')}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('projects.detail.overview.recentActivityHeading', { count: tasks.length })}
                </h2>
                {activities.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    {t('projects.detail.overview.noActivities')}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {activities.slice(0, 4).map((a) => (
                      <li key={a.id} className="py-2 text-xs">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {tActivityAction(a.action)}
                        </div>
                        <div className="text-slate-500">
                          {a.target} · {tRelativeTime(a.timestamp)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KEYWORDS */}
      {tab === 'keywords' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('projects.detail.keywordsTab.subtitlePrefix')}{' '}
              <span className="font-mono">{project.domain}</span>
            </p>
            <button
              type="button"
              onClick={() => setKwModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('projects.detail.keywordsTab.addKeyword')}
            </button>
          </div>

          <DataTable
            data={filteredKeywords}
            columns={kwColumns}
            rowKey={(k) => k.id}
            searchPlaceholder={t('projects.detail.keywordsTab.searchPlaceholder')}
            searchFilter={(k, q) => k.term.toLowerCase().includes(q)}
            filterControls={
              <select
                value={intentFilter}
                onChange={(e) => setIntentFilter(e.target.value)}
                aria-label={t('projects.detail.keywordsTab.filterIntentAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('projects.detail.keywordsTab.allIntents')}</option>
                {INTENTS.map((i) => (
                  <option key={i} value={i}>
                    {tEnum('searchIntent', i)}
                  </option>
                ))}
              </select>
            }
            emptyTitle={t('projects.detail.keywordsTab.emptyTitle')}
            emptyDescription={t('projects.detail.keywordsTab.emptyDescription')}
            emptyActionLabel={t('projects.detail.keywordsTab.addKeyword')}
            onEmptyAction={() => setKwModalOpen(true)}
          />
        </div>
      )}

      {/* TAB 3: CONTENT */}
      {tab === 'content' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('projects.detail.contentTab.subtitlePrefix')}{' '}
              <span className="font-mono">{project.domain}</span>
            </p>
            <button
              type="button"
              onClick={() => setCntModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('projects.detail.contentTab.newBrief')}
            </button>
          </div>

          <DataTable
            data={filteredContent}
            columns={contentColumns}
            rowKey={(c) => c.id}
            searchPlaceholder={t('projects.detail.contentTab.searchPlaceholder')}
            searchFilter={(c, q) =>
              c.title.toLowerCase().includes(q) || c.targetKeyword.toLowerCase().includes(q)
            }
            filterControls={
              <select
                value={contentStatusFilter}
                onChange={(e) => setContentStatusFilter(e.target.value)}
                aria-label={t('projects.detail.contentTab.filterStageAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('projects.detail.contentTab.allStages')}</option>
                {CONTENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('contentStatus', s)}
                  </option>
                ))}
              </select>
            }
            emptyTitle={t('projects.detail.contentTab.emptyTitle')}
            emptyDescription={t('projects.detail.contentTab.emptyDescription')}
            emptyActionLabel={t('projects.detail.contentTab.newBrief')}
            onEmptyAction={() => setCntModalOpen(true)}
          />
        </div>
      )}

      {/* TAB 4: AUDIT */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
              <button
                type="button"
                onClick={() => setAuditSubTab('issues')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  auditSubTab === 'issues'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('projects.detail.auditTab.technicalIssuesTab', { count: issues.length })}
              </button>
              <button
                type="button"
                onClick={() => setAuditSubTab('urls')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  auditSubTab === 'urls'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('projects.detail.auditTab.crawledUrlsTab', { count: crawlPages.length })}
              </button>
            </div>

            <button
              type="button"
              disabled={crawling}
              onClick={handleRunCrawl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {crawling ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  {t('projects.detail.auditTab.crawling')}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {t('projects.detail.auditTab.runCrawl')}
                </>
              )}
            </button>
          </div>

          {auditSubTab === 'issues' ? (
            <DataTable
              data={issues}
              columns={issueColumns}
              rowKey={(i) => i.id}
              loading={crawling}
              searchPlaceholder={t('projects.detail.auditTab.searchIssues')}
              searchFilter={(i, q) =>
                i.title.toLowerCase().includes(q) || i.sampleUrl.toLowerCase().includes(q)
              }
              emptyTitle={t('projects.detail.auditTab.emptyIssuesTitle')}
              emptyDescription={t('projects.detail.auditTab.emptyIssuesDesc')}
            />
          ) : (
            <DataTable
              data={crawlPages}
              columns={crawlColumns}
              rowKey={(c) => c.id}
              loading={crawling}
              searchPlaceholder={t('projects.detail.auditTab.searchUrls')}
              searchFilter={(c, q) => c.url.toLowerCase().includes(q)}
              emptyTitle={t('projects.detail.auditTab.emptyUrlsTitle')}
              emptyDescription={t('projects.detail.auditTab.emptyUrlsDesc')}
            />
          )}
        </div>
      )}

      {/* TAB 5: PERFORMANCE */}
      {tab === 'performance' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('projects.detail.performanceTab.trendTitle', { domain: project.domain })}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.performanceTab.trendSubtitle')}
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
              {([7, 28, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPerfDays(d)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                    perfDays === d
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('projects.detail.performanceTab.lastDays', { days: d })}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={slicedPerf} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="clicks"
                    name={t('projects.detail.performanceTab.colClicks')}
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="impressions"
                    name={t('projects.detail.performanceTab.colImpressions')}
                    stroke="#64748b"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPerfSubTab('queries')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                perfSubTab === 'queries'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t('projects.detail.performanceTab.topQueries', { count: queries.length })}
            </button>
            <button
              type="button"
              onClick={() => setPerfSubTab('pages')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                perfSubTab === 'pages'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t('projects.detail.performanceTab.topPages', { count: pages.length })}
            </button>
          </div>

          {perfSubTab === 'queries' ? (
            <DataTable
              data={queries}
              rowKey={(q) => q.id}
              columns={[
                { key: 'q', header: t('projects.detail.performanceTab.colQuery'), render: (q) => <span className="font-medium">{q.query}</span> },
                { key: 'c', header: t('projects.detail.performanceTab.colClicks'), align: 'right', render: (q) => <span className="tabular-nums">{formatNumber(q.clicks)}</span> },
                { key: 'i', header: t('projects.detail.performanceTab.colImpressions'), align: 'right', render: (q) => <span className="tabular-nums">{formatNumber(q.impressions)}</span> },
                { key: 'ctr', header: t('projects.detail.performanceTab.colCtr'), align: 'right', render: (q) => <span className="tabular-nums">{q.ctr.toFixed(2)}%</span> },
                { key: 'pos', header: t('projects.detail.performanceTab.colPosition'), align: 'right', render: (q) => <span className="tabular-nums font-semibold">{q.position.toFixed(1)}</span> },
              ]}
              emptyTitle={t('projects.detail.performanceTab.emptyQueriesTitle')}
              emptyDescription={t('projects.detail.performanceTab.emptyQueriesDesc')}
            />
          ) : (
            <DataTable
              data={pages}
              rowKey={(p) => p.id}
              columns={[
                { key: 'u', header: t('projects.detail.performanceTab.colPageUrl'), render: (p) => <span className="font-mono text-xs text-blue-600 dark:text-blue-400">{p.url}</span> },
                { key: 'c', header: t('projects.detail.performanceTab.colClicks'), align: 'right', render: (p) => <span className="tabular-nums">{formatNumber(p.clicks)}</span> },
                { key: 'i', header: t('projects.detail.performanceTab.colImpressions'), align: 'right', render: (p) => <span className="tabular-nums">{formatNumber(p.impressions)}</span> },
                { key: 'ctr', header: t('projects.detail.performanceTab.colCtr'), align: 'right', render: (p) => <span className="tabular-nums">{p.ctr.toFixed(2)}%</span> },
                { key: 'pos', header: t('projects.detail.performanceTab.colPosition'), align: 'right', render: (p) => <span className="tabular-nums font-semibold">{p.position.toFixed(1)}</span> },
              ]}
              emptyTitle={t('projects.detail.performanceTab.emptyPagesTitle')}
              emptyDescription={t('projects.detail.performanceTab.emptyPagesDesc')}
            />
          )}
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {tab === 'settings' && (
        <div className="max-w-3xl space-y-6">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('projects.detail.settingsTab.title')}
            </h2>
            {settingsError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {settingsError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.projectName')}
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.industry')}
                </label>
                <input
                  type="text"
                  value={formIndustry}
                  onChange={(e) => setFormIndustry(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.websiteUrl')}
                </label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.domainLabel')}
                </label>
                <input
                  type="text"
                  value={formDomain}
                  onChange={(e) => setFormDomain(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.description')}
              </label>
              <textarea
                rows={2}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.targetCountry')}
                </label>
                <select
                  value={formCountry}
                  onChange={(e) => setFormCountry(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {TARGET_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {tCountry(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.targetLanguage')}
                </label>
                <select
                  value={formLanguage}
                  onChange={(e) => setFormLanguage(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {TARGET_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {tSeoLanguage(l)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.websiteType')}
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as WebsiteType)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {WEBSITE_TYPES.map((wt) => (
                    <option key={wt} value={wt}>
                      {tEnum('websiteType', wt)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('projects.form.status')}
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as ProjectStatus)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {tEnum('projectStatus', s)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.detail.settingsTab.competitorsComma')}
              </label>
              <input
                type="text"
                value={formCompetitors}
                onChange={(e) => setFormCompetitors(e.target.value)}
                placeholder={t('projects.detail.settingsTab.competitorsPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={formGsc}
                onChange={(e) => setFormGsc(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>{t('projects.detail.settingsTab.gscConnected')}</span>
            </label>

            <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Save className="h-4 w-4" />
                {t('projects.detail.settingsTab.saveProjectChanges')}
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-white p-5 dark:border-red-900/60 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
                {t('projects.detail.settingsTab.dangerHeading')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('projects.detail.settingsTab.dangerDescription', { name: project.name })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (projects.length <= 1) {
                  showToast(t('context.toasts.keepAtLeastOneProject'), 'warning');
                  return;
                }
                setDeleteProjectOpen(true);
              }}
              className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
            >
              {t('projects.detail.settingsTab.deleteThisProject')}
            </button>
          </div>
        </div>
      )}

      {/* Add Keyword Modal */}
      <Modal
        open={kwModalOpen}
        onClose={() => setKwModalOpen(false)}
        title={t('projects.detail.keywordsTab.modalTitle', { name: project.name })}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setKwModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              form="detail-kw-form"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('projects.detail.keywordsTab.addKeyword')}
            </button>
          </>
        }
      >
        <form id="detail-kw-form" onSubmit={handleAddKeyword} className="space-y-4">
          {kwError && <p className="text-xs text-red-600">{kwError}</p>}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.detail.keywordsTab.termLabel')}
            </label>
            <input
              type="text"
              value={kwTerm}
              onChange={(e) => setKwTerm(e.target.value)}
              placeholder={t('projects.detail.keywordsTab.termPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.detail.keywordsTab.colVolume')}
              </label>
              <input
                type="number"
                min={0}
                value={kwVol}
                onChange={(e) => setKwVol(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.detail.keywordsTab.colKd')}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={kwKd}
                onChange={(e) => setKwKd(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.detail.keywordsTab.colIntent')}
              </label>
              <select
                value={kwIntent}
                onChange={(e) => setKwIntent(e.target.value as SearchIntent)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {INTENTS.map((i) => (
                  <option key={i} value={i}>
                    {tEnum('searchIntent', i)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Add Content Modal */}
      <Modal
        open={cntModalOpen}
        onClose={() => setCntModalOpen(false)}
        title={t('projects.detail.contentTab.modalTitle', { name: project.name })}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCntModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              form="detail-cnt-form"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('common.actions.create')}
            </button>
          </>
        }
      >
        <form id="detail-cnt-form" onSubmit={handleAddContent} className="space-y-4">
          {cntError && <p className="text-xs text-red-600">{cntError}</p>}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.detail.contentTab.titleLabel')}
            </label>
            <input
              type="text"
              value={cntTitle}
              onChange={(e) => setCntTitle(e.target.value)}
              placeholder={t('projects.detail.contentTab.titlePlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.detail.contentTab.targetKeywordLabel')}
            </label>
            <input
              type="text"
              value={cntKeyword}
              onChange={(e) => setCntKeyword(e.target.value)}
              placeholder={t('projects.detail.contentTab.targetKeywordPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.detail.contentTab.targetWordCountLabel')}
            </label>
            <input
              type="number"
              min={200}
              value={cntWords}
              onChange={(e) => setCntWords(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteKwTarget)}
        onClose={() => setDeleteKwTarget(null)}
        onConfirm={() => {
          if (deleteKwTarget) deleteKeyword(deleteKwTarget.id);
        }}
        title={t('projects.detail.keywordsTab.removeTitle')}
        description={
          deleteKwTarget
            ? t('projects.detail.keywordsTab.removeDesc', {
                term: deleteKwTarget.term,
                project: project.name,
              })
            : ''
        }
        confirmLabel={t('common.actions.remove')}
      />

      <ConfirmDialog
        open={Boolean(deleteCntTarget)}
        onClose={() => setDeleteCntTarget(null)}
        onConfirm={() => {
          if (deleteCntTarget) deleteContentItem(deleteCntTarget.id);
        }}
        title={t('projects.detail.contentTab.deleteTitle')}
        description={
          deleteCntTarget
            ? t('projects.detail.contentTab.deleteDesc', {
                title: deleteCntTarget.title,
                project: project.name,
              })
            : ''
        }
        confirmLabel={t('common.actions.delete')}
      />

      <ConfirmDialog
        open={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        onConfirm={() => {
          deleteProject(project.id);
          onBack();
        }}
        title={t('projects.deleteDialog.title')}
        description={t('projects.detail.settingsTab.permanentConfirmDesc', {
          name: project.name,
          domain: project.domain,
        })}
        confirmLabel={t('projects.deleteDialog.confirmLabel')}
      />
    </div>
  );
};
