import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  History,
  Info,
  Play,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import {
  AuditRun,
  CrawlPage,
  TechnicalIssue,
} from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { NoProjectEmptyState, StatusLabel } from '../components/ui/StateViews';
import { IssueDetailDrawer } from '../components/audit/IssueDetailDrawer';
import { CrawlConfigModal } from '../components/audit/CrawlConfigModal';
import { AuditHistoryPanel } from '../components/audit/AuditHistoryPanel';
import {
  computeHealthScore,
  healthScoreLabel,
  ISSUE_CATEGORIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  issueStatusTone,
  SEVERITY_RANK,
  severityBadgeClass,
} from '../components/audit/auditConstants';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#64748b',
  Notice: '#2563eb',
};

export const TechnicalAuditPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projectIssues,
    projectAuditRuns,
    projectCrawlPages,
    updateIssueStatus,
    runSimulatedCrawl,
    openTaskModalFromIssue,
    settings,
  } = useWorkspace();
  const { t, tEnum, formatNumber } = useI18n();

  const [activeTab, setActiveTab] = useState<'issues' | 'crawl' | 'history'>('issues');
  const [chartView, setChartView] = useState<'category' | 'severity'>('category');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [crawlModalOpen, setCrawlModalOpen] = useState(false);
  const [lastCompletedRun, setLastCompletedRun] = useState<AuditRun | null>(null);

  useEffect(() => {
    setSelectedIssueId(null);
    setCrawlModalOpen(false);
    setLastCompletedRun(null);
  }, [activeProject.id]);

  const selectedIssue = useMemo(
    () => projectIssues.find((i) => i.id === selectedIssueId) ?? null,
    [projectIssues, selectedIssueId]
  );

  const latestRun = useMemo(
    () =>
      [...projectAuditRuns].sort((a, b) => b.crawlDate.localeCompare(a.crawlDate))[0] ?? null,
    [projectAuditRuns]
  );

  const healthScore = useMemo(() => computeHealthScore(projectIssues), [projectIssues]);
  const scoreMeta = healthScoreLabel(healthScore);

  const issueCounts = useMemo(() => {
    const open = projectIssues.filter((i) => i.status !== 'Fixed');
    return {
      total: projectIssues.length,
      open: open.length,
      fixed: projectIssues.length - open.length,
      critical: open.filter((i) => i.severity === 'Critical').length,
      high: open.filter((i) => i.severity === 'High').length,
      medium: open.filter((i) => i.severity === 'Medium').length,
      low: open.filter((i) => i.severity === 'Low').length,
      notice: open.filter((i) => i.severity === 'Notice').length,
    };
  }, [projectIssues]);

  const totalCrawledUrls = latestRun?.crawledUrlsCount ?? projectCrawlPages.length;

  const filteredIssues = useMemo(() => {
    return projectIssues.filter((i) => {
      if (severityFilter !== 'All' && i.severity !== severityFilter) return false;
      if (categoryFilter !== 'All' && i.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      return true;
    });
  }, [projectIssues, severityFilter, categoryFilter, statusFilter]);

  const categoryChartData = useMemo(() => {
    return ISSUE_CATEGORIES.map((cat) => ({
      name: t(`audit.chart.shortCategories.${cat}`),
      fullName: tEnum('issueCategory', cat),
      open: projectIssues.filter((i) => i.category === cat && i.status !== 'Fixed').length,
      fixed: projectIssues.filter((i) => i.category === cat && i.status === 'Fixed').length,
    }));
  }, [projectIssues, t, tEnum]);

  const severityChartData = useMemo(() => {
    return ISSUE_SEVERITIES.map((sev) => ({
      name: tEnum('issueSeverity', sev),
      count: projectIssues.filter((i) => i.severity === sev && i.status !== 'Fixed').length,
      color: SEVERITY_COLORS[sev],
    }));
  }, [projectIssues, tEnum]);

  const handleCreateTaskFromIssue = (issue: TechnicalIssue) => {
    setSelectedIssueId(null);
    openTaskModalFromIssue(issue);
  };

  const issueColumns: ColumnDef<TechnicalIssue>[] = [
    {
      key: 'title',
      header: t('audit.issueColumns.title'),
      sortable: true,
      sortValue: (i) => i.title,
      render: (i) => (
        <div className="min-w-[240px] max-w-md">
          <div className="font-medium text-slate-900 dark:text-slate-100">{i.title}</div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
            {i.sampleUrl}
          </div>
        </div>
      ),
    },
    {
      key: 'severity',
      header: t('audit.issueColumns.severity'),
      sortable: true,
      sortValue: (i) => SEVERITY_RANK[i.severity],
      render: (i) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${severityBadgeClass(
            i.severity
          )}`}
        >
          {tEnum('issueSeverity', i.severity)}
        </span>
      ),
    },
    {
      key: 'affectedUrls',
      header: t('audit.issueColumns.affectedUrls'),
      align: 'right',
      sortable: true,
      sortValue: (i) => i.affectedUrlsCount,
      render: (i) => (
        <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
          {formatNumber(i.affectedUrlsCount)}
        </span>
      ),
    },
    {
      key: 'category',
      header: t('audit.issueColumns.category'),
      sortable: true,
      sortValue: (i) => i.category,
      render: (i) => (
        <span className="text-xs font-medium text-slate-600 whitespace-nowrap dark:text-slate-300">
          {tEnum('issueCategory', i.category)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('audit.issueColumns.status'),
      sortable: true,
      sortValue: (i) => i.status,
      render: (i) => (
        <StatusLabel
          tone={issueStatusTone(i.status)}
          label={tEnum('issueStatus', i.status)}
        />
      ),
    },
    {
      key: 'detectedAt',
      header: t('audit.issueColumns.detectedAt'),
      align: 'right',
      sortable: true,
      sortValue: (i) => i.detectedAt,
      render: (i) => (
        <span className="tabular-nums text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
          {i.detectedAt}
        </span>
      ),
    },
    {
      key: 'plannerAction',
      header: t('audit.issueColumns.plannerAction'),
      align: 'right',
      render: (i) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleCreateTaskFromIssue(i);
          }}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:text-blue-300 whitespace-nowrap"
        >
          {t('audit.issueColumns.createTaskBtn')}
        </button>
      ),
    },
  ];

  const crawlColumns: ColumnDef<CrawlPage>[] = [
    {
      key: 'url',
      header: t('audit.crawlColumns.url'),
      sortable: true,
      sortValue: (c) => c.url,
      render: (c) => (
        <div className="max-w-sm">
          <div className="truncate font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
            {c.url}
          </div>
          <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {c.title}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('audit.crawlColumns.http'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.statusCode,
      render: (c) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            c.statusCode >= 400
              ? 'text-red-600 dark:text-red-400'
              : c.statusCode >= 300
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {c.statusCode}
        </span>
      ),
    },
    {
      key: 'indexable',
      header: t('audit.crawlColumns.indexability'),
      render: (c) => (
        <StatusLabel
          tone={c.indexable ? 'success' : 'neutral'}
          label={
            c.indexable
              ? t('audit.crawlColumns.indexable')
              : t('audit.crawlColumns.nonIndexable')
          }
        />
      ),
    },
    {
      key: 'canonical',
      header: t('audit.crawlColumns.canonical'),
      render: (c) => (
        <StatusLabel
          tone={
            c.canonicalStatus === 'Valid'
              ? 'success'
              : c.canonicalStatus === 'Mismatch'
              ? 'warning'
              : 'danger'
          }
          label={tEnum('canonicalStatus', c.canonicalStatus)}
        />
      ),
    },
    {
      key: 'titleLen',
      header: t('audit.crawlColumns.titleMeta'),
      align: 'right',
      render: (c) => (
        <span className="tabular-nums text-xs text-slate-600 dark:text-slate-300">
          {t('audit.crawlColumns.titleMetaValue', {
            title: c.titleLength,
            meta: c.metaDescLength,
          })}
        </span>
      ),
    },
    {
      key: 'loadTime',
      header: t('audit.crawlColumns.loadTime'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.loadTimeMs,
      render: (c) => (
        <span
          className={`tabular-nums text-xs font-medium ${
            c.loadTimeMs > 1000
              ? 'text-red-600 dark:text-red-400'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          {t('audit.crawlColumns.loadTimeMs', { ms: formatNumber(c.loadTimeMs) })}
        </span>
      ),
    },
  ];

  if (!hasProjects) {
    return (
      <NoProjectEmptyState
        moduleName={t('audit.heading')}
        onGoToProjects={() => setActivePage('projects')}
        onRestoreDemo={resetDemoData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('audit.heading')}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>
              {t('audit.subtitle', {
                domain: activeProject.domain,
                date: activeProject.lastCrawled,
              })}
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Info className="h-3 w-3 text-blue-600 dark:text-blue-400" />
              {t('audit.simulatedBadge')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {t('audit.auditHistoryBtn', { count: projectAuditRuns.length })}
          </button>

          <button
            type="button"
            onClick={() => setCrawlModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            {t('audit.startCrawlBtn')}
          </button>
        </div>
      </div>

      {/* Simulated Crawl Completion Banner */}
      {lastCompletedRun && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <span className="font-semibold">{t('audit.completionBanner.prefix')}</span>{' '}
              {t('audit.completionBanner.forText')}{' '}
              <span className="font-mono">{lastCompletedRun.config.startingUrl}</span>:{' '}
              {t('audit.completionBanner.summary', {
                urls: formatNumber(lastCompletedRun.crawledUrlsCount),
                issues: formatNumber(lastCompletedRun.totalIssuesCount),
                score: lastCompletedRun.healthScore,
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
            >
              {t('audit.completionBanner.viewHistory')}
            </button>
            <button
              type="button"
              onClick={() => setLastCompletedRun(null)}
              className="text-emerald-700 hover:underline dark:text-emerald-300"
            >
              {t('audit.completionBanner.dismiss')}
            </button>
          </div>
        </div>
      )}

      {/* Audit Overview KPIs + Issue Distribution Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Overview Cards */}
        <div className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-3 gap-3">
            {/* Health Score */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.healthScore')}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span
                  className={`font-display text-2xl font-semibold tabular-nums ${scoreMeta.textClass}`}
                >
                  {healthScore}
                </span>
                <span className="text-xs text-slate-400">/ 100</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${scoreMeta.barClass}`}
                  style={{ width: `${healthScore}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {t(`audit.healthLabels.${scoreMeta.key}`)}
              </div>
            </div>

            {/* Total Crawled URLs */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.crawledUrls')}
              </div>
              <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumber(totalCrawledUrls)}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {t('audit.kpis.sampledUrls', { count: formatNumber(projectCrawlPages.length) })}
              </div>
            </div>

            {/* Total Issues */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.totalIssues')}
              </div>
              <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumber(issueCounts.open)}
              </div>
              <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {t('audit.kpis.resolvedTracked', {
                  fixed: issueCounts.fixed,
                  total: issueCounts.total,
                })}
              </div>
            </div>
          </div>

          {/* Priority Severity Breakdown */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('issues');
                setSeverityFilter((prev) => (prev === 'Critical' ? 'All' : 'Critical'));
              }}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                severityFilter === 'Critical'
                  ? 'border-red-300 bg-red-50/60 dark:border-red-800 dark:bg-red-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.critical')}
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                {issueCounts.critical}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('issues');
                setSeverityFilter((prev) => (prev === 'High' ? 'All' : 'High'));
              }}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                severityFilter === 'High'
                  ? 'border-orange-300 bg-orange-50/60 dark:border-orange-800 dark:bg-orange-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.highPriority')}
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-orange-600 dark:text-orange-400">
                {issueCounts.high}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('issues');
                setSeverityFilter((prev) => (prev === 'Medium' ? 'All' : 'Medium'));
              }}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                severityFilter === 'Medium'
                  ? 'border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.mediumPriority')}
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {issueCounts.medium}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('issues');
                setSeverityFilter((prev) => (prev === 'Low' ? 'All' : 'Low'));
              }}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                severityFilter === 'Low'
                  ? 'border-slate-400 bg-slate-100 dark:border-slate-600 dark:bg-slate-800'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('audit.kpis.lowPriority')}
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                {issueCounts.low}
              </div>
            </button>
          </div>
        </div>

        {/* Right: SEO Issue Distribution Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('audit.chart.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartView === 'category'
                  ? t('audit.chart.byCategoryDesc')
                  : t('audit.chart.bySeverityDesc')}
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setChartView('category')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartView === 'category'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {t('audit.chart.byCategoryBtn')}
              </button>
              <button
                type="button"
                onClick={() => setChartView('severity')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartView === 'severity'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {t('audit.chart.bySeverityBtn')}
              </button>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'category' ? (
                <BarChart
                  data={categoryChartData}
                  margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.2)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="open"
                    name={t('audit.chart.openIssuesSeries')}
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="fixed"
                    name={t('audit.chart.resolvedSeries')}
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={severityChartData}
                  margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.2)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name={t('audit.chart.openIssuesSeries')}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  >
                    {severityChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('issues')}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'issues'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t('audit.tabs.issues', { count: projectIssues.length })}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('crawl')}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'crawl'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t('audit.tabs.crawl', { count: projectCrawlPages.length })}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t('audit.tabs.history', { count: projectAuditRuns.length })}
          </button>
        </div>

        {activeTab === 'issues' && (
          <span className="pb-2 text-xs text-slate-400">
            {t('audit.tabs.inspectHint')}
          </span>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'issues' ? (
        <DataTable
          key={`${activeProject.id}-issues`}
          data={filteredIssues}
          columns={issueColumns}
          rowKey={(i) => i.id}
          compact={settings.tableDensity === 'compact'}
          onRowClick={(i) => setSelectedIssueId(i.id)}
          searchPlaceholder={t('audit.filters.searchIssues')}
          searchFilter={(i, q) =>
            i.title.toLowerCase().includes(q) ||
            i.sampleUrl.toLowerCase().includes(q) ||
            i.category.toLowerCase().includes(q) ||
            i.affectedUrls.some((u) => u.url.toLowerCase().includes(q))
          }
          filterControls={
            <>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label={t('audit.filters.filterSeverityAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('audit.filters.allSeverities')}</option>
                {ISSUE_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('issueSeverity', s)}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label={t('audit.filters.filterCategoryAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('audit.filters.allCategories')}</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {tEnum('issueCategory', c)}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={t('audit.filters.filterStatusAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('audit.filters.allStatuses')}</option>
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('issueStatus', s)}
                  </option>
                ))}
              </select>
            </>
          }
          emptyTitle={t('audit.empty.issuesTitle')}
          emptyDescription={t('audit.empty.issuesDesc')}
          emptyActionLabel={t('audit.empty.resetFilters')}
          onEmptyAction={() => {
            setSeverityFilter('All');
            setCategoryFilter('All');
            setStatusFilter('All');
          }}
        />
      ) : activeTab === 'crawl' ? (
        <DataTable
          key={`${activeProject.id}-crawl`}
          data={projectCrawlPages}
          columns={crawlColumns}
          rowKey={(c) => c.id}
          compact={settings.tableDensity === 'compact'}
          searchPlaceholder={t('audit.filters.searchCrawl')}
          searchFilter={(c, q) =>
            c.url.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)
          }
          emptyTitle={t('audit.empty.crawlTitle')}
          emptyDescription={t('audit.empty.crawlDesc')}
          emptyActionLabel={t('audit.empty.startCrawl')}
          onEmptyAction={() => setCrawlModalOpen(true)}
        />
      ) : (
        <AuditHistoryPanel
          auditRuns={projectAuditRuns}
          projectDomain={activeProject.domain}
        />
      )}

      {/* Issue Detail Drawer */}
      <IssueDetailDrawer
        issue={selectedIssue}
        projectDomain={activeProject.domain}
        onClose={() => setSelectedIssueId(null)}
        onUpdateStatus={(id, status) => updateIssueStatus(id, status)}
        onCreateTask={handleCreateTaskFromIssue}
      />

      {/* Crawl Configuration Modal */}
      <CrawlConfigModal
        open={crawlModalOpen}
        onClose={() => setCrawlModalOpen(false)}
        defaultStartingUrl={activeProject.websiteUrl || `https://${activeProject.domain}`}
        defaultDepth={settings.defaultCrawlDepth || 5}
        defaultMaxUrls={settings.defaultMaxCrawlUrls || 500}
        defaultRespectRobotsTxt={settings.defaultRespectRobotsTxt}
        projectDomain={activeProject.domain}
        onStartSimulatedCrawl={(config) => {
          const run = runSimulatedCrawl(activeProject.id, config);
          setLastCompletedRun(run);
        }}
      />
    </div>
  );
};
