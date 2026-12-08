import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Download,
  Globe,
  Info,
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import {
  CountryPerformance,
  DevicePerformance,
  PagePerformance,
  QueryPerformance,
} from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { NoProjectEmptyState } from '../components/ui/StateViews';
import { PerformanceChartsGrid } from '../components/performance/PerformanceChartsGrid';
import { SeoInsightsPanel } from '../components/performance/SeoInsightsPanel';
import {
  buildComparisonChartData,
  buildDeviceBreakdown,
  CompareMode,
  computeComparisonDeltas,
  computePeriodTotals,
  DateRangePreset,
  generateSeoInsights,
  resolveCompareWindow,
  resolveDateWindow,
  scaleCountriesForDays,
  scalePagesForDays,
  scaleQueriesForDays,
} from '../utils/seoPerformanceHelpers';

type PerfTab = 'queries' | 'pages' | 'countries' | 'devices';

function formatDeltaBadge(pct: number): string {
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

export const SeoPerformancePage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projectPerformance,
    projectQueryPerformance,
    projectPagePerformance,
    projectCountryPerformance,
    settings,
    showToast,
  } = useWorkspace();
  const { t, tCountry, formatNumber } = useI18n();

  const minDate = projectPerformance[0]?.date ?? '2026-06-11';
  const maxDate = projectPerformance[projectPerformance.length - 1]?.date ?? '2026-12-07';

  const [preset, setPreset] = useState<DateRangePreset>('28d');
  const [customStart, setCustomStart] = useState<string>('2026-11-10');
  const [customEnd, setCustomEnd] = useState<string>(maxDate);

  const [compareMode, setCompareMode] = useState<CompareMode>('previous');
  const [compareStart, setCompareStart] = useState<string>('2026-10-13');
  const [compareEnd, setCompareEnd] = useState<string>('2026-11-09');

  const [deviceFilter, setDeviceFilter] = useState<string>('All');
  const [tab, setTab] = useState<PerfTab>('queries');
  const [tableDefaultSearch, setTableDefaultSearch] = useState<string>('');
  const [tableMountKey, setTableMountKey] = useState<number>(0);

  const tablesSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTableDefaultSearch('');
    setTableMountKey((k) => k + 1);
  }, [activeProject.id]);

  const customRangeInvalid = preset === 'custom' && customStart > customEnd;
  const compareCustomInvalid = compareMode === 'custom' && compareStart > compareEnd;

  const currentWindow = useMemo(
    () => resolveDateWindow(projectPerformance, preset, customStart, customEnd),
    [projectPerformance, preset, customStart, customEnd]
  );

  const compareWindow = useMemo(
    () =>
      resolveCompareWindow(
        projectPerformance,
        currentWindow.points,
        compareMode,
        compareStart,
        compareEnd
      ),
    [projectPerformance, currentWindow.points, compareMode, compareStart, compareEnd]
  );

  const compareActive = compareMode !== 'none' && compareWindow.points.length > 0;

  const totals = useMemo(
    () => computePeriodTotals(currentWindow.points, deviceFilter),
    [currentWindow.points, deviceFilter]
  );

  const compareTotals = useMemo(
    () => (compareActive ? computePeriodTotals(compareWindow.points, deviceFilter) : null),
    [compareActive, compareWindow.points, deviceFilter]
  );

  const deltas = useMemo(
    () => (compareTotals ? computeComparisonDeltas(totals, compareTotals) : null),
    [totals, compareTotals]
  );

  const chartData = useMemo(
    () =>
      buildComparisonChartData(
        currentWindow.points,
        compareActive ? compareWindow.points : [],
        deviceFilter
      ),
    [currentWindow.points, compareActive, compareWindow.points, deviceFilter]
  );

  const dayCount = Math.max(1, currentWindow.points.length);

  const scaledQueries = useMemo(() => {
    const base =
      deviceFilter === 'All'
        ? projectQueryPerformance
        : projectQueryPerformance.filter((q) => q.device === deviceFilter);
    return scaleQueriesForDays(base, dayCount);
  }, [projectQueryPerformance, deviceFilter, dayCount]);

  const scaledPages = useMemo(
    () => scalePagesForDays(projectPagePerformance, dayCount),
    [projectPagePerformance, dayCount]
  );

  const scaledCountries = useMemo(
    () => scaleCountriesForDays(projectCountryPerformance, dayCount),
    [projectCountryPerformance, dayCount]
  );

  const deviceRows = useMemo(
    () => buildDeviceBreakdown(currentWindow.points, projectQueryPerformance),
    [currentWindow.points, projectQueryPerformance]
  );

  const insights = useMemo(
    () => generateSeoInsights(projectQueryPerformance, projectPagePerformance, t, formatNumber),
    [projectQueryPerformance, projectPagePerformance, t, formatNumber]
  );

  const handleInspectFromInsight = (targetTab: 'queries' | 'pages', searchQuery?: string) => {
    setTab(targetTab);
    setTableDefaultSearch(searchQuery ?? '');
    setTableMountKey((k) => k + 1);
    tablesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleExport = () => {
    let headers: string[] = [];
    let body: Array<Array<string | number>> = [];

    if (tab === 'queries') {
      headers = ['Query', 'Device', 'Clicks', 'Impressions', 'CTR %', 'Average Position'];
      body = scaledQueries.map((q) => [
        `"${q.query.replace(/"/g, '""')}"`,
        q.device,
        q.clicks,
        q.impressions,
        q.ctr,
        q.position,
      ]);
    } else if (tab === 'pages') {
      headers = [
        'Page URL',
        'Clicks',
        'Impressions',
        'CTR %',
        'Average Position',
        'Clicks Delta %',
        'Impressions Delta %',
      ];
      body = scaledPages.map((p) => [
        p.url,
        p.clicks,
        p.impressions,
        p.ctr,
        p.position,
        p.clicksChangePct,
        p.impressionsChangePct,
      ]);
    } else if (tab === 'countries') {
      headers = ['Country', 'Code', 'Clicks', 'Impressions', 'CTR %', 'Average Position', 'Click Share %'];
      body = scaledCountries.map((c) => [
        c.country,
        c.countryCode,
        c.clicks,
        c.impressions,
        c.ctr,
        c.position,
        c.sharePct,
      ]);
    } else {
      headers = ['Device', 'Clicks', 'Impressions', 'CTR %', 'Average Position', 'Traffic Share %'];
      body = deviceRows.map((d) => [
        d.device,
        d.clicks,
        d.impressions,
        d.ctr,
        d.position,
        d.sharePct,
      ]);
    }

    const csv = [headers.join(','), ...body.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.domain}-gsc-${tab}-${currentWindow.startDate}-to-${currentWindow.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      t('performance.exportToast', {
        tab: t(`performance.exportTabNames.${tab}`),
        start: currentWindow.startDate,
        end: currentWindow.endDate,
      })
    );
  };

  const queryColumns: ColumnDef<QueryPerformance>[] = [
    {
      key: 'query',
      header: t('performance.columns.query'),
      sortable: true,
      sortValue: (q) => q.query,
      render: (q) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100">{q.query}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t(`common.devices.${q.device}`)}
          </div>
        </div>
      ),
    },
    {
      key: 'clicks',
      header: t('performance.columns.clicks'),
      align: 'right',
      sortable: true,
      sortValue: (q) => q.clicks,
      render: (q) => <span className="font-medium tabular-nums">{formatNumber(q.clicks)}</span>,
    },
    {
      key: 'impressions',
      header: t('performance.columns.impressions'),
      align: 'right',
      sortable: true,
      sortValue: (q) => q.impressions,
      render: (q) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatNumber(q.impressions)}
        </span>
      ),
    },
    {
      key: 'ctr',
      header: t('performance.columns.ctr'),
      align: 'right',
      sortable: true,
      sortValue: (q) => q.ctr,
      render: (q) => <span className="tabular-nums">{q.ctr.toFixed(2)}%</span>,
    },
    {
      key: 'position',
      header: t('performance.columns.avgPosition'),
      align: 'right',
      sortable: true,
      sortValue: (q) => q.position,
      render: (q) => (
        <div className="inline-flex items-center gap-1.5 tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {q.position.toFixed(1)}
          </span>
          <span
            className={`text-xs ${
              q.positionChange > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : q.positionChange < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-400'
            }`}
          >
            {q.positionChange > 0 ? `+${q.positionChange}` : q.positionChange}
          </span>
        </div>
      ),
    },
  ];

  const pageColumns: ColumnDef<PagePerformance>[] = [
    {
      key: 'url',
      header: t('performance.columns.pageUrl'),
      sortable: true,
      sortValue: (p) => p.url,
      render: (p) => (
        <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
          {p.url}
        </span>
      ),
    },
    {
      key: 'clicks',
      header: t('performance.columns.clicks'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.clicks,
      render: (p) => <span className="font-medium tabular-nums">{formatNumber(p.clicks)}</span>,
    },
    {
      key: 'impressions',
      header: t('performance.columns.impressions'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.impressions,
      render: (p) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatNumber(p.impressions)}
        </span>
      ),
    },
    {
      key: 'ctr',
      header: t('performance.columns.ctr'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.ctr,
      render: (p) => <span className="tabular-nums">{p.ctr.toFixed(2)}%</span>,
    },
    {
      key: 'position',
      header: t('performance.columns.avgPosition'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.position,
      render: (p) => <span className="font-semibold tabular-nums">{p.position.toFixed(1)}</span>,
    },
    {
      key: 'delta',
      header: t('performance.columns.trend'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.clicksChangePct,
      render: (p) => (
        <div className="inline-flex items-center gap-2 text-xs tabular-nums">
          <span
            className={`font-medium ${
              p.clicksChangePct >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {p.clicksChangePct >= 0 ? '+' : ''}
            {p.clicksChangePct}
            {t('performance.columns.clicksDeltaSuffix')}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span
            className={`${
              p.impressionsChangePct >= 0
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {p.impressionsChangePct >= 0 ? '+' : ''}
            {p.impressionsChangePct}
            {t('performance.columns.imprDeltaSuffix')}
          </span>
        </div>
      ),
    },
  ];

  const countryColumns: ColumnDef<CountryPerformance>[] = [
    {
      key: 'country',
      header: t('performance.columns.country'),
      sortable: true,
      sortValue: (c) => tCountry(c.country),
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 w-8 items-center justify-center rounded border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {c.countryCode}
          </span>
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {tCountry(c.country)}
          </span>
        </div>
      ),
    },
    {
      key: 'clicks',
      header: t('performance.columns.clicks'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.clicks,
      render: (c) => <span className="font-medium tabular-nums">{formatNumber(c.clicks)}</span>,
    },
    {
      key: 'impressions',
      header: t('performance.columns.impressions'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.impressions,
      render: (c) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatNumber(c.impressions)}
        </span>
      ),
    },
    {
      key: 'ctr',
      header: t('performance.columns.ctr'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.ctr,
      render: (c) => <span className="tabular-nums">{c.ctr.toFixed(2)}%</span>,
    },
    {
      key: 'position',
      header: t('performance.columns.avgPosition'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.position,
      render: (c) => <span className="font-semibold tabular-nums">{c.position.toFixed(1)}</span>,
    },
    {
      key: 'sharePct',
      header: t('performance.columns.clickShare'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.sharePct,
      render: (c) => (
        <div className="inline-flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
              style={{ width: `${Math.min(100, c.sharePct)}%` }}
            />
          </div>
          <span className="w-11 text-right text-xs tabular-nums text-slate-600 dark:text-slate-300">
            {c.sharePct.toFixed(1)}%
          </span>
        </div>
      ),
    },
  ];

  const deviceColumns: ColumnDef<DevicePerformance>[] = [
    {
      key: 'device',
      header: t('performance.columns.device'),
      sortable: true,
      sortValue: (d) => d.device,
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {d.device === 'Desktop' ? (
              <Monitor className="h-3.5 w-3.5" />
            ) : d.device === 'Mobile' ? (
              <Smartphone className="h-3.5 w-3.5" />
            ) : (
              <Tablet className="h-3.5 w-3.5" />
            )}
          </span>
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {t(`common.devices.${d.device}`)}
          </span>
        </div>
      ),
    },
    {
      key: 'clicks',
      header: t('performance.columns.clicks'),
      align: 'right',
      sortable: true,
      sortValue: (d) => d.clicks,
      render: (d) => <span className="font-medium tabular-nums">{formatNumber(d.clicks)}</span>,
    },
    {
      key: 'impressions',
      header: t('performance.columns.impressions'),
      align: 'right',
      sortable: true,
      sortValue: (d) => d.impressions,
      render: (d) => (
        <span className="tabular-nums text-slate-600 dark:text-slate-300">
          {formatNumber(d.impressions)}
        </span>
      ),
    },
    {
      key: 'ctr',
      header: t('performance.columns.ctr'),
      align: 'right',
      sortable: true,
      sortValue: (d) => d.ctr,
      render: (d) => <span className="tabular-nums">{d.ctr.toFixed(2)}%</span>,
    },
    {
      key: 'position',
      header: t('performance.columns.avgPosition'),
      align: 'right',
      sortable: true,
      sortValue: (d) => d.position,
      render: (d) => <span className="font-semibold tabular-nums">{d.position.toFixed(1)}</span>,
    },
    {
      key: 'sharePct',
      header: t('performance.columns.trafficShare'),
      align: 'right',
      sortable: true,
      sortValue: (d) => d.sharePct,
      render: (d) => (
        <div className="inline-flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
              style={{ width: `${Math.min(100, d.sharePct)}%` }}
            />
          </div>
          <span className="w-11 text-right text-xs tabular-nums text-slate-600 dark:text-slate-300">
            {d.sharePct.toFixed(1)}%
          </span>
        </div>
      ),
    },
  ];

  const kpiCards = [
    {
      label: t('performance.kpis.totalClicks'),
      value: formatNumber(totals.clicks),
      deltaText: deltas ? formatDeltaBadge(deltas.clicksPct) : null,
      positive: deltas ? deltas.clicksPct >= 0 : true,
      baseline: compareTotals
        ? t('performance.kpis.vsPrev', { val: formatNumber(compareTotals.clicks) })
        : t('performance.kpis.selectedWindow'),
    },
    {
      label: t('performance.kpis.totalImpressions'),
      value:
        totals.impressions >= 1000000
          ? `${(totals.impressions / 1000000).toFixed(2)}M`
          : `${(totals.impressions / 1000).toFixed(1)}k`,
      deltaText: deltas ? formatDeltaBadge(deltas.impressionsPct) : null,
      positive: deltas ? deltas.impressionsPct >= 0 : true,
      baseline: compareTotals
        ? t('performance.kpis.vsPrev', { val: `${(compareTotals.impressions / 1000).toFixed(1)}k` })
        : t('performance.kpis.totalCount', { count: formatNumber(totals.impressions) }),
    },
    {
      label: t('performance.kpis.avgCtr'),
      value: `${totals.ctr.toFixed(2)}%`,
      deltaText: deltas ? formatDeltaBadge(deltas.ctrPct) : null,
      positive: deltas ? deltas.ctrPct >= 0 : true,
      baseline: compareTotals
        ? t('performance.kpis.vsPrev', { val: `${compareTotals.ctr.toFixed(2)}%` })
        : t('performance.kpis.clicksImpressions'),
    },
    {
      label: t('performance.kpis.avgPosition'),
      value: `#${totals.position.toFixed(1)}`,
      deltaText: deltas
        ? `${deltas.positionPct >= 0 ? '+' : ''}${deltas.positionPct}%`
        : null,
      positive: deltas ? deltas.positionPct >= 0 : true,
      baseline: compareTotals
        ? `${t('performance.kpis.vsPrev', { val: `#${compareTotals.position.toFixed(1)}` })} (${
            deltas && deltas.positionDiff <= 0 ? '' : '+'
          }${deltas?.positionDiff ?? 0})`
        : t('performance.kpis.lowerIsHigherRank'),
    },
  ];

  if (!hasProjects) {
    return (
      <NoProjectEmptyState
        moduleName={t('performance.heading')}
        onGoToProjects={() => setActivePage('projects')}
        onRestoreDemo={resetDemoData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t('performance.heading')}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              <Info className="h-3 w-3" />
              {t('performance.demoBadge')}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('performance.subtitlePrefix')}{' '}
            <span className="font-medium text-slate-700 dark:text-slate-200">{activeProject.domain}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            aria-label={t('performance.filterDeviceAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">{t('common.devices.all')}</option>
            <option value="Desktop">{t('common.devices.Desktop')}</option>
            <option value="Mobile">{t('common.devices.Mobile')}</option>
            <option value="Tablet">{t('common.devices.Tablet')}</option>
          </select>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {t('common.actions.exportCsv')}
          </button>
        </div>
      </div>

      {/* Date Range & Comparison Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Primary Period */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {t('performance.toolbar.dateRange')}
            </span>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
              {(
                [
                  { id: '7d', label: t('common.dates.last7dShort') },
                  { id: '28d', label: t('common.dates.last28dShort') },
                  { id: '90d', label: t('common.dates.last90dShort') },
                  { id: 'custom', label: t('common.dates.custom') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreset(opt.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium tabular-nums transition-colors ${
                    preset === opt.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {preset === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  value={customStart}
                  min={minDate}
                  max={maxDate}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label={t('common.dates.customStartDate')}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                <span className="text-xs text-slate-400">{t('common.dates.to')}</span>
                <input
                  type="date"
                  value={customEnd}
                  min={minDate}
                  max={maxDate}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label={t('common.dates.customEndDate')}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              </div>
            )}

            <span className="text-xs tabular-nums text-slate-400">
              {currentWindow.startDate} – {currentWindow.endDate} (
              {t('common.dates.daysCount', { count: currentWindow.points.length })})
            </span>
          </div>

          {/* Comparison Period Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
              {t('performance.toolbar.compare')}
            </span>
            <select
              value={compareMode}
              onChange={(e) => setCompareMode(e.target.value as CompareMode)}
              aria-label={t('performance.toolbar.compareModeAria')}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="none">{t('performance.toolbar.compareNone')}</option>
              <option value="previous">{t('performance.toolbar.comparePrevious')}</option>
              <option value="custom">{t('performance.toolbar.compareCustom')}</option>
            </select>

            {compareMode === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  value={compareStart}
                  min={minDate}
                  max={maxDate}
                  onChange={(e) => setCompareStart(e.target.value)}
                  aria-label={t('performance.toolbar.compareStartAria')}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                <span className="text-xs text-slate-400">{t('common.dates.to')}</span>
                <input
                  type="date"
                  value={compareEnd}
                  min={minDate}
                  max={maxDate}
                  onChange={(e) => setCompareEnd(e.target.value)}
                  aria-label={t('performance.toolbar.compareEndAria')}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              </div>
            )}

            {compareActive && (
              <span className="text-xs tabular-nums text-slate-400">
                {t('performance.toolbar.vsRange', {
                  start: compareWindow.startDate,
                  end: compareWindow.endDate,
                })}
              </span>
            )}
          </div>
        </div>

        {(customRangeInvalid || compareCustomInvalid) && (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            {t('common.dates.rangeInvalid')}
          </p>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
              {card.deltaText && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                    card.positive
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                  }`}
                >
                  {card.deltaText}
                </span>
              )}
            </div>
            <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {card.value}
            </div>
            <div className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {card.baseline}
            </div>
          </div>
        ))}
      </div>

      {/* 4 Performance Charts: Clicks, Impressions, CTR, Average Position */}
      <PerformanceChartsGrid
        data={chartData}
        compareActive={compareActive}
        totals={totals}
        compareTotals={compareTotals}
        deltas={deltas}
        currentLabel={`${currentWindow.startDate}–${currentWindow.endDate}`}
        compareLabel={
          compareActive
            ? `${compareWindow.startDate}–${compareWindow.endDate}`
            : t('performance.charts.comparisonLabel')
        }
      />

      {/* Rule-Based SEO Insights Panel */}
      <SeoInsightsPanel insights={insights} onInspectTab={handleInspectFromInsight} />

      {/* 4 Data Tables: Queries, Pages, Countries, Devices */}
      <div ref={tablesSectionRef} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'queries', label: t('performance.tabs.queries', { count: scaledQueries.length }) },
                { id: 'pages', label: t('performance.tabs.pages', { count: scaledPages.length }) },
                {
                  id: 'countries',
                  label: t('performance.tabs.countries', { count: scaledCountries.length }),
                  icon: Globe,
                },
                {
                  id: 'devices',
                  label: t('performance.tabs.devices', { count: deviceRows.length }),
                  icon: Laptop,
                },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setTableDefaultSearch('');
                  }}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                      : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="pb-1 text-xs text-slate-400">
            {t('performance.tabs.scaledWindowNote', { days: dayCount })}
          </span>
        </div>

        {tab === 'queries' && (
          <DataTable
            key={`queries-${activeProject.id}-${tableMountKey}`}
            data={scaledQueries}
            columns={queryColumns}
            rowKey={(q) => q.id}
            defaultSearch={tableDefaultSearch}
            compact={settings.tableDensity === 'compact'}
            searchPlaceholder={t('performance.searchPlaceholders.queries')}
            searchFilter={(q, text) => q.query.toLowerCase().includes(text)}
            emptyTitle={t('performance.empty.queriesTitle')}
            emptyDescription={t('performance.empty.queriesDesc')}
          />
        )}

        {tab === 'pages' && (
          <DataTable
            key={`pages-${activeProject.id}-${tableMountKey}`}
            data={scaledPages}
            columns={pageColumns}
            rowKey={(p) => p.id}
            defaultSearch={tableDefaultSearch}
            compact={settings.tableDensity === 'compact'}
            searchPlaceholder={t('performance.searchPlaceholders.pages')}
            searchFilter={(p, text) => p.url.toLowerCase().includes(text)}
            emptyTitle={t('performance.empty.pagesTitle')}
            emptyDescription={t('performance.empty.pagesDesc')}
          />
        )}

        {tab === 'countries' && (
          <DataTable
            key={`countries-${activeProject.id}-${tableMountKey}`}
            data={scaledCountries}
            columns={countryColumns}
            rowKey={(c) => c.id}
            compact={settings.tableDensity === 'compact'}
            searchPlaceholder={t('performance.searchPlaceholders.countries')}
            searchFilter={(c, text) =>
              c.country.toLowerCase().includes(text) ||
              tCountry(c.country).toLowerCase().includes(text) ||
              c.countryCode.toLowerCase().includes(text)
            }
            emptyTitle={t('performance.empty.countriesTitle')}
            emptyDescription={t('performance.empty.countriesDesc')}
          />
        )}

        {tab === 'devices' && (
          <DataTable
            key={`devices-${activeProject.id}-${tableMountKey}`}
            data={deviceRows}
            columns={deviceColumns}
            rowKey={(d) => d.device}
            compact={settings.tableDensity === 'compact'}
            emptyTitle={t('performance.empty.devicesTitle')}
            emptyDescription={t('performance.empty.devicesDesc')}
          />
        )}
      </div>
    </div>
  );
};

