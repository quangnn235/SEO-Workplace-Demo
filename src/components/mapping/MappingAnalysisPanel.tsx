import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  ExternalLink,
  Globe,
  Link2Off,
  Plus,
  Split,
} from 'lucide-react';
import { MappingAnalysisReport, UnmappedUrlItem } from '../../utils/mappingAnalysis';
import { Keyword } from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';

type AnalysisTab =
  | 'cannibalization'
  | 'unmapped-keywords'
  | 'multi-primary'
  | 'multi-url'
  | 'unmapped-urls';

interface MappingAnalysisPanelProps {
  analysis: MappingAnalysisReport;
  urlsWithNoKeywords: UnmappedUrlItem[];
  activeTab: AnalysisTab;
  onTabChange: (tab: AnalysisTab) => void;
  onAssignKeyword: (keyword: Keyword) => void;
  onOpenMappingDrawer: (mappingId: string, keywordTerm?: string) => void;
  onMapUnmappedUrl: (item: UnmappedUrlItem) => void;
  onSetSolePrimary: (mappingId: string, keywordTerm: string) => void;
  onOpenGscPerformance: () => void;
}

export type { AnalysisTab };

export const MappingAnalysisPanel: React.FC<MappingAnalysisPanelProps> = ({
  analysis,
  urlsWithNoKeywords,
  activeTab,
  onTabChange,
  onAssignKeyword,
  onOpenMappingDrawer,
  onMapUnmappedUrl,
  onSetSolePrimary,
  onOpenGscPerformance,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const [expandedWarningOnly] = useState(false);

  const tabs: Array<{ id: AnalysisTab; label: string; count: number; alert?: boolean }> = [
    {
      id: 'cannibalization',
      label: t('mapping.analysis.tabs.cannibalization'),
      count: analysis.potentialCannibalization.length,
      alert: analysis.potentialCannibalization.length > 0,
    },
    {
      id: 'unmapped-keywords',
      label: t('mapping.analysis.tabs.unmappedKeywords'),
      count: analysis.unmappedKeywords.length,
    },
    {
      id: 'multi-primary',
      label: t('mapping.analysis.tabs.multiPrimary'),
      count: analysis.urlsWithMultiplePrimaries.length,
      alert: analysis.urlsWithMultiplePrimaries.length > 0,
    },
    {
      id: 'multi-url',
      label: t('mapping.analysis.tabs.multiUrl'),
      count: analysis.keywordsOnMultipleUrls.length,
      alert: analysis.keywordsOnMultipleUrls.length > 0,
    },
    {
      id: 'unmapped-urls',
      label: t('mapping.analysis.tabs.unmappedUrls'),
      count: urlsWithNoKeywords.length,
    },
  ];

  return (
    <section
      aria-label={t('mapping.analysis.ariaLabel')}
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t('mapping.analysis.heading')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('mapping.analysis.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGscPerformance}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('mapping.analysis.verifyInGsc')}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Mandatory GSC Cannibalization Warning */}
        {!expandedWarningOnly && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <span className="font-semibold">{t('mapping.analysis.noticeTitle')}</span>{' '}
              {t('mapping.analysis.noticeBody')}
            </div>
          </div>
        )}

        {/* Diagnostic Category Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tabs.map((tabItem) => {
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => onTabChange(tabItem.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tabItem.label}</span>
                <span
                  className={`tabular-nums font-semibold ${
                    active
                      ? 'text-blue-100'
                      : tabItem.alert
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  ({tabItem.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5">
        {activeTab === 'cannibalization' && (
          <div className="space-y-3">
            {analysis.potentialCannibalization.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('mapping.analysis.cannibalization.empty')}</span>
              </div>
            ) : (
              analysis.potentialCannibalization.map((item) => {
                const localizedSummary =
                  item.primaryCount >= 2
                    ? t('mapping.analysis.cannibalization.summaryMultiplePrimaries', {
                        primaryCount: item.primaryCount,
                        term: item.keywordTerm,
                      })
                    : t('mapping.analysis.cannibalization.summaryMixed', {
                        term: item.keywordTerm,
                        urlCount: item.urls.length,
                        primaryCount: item.primaryCount,
                        secondaryCount: item.secondaryCount,
                      });
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Split className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.keywordTerm}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            item.overlapLevel === 'Multiple Primary URLs'
                              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300'
                              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                          }`}
                        >
                          {t(`mapping.analysis.cannibalization.overlapLevels.${item.overlapLevel}`)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {localizedSummary} {t('mapping.analysis.cannibalization.verifySuffix')}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.urls.map((u) => (
                          <button
                            key={`${u.mappingId}-${u.role}`}
                            type="button"
                            onClick={() => onOpenMappingDrawer(u.mappingId, item.keywordTerm)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            <span>{u.targetUrl}</span>
                            <span className="font-sans text-slate-400">
                              · {t(`mapping.analysis.roles.${u.role}`)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenGscPerformance}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
                    >
                      {t('mapping.analysis.cannibalization.checkGscData')}
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'unmapped-keywords' && (
          <div className="space-y-2.5">
            {analysis.unmappedKeywords.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('mapping.analysis.unmappedKeywords.empty')}</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {analysis.unmappedKeywords.map((kw) => (
                  <div
                    key={kw.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link2Off className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {kw.term}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {tEnum('searchIntent', kw.intent)} ·{' '}
                        {kw.searchVolume !== null
                          ? t('mapping.analysis.unmappedKeywords.volumeValue', {
                              volume: formatNumber(kw.searchVolume),
                            })
                          : t('mapping.analysis.unmappedKeywords.volumeMissing')}{' '}
                        ·{' '}
                        {t('mapping.analysis.unmappedKeywords.priorityValue', {
                          priority: tEnum('keywordPriority', kw.priority),
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAssignKeyword(kw)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t('mapping.analysis.unmappedKeywords.assignUrl')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'multi-primary' && (
          <div className="space-y-3">
            {analysis.urlsWithMultiplePrimaries.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('mapping.analysis.multiPrimary.empty')}</span>
              </div>
            ) : (
              analysis.urlsWithMultiplePrimaries.map(({ mapping, primaries }) => (
                <div
                  key={mapping.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {mapping.targetUrl}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {t('mapping.analysis.multiPrimary.primariesAssigned', {
                          title: mapping.pageTitle,
                          count: primaries.length,
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenMappingDrawer(mapping.id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {t('mapping.analysis.multiPrimary.reviewInDrawer')}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {primaries.map((term) => (
                      <div
                        key={term}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <Crown className="h-3.5 w-3.5 text-amber-500" />
                        <span className="font-medium text-slate-900 dark:text-slate-100">{term}</span>
                        <button
                          type="button"
                          onClick={() => onSetSolePrimary(mapping.id, term)}
                          className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          {t('mapping.analysis.multiPrimary.keepSolePrimary')}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'multi-url' && (
          <div className="space-y-3">
            {analysis.keywordsOnMultipleUrls.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('mapping.analysis.multiUrl.empty')}</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {analysis.keywordsOnMultipleUrls.map((entry) => (
                  <div key={entry.term} className="space-y-2 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {entry.term}
                      </span>
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums">
                        {t('mapping.analysis.multiUrl.assignedToUrls', {
                          count: entry.assignments.length,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {entry.assignments.map((a) => (
                        <button
                          key={`${a.mappingId}-${a.role}`}
                          type="button"
                          onClick={() => onOpenMappingDrawer(a.mappingId, entry.term)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:border-blue-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <span>{a.targetUrl}</span>
                          <span className="font-sans text-slate-400">
                            · {t(`mapping.analysis.roles.${a.role}`)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'unmapped-urls' && (
          <div className="space-y-2.5">
            {urlsWithNoKeywords.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('mapping.analysis.unmappedUrls.empty')}</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {urlsWithNoKeywords.map((item) => (
                  <div
                    key={item.url}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                          {item.url}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {t('mapping.analysis.unmappedUrls.sourceLine', {
                          title: item.title,
                          source: t(`mapping.analysis.sources.${item.source}`),
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onMapUnmappedUrl(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t('mapping.analysis.unmappedUrls.mapKeywords')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
