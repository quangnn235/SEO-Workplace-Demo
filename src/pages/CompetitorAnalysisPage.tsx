import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import { Competitor, CompetitorGapKeyword } from '../types/seo';
import { ColumnDef, DataTable } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, NoProjectEmptyState } from '../components/ui/StateViews';

export const CompetitorAnalysisPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    setActivePage,
    resetDemoData,
    projectCompetitors,
    projectCompetitorGaps,
    projectKeywords,
    addCompetitor,
    deleteCompetitor,
    importGapKeywordToResearch,
    settings,
  } = useWorkspace();
  const { t, tEnum, formatNumber } = useI18n();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [dr, setDr] = useState('72');
  const [traffic, setTraffic] = useState('185000');
  const [keywords, setKeywords] = useState('19400');
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Competitor | null>(null);

  useEffect(() => {
    setModalOpen(false);
    setFormError('');
    setDeleteTarget(null);
  }, [activeProject.id]);

  const comparisonChartData = useMemo(() => {
    const ourRow = {
      name: activeProject.name,
      traffic: activeProject.organicClicks30d,
      keywords: projectKeywords.length * 120,
    };
    return [
      ourRow,
      ...projectCompetitors.map((c) => ({
        name: c.name,
        traffic: c.estMonthlyTraffic,
        keywords: c.rankingKeywords,
      })),
    ];
  }, [activeProject, projectKeywords.length, projectCompetitors]);

  const handleCreateCompetitor = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (name.trim().length < 2) {
      setFormError(t('competitors.modal.errors.nameRequired'));
      return;
    }
    if (!cleanDomain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanDomain)) {
      setFormError(t('competitors.modal.errors.invalidDomain'));
      return;
    }
    addCompetitor({
      name: name.trim(),
      domain: cleanDomain,
      domainRating: Math.min(100, Math.max(1, Number(dr) || 65)),
      estMonthlyTraffic: Math.max(100, Number(traffic) || 120000),
      rankingKeywords: Math.max(10, Number(keywords) || 14000),
      commonKeywords: 640,
      visibilityShare: 18,
    });
    setModalOpen(false);
    setName('');
    setDomain('');
    setFormError('');
  };

  const gapColumns: ColumnDef<CompetitorGapKeyword>[] = [
    {
      key: 'term',
      header: t('competitors.gapSection.columns.term'),
      sortable: true,
      sortValue: (g) => g.term,
      render: (g) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100">{g.term}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {tEnum('searchIntent', g.intent)}
          </div>
        </div>
      ),
    },
    {
      key: 'volume',
      header: t('competitors.gapSection.columns.volume'),
      align: 'right',
      sortable: true,
      sortValue: (g) => g.searchVolume,
      render: (g) => (
        <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
          {formatNumber(g.searchVolume)}
        </span>
      ),
    },
    {
      key: 'kd',
      header: t('competitors.gapSection.columns.kd'),
      align: 'right',
      sortable: true,
      sortValue: (g) => g.difficulty,
      render: (g) => <span className="tabular-nums text-slate-700 dark:text-slate-300">{g.difficulty}</span>,
    },
    {
      key: 'competitor',
      header: t('competitors.gapSection.columns.competitor'),
      render: (g) => (
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-mono">{g.competitorDomain}</span> ·{' '}
          <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            #{g.competitorRank}
          </span>
        </div>
      ),
    },
    {
      key: 'ourRank',
      header: t('competitors.gapSection.columns.ourRank'),
      align: 'right',
      sortable: true,
      sortValue: (g) => g.ourRank ?? 999,
      render: (g) => (
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {g.ourRank ? `#${g.ourRank}` : t('competitors.gapSection.notRanking')}
        </span>
      ),
    },
    {
      key: 'action',
      header: t('competitors.gapSection.columns.action'),
      align: 'right',
      render: (g) =>
        g.addedToResearch ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            {t('competitors.gapSection.inKeywordList')}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => importGapKeywordToResearch(g.id)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('competitors.gapSection.addToResearch')}
          </button>
        ),
    },
  ];

  if (!hasProjects) {
    return (
      <NoProjectEmptyState
        moduleName={t('competitors.heading')}
        onGoToProjects={() => setActivePage('projects')}
        onRestoreDemo={resetDemoData}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t('competitors.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('competitors.subtitle', { domain: activeProject.domain })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('competitors.addCompetitor')}
        </button>
      </div>

      {/* Competitor Cards + Chart */}
      {projectCompetitors.length === 0 ? (
        <EmptyState
          title={t('competitors.emptyTitle')}
          description={t('competitors.emptyDescription', { domain: activeProject.domain })}
          actionLabel={t('competitors.addCompetitor')}
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {projectCompetitors.map((comp) => (
              <div
                key={comp.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{comp.name}</span>
                    <span className="font-mono text-xs text-slate-400">{comp.domain}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{t('competitors.cardStats.dr', { dr: comp.domainRating })}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t('competitors.cardStats.visits', {
                        count: (comp.estMonthlyTraffic / 1000).toFixed(0),
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t('competitors.cardStats.sharedKws', {
                        count: formatNumber(comp.commonKeywords),
                      })}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(comp)}
                  aria-label={t('competitors.cardStats.removeAria', { name: comp.name })}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('competitors.chart.title')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('competitors.chart.subtitle', { name: activeProject.name })}
                </p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(val) => [formatNumber(Number(val)), t('competitors.chart.seriesName')]}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Bar
                    dataKey="traffic"
                    name={t('competitors.chart.seriesName')}
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Keyword Gap Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('competitors.gapSection.heading')}
        </h2>
        <DataTable
          key={activeProject.id}
          data={projectCompetitorGaps}
          columns={gapColumns}
          rowKey={(g) => g.id}
          compact={settings.tableDensity === 'compact'}
          searchPlaceholder={t('competitors.gapSection.searchPlaceholder')}
          searchFilter={(g, q) =>
            g.term.toLowerCase().includes(q) || g.competitorDomain.toLowerCase().includes(q)
          }
          emptyTitle={t('competitors.gapSection.emptyTitle')}
          emptyDescription={t('competitors.gapSection.emptyDescription')}
        />
      </div>

      {/* Add Competitor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('competitors.modal.title')}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              form="add-comp-form"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('competitors.addCompetitor')}
            </button>
          </>
        }
      >
        <form id="add-comp-form" onSubmit={handleCreateCompetitor} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('competitors.modal.nameLabel')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError('');
              }}
              placeholder={t('competitors.modal.namePlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('competitors.modal.domainLabel')}
            </label>
            <input
              type="text"
              value={domain}
              onChange={(e) => {
                setDomain(e.target.value);
                setFormError('');
              }}
              placeholder={t('competitors.modal.domainPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('competitors.modal.drLabel')}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={dr}
                onChange={(e) => setDr(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('competitors.modal.trafficLabel')}
              </label>
              <input
                type="number"
                min={0}
                value={traffic}
                onChange={(e) => setTraffic(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('competitors.modal.keywordsLabel')}
              </label>
              <input
                type="number"
                min={0}
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCompetitor(deleteTarget.id);
        }}
        title={t('competitors.deleteDialog.title')}
        description={
          deleteTarget
            ? t('competitors.deleteDialog.description', {
                name: deleteTarget.name,
                domain: deleteTarget.domain,
              })
            : ''
        }
        confirmLabel={t('competitors.deleteDialog.confirmLabel')}
      />
    </div>
  );
};

