import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  GitCompare,
  Minus,
} from 'lucide-react';
import { AuditRun } from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';
import { ColumnDef, DataTable } from '../ui/DataTable';
import { StatusLabel } from '../ui/StateViews';
import {
  auditStatusTone,
  compareAuditRuns,
  formatDuration,
  healthScoreLabel,
  severityBadgeClass,
} from './auditConstants';

interface AuditHistoryPanelProps {
  auditRuns: AuditRun[];
  projectDomain: string;
}

export const AuditHistoryPanel: React.FC<AuditHistoryPanelProps> = ({
  auditRuns,
  projectDomain,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const sortedRuns = useMemo(
    () => [...auditRuns].sort((a, b) => b.crawlDate.localeCompare(a.crawlDate)),
    [auditRuns]
  );

  // Default: compare latest run (target) against previous run (baseline)
  const [baselineId, setBaselineId] = useState<string>(sortedRuns[1]?.id ?? sortedRuns[0]?.id ?? '');
  const [targetId, setTargetId] = useState<string>(sortedRuns[0]?.id ?? '');
  const [diffTab, setDiffTab] = useState<'new' | 'resolved' | 'remaining' | 'urls'>('new');

  useEffect(() => {
    if (sortedRuns.length === 0) return;
    if (!sortedRuns.some((r) => r.id === targetId)) {
      setTargetId(sortedRuns[0].id);
    }
    if (!sortedRuns.some((r) => r.id === baselineId)) {
      setBaselineId(sortedRuns[1]?.id ?? sortedRuns[0].id);
    }
  }, [sortedRuns, targetId, baselineId]);

  const baselineRun = sortedRuns.find((r) => r.id === baselineId) ?? sortedRuns[1] ?? sortedRuns[0];
  const targetRun = sortedRuns.find((r) => r.id === targetId) ?? sortedRuns[0];

  const comparison = useMemo(() => {
    if (!baselineRun || !targetRun) return null;
    return compareAuditRuns(baselineRun, targetRun);
  }, [baselineRun, targetRun]);

  const historyColumns: ColumnDef<AuditRun>[] = [
    {
      key: 'crawlDate',
      header: t('audit.history.columns.crawlDate'),
      sortable: true,
      sortValue: (r) => r.crawlDate,
      render: (r) => (
        <div>
          <div className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
            {r.crawlDate}
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            {t('audit.history.columns.depthMaxMeta', {
              depth: r.config.crawlDepth,
              maxUrls: formatNumber(r.config.maxUrls),
            })}
          </div>
        </div>
      ),
    },
    {
      key: 'crawledUrls',
      header: t('audit.history.columns.crawledUrls'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.crawledUrlsCount,
      render: (r) => (
        <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
          {formatNumber(r.crawledUrlsCount)}
        </span>
      ),
    },
    {
      key: 'issuesCount',
      header: t('audit.history.columns.issues'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalIssuesCount,
      render: (r) => (
        <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
          {formatNumber(r.totalIssuesCount)}
        </span>
      ),
    },
    {
      key: 'healthScore',
      header: t('audit.history.columns.healthScore'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.healthScore,
      render: (r) => {
        const meta = healthScoreLabel(r.healthScore);
        return (
          <div className="inline-flex items-center justify-end gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${meta.barClass}`}
                style={{ width: `${r.healthScore}%` }}
              />
            </div>
            <span className={`font-semibold tabular-nums ${meta.textClass}`}>
              {r.healthScore}/100
            </span>
          </div>
        );
      },
    },
    {
      key: 'duration',
      header: t('audit.history.columns.duration'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.durationSec,
      render: (r) => (
        <span className="tabular-nums text-xs text-slate-600 dark:text-slate-300">
          {formatDuration(r.durationSec, t)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('audit.history.columns.status'),
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => (
        <StatusLabel
          tone={auditStatusTone(r.status)}
          label={tEnum('auditRunStatus', r.status)}
        />
      ),
    },
    {
      key: 'compare',
      header: t('audit.history.columns.compare'),
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setBaselineId(r.id)}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              baselineRun?.id === r.id
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t('audit.history.setBaseline')}
          </button>
          <button
            type="button"
            onClick={() => setTargetId(r.id)}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              targetRun?.id === r.id
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t('audit.history.setTarget')}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Audit Runs Table */}
      <DataTable
        data={sortedRuns}
        columns={historyColumns}
        rowKey={(r) => r.id}
        pageSize={6}
        emptyTitle={t('audit.history.emptyTitle')}
        emptyDescription={t('audit.history.emptyDesc', { domain: projectDomain })}
      />

      {/* Compare Two Audit Runs */}
      {sortedRuns.length >= 2 && baselineRun && targetRun && comparison ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                <GitCompare className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('audit.history.compareTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('audit.history.compareSubtitle')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={baselineRun.id}
                onChange={(e) => setBaselineId(e.target.value)}
                aria-label={t('audit.history.baselineAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {sortedRuns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t('audit.history.baselineOption', {
                      date: r.crawlDate,
                      score: r.healthScore,
                    })}
                  </option>
                ))}
              </select>
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <select
                value={targetRun.id}
                onChange={(e) => setTargetId(e.target.value)}
                aria-label={t('audit.history.targetAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {sortedRuns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t('audit.history.targetOption', {
                      date: r.crawlDate,
                      score: r.healthScore,
                    })}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparison KPI Summary */}
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('audit.history.kpis.newIssues')}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                  {comparison.newIssues.length}
                </span>
                <span className="text-[11px] text-slate-400">
                  {t('audit.history.kpis.sinceBaseline')}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('audit.history.kpis.resolvedIssues')}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {comparison.resolvedIssues.length}
                </span>
                <span className="text-[11px] text-slate-400">
                  {t('audit.history.kpis.noLongerDetected')}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('audit.history.kpis.remainingIssues')}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {comparison.remainingIssues.length}
                </span>
                <span className="text-[11px] text-slate-400">
                  {t('audit.history.kpis.persisting')}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('audit.history.kpis.affectedUrlsChange')}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`inline-flex items-center gap-0.5 font-display text-xl font-semibold tabular-nums ${
                    comparison.netAffectedUrlsDelta < 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : comparison.netAffectedUrlsDelta > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {comparison.netAffectedUrlsDelta > 0
                    ? `+${comparison.netAffectedUrlsDelta}`
                    : comparison.netAffectedUrlsDelta}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {t('audit.history.kpis.scoreDelta', {
                    delta:
                      comparison.healthScoreDelta >= 0
                        ? `+${comparison.healthScoreDelta}`
                        : comparison.healthScoreDelta,
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Diff Sub-Tabs */}
          <div className="mt-4 flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800">
            {[
              {
                id: 'new' as const,
                label: t('audit.history.diffTabs.new', { count: comparison.newIssues.length }),
              },
              {
                id: 'resolved' as const,
                label: t('audit.history.diffTabs.resolved', {
                  count: comparison.resolvedIssues.length,
                }),
              },
              {
                id: 'remaining' as const,
                label: t('audit.history.diffTabs.remaining', {
                  count: comparison.remainingIssues.length,
                }),
              },
              {
                id: 'urls' as const,
                label: t('audit.history.diffTabs.urls', {
                  count: comparison.changedUrlIssues.length,
                }),
              },
            ].map((diffItem) => (
              <button
                key={diffItem.id}
                type="button"
                onClick={() => setDiffTab(diffItem.id)}
                className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                  diffTab === diffItem.id
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {diffItem.label}
              </button>
            ))}
          </div>

          {/* Diff Detail List */}
          <div className="mt-3">
            {diffTab === 'new' &&
              (comparison.newIssues.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {t('audit.history.diffEmpty.new')}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {comparison.newIssues.map((item) => (
                    <div
                      key={item.issueId || item.title}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {tEnum('issueCategory', item.category)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${severityBadgeClass(
                            item.severity
                          )}`}
                        >
                          {tEnum('issueSeverity', item.severity)}
                        </span>
                        <span className="font-medium tabular-nums text-red-600 dark:text-red-400">
                          {t('audit.history.diffBadges.addedUrls', {
                            count: formatNumber(item.affectedUrlsCount),
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {diffTab === 'resolved' &&
              (comparison.resolvedIssues.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {t('audit.history.diffEmpty.resolved')}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {comparison.resolvedIssues.map((item) => (
                    <div
                      key={item.issueId || item.title}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {tEnum('issueCategory', item.category)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${severityBadgeClass(
                            item.severity
                          )}`}
                        >
                          {tEnum('issueSeverity', item.severity)}
                        </span>
                        <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                          {t('audit.history.diffBadges.resolvedUrls', {
                            count: formatNumber(item.affectedUrlsCount),
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {diffTab === 'remaining' &&
              (comparison.remainingIssues.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {t('audit.history.diffEmpty.remaining')}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {comparison.remainingIssues.map((item) => (
                    <div
                      key={item.issueId || item.title}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {tEnum('issueCategory', item.category)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${severityBadgeClass(
                            item.severity
                          )}`}
                        >
                          {tEnum('issueSeverity', item.severity)}
                        </span>
                        <span className="tabular-nums text-slate-600 dark:text-slate-300">
                          {t('audit.history.diffBadges.urlRange', {
                            baseline: formatNumber(item.baselineUrls),
                            target: formatNumber(item.targetUrls),
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {diffTab === 'urls' &&
              (comparison.changedUrlIssues.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {t('audit.history.diffEmpty.urls')}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {comparison.changedUrlIssues.map((item) => (
                    <div
                      key={item.issueId || item.title}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {t('audit.history.diffBadges.affectedUrlRange', {
                            category: tEnum('issueCategory', item.category),
                            baseline: formatNumber(item.baselineUrls),
                            target: formatNumber(item.targetUrls),
                          })}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-semibold tabular-nums ${
                          item.urlDelta < 0
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : item.urlDelta > 0
                            ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {item.urlDelta < 0 ? (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        ) : item.urlDelta > 0 ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <Minus className="h-3.5 w-3.5" />
                        )}
                        {t('audit.history.diffBadges.deltaUrls', {
                          delta: item.urlDelta > 0 ? `+${item.urlDelta}` : item.urlDelta,
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-5 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {t('audit.history.unlockHint')}
        </div>
      )}
    </div>
  );
};
