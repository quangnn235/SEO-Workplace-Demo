import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FolderPlus,
  Info,
  Layers,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import {
  Keyword,
  KeywordPriority,
  KeywordStatus,
  SearchIntent,
} from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { NoProjectEmptyState, StatusLabel } from '../components/ui/StateViews';
import {
  KeywordFormModal,
  KeywordFormPayload,
  KEYWORD_PRIORITIES,
  KEYWORD_STATUSES,
  SEARCH_INTENTS,
} from '../components/keywords/KeywordFormModal';
import { KeywordCsvImportModal } from '../components/keywords/KeywordCsvImportModal';
import { KeywordGroupingPanel } from '../components/keywords/KeywordGroupingPanel';
import { exportKeywordsToCsv } from '../utils/csvKeywords';

function priorityTone(priority: KeywordPriority) {
  if (priority === 'High') return 'danger';
  if (priority === 'Medium') return 'warning';
  return 'neutral';
}

function statusTone(status: KeywordStatus) {
  if (status === 'Ranking') return 'success';
  if (status === 'Targeting') return 'info';
  if (status === 'Content Planned') return 'warning';
  return 'neutral';
}

export const KeywordResearchPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projectKeywords,
    projectClusters,
    addKeyword,
    updateKeyword,
    deleteKeyword,
    bulkDeleteKeywords,
    bulkAssignCluster,
    bulkUpdateKeywordsIntent,
    importKeywords,
    addCluster,
    renameCluster,
    deleteCluster,
    settings,
    showToast,
  } = useWorkspace();

  const { t, tEnum, formatNumber } = useI18n();

  const [viewMode, setViewMode] = useState<'table' | 'grouping'>('table');

  // Table Filters
  const [intentFilter, setIntentFilter] = useState<string>('All');
  const [clusterFilter, setClusterFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [kdFilter, setKdFilter] = useState<string>('All');

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkClusterTarget, setBulkClusterTarget] = useState<string>('');
  const [bulkIntentTarget, setBulkIntentTarget] = useState<string>('');
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Add / Edit Keyword Modal
  const [kwModalOpen, setKwModalOpen] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState<Keyword | null>(null);
  const [defaultModalClusterId, setDefaultModalClusterId] = useState<string | null>(null);

  // CSV Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Delete single keyword
  const [deleteTarget, setDeleteTarget] = useState<Keyword | null>(null);

  useEffect(() => {
    setClusterFilter('All');
    setSelectedIds([]);
    setBulkClusterTarget('');
    setBulkIntentTarget('');
    setBulkDeleteConfirmOpen(false);
    setKwModalOpen(false);
    setEditingKeyword(null);
    setImportModalOpen(false);
    setDeleteTarget(null);
  }, [activeProject.id]);

  const clusterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    projectClusters.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [projectClusters]);

  const filteredKeywords = useMemo(() => {
    return projectKeywords.filter((kw) => {
      if (intentFilter !== 'All' && kw.intent !== intentFilter) return false;
      if (priorityFilter !== 'All' && kw.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && kw.status !== statusFilter) return false;
      if (clusterFilter === 'Ungrouped' && kw.clusterId !== null) return false;
      if (
        clusterFilter !== 'All' &&
        clusterFilter !== 'Ungrouped' &&
        kw.clusterId !== clusterFilter
      ) {
        return false;
      }
      if (kdFilter === 'easy' && (kw.difficulty === null || kw.difficulty > 35)) return false;
      if (
        kdFilter === 'medium' &&
        (kw.difficulty === null || kw.difficulty < 36 || kw.difficulty > 60)
      ) {
        return false;
      }
      if (kdFilter === 'hard' && (kw.difficulty === null || kw.difficulty < 61)) return false;
      if (kdFilter === 'none' && kw.difficulty !== null) return false;
      return true;
    });
  }, [
    projectKeywords,
    intentFilter,
    priorityFilter,
    statusFilter,
    clusterFilter,
    kdFilter,
  ]);

  const hasActiveFilters =
    intentFilter !== 'All' ||
    clusterFilter !== 'All' ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    kdFilter !== 'All';

  const resetFilters = () => {
    setIntentFilter('All');
    setClusterFilter('All');
    setPriorityFilter('All');
    setStatusFilter('All');
    setKdFilter('All');
  };

  const validSelectedIds = useMemo(() => {
    const validSet = new Set(projectKeywords.map((k) => k.id));
    return selectedIds.filter((id) => validSet.has(id));
  }, [selectedIds, projectKeywords]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allFilteredSelected =
    filteredKeywords.length > 0 &&
    filteredKeywords.every((kw) => validSelectedIds.includes(kw.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredKeywords.map((k) => k.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const next = new Set(validSelectedIds);
      filteredKeywords.forEach((kw) => next.add(kw.id));
      setSelectedIds(Array.from(next));
    }
  };

  const openAddModal = (defaultCluster: string | null = null) => {
    setEditingKeyword(null);
    setDefaultModalClusterId(defaultCluster);
    setKwModalOpen(true);
  };

  const openEditModal = (kw: Keyword) => {
    setEditingKeyword(kw);
    setDefaultModalClusterId(kw.clusterId);
    setKwModalOpen(true);
  };

  const handleSaveKeyword = (payload: KeywordFormPayload) => {
    if (editingKeyword) {
      updateKeyword(editingKeyword.id, {
        ...payload,
        isDemoData: editingKeyword.isDemoData && payload.searchVolume === editingKeyword.searchVolume && payload.difficulty === editingKeyword.difficulty,
      });
      showToast(t('context.toasts.updatedKeyword'));
    } else {
      addKeyword({
        ...payload,
        previousPosition: payload.currentPosition,
        isDemoData: false,
        starred: false,
      });
    }
  };

  const handleExportCsv = () => {
    const csv = exportKeywordsToCsv(filteredKeywords, clusterNameMap, settings.currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeProject.domain}-keywords.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(t('keywords.csvExportToast', { count: filteredKeywords.length }));
  };

  const totalVolume = useMemo(
    () => filteredKeywords.reduce((sum, k) => sum + (k.searchVolume ?? 0), 0),
    [filteredKeywords]
  );

  const demoCount = useMemo(
    () => projectKeywords.filter((k) => k.isDemoData).length,
    [projectKeywords]
  );

  const columns: ColumnDef<Keyword>[] = [
    {
      key: 'select',
      widthClass: 'w-14',
      header: (
        <input
          type="checkbox"
          checked={allFilteredSelected}
          onChange={toggleSelectAllFiltered}
          aria-label={t('keywords.aria.selectAllFiltered')}
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
      ),
      render: (kw) => (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={validSelectedIds.includes(kw.id)}
            onChange={() => toggleSelect(kw.id)}
            aria-label={t('keywords.aria.selectKeyword', { term: kw.term })}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={() => updateKeyword(kw.id, { starred: !kw.starred })}
            aria-label={
              kw.starred
                ? t('keywords.aria.unstarKeyword')
                : t('keywords.aria.starKeyword')
            }
            className="text-slate-300 hover:text-amber-500 dark:text-slate-600"
          >
            <Star
              className={`h-3.5 w-3.5 ${kw.starred ? 'fill-amber-400 text-amber-400' : ''}`}
            />
          </button>
        </div>
      ),
    },
    {
      key: 'term',
      header: t('keywords.columns.keyword'),
      sortable: true,
      sortValue: (k) => k.term,
      render: (kw) => (
        <div className="max-w-[260px]">
          <div className="font-medium text-slate-900 dark:text-slate-100">{kw.term}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{tEnum('keywordRole', kw.keywordRole)}</span>
            <span aria-hidden="true">·</span>
            <span>{tEnum('keywordBrandType', kw.brandType)}</span>
            {kw.isDemoData && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-400 dark:text-slate-500">
                  {t('keywords.tableRow.demoDataBadge')}
                </span>
              </>
            )}
          </div>
          {kw.notes && (
            <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500" title={kw.notes}>
              {kw.notes}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'intent',
      header: t('keywords.columns.intent'),
      sortable: true,
      sortValue: (k) => k.intent,
      render: (kw) => (
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {tEnum('searchIntent', kw.intent)}
        </span>
      ),
    },
    {
      key: 'volume',
      header: t('keywords.columns.volume'),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.searchVolume ?? -1,
      render: (kw) =>
        kw.searchVolume !== null ? (
          <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(kw.searchVolume)}
          </span>
        ) : (
          <span className="text-xs text-slate-400" title={t('keywords.tableRow.notProvided')}>
            —
          </span>
        ),
    },
    {
      key: 'kd',
      header: t('keywords.columns.kd'),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.difficulty ?? -1,
      render: (kw) =>
        kw.difficulty !== null ? (
          <span
            className={`font-medium tabular-nums ${
              kw.difficulty >= 61
                ? 'text-red-600 dark:text-red-400'
                : kw.difficulty >= 36
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {kw.difficulty}
          </span>
        ) : (
          <span className="text-xs text-slate-400" title={t('keywords.tableRow.notProvided')}>
            —
          </span>
        ),
    },
    {
      key: 'cpc',
      header: t('keywords.columns.cpcCurrency', { currency: settings.currency }),
      align: 'right',
      sortable: true,
      sortValue: (k) => k.cpc ?? -1,
      render: (kw) =>
        kw.cpc !== null ? (
          <span className="tabular-nums text-slate-700 dark:text-slate-300">
            {kw.cpc.toFixed(2)}
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'group',
      header: t('keywords.columns.group'),
      sortable: true,
      sortValue: (k) => (k.clusterId ? clusterNameMap[k.clusterId] ?? t('keywords.ungrouped') : t('keywords.ungrouped')),
      render: (kw) => (
        <span className="text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {kw.clusterId ? clusterNameMap[kw.clusterId] ?? t('keywords.ungrouped') : t('keywords.ungrouped')}
        </span>
      ),
    },
    {
      key: 'targetUrl',
      header: t('keywords.columns.targetUrl'),
      sortable: true,
      sortValue: (k) => k.targetUrl ?? '',
      render: (kw) =>
        kw.targetUrl ? (
          <span
            className="block max-w-[180px] truncate font-mono text-xs text-blue-600 dark:text-blue-400"
            title={kw.targetUrl}
          >
            {kw.targetUrl}
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'priority',
      header: t('keywords.columns.priority'),
      sortable: true,
      sortValue: (k) => (k.priority === 'High' ? 3 : k.priority === 'Medium' ? 2 : 1),
      render: (kw) => (
        <StatusLabel
          tone={priorityTone(kw.priority)}
          label={tEnum('keywordPriority', kw.priority)}
        />
      ),
    },
    {
      key: 'status',
      header: t('keywords.columns.status'),
      sortable: true,
      sortValue: (k) => k.status,
      render: (kw) => (
        <StatusLabel
          tone={statusTone(kw.status)}
          label={tEnum('keywordStatus', kw.status)}
        />
      ),
    },
    {
      key: 'updatedAt',
      header: t('keywords.columns.updatedAt'),
      sortable: true,
      sortValue: (k) => k.updatedAt,
      render: (kw) => (
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {kw.updatedAt}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('keywords.columns.actions'),
      align: 'right',
      render: (kw) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEditModal(kw)}
            aria-label={t('keywords.tableRow.editKeyword', { term: kw.term })}
            title={t('keywords.tableRow.editTooltip')}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(kw)}
            aria-label={t('keywords.tableRow.deleteKeyword', { term: kw.term })}
            title={t('keywords.tableRow.deleteTooltip')}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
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
        moduleName={t('layout.nav.items.keyword-research')}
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
            {t('keywords.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {t('keywords.subtitle', {
              name: activeProject.name,
              filtered: formatNumber(filteredKeywords.length),
              total: formatNumber(projectKeywords.length),
              volume: formatNumber(totalVolume),
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('keywords.importCsv')}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredKeywords.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {t('keywords.exportCsv')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grouping')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            {t('keywords.manageGroups')}
          </button>
          <button
            type="button"
            onClick={() => openAddModal(clusterFilter !== 'All' && clusterFilter !== 'Ungrouped' ? clusterFilter : null)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('keywords.addKeyword')}
          </button>
        </div>
      </div>

      {/* Prototype Demo Data Transparency Bar + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t('keywords.viewTabs.table', { count: projectKeywords.length })}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grouping')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'grouping'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t('keywords.viewTabs.grouping', { count: projectClusters.length })}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>
            {demoCount > 0
              ? t('keywords.demoNotice', { count: demoCount })
              : t('keywords.userNotice')}
          </span>
        </div>
      </div>

      {viewMode === 'grouping' ? (
        <KeywordGroupingPanel
          projectName={activeProject.name}
          clusters={projectClusters}
          keywords={projectKeywords}
          onCreateGroup={(name, pillar) => addCluster(name, pillar)}
          onRenameGroup={(id, name, pillar) => renameCluster(id, name, pillar)}
          onDeleteGroup={(id) => deleteCluster(id)}
          onMoveKeywords={(ids, targetId) => bulkAssignCluster(ids, targetId)}
          onOpenAddKeyword={(defaultCluster) => openAddModal(defaultCluster)}
        />
      ) : (
        <>
          {/* Quick Keyword Groups Filter Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Layers className="h-3.5 w-3.5" />
              {t('keywords.groupsStripLabel')}
            </span>
            <button
              type="button"
              onClick={() => setClusterFilter('All')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                clusterFilter === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t('keywords.allWithCount', { count: projectKeywords.length })}
            </button>
            {projectClusters.map((c) => {
              const count = projectKeywords.filter((k) => k.clusterId === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setClusterFilter(c.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                    clusterFilter === c.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {c.name} ({count})
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setClusterFilter('Ungrouped')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                clusterFilter === 'Ungrouped'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t('keywords.ungroupedWithCount', {
                count: projectKeywords.filter((k) => k.clusterId === null).length,
              })}
            </button>
          </div>

          {/* Bulk Operations Bar */}
          {validSelectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900 dark:bg-blue-950/30">
              <span className="text-xs font-semibold text-blue-900 dark:text-blue-200 tabular-nums">
                {t('keywords.bulk.selected', { count: validSelectedIds.length })}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {/* Bulk Update Group */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={bulkClusterTarget}
                    onChange={(e) => setBulkClusterTarget(e.target.value)}
                    aria-label={t('keywords.aria.bulkGroup')}
                    className="h-8 rounded-lg border border-blue-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">{t('keywords.bulk.selectGroup')}</option>
                    {projectClusters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__none">{t('keywords.ungrouped')}</option>
                  </select>
                  <button
                    type="button"
                    disabled={!bulkClusterTarget}
                    onClick={() => {
                      bulkAssignCluster(
                        validSelectedIds,
                        bulkClusterTarget === '__none' ? null : bulkClusterTarget
                      );
                      setBulkClusterTarget('');
                    }}
                    className="h-8 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {t('keywords.bulk.applyGroup')}
                  </button>
                </div>

                {/* Bulk Update Search Intent */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={bulkIntentTarget}
                    onChange={(e) => setBulkIntentTarget(e.target.value)}
                    aria-label={t('keywords.aria.bulkIntent')}
                    className="h-8 rounded-lg border border-blue-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">{t('keywords.bulk.selectIntent')}</option>
                    {SEARCH_INTENTS.map((intent) => (
                      <option key={intent} value={intent}>
                        {tEnum('searchIntent', intent)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!bulkIntentTarget}
                    onClick={() => {
                      bulkUpdateKeywordsIntent(validSelectedIds, bulkIntentTarget as SearchIntent);
                      setBulkIntentTarget('');
                    }}
                    className="h-8 rounded-lg border border-blue-300 bg-white px-3 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
                  >
                    {t('keywords.bulk.applyIntent')}
                  </button>
                </div>

                {/* Bulk Delete */}
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirmOpen(true)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('keywords.bulk.deleteSelected')}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="h-8 px-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  {t('keywords.bulk.clearSelection')}
                </button>
              </div>
            </div>
          )}

          {/* Main Keyword Table */}
          <DataTable
            key={activeProject.id}
            data={filteredKeywords}
            columns={columns}
            rowKey={(k) => k.id}
            pageSize={10}
            compact={settings.tableDensity === 'compact'}
            searchPlaceholder={t('keywords.searchPlaceholder')}
            searchFilter={(k, q) =>
              k.term.toLowerCase().includes(q) ||
              (k.targetUrl ?? '').toLowerCase().includes(q) ||
              (k.notes ?? '').toLowerCase().includes(q) ||
              (k.clusterId ? (clusterNameMap[k.clusterId] ?? '').toLowerCase().includes(q) : false)
            }
            filterControls={
              <>
                <select
                  value={intentFilter}
                  onChange={(e) => setIntentFilter(e.target.value)}
                  aria-label={t('keywords.aria.filterIntent')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('keywords.allIntents')}</option>
                  {SEARCH_INTENTS.map((i) => (
                    <option key={i} value={i}>
                      {tEnum('searchIntent', i)}
                    </option>
                  ))}
                </select>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  aria-label={t('keywords.aria.filterPriority')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('keywords.allPriorities')}</option>
                  {KEYWORD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t('keywords.priorityValue', { priority: tEnum('keywordPriority', p) })}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label={t('keywords.aria.filterStatus')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('keywords.allStatuses')}</option>
                  {KEYWORD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {tEnum('keywordStatus', s)}
                    </option>
                  ))}
                </select>
                <select
                  value={kdFilter}
                  onChange={(e) => setKdFilter(e.target.value)}
                  aria-label={t('keywords.aria.filterDifficulty')}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">{t('keywords.allDifficulty')}</option>
                  <option value="easy">{t('keywords.kdRanges.easy')}</option>
                  <option value="medium">{t('keywords.kdRanges.medium')}</option>
                  <option value="hard">{t('keywords.kdRanges.hard')}</option>
                  <option value="none">{t('keywords.kdRanges.none')}</option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-9 rounded-lg px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
                  >
                    {t('keywords.resetFilters')}
                  </button>
                )}
              </>
            }
            emptyTitle={t('keywords.empty.title')}
            emptyDescription={t('keywords.empty.description')}
            emptyActionLabel={t('keywords.addKeyword')}
            onEmptyAction={() => openAddModal(null)}
          />
        </>
      )}

      {/* Add / Edit Keyword Modal */}
      <KeywordFormModal
        open={kwModalOpen}
        onClose={() => setKwModalOpen(false)}
        projectName={activeProject.name}
        currency={settings.currency}
        clusters={projectClusters}
        initialKeyword={editingKeyword}
        defaultClusterId={defaultModalClusterId}
        onSubmit={handleSaveKeyword}
      />

      {/* CSV Import Modal */}
      <KeywordCsvImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        projectName={activeProject.name}
        existingTerms={projectKeywords.map((k) => k.term)}
        onImport={(rows, createMissing) => importKeywords(rows, createMissing)}
      />

      {/* Delete Single Keyword */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteKeyword(deleteTarget.id);
            setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
          }
        }}
        title={t('keywords.deleteDialog.singleTitle')}
        description={
          deleteTarget
            ? t('keywords.deleteDialog.singleDescription', {
                term: deleteTarget.term,
                project: activeProject.name,
              })
            : ''
        }
        confirmLabel={t('keywords.deleteDialog.confirmLabel')}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmDialog
        open={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={() => {
          bulkDeleteKeywords(validSelectedIds);
          setSelectedIds([]);
        }}
        title={t('keywords.deleteDialog.bulkTitle')}
        description={t('keywords.deleteDialog.bulkDescription', {
          count: validSelectedIds.length,
          project: activeProject.name,
        })}
        confirmLabel={t('keywords.deleteDialog.bulkConfirmButton', {
          count: validSelectedIds.length,
        })}
      />
    </div>
  );
};
