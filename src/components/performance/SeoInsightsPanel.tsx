import React from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Eye,
  Info,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { SeoInsightGroup } from '../../utils/seoPerformanceHelpers';

interface SeoInsightsPanelProps {
  insights: SeoInsightGroup[];
  onInspectTab: (tab: 'queries' | 'pages', searchQuery?: string) => void;
}

const TONE_STYLES: Record<
  SeoInsightGroup['tone'],
  { border: string; iconBg: string; badge: string }
> = {
  amber: {
    border: 'border-amber-200 dark:border-amber-900/50',
    iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  red: {
    border: 'border-red-200 dark:border-red-900/50',
    iconBg: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    badge: 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  },
  blue: {
    border: 'border-blue-200 dark:border-blue-900/50',
    iconBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
    badge: 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  },
  emerald: {
    border: 'border-emerald-200 dark:border-emerald-900/50',
    iconBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

function renderInsightIcon(id: SeoInsightGroup['id']) {
  switch (id) {
    case 'high_impressions_low_ctr':
      return <Eye className="h-4 w-4" />;
    case 'declining_clicks':
      return <ArrowDownRight className="h-4 w-4" />;
    case 'striking_distance':
      return <Target className="h-4 w-4" />;
    case 'rising_impressions':
      return <TrendingUp className="h-4 w-4" />;
  }
}

export const SeoInsightsPanel: React.FC<SeoInsightsPanelProps> = ({ insights, onInspectTab }) => {
  const { t } = useI18n();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {t('performance.insights.heading')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('performance.insights.subtitle')}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Info className="h-3.5 w-3.5 text-slate-400" />
          {t('performance.insights.ruleEngineBadge')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {insights.map((group) => {
          const styles = TONE_STYLES[group.tone];
          const actionTabName = t(`performance.insights.tabNames.${group.actionTab}`);
          return (
            <div
              key={group.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${styles.border} bg-slate-50/40 dark:bg-slate-950/20`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${styles.iconBg}`}>
                      {renderInsightIcon(group.id)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {group.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {group.ruleSummary}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${styles.badge}`}>
                    {t('performance.insights.foundCount', { count: group.matches.length })}
                  </span>
                </div>

                {group.matches.length > 0 ? (
                  <ul className="mt-3 divide-y divide-slate-200/70 rounded-lg border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                    {group.matches.map((m) => {
                      const targetTabName = t(
                        `performance.insights.tabNames.${m.targetType === 'query' ? 'queries' : 'pages'}`
                      );
                      return (
                        <li
                          key={m.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => onInspectTab(m.targetType === 'query' ? 'queries' : 'pages', m.label)}
                            className={`truncate text-left font-medium hover:text-blue-600 dark:hover:text-blue-400 ${
                              m.targetType === 'page'
                                ? 'font-mono text-[11px] text-slate-700 dark:text-slate-200'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                            title={t('performance.insights.inspectTitle', {
                              label: m.label,
                              tab: targetTabName,
                            })}
                          >
                            {m.label}
                          </button>
                          <div className="flex shrink-0 items-center gap-2 tabular-nums">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {m.metricSummary}
                            </span>
                            <span className="hidden text-[11px] text-slate-400 sm:inline">
                              {m.secondaryMetric}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="mt-3 rounded-lg border border-dashed border-slate-200 bg-white/70 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                    {t('performance.insights.emptyItem')}
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 pt-1">
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {group.recommendation}
                </p>
                <button
                  type="button"
                  onClick={() => onInspectTab(group.actionTab)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {t('performance.insights.openTab', { tab: actionTabName })}
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

