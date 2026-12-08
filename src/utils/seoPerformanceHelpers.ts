import {
  CountryPerformance,
  DevicePerformance,
  PagePerformance,
  PerformancePoint,
  QueryPerformance,
} from '../types/seo';

export type DateRangePreset = '7d' | '28d' | '90d' | 'custom';
export type CompareMode = 'none' | 'previous' | 'custom';

export interface PeriodTotals {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface ComparisonDeltas {
  clicksPct: number;
  impressionsPct: number;
  ctrPct: number;
  positionPct: number;
  positionDiff: number;
}

export interface ChartComparisonPoint {
  idx: number;
  shortDate: string;
  fullDate: string;
  compareDate: string | null;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  compareClicks: number | null;
  compareImpressions: number | null;
  compareCtr: number | null;
  comparePosition: number | null;
}

export type InsightRuleId =
  | 'high_impressions_low_ctr'
  | 'declining_clicks'
  | 'striking_distance'
  | 'rising_impressions';

export interface SeoInsightMatch {
  id: string;
  label: string;
  targetType: 'query' | 'page';
  metricSummary: string;
  secondaryMetric: string;
}

export interface SeoInsightGroup {
  id: InsightRuleId;
  title: string;
  ruleSummary: string;
  recommendation: string;
  tone: 'amber' | 'red' | 'blue' | 'emerald';
  actionTab: 'queries' | 'pages';
  matches: SeoInsightMatch[];
}

export function resolveDateWindow(
  series: PerformancePoint[],
  preset: DateRangePreset,
  customStart: string,
  customEnd: string
): { points: PerformancePoint[]; startDate: string; endDate: string } {
  if (series.length === 0) {
    return { points: [], startDate: '', endDate: '' };
  }

  let points: PerformancePoint[];
  if (preset === '7d') {
    points = series.slice(-7);
  } else if (preset === '28d') {
    points = series.slice(-28);
  } else if (preset === '90d') {
    points = series.slice(-90);
  } else {
    if (customStart && customEnd && customStart <= customEnd) {
      const matched = series.filter((pt) => pt.date >= customStart && pt.date <= customEnd);
      points = matched.length > 0 ? matched : series.slice(-28);
    } else {
      points = series.slice(-28);
    }
  }

  return {
    points,
    startDate: points[0]?.date ?? '',
    endDate: points[points.length - 1]?.date ?? '',
  };
}

export function resolveCompareWindow(
  series: PerformancePoint[],
  currentPoints: PerformancePoint[],
  compareMode: CompareMode,
  compareStart: string,
  compareEnd: string
): { points: PerformancePoint[]; startDate: string; endDate: string } {
  if (compareMode === 'none' || series.length === 0 || currentPoints.length === 0) {
    return { points: [], startDate: '', endDate: '' };
  }

  if (compareMode === 'custom') {
    if (compareStart && compareEnd && compareStart <= compareEnd) {
      const matched = series.filter((pt) => pt.date >= compareStart && pt.date <= compareEnd);
      if (matched.length > 0) {
        return {
          points: matched,
          startDate: matched[0].date,
          endDate: matched[matched.length - 1].date,
        };
      }
    }
    return { points: [], startDate: '', endDate: '' };
  }

  // Previous period of equal length directly preceding currentPoints[0]
  const firstDate = currentPoints[0].date;
  const startIdx = series.findIndex((p) => p.date === firstDate);
  if (startIdx <= 0) {
    return { points: [], startDate: '', endDate: '' };
  }
  const prevEndIdx = startIdx;
  const prevStartIdx = Math.max(0, prevEndIdx - currentPoints.length);
  const points = series.slice(prevStartIdx, prevEndIdx);
  return {
    points,
    startDate: points[0]?.date ?? '',
    endDate: points[points.length - 1]?.date ?? '',
  };
}

export function getDeviceMultiplier(deviceFilter: string): number {
  if (deviceFilter === 'Desktop') return 0.62;
  if (deviceFilter === 'Mobile') return 0.34;
  if (deviceFilter === 'Tablet') return 0.04;
  return 1;
}

export function computePeriodTotals(
  points: PerformancePoint[],
  deviceFilter: string
): PeriodTotals {
  if (points.length === 0) {
    return { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  }
  const mult = getDeviceMultiplier(deviceFilter);
  const clicks = points.reduce((s, p) => s + Math.round(p.clicks * mult), 0);
  const impressions = points.reduce((s, p) => s + Math.round(p.impressions * mult), 0);
  const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
  const posOffset = deviceFilter === 'Mobile' ? 0.5 : deviceFilter === 'Tablet' ? 1.1 : 0;
  const position = Number(
    (points.reduce((s, p) => s + p.position + posOffset, 0) / points.length).toFixed(1)
  );
  return { clicks, impressions, ctr, position };
}

export function computeComparisonDeltas(
  current: PeriodTotals,
  baseline: PeriodTotals
): ComparisonDeltas {
  const pct = (curr: number, prev: number) => {
    if (prev <= 0) return 0;
    return Number((((curr - prev) / prev) * 100).toFixed(1));
  };
  const positionDiff = Number((current.position - baseline.position).toFixed(1));
  // For rank position, a lower numeric value (e.g. 6.2 vs 7.5) is an improvement (+%)
  const positionPct =
    baseline.position > 0
      ? Number((((baseline.position - current.position) / baseline.position) * 100).toFixed(1))
      : 0;

  return {
    clicksPct: pct(current.clicks, baseline.clicks),
    impressionsPct: pct(current.impressions, baseline.impressions),
    ctrPct: pct(current.ctr, baseline.ctr),
    positionPct,
    positionDiff,
  };
}

export function buildComparisonChartData(
  currentPoints: PerformancePoint[],
  comparePoints: PerformancePoint[],
  deviceFilter: string
): ChartComparisonPoint[] {
  const mult = getDeviceMultiplier(deviceFilter);
  const posOffset = deviceFilter === 'Mobile' ? 0.5 : deviceFilter === 'Tablet' ? 1.1 : 0;

  return currentPoints.map((pt, idx) => {
    const cmp = comparePoints[idx] ?? null;
    const clicks = Math.round(pt.clicks * mult);
    const impressions = Math.round(pt.impressions * mult);
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
    const position = Number((pt.position + posOffset).toFixed(1));

    const cmpClicks = cmp ? Math.round(cmp.clicks * mult) : null;
    const cmpImpressions = cmp ? Math.round(cmp.impressions * mult) : null;
    const cmpCtr =
      cmpClicks !== null && cmpImpressions !== null && cmpImpressions > 0
        ? Number(((cmpClicks / cmpImpressions) * 100).toFixed(2))
        : null;
    const cmpPosition = cmp ? Number((cmp.position + posOffset).toFixed(1)) : null;

    return {
      idx: idx + 1,
      shortDate: pt.date.slice(5),
      fullDate: pt.date,
      compareDate: cmp?.date ?? null,
      clicks,
      impressions,
      ctr,
      position,
      compareClicks: cmpClicks,
      compareImpressions: cmpImpressions,
      compareCtr: cmpCtr,
      comparePosition: cmpPosition,
    };
  });
}

export function buildDeviceBreakdown(
  currentPoints: PerformancePoint[],
  queries: QueryPerformance[]
): DevicePerformance[] {
  const totalClicks = currentPoints.reduce((s, p) => s + p.clicks, 0);
  const totalImpressions = currentPoints.reduce((s, p) => s + p.impressions, 0);
  const avgPos =
    currentPoints.length > 0
      ? currentPoints.reduce((s, p) => s + p.position, 0) / currentPoints.length
      : 8.5;

  const mobileQueryCount = queries.filter((q) => q.device === 'Mobile').length;
  const mobileHeavy = queries.length > 0 && mobileQueryCount / queries.length >= 0.45;

  const splits: Array<{
    device: DevicePerformance['device'];
    clickShare: number;
    impShare: number;
    posAdj: number;
  }> = mobileHeavy
    ? [
        { device: 'Mobile', clickShare: 0.56, impShare: 0.59, posAdj: -0.3 },
        { device: 'Desktop', clickShare: 0.39, impShare: 0.35, posAdj: 0.2 },
        { device: 'Tablet', clickShare: 0.05, impShare: 0.06, posAdj: 1.4 },
      ]
    : [
        { device: 'Desktop', clickShare: 0.62, impShare: 0.58, posAdj: -0.4 },
        { device: 'Mobile', clickShare: 0.34, impShare: 0.37, posAdj: 0.6 },
        { device: 'Tablet', clickShare: 0.04, impShare: 0.05, posAdj: 1.5 },
      ];

  return splits.map((s) => {
    const clicks = Math.round(totalClicks * s.clickShare);
    const impressions = Math.round(totalImpressions * s.impShare);
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
    const position = Number(Math.max(1.2, avgPos + s.posAdj).toFixed(1));
    return {
      device: s.device,
      clicks,
      impressions,
      ctr,
      position,
      sharePct: Number((s.clickShare * 100).toFixed(1)),
    };
  });
}

export function scaleQueriesForDays(
  queries: QueryPerformance[],
  dayCount: number
): QueryPerformance[] {
  const ratio = Math.max(0.2, dayCount / 28);
  return queries.map((q) => {
    const clicks = Math.max(1, Math.round(q.clicks * ratio));
    const impressions = Math.max(clicks, Math.round(q.impressions * ratio));
    return {
      ...q,
      clicks,
      impressions,
      ctr: Number(((clicks / impressions) * 100).toFixed(2)),
    };
  });
}

export function scalePagesForDays(
  pages: PagePerformance[],
  dayCount: number
): PagePerformance[] {
  const ratio = Math.max(0.2, dayCount / 28);
  return pages.map((p) => {
    const clicks = Math.max(1, Math.round(p.clicks * ratio));
    const impressions = Math.max(clicks, Math.round(p.impressions * ratio));
    return {
      ...p,
      clicks,
      impressions,
      ctr: Number(((clicks / impressions) * 100).toFixed(2)),
    };
  });
}

export function scaleCountriesForDays(
  countries: CountryPerformance[],
  dayCount: number
): CountryPerformance[] {
  const ratio = Math.max(0.2, dayCount / 28);
  return countries.map((c) => {
    const clicks = Math.max(1, Math.round(c.clicks * ratio));
    const impressions = Math.max(clicks, Math.round(c.impressions * ratio));
    return {
      ...c,
      clicks,
      impressions,
      ctr: Number(((clicks / impressions) * 100).toFixed(2)),
    };
  });
}

export function generateSeoInsights(
  queries: QueryPerformance[],
  pages: PagePerformance[],
  translate?: (key: string, params?: Record<string, string | number>) => string,
  formatNum?: (val: number) => string
): SeoInsightGroup[] {
  const tr =
    translate ??
    ((key: string, params?: Record<string, string | number>) => {
      const p = params ?? {};
      if (key === 'performance.insights.groups.high_impressions_low_ctr.metricSummary') {
        return `${p.impr}k impr · ${p.ctr}% CTR`;
      }
      if (key === 'performance.insights.posSummary') return `Pos ${p.pos}`;
      if (key === 'performance.insights.decliningDelta') return `${p.pct}% clicks`;
      if (key === 'performance.insights.clicksSummary') return `${p.clicks} clicks · Pos ${p.pos}`;
      if (key === 'performance.insights.imprSummary') return `${p.impr} impr · ${p.ctr}% CTR`;
      if (key === 'performance.insights.risingDelta') return `+${p.pct}% impr`;
      return key;
    });
  const fmt = formatNum ?? ((v: number) => v.toLocaleString());

  // Rule 1: High impressions (>= 15,000) but low CTR (< 4.0%)
  const highImpLowCtrQueries = queries
    .filter((q) => q.impressions >= 15000 && q.ctr < 4.0)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 3)
    .map<SeoInsightMatch>((q) => ({
      id: q.id,
      label: q.query,
      targetType: 'query',
      metricSummary: tr('performance.insights.groups.high_impressions_low_ctr.metricSummary', {
        impr: (q.impressions / 1000).toFixed(1),
        ctr: q.ctr.toFixed(2),
      }),
      secondaryMetric: tr('performance.insights.posSummary', { pos: q.position.toFixed(1) }),
    }));

  const highImpLowCtrPages = pages
    .filter((p) => p.impressions >= 20000 && p.ctr < 3.5)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 2)
    .map<SeoInsightMatch>((p) => ({
      id: p.id,
      label: p.url,
      targetType: 'page',
      metricSummary: tr('performance.insights.groups.high_impressions_low_ctr.metricSummary', {
        impr: (p.impressions / 1000).toFixed(1),
        ctr: p.ctr.toFixed(2),
      }),
      secondaryMetric: tr('performance.insights.posSummary', { pos: p.position.toFixed(1) }),
    }));

  // Rule 2: Pages with declining clicks (clicksChangePct < 0)
  const decliningPages = pages
    .filter((p) => p.clicksChangePct < 0)
    .sort((a, b) => a.clicksChangePct - b.clicksChangePct)
    .map<SeoInsightMatch>((p) => ({
      id: p.id,
      label: p.url,
      targetType: 'page',
      metricSummary: tr('performance.insights.decliningDelta', { pct: p.clicksChangePct }),
      secondaryMetric: tr('performance.insights.clicksSummary', {
        clicks: fmt(p.clicks),
        pos: p.position.toFixed(1),
      }),
    }));

  // Rule 3: Striking-distance queries ranking between positions 8 and 20
  const strikingQueries = queries
    .filter((q) => q.position >= 8 && q.position <= 20)
    .sort((a, b) => a.position - b.position)
    .map<SeoInsightMatch>((q) => ({
      id: q.id,
      label: q.query,
      targetType: 'query',
      metricSummary: tr('performance.insights.posSummary', { pos: q.position.toFixed(1) }),
      secondaryMetric: tr('performance.insights.imprSummary', {
        impr: fmt(q.impressions),
        ctr: q.ctr.toFixed(2),
      }),
    }));

  // Rule 4: Pages with increasing impressions (impressionsChangePct > 0)
  const risingImpPages = pages
    .filter((p) => p.impressionsChangePct > 0)
    .sort((a, b) => b.impressionsChangePct - a.impressionsChangePct)
    .slice(0, 4)
    .map<SeoInsightMatch>((p) => ({
      id: p.id,
      label: p.url,
      targetType: 'page',
      metricSummary: tr('performance.insights.risingDelta', { pct: p.impressionsChangePct }),
      secondaryMetric: tr('performance.insights.groups.high_impressions_low_ctr.metricSummary', {
        impr: (p.impressions / 1000).toFixed(1),
        ctr: p.ctr.toFixed(2),
      }),
    }));

  return [
    {
      id: 'high_impressions_low_ctr',
      title: translate
        ? tr('performance.insights.groups.high_impressions_low_ctr.title')
        : 'High Impressions, Low CTR',
      ruleSummary: translate
        ? tr('performance.insights.groups.high_impressions_low_ctr.ruleSummary')
        : 'Rule: impressions >= 15,000 and CTR < 4.0% (queries) or < 3.5% (pages)',
      recommendation: translate
        ? tr('performance.insights.groups.high_impressions_low_ctr.recommendation')
        : 'Test stronger title tag hooks, FAQ rich snippets, and sharper meta descriptions to capture existing SERP visibility.',
      tone: 'amber',
      actionTab: highImpLowCtrQueries.length >= highImpLowCtrPages.length ? 'queries' : 'pages',
      matches: [...highImpLowCtrQueries, ...highImpLowCtrPages].slice(0, 4),
    },
    {
      id: 'declining_clicks',
      title: translate
        ? tr('performance.insights.groups.declining_clicks.title')
        : 'Pages with Declining Clicks',
      ruleSummary: translate
        ? tr('performance.insights.groups.declining_clicks.ruleSummary')
        : 'Rule: landing pages with negative period-over-period click delta (< 0%)',
      recommendation: translate
        ? tr('performance.insights.groups.declining_clicks.recommendation')
        : 'Inspect SERP competitors, refresh outdated sections, and check internal linking for potential click erosion.',
      tone: 'red',
      actionTab: 'pages',
      matches: decliningPages,
    },
    {
      id: 'striking_distance',
      title: translate
        ? tr('performance.insights.groups.striking_distance.title')
        : 'Queries Ranking Positions 8–20',
      ruleSummary: translate
        ? tr('performance.insights.groups.striking_distance.ruleSummary')
        : 'Rule: average position between 8.0 and 20.0 (striking distance)',
      recommendation: translate
        ? tr('performance.insights.groups.striking_distance.recommendation')
        : 'Add internal links from high-authority hubs and expand semantic subtopics to push these terms onto page one.',
      tone: 'blue',
      actionTab: 'queries',
      matches: strikingQueries,
    },
    {
      id: 'rising_impressions',
      title: translate
        ? tr('performance.insights.groups.rising_impressions.title')
        : 'Pages with Increasing Impressions',
      ruleSummary: translate
        ? tr('performance.insights.groups.rising_impressions.ruleSummary')
        : 'Rule: landing pages with positive impression growth (> 0%)',
      recommendation: translate
        ? tr('performance.insights.groups.rising_impressions.recommendation')
        : 'Monitor emerging keyword breadth on these URLs and reinforce conversion CTAs as visibility expands.',
      tone: 'emerald',
      actionTab: 'pages',
      matches: risingImpPages,
    },
  ];
}
