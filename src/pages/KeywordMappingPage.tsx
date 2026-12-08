import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Download,
  Edit3,
  Layers,
  Link2,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { KeywordMappingItem, SearchIntent } from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { NoProjectEmptyState } from '../components/ui/StateViews';
import { useI18n } from '../i18n/I18nContext';
import {
  AssignModalMode,
  MappingAssignModal,
} from '../components/mapping/MappingAssignModal';
import { MappingDetailDrawer } from '../components/mapping/MappingDetailDrawer';
import {
  AnalysisTab,
  MappingAnalysisPanel,
} from '../components/mapping/MappingAnalysisPanel';
import {
  buildKeywordMappingRows,
  EffectiveMappingStatus,
  exportKeywordMappingsToCsv,
  findUrlsWithNoMappedKeywords,
  getPrimaryKeywords,
  KeywordMappingRow,
} from '../utils/mappingAnalysis';

const EFFECTIVE_STATUSES: EffectiveMappingStatus[] = [
  'Mapped',
  'Unmapped',
  'Multiple Primary',
  'Multi-URL Overlap',
  'Needs Update',
  'Cannibalization Risk',
];

const SEARCH_INTENTS: SearchIntent[] = [
  'Informational',
  'Navigational',
  'Commercial',
  'Transactional',
  'Unknown',
];

function statusBadgeStyle(status: EffectiveMappingStatus | string): string {
  if (status === 'Mapped') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300';
  }
  if (
    status === 'Needs Update' ||
    status === 'Multiple Primary' ||
    status === 'Multi-URL Overlap'
  ) {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300';
  }
  if (status === 'Cannibalization Risk') {
    return 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300';
  }
  return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

export const KeywordMappingPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    resetDemoData,
    projectKeywords,
    projectClusters,
    projectMappings,
    projectCrawlPages,
    projectContentItems,
    projectPagePerformance,
    updateMapping,
    deleteMapping,
    assignKeywordToUrl,
    assignKeywordsBulkToUrl,
    setSolePrimaryForUrl,
    removeKeywordFromMapping,
    addContentItem,
    setActivePage,
    settings,
    showToast,
  } = useWorkspace();
  const { t, tEnum, formatNumber } = useI18n();

  const [tableMode, setTableMode] = useState<'keywords' | 'urls'>('keywords');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [intentFilter, setIntentFilter] = useState<string>('All');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');

  // Detail Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMappingId, setDrawerMappingId] = useState<string | null>(null);
  const [drawerFocusedKeywordKey, setDrawerFocusedKeywordKey] = useState<string | null>(null);

  // Assign / Bulk URL Modal state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignMode, setAssignMode] = useState<AssignModalMode | null>(null);

  // Analysis active tab
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>('cannibalization');

  // Destructive confirmation state
  const [deleteMappingTarget, setDeleteMappingTarget] = useState<KeywordMappingItem | null>(null);
  const [removeKwTarget, setRemoveKwTarget] = useState<{
    mappingId: string;
    term: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    setGroupFilter('All');
    setDrawerOpen(false);
    setDrawerMappingId(null);
    setDrawerFocusedKeywordKey(null);
    setAssignModalOpen(false);
    setAssignMode(null);
    setDeleteMappingTarget(null);
    setRemoveKwTarget(null);
  }, [activeProject.id]);

  const { rows: keywordRows, analysis } = useMemo(
    () => buildKeywordMappingRows(projectKeywords, projectMappings, projectClusters),
    [projectKeywords, projectMappings, projectClusters]
  );

  const urlsWithNoKeywords = useMemo(
    () =>
      findUrlsWithNoMappedKeywords(
        projectMappings,
        projectCrawlPages,
        projectContentItems,
        projectPagePerformance
      ),
    [projectMappings, projectCrawlPages, projectContentItems, projectPagePerformance]
  );

  const knownSiteUrls = useMemo(() => {
    const set = new Set<string>();
    projectMappings.forEach((m) => set.add(m.targetUrl));
    urlsWithNoKeywords.forEach((u) => set.add(u.url));
    return Array.from(set);
  }, [projectMappings, urlsWithNoKeywords]);

  const filteredKeywordRows = useMemo(() => {
    return keywordRows.filter((row) => {
      if (statusFilter !== 'All' && row.effectiveStatus !== statusFilter) return false;
      if (intentFilter !== 'All' && row.intent !== intentFilter) return false;
      if (groupFilter === 'Ungrouped' && row.clusterId !== null) return false;
      if (
        groupFilter !== 'All' &&
        groupFilter !== 'Ungrouped' &&
        row.clusterId !== groupFilter
      ) {
        return false;
      }
      if (roleFilter === 'Primary' && !row.roleIndicator.includes('Primary')) return false;
      if (roleFilter === 'Secondary' && row.roleIndicator !== 'Secondary') return false;
      if (roleFilter === 'Unmapped' && row.roleIndicator !== 'Unmapped') return false;
      return true;
    });
  }, [keywordRows, statusFilter, intentFilter, groupFilter, roleFilter]);

  const filteredUrlMappings = useMemo(() => {
    return projectMappings.filter((m) => {
      if (statusFilter === 'All') return true;
      const primaries = getPrimaryKeywords(m);
      if (statusFilter === 'Multiple Primary') return primaries.length > 1;
      return m.status === statusFilter;
    });
  }, [projectMappings, statusFilter]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    intentFilter !== 'All' ||
    groupFilter !== 'All' ||
    roleFilter !== 'All';

  const resetFilters = () => {
    setStatusFilter('All');
    setIntentFilter('All');
    setGroupFilter('All');
    setRoleFilter('All');
  };

  const drawerMapping = useMemo(
    () => projectMappings.find((m) => m.id === drawerMappingId) ?? null,
    [projectMappings, drawerMappingId]
  );

  const drawerFocusedRow = useMemo(
    () => keywordRows.find((r) => r.key === drawerFocusedKeywordKey) ?? null,
    [keywordRows, drawerFocusedKeywordKey]
  );

  const openKeywordDrawer = (row: KeywordMappingRow) => {
    setDrawerFocusedKeywordKey(row.key);
    setDrawerMappingId(row.primaryMappingId);
    setDrawerOpen(true);
  };

  const openUrlDrawer = (mappingId: string, keywordTerm?: string) => {
    const matched = keywordTerm
      ? keywordRows.find((r) => r.term.toLowerCase() === keywordTerm.toLowerCase())
      : null;
    setDrawerFocusedKeywordKey(matched?.key ?? null);
    setDrawerMappingId(mappingId);
    setDrawerOpen(true);
  };

  const openAssignForKeyword = (term: string, currentUrl: string | null, role?: 'Primary' | 'Secondary') => {
    setAssignMode({
      kind: 'keyword',
      keywordTerm: term,
      currentUrl,
      currentRole: role ?? 'Primary',
    });
    setAssignModalOpen(true);
  };

  const openBulkUrlModal = (mapping?: KeywordMappingItem | null, presetUrl?: string, presetTitle?: string) => {
    setAssignMode({
      kind: 'url-bulk',
      mapping: mapping ?? null,
      presetUrl,
      presetTitle,
    });
    setAssignModalOpen(true);
  };

  const handleCreateBriefFromMapping = (item: KeywordMappingItem) => {
    const primary = getPrimaryKeywords(item)[0] ?? item.pageTitle;
    const mappedType =
      item.pageType === 'Blog Guide'
        ? 'Guide'
        : item.pageType === 'Comparison'
        ? 'Comparison'
        : item.pageType === 'Category' || item.pageType === 'Product'
        ? 'Product Page'
        : 'Landing Page';
    const matchedKw = projectKeywords.find(
      (k) => k.term.toLowerCase() === primary.toLowerCase()
    );
    addContentItem({
      title: item.pageTitle,
      slug: item.targetUrl,
      targetKeyword: primary,
      secondaryKeywords: item.secondaryKeywords,
      clusterId: matchedKw?.clusterId ?? null,
      contentType: mappedType,
      status: 'Brief',
      priority: matchedKw?.priority ?? 'Medium',
      assignee: settings.profileName,
      dueDate: '2026-12-20',
      publishedDate: null,
      targetWordCount: 1800,
      currentWordCount: 0,
      searchIntent:
        matchedKw?.intent ?? (item.funnelStage === 'BOFU' ? 'Commercial' : 'Informational'),
      targetAudience: '',
      contentObjective: t('mapping.briefDefaults.contentObjective', {
        keyword: primary,
        stage: item.funnelStage,
      }),
      h1: item.pageTitle,
      metaTitle: `${item.pageTitle} | ${activeProject.name}`,
      metaDescription: t('mapping.briefDefaults.metaDescription', {
        keyword: primary,
        project: activeProject.name,
      }),
      internalLinks: ['/'],
      outline: [
        {
          id: `sec-${Date.now()}`,
          level: 'H2',
          heading: t('mapping.briefDefaults.outlineHeading', { keyword: primary }),
          notes: t('mapping.briefDefaults.outlineNotes'),
        },
      ],
      editorialNotes: item.notes ?? '',
      ctaGoal: t('mapping.briefDefaults.ctaGoal'),
    });
    setActivePage('content-studio');
  };

  const handleExportCsv = () => {
    const csv = exportKeywordMappingsToCsv(filteredKeywordRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeProject.domain}-keyword-mappings.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(t('mapping.csvExportToast', { count: filteredKeywordRows.length }));
  };

  const mappedKeywordCount = keywordRows.filter((r) => r.assignments.length > 0).length;

  const keywordColumns: ColumnDef<KeywordMappingRow>[] = [
    {
      key: 'term',
      header: t('mapping.columns.keyword'),
      sortable: true,
      sortValue: (r) => r.term,
      render: (r) => (
        <div className="max-w-[240px]">
          <div className="font-medium text-slate-900 dark:text-slate-100">{r.term}</div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {r.searchVolume !== null
              ? t('mapping.row.volumeValue', { volume: formatNumber(r.searchVolume) })
              : t('mapping.row.volumeMissing')}
            {r.assignments.length > 1 && (
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {' '}
                {t('mapping.row.urlCount', { count: r.assignments.length })}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'targetUrl',
      header: t('mapping.columns.targetUrl'),
      sortable: true,
      sortValue: (r) => r.primaryUrl ?? 'zzz',
      render: (r) =>
        r.primaryUrl ? (
          <div className="max-w-[230px]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openKeywordDrawer(r);
              }}
              className="block max-w-full truncate text-left font-mono text-xs text-blue-600 hover:underline dark:text-blue-400"
              title={r.primaryUrl}
            >
              {r.primaryUrl}
            </button>
            {r.assignments.length > 1 && (
              <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                {t('mapping.row.additionalUrl', { count: r.assignments.length - 1 })}
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openAssignForKeyword(r.term, null, 'Primary');
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            <Plus className="h-3 w-3" />
            {t('mapping.row.assignUrl')}
          </button>
        ),
    },
    {
      key: 'status',
      header: t('mapping.columns.mappingStatus'),
      sortable: true,
      sortValue: (r) => r.effectiveStatus,
      render: (r) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusBadgeStyle(
            r.effectiveStatus
          )}`}
        >
          {tEnum('effectiveMappingStatus', r.effectiveStatus)}
        </span>
      ),
    },
    {
      key: 'primaryIndicator',
      header: t('mapping.columns.primaryIndicator'),
      sortable: true,
      sortValue: (r) => r.roleIndicator,
      render: (r) => {
        if (r.roleIndicator === 'Unmapped') {
          return <span className="text-xs text-slate-400">—</span>;
        }
        if (r.roleIndicator === 'Primary') {
          return (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300 whitespace-nowrap">
              <Crown className="h-3 w-3" />
              {t('mapping.row.primary')}
            </span>
          );
        }
        if (r.roleIndicator === 'Mixed (Primary & Secondary)') {
          return (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 whitespace-nowrap">
              {t('mapping.row.primaryAndSecondary')}
            </span>
          );
        }
        return (
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap">
            {t('mapping.row.secondary')}
          </span>
        );
      },
    },
    {
      key: 'secondaryCount',
      header: t('mapping.columns.secondaryCount'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.secondaryKeywordCount,
      render: (r) =>
        r.assignments.length > 0 ? (
          <span className="font-medium tabular-nums text-slate-700 dark:text-slate-300">
            {r.secondaryKeywordCount}
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'intent',
      header: t('mapping.columns.intent'),
      sortable: true,
      sortValue: (r) => r.intent,
      render: (r) => (
        <span className="text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {tEnum('searchIntent', r.intent)}
        </span>
      ),
    },
    {
      key: 'group',
      header: t('mapping.columns.group'),
      sortable: true,
      sortValue: (r) => r.groupName,
      render: (r) => (
        <span className="text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {r.groupName === 'Ungrouped' ? t('mapping.filters.ungrouped') : r.groupName}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('mapping.columns.actions'),
      align: 'right',
      render: (r) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => openKeywordDrawer(r)}
            title={t('mapping.row.openDrawerTooltip')}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3 w-3" />
            {t('mapping.row.details')}
          </button>
          <button
            type="button"
            onClick={() =>
              openAssignForKeyword(
                r.term,
                r.primaryUrl,
                r.roleIndicator === 'Secondary' ? 'Secondary' : 'Primary'
              )
            }
            aria-label={t('mapping.row.changeUrlAria', { term: r.term })}
            title={
              r.primaryUrl
                ? t('mapping.row.changeUrlTooltip')
                : t('mapping.row.assignUrlTooltip')
            }
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          {r.primaryMappingId && r.primaryUrl && (
            <button
              type="button"
              onClick={() =>
                setRemoveKwTarget({
                  mappingId: r.primaryMappingId!,
                  term: r.term,
                  url: r.primaryUrl!,
                })
              }
              aria-label={t('mapping.row.removeMappingAria', { term: r.term })}
              title={t('mapping.row.removeMappingTooltip')}
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const urlColumns: ColumnDef<KeywordMappingItem>[] = [
    {
      key: 'targetUrl',
      header: t('mapping.columns.targetUrlTitle'),
      sortable: true,
      sortValue: (m) => m.targetUrl,
      render: (m) => (
        <div className="max-w-xs">
          <div className="truncate font-medium text-slate-900 dark:text-slate-100">
            {m.pageTitle}
          </div>
          <div className="truncate font-mono text-xs text-blue-600 dark:text-blue-400">
            {m.targetUrl}
          </div>
        </div>
      ),
    },
    {
      key: 'primary',
      header: t('mapping.columns.primaryKeyword'),
      sortable: true,
      sortValue: (m) => getPrimaryKeywords(m)[0] ?? '',
      render: (m) => {
        const primaries = getPrimaryKeywords(m);
        if (primaries.length === 0) {
          return (
            <span className="text-xs text-slate-400">{t('mapping.row.noneAssigned')}</span>
          );
        }
        return (
          <div className="space-y-0.5">
            {primaries.map((p) => (
              <div
                key={p}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                <Crown className="h-3 w-3 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>{p}</span>
              </div>
            ))}
            {primaries.length > 1 && (
              <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                {t('mapping.row.multiplePrimariesCount', { count: primaries.length })}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'secondaryCount',
      header: t('mapping.columns.secondaryCount'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.secondaryKeywords.length,
      render: (m) => (
        <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
          {m.secondaryKeywords.length}
        </span>
      ),
    },
    {
      key: 'type',
      header: t('mapping.columns.typeFunnel'),
      render: (m) => (
        <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {tEnum('pageType', m.pageType)} · {m.funnelStage}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('mapping.columns.mappingStatus'),
      sortable: true,
      sortValue: (m) => m.status,
      render: (m) => {
        const isMultiPrimary = getPrimaryKeywords(m).length > 1;
        const rawStatus = isMultiPrimary ? 'Multiple Primary' : m.status;
        return (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusBadgeStyle(
              rawStatus
            )}`}
          >
            {tEnum('effectiveMappingStatus', rawStatus)}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: t('mapping.columns.actions'),
      align: 'right',
      render: (m) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => openUrlDrawer(m.id)}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('mapping.row.openDrawer')}
          </button>
          <button
            type="button"
            onClick={() => openBulkUrlModal(m)}
            aria-label={t('mapping.row.assignMultiAria', { url: m.targetUrl })}
            title={t('mapping.row.assignMultiTooltip')}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteMappingTarget(m)}
            aria-label={t('mapping.row.deleteMappingAria', { url: m.targetUrl })}
            title={t('mapping.row.deleteMappingTooltip')}
            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  if (!hasProjects) {
    return (
      <NoProjectEmptyState
        moduleName={t('mapping.heading')}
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
            {t('mapping.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {t('mapping.subtitle', {
              project: activeProject.name,
              mapped: formatNumber(mappedKeywordCount),
              urls: formatNumber(projectMappings.length),
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredKeywordRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {t('mapping.actions.exportCsv')}
          </button>
          <button
            type="button"
            onClick={() => openBulkUrlModal(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Layers className="h-3.5 w-3.5" />
            {t('mapping.actions.mapKeywordsToUrl')}
          </button>
          <button
            type="button"
            onClick={() =>
              openAssignForKeyword(
                analysis.unmappedKeywords[0]?.term ?? projectKeywords[0]?.term ?? '',
                null,
                'Primary'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('mapping.actions.assignKeyword')}
          </button>
        </div>
      </div>

      {/* Diagnostic Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => {
            setTableMode('keywords');
            setStatusFilter('Mapped');
          }}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('mapping.summary.mappedKeywords')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(mappedKeywordCount)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {t('mapping.summary.acrossTargetUrls', { count: projectMappings.length })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAnalysisTab('unmapped-keywords')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('mapping.summary.unmappedKeywords')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(analysis.unmappedKeywords.length)}
          </div>
          <div className="mt-1 text-[11px] text-blue-600 dark:text-blue-400">
            {t('mapping.summary.reviewInAnalysis')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAnalysisTab('multi-primary')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('mapping.summary.multiPrimaryUrls')}
          </div>
          <div
            className={`mt-1 font-display text-2xl font-semibold tabular-nums ${
              analysis.urlsWithMultiplePrimaries.length > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatNumber(analysis.urlsWithMultiplePrimaries.length)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {t('mapping.summary.targetOnePrimary')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAnalysisTab('multi-url')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('mapping.summary.multiUrlKeywords')}
          </div>
          <div
            className={`mt-1 font-display text-2xl font-semibold tabular-nums ${
              analysis.keywordsOnMultipleUrls.length > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatNumber(analysis.keywordsOnMultipleUrls.length)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {t('mapping.summary.checkOverlapInGsc')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAnalysisTab('unmapped-urls')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('mapping.summary.urlsNoKeywords')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(urlsWithNoKeywords.length)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {t('mapping.summary.siteInventoryGaps')}
          </div>
        </button>
      </div>

      {/* View Switcher + Workspace Table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTableMode('keywords')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tableMode === 'keywords'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              {t('mapping.tabs.keywordTable', { count: keywordRows.length })}
            </button>
            <button
              type="button"
              onClick={() => setTableMode('urls')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tableMode === 'urls'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {t('mapping.tabs.urlTable', { count: projectMappings.length })}
            </button>
          </div>

          {analysis.potentialCannibalization.length > 0 && (
            <button
              type="button"
              onClick={() => setAnalysisTab('cannibalization')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:underline dark:text-amber-300"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {analysis.potentialCannibalization.length > 1
                ? t('mapping.tabs.overlapPlural', {
                    count: analysis.potentialCannibalization.length,
                  })
                : t('mapping.tabs.overlapSingle', {
                    count: analysis.potentialCannibalization.length,
                  })}
            </button>
          )}
        </div>

        {tableMode === 'keywords' ? (
          <DataTable
            key={`${activeProject.id}-kw`}
            data={filteredKeywordRows}
            columns={keywordColumns}
            rowKey={(r) => r.key}
            pageSize={10}
            compact={settings.tableDensity === 'compact'}
            onRowClick={(r) => openKeywordDrawer(r)}
            searchPlaceholder={t('mapping.filters.searchKeywordsPlaceholder')}
            searchFilter={(r, q) =>
              r.term.toLowerCase().includes(q) ||
              (r.primaryUrl ?? '').toLowerCase().includes(q) ||
              r.assignments.some((a) => a.targetUrl.toLowerCase().includes(q)) ||
              r.groupName.toLowerCase().includes(q)
            }
            filterControls={
              <>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label={t('mapping.filters.statusAria')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('mapping.filters.allStatuses')}</option>
                  {EFFECTIVE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {tEnum('effectiveMappingStatus', s)}
                    </option>
                  ))}
                </select>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  aria-label={t('mapping.filters.roleAria')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('mapping.filters.allRoles')}</option>
                  <option value="Primary">{t('mapping.filters.primaryOnly')}</option>
                  <option value="Secondary">{t('mapping.filters.secondaryOnly')}</option>
                  <option value="Unmapped">{t('mapping.filters.unmappedOnly')}</option>
                </select>
                <select
                  value={intentFilter}
                  onChange={(e) => setIntentFilter(e.target.value)}
                  aria-label={t('mapping.filters.intentAria')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('mapping.filters.allIntents')}</option>
                  {SEARCH_INTENTS.map((i) => (
                    <option key={i} value={i}>
                      {tEnum('searchIntent', i)}
                    </option>
                  ))}
                </select>
                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  aria-label={t('mapping.filters.groupAria')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('mapping.filters.allGroups')}</option>
                  {projectClusters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="Ungrouped">{t('mapping.filters.ungrouped')}</option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-9 rounded-lg px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400"
                  >
                    {t('mapping.filters.reset')}
                  </button>
                )}
              </>
            }
            emptyTitle={t('mapping.empty.keywordsTitle')}
            emptyDescription={t('mapping.empty.keywordsDesc')}
            emptyActionLabel={t('mapping.actions.assignKeyword')}
            onEmptyAction={() =>
              openAssignForKeyword(projectKeywords[0]?.term ?? '', null, 'Primary')
            }
          />
        ) : (
          <DataTable
            key={`${activeProject.id}-url`}
            data={filteredUrlMappings}
            columns={urlColumns}
            rowKey={(m) => m.id}
            pageSize={10}
            compact={settings.tableDensity === 'compact'}
            onRowClick={(m) => openUrlDrawer(m.id)}
            searchPlaceholder={t('mapping.filters.searchUrlsPlaceholder')}
            searchFilter={(m, q) =>
              m.targetUrl.toLowerCase().includes(q) ||
              m.pageTitle.toLowerCase().includes(q) ||
              getPrimaryKeywords(m).some((p) => p.toLowerCase().includes(q)) ||
              m.secondaryKeywords.some((s) => s.toLowerCase().includes(q))
            }
            emptyTitle={t('mapping.empty.urlsTitle')}
            emptyDescription={t('mapping.empty.urlsDesc')}
            emptyActionLabel={t('mapping.actions.mapKeywordsToUrl')}
            onEmptyAction={() => openBulkUrlModal(null)}
          />
        )}
      </div>

      {/* Mapping Analysis Panel */}
      <MappingAnalysisPanel
        analysis={analysis}
        urlsWithNoKeywords={urlsWithNoKeywords}
        activeTab={analysisTab}
        onTabChange={setAnalysisTab}
        onAssignKeyword={(kw) => openAssignForKeyword(kw.term, null, 'Primary')}
        onOpenMappingDrawer={(mappingId, term) => openUrlDrawer(mappingId, term)}
        onMapUnmappedUrl={(item) => {
          const existing = item.mappingId
            ? projectMappings.find((m) => m.id === item.mappingId) ?? null
            : null;
          openBulkUrlModal(existing, item.url, item.title);
        }}
        onSetSolePrimary={(mappingId, term) => setSolePrimaryForUrl(mappingId, term)}
        onOpenGscPerformance={() => setActivePage('seo-performance')}
      />

      {/* Mapping Detail Drawer */}
      <MappingDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mapping={drawerMapping}
        focusedKeywordRow={drawerFocusedRow}
        allProjectMappings={projectMappings}
        allProjectKeywords={projectKeywords}
        onSelectMapping={(mappingId) => setDrawerMappingId(mappingId)}
        onAssignKeyword={(input) => assignKeywordToUrl(input)}
        onSetSolePrimary={(mappingId, term) => setSolePrimaryForUrl(mappingId, term)}
        onRemoveKeyword={(mappingId, term) =>
          setRemoveKwTarget({
            mappingId,
            term,
            url: drawerMapping?.targetUrl ?? '',
          })
        }
        onUpdateMapping={(id, updates) => updateMapping(id, updates)}
        onDeleteMapping={(m) => setDeleteMappingTarget(m)}
        onCreateBrief={(m) => handleCreateBriefFromMapping(m)}
        onOpenGscPerformance={() => setActivePage('seo-performance')}
        onChangeUrlForKeyword={(term, currentUrl) => {
          openAssignForKeyword(term, currentUrl, 'Primary');
        }}
      />

      {/* Assign / Change / Multi-Keyword Modal */}
      <MappingAssignModal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        mode={assignMode}
        keywords={projectKeywords}
        mappings={projectMappings}
        knownSiteUrls={knownSiteUrls}
        onAssignKeyword={(input) => assignKeywordToUrl(input)}
        onAssignBulkToUrl={(input) => assignKeywordsBulkToUrl(input)}
      />

      {/* Delete Entire URL Mapping Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteMappingTarget)}
        onClose={() => setDeleteMappingTarget(null)}
        onConfirm={() => {
          if (deleteMappingTarget) {
            deleteMapping(deleteMappingTarget.id);
            if (drawerMappingId === deleteMappingTarget.id) {
              setDrawerOpen(false);
              setDrawerMappingId(null);
            }
          }
        }}
        title={t('mapping.confirmDeleteUrl.title')}
        description={
          deleteMappingTarget
            ? t('mapping.confirmDeleteUrl.description', {
                url: deleteMappingTarget.targetUrl,
              })
            : ''
        }
        confirmLabel={t('mapping.confirmDeleteUrl.confirmLabel')}
      />

      {/* Remove Single Keyword from Mapping Confirmation */}
      <ConfirmDialog
        open={Boolean(removeKwTarget)}
        onClose={() => setRemoveKwTarget(null)}
        onConfirm={() => {
          if (removeKwTarget) {
            removeKeywordFromMapping(removeKwTarget.mappingId, removeKwTarget.term);
          }
        }}
        title={t('mapping.confirmRemoveKw.title')}
        description={
          removeKwTarget
            ? t('mapping.confirmRemoveKw.description', {
                term: removeKwTarget.term,
                url: removeKwTarget.url,
              })
            : ''
        }
        confirmLabel={t('mapping.confirmRemoveKw.confirmLabel')}
      />
    </div>
  );
};
