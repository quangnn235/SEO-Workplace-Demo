import React, { useEffect } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Lightbulb,
  Wrench,
  X,
} from 'lucide-react';
import { IssueStatus, TechnicalIssue } from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';
import { StatusLabel } from '../ui/StateViews';
import {
  ISSUE_STATUSES,
  issueStatusTone,
  severityBadgeClass,
} from './auditConstants';

interface IssueDetailDrawerProps {
  issue: TechnicalIssue | null;
  projectDomain: string;
  onClose: () => void;
  onUpdateStatus: (id: string, status: IssueStatus) => void;
  onCreateTask: (issue: TechnicalIssue) => void;
}

export const IssueDetailDrawer: React.FC<IssueDetailDrawerProps> = ({
  issue,
  projectDomain,
  onClose,
  onUpdateStatus,
  onCreateTask,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const [copiedUrl, setCopiedUrl] = React.useState<string | null>(null);

  useEffect(() => {
    if (!issue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [issue, onClose]);

  if (!issue) return null;

  const handleCopy = (path: string) => {
    const full = path.startsWith('http') ? path : `https://${projectDomain}${path}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(full).catch(() => {});
    }
    setCopiedUrl(path);
    window.setTimeout(() => setCopiedUrl(null), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-drawer-title"
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${severityBadgeClass(
                  issue.severity
                )}`}
              >
                {tEnum('issueSeverity', issue.severity)}
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {tEnum('issueCategory', issue.category)}
              </span>
              <StatusLabel
                tone={issueStatusTone(issue.status)}
                label={tEnum('issueStatus', issue.status)}
              />
            </div>
            <h2
              id="issue-drawer-title"
              className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100"
            >
              {issue.title}
            </h2>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="h-3.5 w-3.5" />
                {t('audit.drawer.detectedOn', { date: issue.detectedAt })}
              </span>
              <span>·</span>
              <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                {t('audit.drawer.affectedCount', {
                  count: formatNumber(issue.affectedUrlsCount),
                })}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('audit.drawer.closeAria')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="drawer-issue-status"
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {t('audit.drawer.statusLabel')}
              </label>
              <select
                id="drawer-issue-status"
                value={issue.status}
                onChange={(e) => onUpdateStatus(issue.id, e.target.value as IssueStatus)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('issueStatus', s)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onCreateTask(issue)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <CheckSquare className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {t('audit.drawer.createTaskBtn')}
            </button>
          </div>

          {/* Issue Description */}
          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <AlertCircle className="h-3.5 w-3.5" />
              {t('audit.drawer.descriptionHeading')}
            </h3>
            <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {issue.description}
            </p>
          </section>

          {/* Why It Matters */}
          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              {t('audit.drawer.whyItMattersHeading')}
            </h3>
            <p className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-4 text-sm leading-relaxed text-slate-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-slate-300">
              {issue.whyItMatters}
            </p>
          </section>

          {/* Recommended Fix */}
          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Wrench className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {t('audit.drawer.recommendedFixHeading')}
            </h3>
            <p className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-4 text-sm leading-relaxed text-slate-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-slate-300">
              {issue.recommendation}
            </p>
          </section>

          {/* Affected URLs Table */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('audit.drawer.affectedUrlsHeading', {
                  total: formatNumber(issue.affectedUrlsCount),
                  shown: issue.affectedUrls.length,
                })}
              </h3>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                    <th className="px-3.5 py-2.5 font-medium">
                      {t('audit.drawer.affectedUrlColumn')}
                    </th>
                    <th className="px-3.5 py-2.5 font-medium text-right">
                      {t('audit.drawer.httpColumn')}
                    </th>
                    <th className="px-3.5 py-2.5 font-medium">
                      {t('audit.drawer.urlStatusColumn')}
                    </th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      {t('audit.drawer.copyColumn')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {issue.affectedUrls.map((row) => (
                    <tr
                      key={row.url}
                      className="bg-white hover:bg-slate-50/70 dark:bg-slate-900 dark:hover:bg-slate-800/40"
                    >
                      <td className="max-w-[260px] truncate px-3.5 py-2.5 font-mono text-slate-800 dark:text-slate-200">
                        {row.url}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums">
                        <span
                          className={
                            row.httpStatus >= 400
                              ? 'text-red-600 dark:text-red-400'
                              : row.httpStatus >= 300
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {row.httpStatus}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {row.urlStatus}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopy(row.url)}
                          aria-label={t('audit.drawer.copyUrlAria', { url: row.url })}
                          className="inline-flex items-center rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          {copiedUrl === row.url ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <span className="text-xs text-slate-400">
            {t('audit.drawer.footerMockNote', { domain: projectDomain })}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('audit.drawer.doneBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
