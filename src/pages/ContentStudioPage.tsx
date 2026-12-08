import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  FileText,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  ContentItem,
  ContentPriority,
  ContentStatus,
} from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { NoProjectEmptyState, StatusLabel } from '../components/ui/StateViews';
import { ContentFormModal } from '../components/content/ContentFormModal';
import { ContentBriefModal } from '../components/content/ContentBriefModal';
import { useI18n } from '../i18n/I18nContext';
import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  contentPriorityStyle,
  contentStatusTone,
} from '../components/content/contentConstants';

const PRIORITY_ORDER: Record<ContentPriority, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export const ContentStudioPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projectContentItems,
    projectKeywords,
    projectClusters,
    projectMappings,
    addContentItem,
    updateContentItem,
    deleteContentItem,
    settings,
  } = useWorkspace();
  const { t, tEnum, formatNumber } = useI18n();

  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [boardQuery, setBoardQuery] = useState('');

  // Create / Edit / From-Keyword Modal
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'from-keyword'>('create');
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [presetStatus, setPresetStatus] = useState<ContentStatus>('Idea');

  // Detailed Brief Editor Modal
  const [briefItemId, setBriefItemId] = useState<string | null>(null);
  const briefItem = useMemo(
    () => projectContentItems.find((c) => c.id === briefItemId) ?? null,
    [projectContentItems, briefItemId]
  );

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  useEffect(() => {
    setBriefItemId(null);
    setFormOpen(false);
    setEditingItem(null);
    setDeleteTarget(null);
  }, [activeProject.id]);

  const clusterNameById = useMemo(
    () => new Map(projectClusters.map((c) => [c.id, c.name])),
    [projectClusters]
  );

  const keywordClusterByTerm = useMemo(
    () =>
      new Map(
        projectKeywords.map((k) => [k.term.trim().toLowerCase(), k.clusterId])
      ),
    [projectKeywords]
  );

  const getClusterName = (item: ContentItem): string => {
    const resolvedId =
      item.clusterId ?? keywordClusterByTerm.get(item.targetKeyword.trim().toLowerCase()) ?? null;
    if (!resolvedId) return t('content.row.ungrouped');
    return clusterNameById.get(resolvedId) ?? t('content.row.ungrouped');
  };

  const suggestedInternalUrls = useMemo(() => {
    const urls = new Set<string>();
    projectMappings.forEach((m) => {
      if (m.targetUrl) urls.add(m.targetUrl);
    });
    projectContentItems.forEach((c) => {
      if (c.slug) urls.add(c.slug);
    });
    projectKeywords.forEach((k) => {
      if (k.targetUrl) urls.add(k.targetUrl);
    });
    return Array.from(urls).sort();
  }, [projectMappings, projectContentItems, projectKeywords]);

  const filteredTableData = useMemo(() => {
    return projectContentItems.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (typeFilter !== 'All' && c.contentType !== typeFilter) return false;
      return true;
    });
  }, [projectContentItems, statusFilter, typeFilter]);

  const filteredBoardData = useMemo(() => {
    const q = boardQuery.trim().toLowerCase();
    return projectContentItems.filter((c) => {
      if (typeFilter !== 'All' && c.contentType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.targetKeyword.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.assignee.toLowerCase().includes(q) ||
        getClusterName(c).toLowerCase().includes(q)
      );
    });
  }, [projectContentItems, typeFilter, boardQuery, clusterNameById, keywordClusterByTerm]);

  const summary = useMemo(() => {
    const total = projectContentItems.length;
    const ideas = projectContentItems.filter((c) => c.status === 'Idea').length;
    const inProgress = projectContentItems.filter(
      (c) =>
        c.status === 'Brief' ||
        c.status === 'Writing' ||
        c.status === 'Review' ||
        c.status === 'Updating'
    ).length;
    const published = projectContentItems.filter((c) => c.status === 'Published').length;
    return { total, ideas, inProgress, published };
  }, [projectContentItems]);

  const openCreateModal = (mode: 'create' | 'from-keyword', status: ContentStatus = 'Idea') => {
    setFormMode(mode);
    setEditingItem(null);
    setPresetStatus(status);
    setFormOpen(true);
  };

  const openEditModal = (item: ContentItem) => {
    setFormMode('edit');
    setEditingItem(item);
    setFormOpen(true);
  };

  const columns: ColumnDef<ContentItem>[] = [
    {
      key: 'title',
      header: t('content.columns.title'),
      sortable: true,
      sortValue: (c) => c.title,
      render: (c) => (
        <div className="min-w-[220px] max-w-xs">
          <div className="font-medium text-slate-900 dark:text-slate-100">{c.title}</div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400 tabular-nums">
            <span>{t('content.row.sectionsCount', { count: c.outline.length })}</span>
            <span>·</span>
            <span>
              {t('content.row.wordRatio', {
                current: formatNumber(c.currentWordCount),
                target: formatNumber(c.targetWordCount),
              })}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'primaryKeyword',
      header: t('content.columns.primaryKeyword'),
      sortable: true,
      sortValue: (c) => c.targetKeyword,
      render: (c) => (
        <div className="min-w-[160px]">
          <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {c.targetKeyword}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {tEnum('searchIntent', c.searchIntent)}
            {c.secondaryKeywords.length > 0
              ? t('content.row.secondarySuffix', { count: c.secondaryKeywords.length })
              : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'keywordGroup',
      header: t('content.columns.keywordGroup'),
      sortable: true,
      sortValue: (c) => getClusterName(c),
      render: (c) => {
        const ungroupedLabel = t('content.row.ungrouped');
        const name = getClusterName(c);
        return (
          <span
            className={`text-xs whitespace-nowrap ${
              name === ungroupedLabel
                ? 'text-slate-400'
                : 'font-medium text-slate-700 dark:text-slate-300'
            }`}
          >
            {name}
          </span>
        );
      },
    },
    {
      key: 'contentType',
      header: t('content.columns.contentType'),
      sortable: true,
      sortValue: (c) => c.contentType,
      render: (c) => (
        <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {tEnum('contentType', c.contentType)}
        </span>
      ),
    },
    {
      key: 'targetUrl',
      header: t('content.columns.targetUrl'),
      sortable: true,
      sortValue: (c) => c.slug,
      render: (c) => (
        <span className="block max-w-[180px] truncate font-mono text-xs text-slate-600 dark:text-slate-400">
          {c.slug}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('content.columns.status'),
      sortable: true,
      sortValue: (c) => CONTENT_STATUSES.indexOf(c.status),
      render: (c) => (
        <div onClick={(e) => e.stopPropagation()} className="min-w-[115px]">
          <select
            value={c.status}
            onChange={(e) =>
              updateContentItem(c.id, { status: e.target.value as ContentStatus })
            }
            aria-label={t('content.row.changeStatusAria', { title: c.title })}
            className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {CONTENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tEnum('contentStatus', s)}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      key: 'priority',
      header: t('content.columns.priority'),
      sortable: true,
      sortValue: (c) => PRIORITY_ORDER[c.priority],
      render: (c) => (
        <span
          className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${contentPriorityStyle(
            c.priority
          )}`}
        >
          {tEnum('contentPriority', c.priority)}
        </span>
      ),
    },
    {
      key: 'assignee',
      header: t('content.columns.assignee'),
      sortable: true,
      sortValue: (c) => c.assignee,
      render: (c) => (
        <span className="text-xs text-slate-700 whitespace-nowrap dark:text-slate-300">
          {c.assignee}
        </span>
      ),
    },
    {
      key: 'deadline',
      header: t('content.columns.deadline'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.dueDate,
      render: (c) => (
        <span className="tabular-nums text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
          {c.dueDate || '—'}
        </span>
      ),
    },
    {
      key: 'publishedDate',
      header: t('content.columns.publishedDate'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.publishedDate ?? '',
      render: (c) => (
        <span className="tabular-nums text-xs text-slate-500 whitespace-nowrap dark:text-slate-400">
          {c.publishedDate ?? '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('content.columns.actions'),
      align: 'right',
      render: (c) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setBriefItemId(c.id)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5" />
            {t('content.row.briefButton')}
          </button>
          <button
            type="button"
            onClick={() => openEditModal(c)}
            aria-label={t('content.row.editAria', { title: c.title })}
            title={t('content.row.editTooltip')}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(c)}
            aria-label={t('content.row.deleteAria', { title: c.title })}
            title={t('content.row.deleteTooltip')}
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
        moduleName={t('content.heading')}
        onGoToProjects={() => setActivePage('projects')}
        onRestoreDemo={resetDemoData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('content.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('content.subtitle', { project: activeProject.name })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              {t('content.views.list')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'board'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              {t('content.views.kanban')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal('from-keyword', 'Brief')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            {t('content.createFromKeyword')}
          </button>

          <button
            type="button"
            onClick={() => openCreateModal('create', 'Idea')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('content.newContent')}
          </button>
        </div>
      </div>

      {/* Compact Pipeline Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('content.summary.totalPlanned')}
          </div>
          <div className="mt-1 font-display text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(summary.total)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('content.summary.inActiveWorkflow')}
          </div>
          <div className="mt-1 font-display text-lg font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {formatNumber(summary.inProgress)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('content.summary.publishedPages')}
          </div>
          <div className="mt-1 font-display text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatNumber(summary.published)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('content.summary.backlogIdeas')}
          </div>
          <div className="mt-1 font-display text-lg font-semibold tabular-nums text-slate-700 dark:text-slate-300">
            {formatNumber(summary.ideas)}
          </div>
        </div>
      </div>

      {/* List View or Kanban View */}
      {viewMode === 'table' ? (
        <DataTable
          key={activeProject.id}
          data={filteredTableData}
          columns={columns}
          rowKey={(c) => c.id}
          compact={settings.tableDensity === 'compact'}
          onRowClick={(c) => setBriefItemId(c.id)}
          searchPlaceholder={t('content.filters.searchPlaceholder')}
          searchFilter={(c, q) =>
            c.title.toLowerCase().includes(q) ||
            c.targetKeyword.toLowerCase().includes(q) ||
            c.secondaryKeywords.some((s) => s.toLowerCase().includes(q)) ||
            c.slug.toLowerCase().includes(q) ||
            c.assignee.toLowerCase().includes(q) ||
            getClusterName(c).toLowerCase().includes(q)
          }
          filterControls={
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={t('content.filters.statusAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('content.filters.allStatuses')}</option>
                {CONTENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('contentStatus', s)}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label={t('content.filters.typeAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('content.filters.allTypes')}</option>
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {tEnum('contentType', ct)}
                  </option>
                ))}
              </select>
            </>
          }
          emptyTitle={t('content.empty.title')}
          emptyDescription={t('content.empty.description')}
          emptyActionLabel={t('content.empty.actionLabel')}
          onEmptyAction={() => openCreateModal('from-keyword', 'Brief')}
        />
      ) : (
        <div className="space-y-4">
          {/* Kanban Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={boardQuery}
                  onChange={(e) => setBoardQuery(e.target.value)}
                  placeholder={t('content.filters.boardSearchPlaceholder')}
                  className="h-9 w-60 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label={t('content.filters.boardTypeAria')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="All">{t('content.filters.allTypes')}</option>
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {tEnum('contentType', ct)}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('content.filters.boardHint')}
            </span>
          </div>

          {/* 7-Stage Horizontal Kanban Board */}
          <div className="flex gap-3.5 overflow-x-auto pb-3">
            {CONTENT_STATUSES.map((stage) => {
              const stageLabel = tEnum('contentStatus', stage);
              const items = filteredBoardData.filter((c) => c.status === stage);
              return (
                <div
                  key={stage}
                  className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <StatusLabel tone={contentStatusTone(stage)} label={stageLabel} />
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {items.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCreateModal('create', stage)}
                      title={t('content.kanban.addItemAria', { stage: stageLabel })}
                      aria-label={t('content.kanban.addItemAria', { stage: stageLabel })}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {items.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 px-3 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
                        {t('content.kanban.emptyStage', { stage: stageLabel })}
                      </div>
                    ) : (
                      items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {tEnum('contentType', item.contentType)}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${contentPriorityStyle(
                                item.priority
                              )}`}
                            >
                              {tEnum('contentPriority', item.priority)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setBriefItemId(item.id)}
                            className="block text-left text-sm font-medium leading-snug text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {item.title}
                          </button>

                          <div className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                            {item.targetKeyword}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                            {item.slug}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <span className="truncate">{item.assignee}</span>
                            <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                              <Calendar className="h-3 w-3" />
                              {item.status === 'Published' && item.publishedDate
                                ? item.publishedDate
                                : item.dueDate}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1.5">
                            <select
                              value={item.status}
                              onChange={(e) =>
                                updateContentItem(item.id, {
                                  status: e.target.value as ContentStatus,
                                })
                              }
                              aria-label={t('content.kanban.moveStageAria', {
                                title: item.title,
                              })}
                              className="h-7 flex-1 rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {CONTENT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {tEnum('contentStatus', s)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={t('content.row.editAria', { title: item.title })}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={t('content.row.deleteAria', { title: item.title })}
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit / Create-from-Keyword Modal */}
      <ContentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        mode={formMode}
        initialItem={editingItem}
        presetStatus={presetStatus}
        projectName={activeProject.name}
        defaultAssignee={settings.profileName}
        projectKeywords={projectKeywords}
        projectClusters={projectClusters}
        existingContentItems={projectContentItems}
        onSaveCreate={(payload, openBriefAfter) => {
          const created = addContentItem(payload);
          if (openBriefAfter) {
            setBriefItemId(created.id);
          }
        }}
        onSaveEdit={(id, updates) => updateContentItem(id, updates)}
      />

      {/* Detailed Content Brief Editor Modal */}
      <ContentBriefModal
        item={briefItem}
        onClose={() => setBriefItemId(null)}
        projectDomain={activeProject.domain}
        projectClusters={projectClusters}
        projectKeywords={projectKeywords}
        suggestedInternalUrls={suggestedInternalUrls}
        onSave={(id, updates) => updateContentItem(id, updates)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteContentItem(deleteTarget.id);
        }}
        title={t('content.deleteDialog.title')}
        description={
          deleteTarget
            ? t('content.deleteDialog.description', {
                title: deleteTarget.title,
                project: activeProject.name,
              })
            : ''
        }
        confirmLabel={t('content.deleteDialog.confirmLabel')}
      />
    </div>
  );
};
