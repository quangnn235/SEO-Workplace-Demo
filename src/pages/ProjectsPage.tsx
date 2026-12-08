import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  ExternalLink,
  Globe,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import {
  PROJECT_STATUSES,
  TARGET_COUNTRIES,
  TARGET_LANGUAGES,
  WEBSITE_TYPES,
} from '../data/workspaceConstants';
import { Project, ProjectStatus, WebsiteType } from '../types/seo';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, StatusLabel } from '../components/ui/StateViews';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { ProjectDetailView } from '../components/projects/ProjectDetailView';

interface ProjectFormState {
  name: string;
  websiteUrl: string;
  domain: string;
  description: string;
  status: ProjectStatus;
  targetCountry: string;
  targetLanguage: string;
  industry: string;
  websiteType: WebsiteType;
  competitorWebsitesText: string;
  gscConnected: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  websiteUrl: '',
  domain: '',
  description: '',
  status: 'Active',
  targetCountry: 'United States',
  targetLanguage: 'English',
  industry: '',
  websiteType: 'SEO Agency',
  competitorWebsitesText: '',
  gscConnected: true,
};

function statusTone(status: ProjectStatus) {
  if (status === 'Active') return 'success';
  if (status === 'Needs Review') return 'warning';
  return 'neutral';
}

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    activeProject,
    hasProjects,
    selectedProjectDetailId,
    setSelectedProjectDetailId,
    setActiveProjectId,
    allKeywords,
    allContentItems,
    allIssues,
    createProject,
    updateProject,
    deleteProject,
    resetDemoData,
    settings,
    showToast,
  } = useWorkspace();
  const { t, tEnum, tCountry, tSeoLanguage } = useI18n();

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ProjectFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const detailProject = useMemo(
    () =>
      selectedProjectDetailId
        ? projects.find((p) => p.id === selectedProjectDetailId) ?? null
        : null,
    [projects, selectedProjectDetailId]
  );

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.websiteUrl.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.targetCountry.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchesType = typeFilter === 'All' || p.websiteType === typeFilter;
      const matchesCountry = countryFilter === 'All' || p.targetCountry === countryFilter;
      return matchesSearch && matchesStatus && matchesType && matchesCountry;
    });
  }, [projects, searchQuery, statusFilter, typeFilter, countryFilter]);

  if (detailProject) {
    return (
      <ProjectDetailView
        project={detailProject}
        onBack={() => setSelectedProjectDetailId(null)}
      />
    );
  }

  const openCreateModal = () => {
    setEditingProject(null);
    setForm({
      ...EMPTY_FORM,
      targetCountry: settings.defaultCountry || 'United States',
      targetLanguage: settings.defaultLanguage || 'English',
      websiteType: settings.defaultWebsiteType || 'SaaS',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      websiteUrl: project.websiteUrl,
      domain: project.domain,
      description: project.description,
      status: project.status,
      targetCountry: project.targetCountry,
      targetLanguage: project.targetLanguage,
      industry: project.industry,
      websiteType: project.websiteType,
      competitorWebsitesText: project.competitorWebsites.join(', '),
      gscConnected: project.gscConnected,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleWebsiteUrlChange = (val: string) => {
    const derivedDomain = val
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    setForm((f) => ({
      ...f,
      websiteUrl: val,
      domain: f.domain === '' || !editingProject ? derivedDomain : f.domain,
    }));
    setErrors((err) => ({ ...err, websiteUrl: undefined, domain: undefined }));
  };

  const validateAndSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof ProjectFormState, string>> = {};

    const cleanName = form.name.trim();
    const rawUrl = form.websiteUrl.trim();
    const normalizedUrl = rawUrl
      ? /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : `https://${rawUrl}`
      : form.domain.trim()
      ? `https://${form.domain.trim()}`
      : '';
    const cleanDomain = (form.domain.trim() || normalizedUrl)
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (cleanName.length < 2) {
      nextErrors.name = t('projects.form.errors.nameTooShort');
    }
    if (!normalizedUrl) {
      nextErrors.websiteUrl = t('projects.form.errors.urlRequired');
    }
    if (!cleanDomain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanDomain)) {
      nextErrors.domain = t('projects.form.errors.domainInvalid');
    }
    if (form.industry.trim().length < 2) {
      nextErrors.industry = t('projects.form.errors.industryRequired');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const competitorWebsites = form.competitorWebsitesText
      .split(',')
      .map((s) =>
        s
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/.*$/, '')
      )
      .filter(Boolean);

    const payload = {
      name: cleanName,
      websiteUrl: normalizedUrl,
      domain: cleanDomain,
      description:
        form.description.trim() || t('projects.form.defaultDescription', { name: cleanName }),
      status: form.status,
      targetCountry: form.targetCountry,
      targetLanguage: form.targetLanguage,
      industry: form.industry.trim(),
      websiteType: form.websiteType,
      competitorWebsites,
      gscConnected: form.gscConnected,
    };

    if (editingProject) {
      updateProject(editingProject.id, payload);
    } else {
      createProject(payload);
    }
    setModalOpen(false);
  };

  const handleRequestDelete = (proj: Project) => {
    if (projects.length <= 1) {
      showToast(t('context.toasts.keepAtLeastOneProject'), 'warning');
      return;
    }
    setDeleteTarget(proj);
  };

  const tableColumns: ColumnDef<Project>[] = [
    {
      key: 'name',
      header: t('projects.columns.projectDomain'),
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div>
          <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
            <span>{p.name}</span>
            {p.id === activeProject.id && (
              <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                {t('projects.activeBadge')}
              </span>
            )}
          </div>
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">{p.domain}</div>
        </div>
      ),
    },
    {
      key: 'industry',
      header: t('projects.columns.typeIndustry'),
      render: (p) => (
        <div className="text-xs text-slate-600 dark:text-slate-300">
          {tEnum('websiteType', p.websiteType)} · {p.industry}
        </div>
      ),
    },
    {
      key: 'market',
      header: t('projects.columns.market'),
      render: (p) => (
        <div className="text-xs text-slate-600 dark:text-slate-300">
          {tCountry(p.targetCountry)} ({tSeoLanguage(p.targetLanguage)})
        </div>
      ),
    },
    {
      key: 'status',
      header: t('projects.columns.status'),
      sortable: true,
      sortValue: (p) => p.status,
      render: (p) => (
        <StatusLabel tone={statusTone(p.status)} label={tEnum('projectStatus', p.status)} />
      ),
    },
    {
      key: 'created',
      header: t('projects.columns.created'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.createdAt,
      render: (p) => <span className="tabular-nums text-xs text-slate-500">{p.createdAt}</span>,
    },
    {
      key: 'actions',
      header: t('projects.columns.actions'),
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setSelectedProjectDetailId(p.id)}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-blue-950/30 whitespace-nowrap"
          >
            {t('projects.viewDetails')}
          </button>
          {p.id !== activeProject.id && (
            <button
              type="button"
              onClick={() => setActiveProjectId(p.id)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {t('projects.switchActive')}
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditModal(p)}
            aria-label={t('projects.editAria', { name: p.name })}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleRequestDelete(p)}
            aria-label={t('projects.deleteAria', { name: p.name })}
            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('projects.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('projects.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {t('projects.newProject')}
        </button>
      </div>

      {/* Filters & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('projects.searchPlaceholder')}
              className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t('projects.filterStatusAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">{t('projects.allStatuses')}</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tEnum('projectStatus', s)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t('projects.filterTypeAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">{t('projects.allWebsiteTypes')}</option>
            {WEBSITE_TYPES.map((wt) => (
              <option key={wt} value={wt}>
                {tEnum('websiteType', wt)}
              </option>
            ))}
          </select>

          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            aria-label={t('projects.filterCountryAria')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">{t('projects.allCountries')}</option>
            {TARGET_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {tCountry(c)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'cards'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {t('projects.viewCards')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            {t('projects.viewList')}
          </button>
        </div>
      </div>

      {/* Content */}
      {!hasProjects ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-500">
            <Globe className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('projects.emptyBlankTitle')}
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t('projects.emptyBlankDesc')}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              {t('projects.createFirst')}
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('common.states.restoreDemoData')}
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <DataTable
          data={filteredProjects}
          columns={tableColumns}
          rowKey={(p) => p.id}
          compact={settings.tableDensity === 'compact'}
          onRowClick={(p) => setSelectedProjectDetailId(p.id)}
          emptyTitle={t('projects.emptyTitle')}
          emptyDescription={t('projects.emptyDescriptionTable')}
          emptyActionLabel={t('projects.newProject')}
          onEmptyAction={openCreateModal}
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title={t('projects.emptyTitle')}
          description={t('projects.emptyDescriptionCards')}
          actionLabel={t('projects.newProject')}
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => {
            const isActive = project.id === activeProject.id;
            const kwCount = allKeywords.filter((k) => k.projectId === project.id).length;
            const contentCount = allContentItems.filter((c) => c.projectId === project.id).length;
            const openIssuesCount = allIssues.filter(
              (i) => i.projectId === project.id && i.status !== 'Fixed'
            ).length;

            return (
              <div
                key={project.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors dark:bg-slate-900 ${
                  isActive
                    ? 'border-blue-500 ring-1 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectDetailId(project.id)}
                      className="flex min-w-0 items-center gap-3 text-left"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Globe className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400">
                          {project.name}
                        </h3>
                        <div className="inline-flex items-center gap-1 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                          <span>{project.domain}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </div>
                      </div>
                    </button>

                    <StatusLabel
                      tone={statusTone(project.status)}
                      label={tEnum('projectStatus', project.status)}
                    />
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {project.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{tEnum('websiteType', project.websiteType)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.industry}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tCountry(project.targetCountry)}</span>
                  </div>

                  <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                    {t('projects.competitorsSummary', {
                      count: project.competitorWebsites.length,
                      date: project.createdAt,
                    })}
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 border-y border-slate-100 py-3 text-xs dark:border-slate-800">
                    <div>
                      <div className="text-slate-400">{t('projects.clicksStat')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {(project.organicClicks30d / 1000).toFixed(1)}k
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('projects.keywordsStat')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {kwCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('projects.contentStat')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {contentCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t('projects.issuesStat')}</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {openIssuesCount}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectDetailId(project.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                    >
                      {t('projects.openDetails')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    {isActive ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        <Check className="h-3.5 w-3.5" />
                        {t('projects.activeBadge')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveProjectId(project.id)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                      >
                        {t('projects.switchActive')}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      aria-label={t('projects.editAria', { name: project.name })}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDelete(project)}
                      aria-label={t('projects.deleteAria', { name: project.name })}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? t('projects.form.editTitle') : t('projects.form.createTitle')}
        subtitle={
          editingProject
            ? t('projects.form.editSubtitle', { domain: editingProject.domain })
            : t('projects.form.createSubtitle')
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              form="project-form"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {editingProject ? t('common.actions.saveChanges') : t('common.actions.createProject')}
            </button>
          </>
        }
      >
        <form id="project-form" onSubmit={validateAndSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.projectName')}
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }));
                  setErrors((err) => ({ ...err, name: undefined }));
                }}
                placeholder={t('projects.form.projectNamePlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.industry')}
              </label>
              <input
                type="text"
                value={form.industry}
                onChange={(e) => {
                  setForm((f) => ({ ...f, industry: e.target.value }));
                  setErrors((err) => ({ ...err, industry: undefined }));
                }}
                placeholder={t('projects.form.industryPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {errors.industry && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.industry}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.websiteUrl')}
              </label>
              <input
                type="text"
                value={form.websiteUrl}
                onChange={(e) => handleWebsiteUrlChange(e.target.value)}
                placeholder={t('projects.form.websiteUrlPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {errors.websiteUrl && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.websiteUrl}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.domainLabel')}
              </label>
              <input
                type="text"
                value={form.domain}
                onChange={(e) => {
                  setForm((f) => ({ ...f, domain: e.target.value }));
                  setErrors((err) => ({ ...err, domain: undefined }));
                }}
                placeholder={t('projects.form.domainPlaceholder')}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {errors.domain && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.domain}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.form.description')}
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder={t('projects.form.descriptionPlaceholder')}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.targetCountry')}
              </label>
              <select
                value={form.targetCountry}
                onChange={(e) => setForm((f) => ({ ...f, targetCountry: e.target.value }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TARGET_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {tCountry(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.targetLanguage')}
              </label>
              <select
                value={form.targetLanguage}
                onChange={(e) => setForm((f) => ({ ...f, targetLanguage: e.target.value }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TARGET_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {tSeoLanguage(l)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.websiteType')}
              </label>
              <select
                value={form.websiteType}
                onChange={(e) => setForm((f) => ({ ...f, websiteType: e.target.value as WebsiteType }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {WEBSITE_TYPES.map((wt) => (
                  <option key={wt} value={wt}>
                    {tEnum('websiteType', wt)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('projects.form.status')}
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tEnum('projectStatus', s)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('projects.form.competitors')}
            </label>
            <input
              type="text"
              value={form.competitorWebsitesText}
              onChange={(e) => setForm((f) => ({ ...f, competitorWebsitesText: e.target.value }))}
              placeholder={t('projects.form.competitorsPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.gscConnected}
              onChange={(e) => setForm((f) => ({ ...f, gscConnected: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t('projects.form.gscConnected')}</span>
          </label>
        </form>
      </Modal>

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteProject(deleteTarget.id);
        }}
        title={t('projects.deleteDialog.title')}
        description={
          deleteTarget
            ? t('projects.deleteDialog.description', {
                name: deleteTarget.name,
                domain: deleteTarget.domain,
              })
            : ''
        }
        confirmLabel={t('projects.deleteDialog.confirmLabel')}
      />
    </div>
  );
};
