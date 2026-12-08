import {
  AuditRun,
  AuditRunIssueSnapshot,
  AuditRunStatus,
  IssueCategory,
  IssueSeverity,
  IssueStatus,
  TechnicalIssue,
} from '../../types/seo';

export const ISSUE_SEVERITIES: IssueSeverity[] = [
  'Critical',
  'High',
  'Medium',
  'Low',
  'Notice',
];

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Indexability',
  'Metadata',
  'Content',
  'Internal Linking',
  'HTTP Status',
  'Canonical',
  'Images',
  'Structured Data',
];

export const ISSUE_STATUSES: IssueStatus[] = ['Open', 'In Progress', 'Fixed'];

export const SEVERITY_RANK: Record<IssueSeverity, number> = {
  Critical: 5,
  High: 4,
  Medium: 3,
  Low: 2,
  Notice: 1,
};

export const SEVERITY_WEIGHTS: Record<IssueSeverity, number> = {
  Critical: 9,
  High: 5,
  Medium: 3,
  Low: 1,
  Notice: 0,
};

export function computeHealthScore(issues: TechnicalIssue[]): number {
  const penalty = issues
    .filter((i) => i.status !== 'Fixed')
    .reduce((sum, i) => sum + SEVERITY_WEIGHTS[i.severity], 0);
  return Math.max(25, Math.min(100, 100 - penalty));
}

export function healthScoreLabel(score: number): {
  key: 'healthy' | 'needsAttention' | 'atRisk';
  label: string;
  textClass: string;
  barClass: string;
} {
  if (score >= 85) {
    return {
      key: 'healthy',
      label: 'Healthy',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      barClass: 'bg-emerald-500',
    };
  }
  if (score >= 70) {
    return {
      key: 'needsAttention',
      label: 'Needs Attention',
      textClass: 'text-amber-600 dark:text-amber-400',
      barClass: 'bg-amber-500',
    };
  }
  return {
    key: 'atRisk',
    label: 'At Risk',
    textClass: 'text-red-600 dark:text-red-400',
    barClass: 'bg-red-500',
  };
}

export function severityTone(
  severity: IssueSeverity
): 'danger' | 'warning' | 'info' | 'neutral' {
  if (severity === 'Critical') return 'danger';
  if (severity === 'High' || severity === 'Medium') return 'warning';
  if (severity === 'Notice') return 'info';
  return 'neutral';
}

export function severityBadgeClass(severity: IssueSeverity): string {
  switch (severity) {
    case 'Critical':
      return 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300';
    case 'High':
      return 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300';
    case 'Medium':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300';
    case 'Low':
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    case 'Notice':
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300';
  }
}

export function issueStatusTone(status: IssueStatus): 'success' | 'info' | 'warning' {
  if (status === 'Fixed') return 'success';
  if (status === 'In Progress') return 'info';
  return 'warning';
}

export function auditStatusTone(status: AuditRunStatus): 'success' | 'warning' | 'neutral' {
  if (status === 'Completed') return 'success';
  if (status === 'Completed with Warnings') return 'warning';
  return 'neutral';
}

export function formatDuration(
  seconds: number,
  t?: (key: string, params?: Record<string, string | number>) => string
): string {
  if (seconds < 60) {
    return t ? t('audit.duration.seconds', { s: seconds }) : `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (rem > 0) {
    return t
      ? t('audit.duration.minutesSeconds', { m: mins, s: rem })
      : `${mins}m ${rem}s`;
  }
  return t ? t('audit.duration.minutes', { m: mins }) : `${mins}m`;
}

export interface RemainingIssueComparison {
  issueId: string;
  title: string;
  severity: IssueSeverity;
  category: IssueCategory;
  baselineUrls: number;
  targetUrls: number;
  urlDelta: number;
}

export interface AuditRunComparison {
  newIssues: AuditRunIssueSnapshot[];
  resolvedIssues: AuditRunIssueSnapshot[];
  remainingIssues: RemainingIssueComparison[];
  changedUrlIssues: RemainingIssueComparison[];
  netAffectedUrlsDelta: number;
  healthScoreDelta: number;
  crawledUrlsDelta: number;
}

export function compareAuditRuns(baseline: AuditRun, target: AuditRun): AuditRunComparison {
  const baselineByKey = new Map<string, AuditRunIssueSnapshot>();
  baseline.issuesSnapshot.forEach((s) => baselineByKey.set(s.issueId || s.title, s));

  const targetByKey = new Map<string, AuditRunIssueSnapshot>();
  target.issuesSnapshot.forEach((s) => targetByKey.set(s.issueId || s.title, s));

  const newIssues: AuditRunIssueSnapshot[] = [];
  const resolvedIssues: AuditRunIssueSnapshot[] = [];
  const remainingIssues: RemainingIssueComparison[] = [];

  target.issuesSnapshot.forEach((item) => {
    const key = item.issueId || item.title;
    const prev = baselineByKey.get(key);
    if (!prev) {
      newIssues.push(item);
    } else {
      remainingIssues.push({
        issueId: item.issueId,
        title: item.title,
        severity: item.severity,
        category: item.category,
        baselineUrls: prev.affectedUrlsCount,
        targetUrls: item.affectedUrlsCount,
        urlDelta: item.affectedUrlsCount - prev.affectedUrlsCount,
      });
    }
  });

  baseline.issuesSnapshot.forEach((item) => {
    const key = item.issueId || item.title;
    if (!targetByKey.has(key)) {
      resolvedIssues.push(item);
    }
  });

  const changedUrlIssues = remainingIssues.filter((r) => r.urlDelta !== 0);

  const baselineTotalUrls = baseline.issuesSnapshot.reduce(
    (sum, i) => sum + i.affectedUrlsCount,
    0
  );
  const targetTotalUrls = target.issuesSnapshot.reduce(
    (sum, i) => sum + i.affectedUrlsCount,
    0
  );

  return {
    newIssues,
    resolvedIssues,
    remainingIssues,
    changedUrlIssues,
    netAffectedUrlsDelta: targetTotalUrls - baselineTotalUrls,
    healthScoreDelta: target.healthScore - baseline.healthScore,
    crawledUrlsDelta: target.crawledUrlsCount - baseline.crawledUrlsCount,
  };
}
