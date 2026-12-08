import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderPlus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import { StatusLabel } from '../components/ui/StateViews';
import { PerformancePoint, ProjectStatus } from '../types/seo';

type DateRangePreset = '7d' | '28d' | '90d' | 'custom';

function projectStatusTone(status: ProjectStatus) {
  if (status === 'Active') return 'success';
  if (status === 'Needs Review') return 'warning';
  return 'neutral';
}

export const DashboardPage: React.FC = () => {
  const {
    projects,
    hasProjects,
    activeProject,
    setActiveProjectId,
    setActivePage,
    openProjectDetail,
    projectKeywords,
    projectContentItems,
    projectIssues,
    projectTasks,
    projectActivities,
    projectPerformance,
    performanceByProject,
    allKeywords,
    allContentItems,
    allIssues,
    allTasks,
    allActivities,
    updateTaskStatus,
    updateIssueStatus,
    resetDemoData,
  } = useWorkspace();

  const { t, tEnum, tCountry, tActivityAction, tRelativeTime, formatNumber } = useI18n();

  const [scope, setScope] = useState<'project' | 'portfolio'>('project');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('28d');
  const [customStart, setCustomStart] = useState<string>('2026-11-01');
  const [customEnd, setCustomEnd] = useState<string>('2026-12-07');
  const [chartMetric, setChartMetric] = useState<'both' | 'clicks' | 'impressions'>('both');

  const scopedKeywords = scope === 'project' ? projectKeywords : allKeywords;
  const scopedContent = scope === 'project' ? projectContentItems : allContentItems;
  const scopedIssues = scope === 'project' ? projectIssues : allIssues;
  const scopedTasks = scope === 'project' ? projectTasks : allTasks;
  const scopedActivities = scope === 'project' ? projectActivities : allActivities;

  // Aggregate daily performance series depending on scope
  const baseSeries = useMemo<PerformancePoint[]>(() => {
    if (scope === 'project') {
      return projectPerformance;
    }
    const allSeries = projects
      .map((p) => performanceByProject[p.id] ?? [])
      .filter((s) => s.length > 0);
    if (allSeries.length === 0) return projectPerformance;

    const byDate: Record<
      string,
      { clicks: number; impressions: number; posSum: number; count: number }
    > = {};

    allSeries.forEach((series) => {
      series.forEach((pt) => {
        if (!byDate[pt.date]) {
          byDate[pt.date] = { clicks: 0, impressions: 0, posSum: 0, count: 0 };
        }
        byDate[pt.date].clicks += pt.clicks;
        byDate[pt.date].impressions += pt.impressions;
        byDate[pt.date].posSum += pt.position;
        byDate[pt.date].count += 1;
      });
    });

    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, agg]) => ({
        date,
        clicks: agg.clicks,
        impressions: agg.impressions,
        ctr: agg.impressions > 0 ? Number(((agg.clicks / agg.impressions) * 100).toFixed(2)) : 0,
        position: Number((agg.posSum / Math.max(agg.count, 1)).toFixed(1)),
      }));
  }, [scope, projectPerformance, projects, performanceByProject]);

  const customRangeInvalid =
    datePreset === 'custom' && customStart > customEnd;

  const filteredSeries = useMemo(() => {
    if (baseSeries.length === 0) return [];
    let slice: PerformancePoint[];
    if (datePreset === '7d') {
      slice = baseSeries.slice(-7);
    } else if (datePreset === '28d') {
      slice = baseSeries.slice(-28);
    } else if (datePreset === '90d') {
      slice = baseSeries.slice(-90);
    } else {
      if (customRangeInvalid) {
        slice = baseSeries.slice(-28);
      } else {
        const matched = baseSeries.filter(
          (pt) => pt.date >= customStart && pt.date <= customEnd
        );
        slice = matched.length > 0 ? matched : baseSeries.slice(-7);
      }
    }
    return slice.map((pt) => ({
      ...pt,
      shortDate: pt.date.slice(5),
    }));
  }, [baseSeries, datePreset, customStart, customEnd, customRangeInvalid]);

  // Previous period comparison for realistic delta %
  const gscOverview = useMemo(() => {
    const len = filteredSeries.length;
    const clicks = filteredSeries.reduce((s, p) => s + p.clicks, 0);
    const impressions = filteredSeries.reduce((s, p) => s + p.impressions, 0);
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
    const position =
      len > 0
        ? Number((filteredSeries.reduce((s, p) => s + p.position, 0) / len).toFixed(1))
        : 0;

    // Compare against preceding window in baseSeries when available
    const firstDate = filteredSeries[0]?.date;
    const firstIdx = firstDate ? baseSeries.findIndex((p) => p.date === firstDate) : -1;
    let clicksDelta = scope === 'project' ? activeProject.clicksDeltaPct : 11.4;
    let impressionsDelta = scope === 'project' ? activeProject.impressionsDeltaPct : 14.2;

    if (firstIdx >= len && len > 0) {
      const prevSlice = baseSeries.slice(firstIdx - len, firstIdx);
      const prevClicks = prevSlice.reduce((s, p) => s + p.clicks, 0);
      const prevImp = prevSlice.reduce((s, p) => s + p.impressions, 0);
      if (prevClicks > 0) {
        clicksDelta = Number((((clicks - prevClicks) / prevClicks) * 100).toFixed(1));
      }
      if (prevImp > 0) {
        impressionsDelta = Number((((impressions - prevImp) / prevImp) * 100).toFixed(1));
      }
    }

    return {
      clicks,
      impressions,
      ctr,
      position,
      clicksDelta,
      impressionsDelta,
      daysCount: len,
    };
  }, [filteredSeries, baseSeries, scope, activeProject]);

  // Keyword statistics
  const keywordStats = useMemo(() => {
    const total = scopedKeywords.length;
    const top3 = scopedKeywords.filter((k) => k.currentPosition !== null && k.currentPosition <= 3).length;
    const top10 = scopedKeywords.filter((k) => k.currentPosition !== null && k.currentPosition <= 10).length;
    const kdRows = scopedKeywords.filter((k) => k.difficulty !== null);
    const avgKd =
      kdRows.length > 0
        ? Math.round(kdRows.reduce((s, k) => s + (k.difficulty ?? 0), 0) / kdRows.length)
        : 0;
    const totalVolume = scopedKeywords.reduce((s, k) => s + (k.searchVolume ?? 0), 0);
    return { total, top3, top10, avgKd, totalVolume };
  }, [scopedKeywords]);

  // Content statistics
  const contentStats = useMemo(() => {
    const total = scopedContent.length;
    const published = scopedContent.filter((c) => c.status === 'Published').length;
    const activeWork = scopedContent.filter(
      (c) => c.status === 'Writing' || c.status === 'Review' || c.status === 'Updating'
    ).length;
    const briefReady = scopedContent.filter((c) => c.status === 'Brief').length;
    return { total, published, activeWork, briefReady };
  }, [scopedContent]);

  // Technical issue statistics
  const issueStats = useMemo(() => {
    const open = scopedIssues.filter((i) => i.status !== 'Fixed');
    const critical = open.filter((i) => i.severity === 'Critical').length;
    const high = open.filter((i) => i.severity === 'High').length;
    const medium = open.filter((i) => i.severity === 'Medium').length;
    const low = open.filter((i) => i.severity === 'Low').length;
    const notice = open.filter((i) => i.severity === 'Notice').length;
    const fixed = scopedIssues.filter((i) => i.status === 'Fixed').length;
    return { openCount: open.length, critical, high, medium, low, notice, fixed, openList: open };
  }, [scopedIssues]);

  const keywordDistribution = useMemo(() => {
    const brackets = [
      { label: t('dashboard.rankingDist.buckets.top3'), count: 0 },
      { label: t('dashboard.rankingDist.buckets.pos4to10'), count: 0 },
      { label: t('dashboard.rankingDist.buckets.pos11to20'), count: 0 },
      { label: t('dashboard.rankingDist.buckets.pos21plus'), count: 0 },
      { label: t('dashboard.rankingDist.buckets.unranked'), count: 0 },
    ];
    scopedKeywords.forEach((kw) => {
      if (kw.currentPosition === null) brackets[4].count += 1;
      else if (kw.currentPosition <= 3) brackets[0].count += 1;
      else if (kw.currentPosition <= 10) brackets[1].count += 1;
      else if (kw.currentPosition <= 20) brackets[2].count += 1;
      else brackets[3].count += 1;
    });
    return brackets;
  }, [scopedKeywords, t]);

  const priorityIssues = useMemo(() => {
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3, Notice: 4 };
    return [...issueStats.openList].sort((a, b) => rank[a.severity] - rank[b.severity]).slice(0, 4);
  }, [issueStats.openList]);

  const upcomingTasks = useMemo(() => {
    return scopedTasks.filter((task) => task.status !== 'Done' && task.status !== 'Cancelled').slice(0, 4);
  }, [scopedTasks]);

  const dateRangeLabel =
    datePreset === '7d'
      ? t('dashboard.dateRange.last7d')
      : datePreset === '28d'
      ? t('dashboard.dateRange.last28d')
      : datePreset === '90d'
      ? t('dashboard.dateRange.last3m')
      : t('dashboard.dateRange.toDateRange', { start: customStart, end: customEnd });

  if (!hasProjects) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('dashboard.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('dashboard.emptyState.noWebsitesDesc')}
          </p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-500">
            <FolderPlus className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('dashboard.emptyState.startHeading')}
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t('dashboard.emptyState.startBody')}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setActivePage('projects')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              <FolderPlus className="h-4 w-4" />
              {t('dashboard.emptyState.createFirstProject')}
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('common.states.restoreDemoData')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Scope + Date Range Filter Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('dashboard.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {scope === 'project'
              ? t('dashboard.projectSubtitle', {
                  name: activeProject.name,
                  domain: activeProject.domain,
                  country: tCountry(activeProject.targetCountry),
                })
              : t('dashboard.portfolioSubtitle', { count: projects.length })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Filter Controls */}
          <div className="flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
            {(
              [
                { id: '7d', label: t('dashboard.dateRange.last7d') },
                { id: '28d', label: t('dashboard.dateRange.last28d') },
                { id: '90d', label: t('dashboard.dateRange.last3m') },
                { id: 'custom', label: t('dashboard.dateRange.custom') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDatePreset(opt.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  datePreset === opt.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Scope Toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setScope('project')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'project'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t('dashboard.scopeToggle.activeProject')}
            </button>
            <button
              type="button"
              onClick={() => setScope('portfolio')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'portfolio'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t('dashboard.scopeToggle.allProjects')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('projects')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            {t('dashboard.scopeToggle.manageProjects')}
          </button>
        </div>
      </div>

      {/* Custom Date Range Picker Bar */}
      {datePreset === 'custom' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {t('dashboard.dateRange.customWindow')}
            </span>
            <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span>{t('dashboard.dateRange.from')}</span>
              <input
                type="date"
                value={customStart}
                min={baseSeries[0]?.date ?? '2026-06-11'}
                max={baseSeries[baseSeries.length - 1]?.date ?? '2026-12-07'}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span>{t('dashboard.dateRange.to')}</span>
              <input
                type="date"
                value={customEnd}
                min={baseSeries[0]?.date ?? '2026-06-11'}
                max={baseSeries[baseSeries.length - 1]?.date ?? '2026-12-07'}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
          </div>
          {customRangeInvalid ? (
            <span className="text-xs font-medium text-red-600 dark:text-red-400">
              {t('dashboard.dateRange.customRangeInvalid')}
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t('dashboard.dateRange.showingDays', { count: gscOverview.daysCount })}
            </span>
          )}
        </div>
      )}

      {/* Google Search Console Performance Overview (4 KPIs driven by Date Range) */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('dashboard.gscOverview.sectionTitle', { range: dateRangeLabel })}
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('seo-performance')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            {t('dashboard.gscOverview.fullReport')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('dashboard.gscOverview.clicks')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumber(gscOverview.clicks)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                  gscOverview.clicksDelta >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {gscOverview.clicksDelta >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {gscOverview.clicksDelta >= 0 ? '+' : ''}
                {gscOverview.clicksDelta}%
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('dashboard.gscOverview.impressions')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {gscOverview.impressions >= 1000000
                  ? `${(gscOverview.impressions / 1000000).toFixed(2)}M`
                  : `${(gscOverview.impressions / 1000).toFixed(1)}k`}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                  gscOverview.impressionsDelta >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {gscOverview.impressionsDelta >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {gscOverview.impressionsDelta >= 0 ? '+' : ''}
                {gscOverview.impressionsDelta}%
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('dashboard.gscOverview.avgCtr')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {gscOverview.ctr}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {t('dashboard.gscOverview.windowDays', { count: gscOverview.daysCount })}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('dashboard.gscOverview.avgPosition')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {gscOverview.position}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t('dashboard.gscOverview.weightedSerp')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Keyword, Content & Technical SEO Statistics Breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Keyword Statistics */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t('dashboard.stats.keywordTitle')}
            </span>
            <button
              type="button"
              onClick={() => setActivePage('keyword-research')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.stats.manage')}
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {keywordStats.total}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.stats.trackedKeywords')}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <div>
              <div className="text-slate-400">{t('dashboard.stats.top3to10')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {keywordStats.top3} / {keywordStats.top10}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.avgKd')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {keywordStats.avgKd}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.searchVol')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {(keywordStats.totalVolume / 1000).toFixed(1)}k
              </div>
            </div>
          </div>
        </div>

        {/* Content Statistics */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t('dashboard.stats.contentTitle')}
            </span>
            <button
              type="button"
              onClick={() => setActivePage('content-studio')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.stats.contentStudio')}
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {contentStats.total}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.stats.plannedAndLive')}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <div>
              <div className="text-slate-400">{t('dashboard.stats.published')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {contentStats.published}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.inProgress')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {contentStats.activeWork}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.inBrief')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {contentStats.briefReady}
              </div>
            </div>
          </div>
        </div>

        {/* Technical SEO Issue Statistics */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t('dashboard.stats.issueTitle')}
            </span>
            <button
              type="button"
              onClick={() => setActivePage('technical-audit')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.stats.auditReport')}
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {issueStats.openCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.stats.openIssues')}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <div>
              <div className="text-slate-400">{t('dashboard.stats.critical')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-red-600 dark:text-red-400">
                {issueStats.critical}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.high')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {issueStats.high}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{t('dashboard.stats.resolved')}</div>
              <div className="mt-0.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {issueStats.fixed}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Organic Clicks & Impressions Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('dashboard.gscOverview.chartTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {scope === 'project'
                  ? activeProject.domain
                  : t('dashboard.gscOverview.allProjectsScope')}{' '}
                · {dateRangeLabel}
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  { id: 'both', label: t('dashboard.gscOverview.metricBoth') },
                  { id: 'clicks', label: t('dashboard.gscOverview.metricClicks') },
                  { id: 'impressions', label: t('dashboard.gscOverview.metricImpressions') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    chartMetric === m.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredSeries} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis
                  dataKey="shortDate"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={20}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  hide={chartMetric === 'impressions'}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  hide={chartMetric === 'clicks'}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                {(chartMetric === 'both' || chartMetric === 'clicks') && (
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="clicks"
                    name={t('dashboard.gscOverview.chartClicksName')}
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                )}
                {(chartMetric === 'both' || chartMetric === 'impressions') && (
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="impressions"
                    name={t('dashboard.gscOverview.chartImpressionsName')}
                    stroke="#64748b"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Keyword Ranking Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('dashboard.rankingDist.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('dashboard.rankingDist.subtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('keyword-research')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.rankingDist.details')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={keywordDistribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis
                  dataKey="label"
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
                  name={t('dashboard.rankingDist.tooltipLabel')}
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority Issues, Upcoming SEO Tasks, Recent Activities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Priority Issues */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('dashboard.priorityIssues.title')}
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('technical-audit')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.priorityIssues.openAudit')}
            </button>
          </div>
          {priorityIssues.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.priorityIssues.empty')}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {priorityIssues.map((issue) => (
                <li key={issue.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {issue.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <StatusLabel
                          tone={
                            issue.severity === 'Critical'
                              ? 'danger'
                              : issue.severity === 'High' || issue.severity === 'Medium'
                              ? 'warning'
                              : issue.severity === 'Notice'
                              ? 'info'
                              : 'neutral'
                          }
                          label={tEnum('issueSeverity', issue.severity)}
                        />
                        <span aria-hidden="true">·</span>
                        <span>{tEnum('issueCategory', issue.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {t('dashboard.priorityIssues.affectedUrls', {
                            count: issue.affectedUrlsCount,
                          })}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateIssueStatus(issue.id, 'Fixed')}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {t('dashboard.priorityIssues.resolve')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming SEO Tasks */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('dashboard.upcomingTasks.title')}
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('seo-planner')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              {t('dashboard.upcomingTasks.openPlanner')}
            </button>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.upcomingTasks.empty')}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {upcomingTasks.map((task) => (
                <li key={task.id} className="flex items-start gap-3 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => updateTaskStatus(task.id, 'Done')}
                    aria-label={t('dashboard.upcomingTasks.markDoneAria', { title: task.title })}
                    className="mt-0.5 text-slate-400 transition-colors hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {task.status === 'Done' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {task.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{tEnum('taskCategory', task.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.priority === 'Critical' || task.priority === 'High'
                            ? 'font-medium text-red-600 dark:text-red-400'
                            : task.priority === 'Medium'
                            ? 'font-medium text-amber-600 dark:text-amber-400'
                            : ''
                        }
                      >
                        {t('dashboard.upcomingTasks.prioritySuffix', {
                          priority: tEnum('taskPriority', task.priority),
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {t('dashboard.upcomingTasks.dueLabel', { date: task.dueDate })}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Activities */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('dashboard.recentActivities.title')}
            </h2>
            <span className="text-xs text-slate-400">
              {t('dashboard.recentActivities.workspaceLog')}
            </span>
          </div>
          {scopedActivities.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.recentActivities.empty')}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {scopedActivities.slice(0, 5).map((act) => (
                <li key={act.id} className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setActivePage(act.module)}
                    className="group flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                        {tActivityAction(act.action)}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {act.target}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {act.actor} · {tRelativeTime(act.timestamp)}
                      </div>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Project Summary Cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('dashboard.projectCards.heading', { count: projects.length })}
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('projects')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            {t('dashboard.projectCards.viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {projects.map((proj) => {
            const isSelected = proj.id === activeProject.id;
            const projOpenIssues = allIssues.filter(
              (i) => i.projectId === proj.id && i.status !== 'Fixed'
            ).length;
            const projKeywordsCount = allKeywords.filter((k) => k.projectId === proj.id).length;
            const projContentCount = allContentItems.filter((c) => c.projectId === proj.id).length;

            return (
              <div
                key={proj.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-4 transition-colors dark:bg-slate-900 ${
                  isSelected
                    ? 'border-blue-500 ring-1 ring-blue-500/20 dark:border-blue-500'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openProjectDetail(proj.id)}
                      className="min-w-0 text-left"
                    >
                      <div className="truncate text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400">
                        {proj.name}
                      </div>
                      <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">{proj.domain}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </div>
                    </button>
                    <StatusLabel
                      tone={projectStatusTone(proj.status)}
                      label={tEnum('projectStatus', proj.status)}
                    />
                  </div>

                  <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    {tEnum('websiteType', proj.websiteType)} · {proj.industry} ·{' '}
                    {tCountry(proj.targetCountry)}
                  </div>
                </div>

                <div>
                  <div className="mt-4 grid grid-cols-4 gap-2 border-y border-slate-100 py-2.5 text-xs dark:border-slate-800">
                    <div>
                      <div className="text-slate-400">{t('dashboard.projectCards.clicks')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {(proj.organicClicks30d / 1000).toFixed(1)}k
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('dashboard.projectCards.kws')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {projKeywordsCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('dashboard.projectCards.content')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {projContentCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('dashboard.projectCards.issues')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {projOpenIssues}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveProjectId(proj.id)}
                      disabled={isSelected}
                      className={`text-xs font-medium transition-colors ${
                        isSelected
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {isSelected
                        ? t('dashboard.projectCards.activeProject')
                        : t('dashboard.projectCards.setActive')}
                    </button>
                    <button
                      type="button"
                      onClick={() => openProjectDetail(proj.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      {t('dashboard.projectCards.openDetails')}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
