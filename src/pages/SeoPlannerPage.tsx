import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Edit3,
  FileText,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import {
  ContentItem,
  Project,
  SeoTask,
  TaskPriority,
  TaskStatus,
  TechnicalIssue,
} from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { NoProjectEmptyState } from '../components/ui/StateViews';
import { TaskFormModal, TaskModalSubmitValues } from '../components/planner/TaskFormModal';
import { TaskKanbanBoard } from '../components/planner/TaskKanbanBoard';
import { TaskCalendarView } from '../components/planner/TaskCalendarView';
import {
  isTaskOverdue,
  PRIORITY_WEIGHT,
  priorityTextClass,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../components/planner/plannerConstants';

type ViewMode = 'board' | 'list' | 'calendar';

export const SeoPlannerPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projects,
    allKeywords,
    allContentItems,
    allIssues,
    allCrawlPages,
    allTasks,
    pendingIssueTaskDraft,
    clearPendingIssueTaskDraft,
    addTask,
    updateTask,
    updateTaskStatus,
    deleteTask,
    settings,
  } = useWorkspace();
  const { t, tEnum, formatNumber } = useI18n();

  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [projectScope, setProjectScope] = useState<'active' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [linkFilter, setLinkFilter] = useState<'all' | 'issue' | 'content'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<SeoTask | null>(null);
  const [issueDraftForModal, setIssueDraftForModal] = useState<TechnicalIssue | null>(null);
  const [presetDueDate, setPresetDueDate] = useState<string | null>(null);
  const [presetStatus, setPresetStatus] = useState<TaskStatus | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SeoTask | null>(null);

  useEffect(() => {
    if (pendingIssueTaskDraft) {
      setEditingTask(null);
      setPresetDueDate(null);
      setPresetStatus(null);
      setIssueDraftForModal(pendingIssueTaskDraft);
      setModalOpen(true);
    }
  }, [pendingIssueTaskDraft]);

  useEffect(() => {
    setDeleteTarget(null);
    if (!pendingIssueTaskDraft) {
      setModalOpen(false);
      setEditingTask(null);
    }
  }, [activeProject.id, pendingIssueTaskDraft]);

  const projectsById = useMemo(
    () => new Map<string, Project>(projects.map((p) => [p.id, p])),
    [projects]
  );
  const contentById = useMemo(
    () => new Map<string, ContentItem>(allContentItems.map((c) => [c.id, c])),
    [allContentItems]
  );
  const issueById = useMemo(
    () => new Map<string, TechnicalIssue>(allIssues.map((i) => [i.id, i])),
    [allIssues]
  );

  const scopedTasks = useMemo(() => {
    if (projectScope === 'all') return allTasks;
    return allTasks.filter((task) => task.projectId === activeProject.id);
  }, [allTasks, projectScope, activeProject.id]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedTasks.filter((task) => {
      if (statusFilter !== 'All' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
      if (linkFilter === 'issue' && !task.relatedIssueId) return false;
      if (linkFilter === 'content' && !task.relatedContentId) return false;
      if (q) {
        const linkedContentTitle = task.relatedContentId
          ? contentById.get(task.relatedContentId)?.title.toLowerCase() ?? ''
          : '';
        const linkedIssueTitle = task.relatedIssueId
          ? issueById.get(task.relatedIssueId)?.title.toLowerCase() ?? ''
          : '';
        const projectName = projectsById.get(task.projectId)?.name.toLowerCase() ?? '';
        const matches =
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.relatedUrl.toLowerCase().includes(q) ||
          task.relatedKeyword.toLowerCase().includes(q) ||
          linkedContentTitle.includes(q) ||
          linkedIssueTitle.includes(q) ||
          projectName.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    scopedTasks,
    statusFilter,
    priorityFilter,
    categoryFilter,
    linkFilter,
    searchQuery,
    contentById,
    issueById,
    projectsById,
  ]);

  const stats = useMemo(() => {
    const open = scopedTasks.filter((task) => task.status !== 'Done' && task.status !== 'Cancelled');
    const inProgress = scopedTasks.filter((task) => task.status === 'In Progress').length;
    const criticalHigh = open.filter(
      (task) => task.priority === 'Critical' || task.priority === 'High'
    ).length;
    const done = scopedTasks.filter((task) => task.status === 'Done').length;
    const overdue = scopedTasks.filter((task) => isTaskOverdue(task.dueDate, task.status)).length;
    return {
      total: scopedTasks.length,
      open: open.length,
      inProgress,
      criticalHigh,
      done,
      overdue,
    };
  }, [scopedTasks]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    linkFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setLinkFilter('all');
  };

  const openCreateModal = (options?: { dueDate?: string; status?: TaskStatus }) => {
    setEditingTask(null);
    setIssueDraftForModal(null);
    setPresetDueDate(options?.dueDate ?? null);
    setPresetStatus(options?.status ?? null);
    setModalOpen(true);
  };

  const openEditModal = (task: SeoTask) => {
    setEditingTask(task);
    setIssueDraftForModal(null);
    setPresetDueDate(null);
    setPresetStatus(null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingTask(null);
    setIssueDraftForModal(null);
    setPresetDueDate(null);
    setPresetStatus(null);
    if (pendingIssueTaskDraft) {
      clearPendingIssueTaskDraft();
    }
  };

  const handleSubmitModal = (values: TaskModalSubmitValues) => {
    if (editingTask) {
      updateTask(editingTask.id, {
        projectId: values.projectId,
        title: values.title,
        description: values.description,
        category: values.category,
        priority: values.priority,
        status: values.status,
        dueDate: values.dueDate,
        relatedUrl: values.relatedUrl,
        relatedKeyword: values.relatedKeyword,
        relatedContentId: values.relatedContentId,
        relatedIssueId: values.relatedIssueId,
        linkedRef: values.relatedUrl || values.relatedKeyword,
      });
    } else {
      addTask({
        projectId: values.projectId,
        title: values.title,
        description: values.description,
        category: values.category,
        priority: values.priority,
        status: presetStatus && !issueDraftForModal ? presetStatus : values.status,
        dueDate: values.dueDate,
        relatedUrl: values.relatedUrl,
        relatedKeyword: values.relatedKeyword,
        relatedContentId: values.relatedContentId,
        relatedIssueId: values.relatedIssueId,
        linkedRef: values.relatedUrl || values.relatedKeyword,
        assignee: settings.profileName,
      });
    }
    handleCloseModal();
  };

  const columns: ColumnDef<SeoTask>[] = [
    {
      key: 'title',
      header: t('planner.columns.task'),
      sortable: true,
      sortValue: (task) => task.title,
      render: (task) => {
        const project = projectsById.get(task.projectId);
        const content = task.relatedContentId ? contentById.get(task.relatedContentId) : undefined;
        const issue = task.relatedIssueId ? issueById.get(task.relatedIssueId) : undefined;

        return (
          <div className="min-w-[240px] max-w-md">
            <button
              type="button"
              onClick={() => openEditModal(task)}
              className="text-left font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
            >
              {task.title}
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {projectScope === 'all' && project && (
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {project.name}
                </span>
              )}
              {task.relatedUrl && (
                <span className="font-mono text-blue-600 dark:text-blue-400">{task.relatedUrl}</span>
              )}
              {task.relatedKeyword && (
                <span>{t('planner.row.kwPrefix', { term: task.relatedKeyword })}</span>
              )}
              {issue && (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  {issue.title}
                </span>
              )}
              {content && (
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <FileText className="h-3 w-3" />
                  {content.title}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: t('planner.columns.category'),
      sortable: true,
      sortValue: (task) => task.category,
      render: (task) => (
        <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {tEnum('taskCategory', task.category)}
        </span>
      ),
    },
    {
      key: 'priority',
      header: t('planner.columns.priority'),
      sortable: true,
      sortValue: (task) => PRIORITY_WEIGHT[task.priority],
      render: (task) => (
        <select
          value={task.priority}
          onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
          aria-label={t('planner.row.changePriorityAria', { title: task.title })}
          className={`h-8 rounded-md border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 ${priorityTextClass(
            task.priority
          )}`}
        >
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {tEnum('taskPriority', p)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'status',
      header: t('planner.columns.status'),
      sortable: true,
      sortValue: (task) => task.status,
      render: (task) => (
        <select
          value={task.status}
          onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}
          aria-label={t('planner.row.changeStatusAria', { title: task.title })}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {tEnum('taskStatus', s)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'dueDate',
      header: t('planner.columns.deadline'),
      sortable: true,
      sortValue: (task) => task.dueDate,
      render: (task) => {
        const overdue = isTaskOverdue(task.dueDate, task.status);
        return (
          <div className="flex flex-col items-start gap-0.5">
            <input
              type="date"
              value={task.dueDate}
              onChange={(e) => {
                if (e.target.value) updateTask(task.id, { dueDate: e.target.value });
              }}
              aria-label={t('planner.row.setDeadlineAria', { title: task.title })}
              className={`h-8 rounded-md border bg-white px-2 text-xs tabular-nums dark:bg-slate-800 ${
                overdue
                  ? 'border-red-300 font-semibold text-red-600 dark:border-red-800 dark:text-red-400'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            />
            {overdue && (
              <span className="text-[10px] font-medium text-red-600 dark:text-red-400">
                {t('planner.row.overdue')}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      header: t('planner.columns.created'),
      align: 'right',
      sortable: true,
      sortValue: (task) => task.createdAt,
      render: (task) => (
        <span className="tabular-nums text-xs text-slate-400 whitespace-nowrap">
          {task.createdAt}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (task) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEditModal(task)}
            aria-label={t('planner.row.editTaskAria', { title: task.title })}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(task)}
            aria-label={t('planner.row.deleteTaskAria', { title: task.title })}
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
        moduleName={t('planner.heading')}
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
            {t('planner.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {projectScope === 'active'
              ? t('planner.subtitleActive', { name: activeProject.name })
              : t('planner.subtitleAll', { count: projects.length })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Project Scope Switch */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setProjectScope('active')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                projectScope === 'active'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t('planner.scope.activeProject')}
            </button>
            <button
              type="button"
              onClick={() => setProjectScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                projectScope === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t('planner.scope.allProjects')}
            </button>
          </div>

          {/* View Mode Toggle: Kanban | List | Calendar */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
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
              {t('planner.views.kanban')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              {t('planner.views.list')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'calendar'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              {t('planner.views.calendar')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('planner.newTask')}
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('planner.stats.totalTasks')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(stats.total)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('planner.stats.openQueue')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(stats.open)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('planner.stats.inProgress')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            {formatNumber(stats.inProgress)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('planner.stats.criticalHigh')}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
            {formatNumber(stats.criticalHigh)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('planner.stats.completed')}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatNumber(stats.done)}
            </span>
            {stats.overdue > 0 && (
              <span className="text-xs font-medium tabular-nums text-red-600 dark:text-red-400">
                {t('planner.stats.overdueCount', { count: stats.overdue })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Unified Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('planner.filters.searchPlaceholder')}
              className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t('planner.filters.statusAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">{t('planner.filters.allStatuses')}</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tEnum('taskStatus', s)}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label={t('planner.filters.priorityAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">{t('planner.filters.allPriorities')}</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {tEnum('taskPriority', p)}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t('planner.filters.categoryAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">{t('planner.filters.allCategories')}</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {tEnum('taskCategory', c)}
              </option>
            ))}
          </select>

          <select
            value={linkFilter}
            onChange={(e) => setLinkFilter(e.target.value as 'all' | 'issue' | 'content')}
            aria-label={t('planner.filters.linkAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">{t('planner.filters.allLinks')}</option>
            <option value="issue">{t('planner.filters.linkedIssue')}</option>
            <option value="content">{t('planner.filters.linkedContent')}</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
              {t('common.actions.reset')}
            </button>
          )}
        </div>

        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {t('planner.filters.shownCount', {
            shown: filteredTasks.length,
            total: scopedTasks.length,
          })}
        </span>
      </div>

      {/* Active View */}
      {viewMode === 'board' && (
        <TaskKanbanBoard
          tasks={filteredTasks}
          projectsById={projectsById}
          contentById={contentById}
          issueById={issueById}
          showProjectName={projectScope === 'all'}
          onEditTask={openEditModal}
          onDeleteTask={setDeleteTarget}
          onChangeStatus={updateTaskStatus}
          onChangePriority={(id, priority) => updateTask(id, { priority })}
          onCreateInStatus={(status) => openCreateModal({ status })}
        />
      )}

      {viewMode === 'list' && (
        <DataTable
          key={`${activeProject.id}-${projectScope}`}
          data={filteredTasks}
          columns={columns}
          rowKey={(task) => task.id}
          compact={settings.tableDensity === 'compact'}
          emptyTitle={t('planner.empty.title')}
          emptyDescription={t('planner.empty.description')}
          emptyActionLabel={hasActiveFilters ? t('common.actions.resetFilters') : t('planner.newTask')}
          onEmptyAction={hasActiveFilters ? clearFilters : () => openCreateModal()}
        />
      )}

      {viewMode === 'calendar' && (
        <TaskCalendarView
          tasks={filteredTasks}
          projectsById={projectsById}
          showProjectName={projectScope === 'all'}
          onEditTask={openEditModal}
          onCreateForDate={(isoDate) => openCreateModal({ dueDate: isoDate })}
          onRescheduleTask={(taskId, newDueDate) => updateTask(taskId, { dueDate: newDueDate })}
        />
      )}

      {/* Task Form Modal */}
      <TaskFormModal
        open={modalOpen}
        editingTask={editingTask}
        initialIssueDraft={issueDraftForModal}
        initialDueDate={presetDueDate}
        activeProjectId={activeProject.id}
        projects={projects}
        allKeywords={allKeywords}
        allContentItems={allContentItems}
        allIssues={allIssues}
        allCrawlPages={allCrawlPages}
        onClose={handleCloseModal}
        onSubmit={handleSubmitModal}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
        }}
        title={t('planner.deleteDialog.title')}
        description={
          deleteTarget
            ? t('planner.deleteDialog.description', { title: deleteTarget.title })
            : ''
        }
        confirmLabel={t('planner.deleteDialog.confirmLabel')}
      />
    </div>
  );
};

