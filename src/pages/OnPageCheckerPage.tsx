import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Save,
  Search,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import { OnPageProfile } from '../types/seo';
import { NoProjectEmptyState } from '../components/ui/StateViews';

interface CheckResult {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export const OnPageCheckerPage: React.FC = () => {
  const {
    activeProject,
    hasProjects,
    resetDemoData,
    projectOnPageProfiles,
    projectCrawlPages,
    saveOnPageProfile,
    addTask,
    setActivePage,
    settings,
  } = useWorkspace();
  const { t, formatNumber } = useI18n();

  const defaultProfile: OnPageProfile = useMemo(() => {
    if (projectOnPageProfiles.length > 0) return projectOnPageProfiles[0];
    const firstUrl = projectCrawlPages[0]?.url ?? '/';
    return {
      id: `op-${activeProject.id}`,
      projectId: activeProject.id,
      url: firstUrl,
      targetKeyword: activeProject.name.toLowerCase(),
      titleTag: t('onpage.defaultTemplates.titleTag', { name: activeProject.name }),
      metaDescription: t('onpage.defaultTemplates.metaDescription', { name: activeProject.name }),
      h1: t('onpage.defaultTemplates.h1', { name: activeProject.name }),
      h2List: [
        t('onpage.defaultTemplates.h2List.a'),
        t('onpage.defaultTemplates.h2List.b'),
        t('onpage.defaultTemplates.h2List.c'),
      ],
      wordCount: 950,
      internalLinksCount: 5,
      externalLinksCount: 2,
      imagesTotal: 4,
      imagesWithAlt: 4,
      hasSchema: true,
      hasCanonical: true,
      keywordInFirstParagraph: true,
      lastChecked: '2026-12-06',
    };
  }, [projectOnPageProfiles, projectCrawlPages, activeProject, t]);

  const [selectedProfileId, setSelectedProfileId] = useState<string>(defaultProfile.id);
  const [form, setForm] = useState<OnPageProfile>(defaultProfile);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    setSelectedProfileId(defaultProfile.id);
    setForm(defaultProfile);
    setUrlError('');
  }, [defaultProfile]);

  const handleSelectProfile = (id: string) => {
    setSelectedProfileId(id);
    setUrlError('');
    const found = projectOnPageProfiles.find((p) => p.id === id);
    if (found) setForm(found);
  };

  const checks: CheckResult[] = useMemo(() => {
    const kw = form.targetKeyword.trim().toLowerCase();
    const titleLen = form.titleTag.trim().length;
    const descLen = form.metaDescription.trim().length;
    const titleHasKw = kw ? form.titleTag.toLowerCase().includes(kw) : false;
    const descHasKw = kw ? form.metaDescription.toLowerCase().includes(kw) : false;
    const h1HasKw = kw ? form.h1.toLowerCase().includes(kw) : false;

    return [
      {
        id: 'chk-title-len',
        label: t('onpage.checklist.items.titleLenLabel'),
        status: titleLen >= 30 && titleLen <= 60 ? 'pass' : titleLen > 0 ? 'warn' : 'fail',
        detail: t('onpage.checklist.items.titleLenDetail', { count: titleLen }),
      },
      {
        id: 'chk-title-kw',
        label: t('onpage.checklist.items.titleKwLabel'),
        status: titleHasKw ? 'pass' : 'fail',
        detail: titleHasKw
          ? t('onpage.checklist.items.titleKwPass', { keyword: form.targetKeyword })
          : t('onpage.checklist.items.titleKwFail', { keyword: form.targetKeyword }),
      },
      {
        id: 'chk-meta-len',
        label: t('onpage.checklist.items.metaLenLabel'),
        status: descLen >= 120 && descLen <= 160 ? 'pass' : descLen >= 60 ? 'warn' : 'fail',
        detail: descHasKw
          ? t('onpage.checklist.items.metaLenDetailHasKw', { count: descLen })
          : t('onpage.checklist.items.metaLenDetailNoKw', { count: descLen }),
      },
      {
        id: 'chk-h1',
        label: t('onpage.checklist.items.h1Label'),
        status: form.h1.trim().length > 0 && h1HasKw ? 'pass' : form.h1.trim().length > 0 ? 'warn' : 'fail',
        detail: h1HasKw
          ? t('onpage.checklist.items.h1Pass')
          : t('onpage.checklist.items.h1Warn'),
      },
      {
        id: 'chk-words',
        label: t('onpage.checklist.items.wordsLabel'),
        status: form.wordCount >= 800 ? 'pass' : form.wordCount >= 450 ? 'warn' : 'fail',
        detail: t('onpage.checklist.items.wordsDetail', { count: formatNumber(form.wordCount) }),
      },
      {
        id: 'chk-intro',
        label: t('onpage.checklist.items.introLabel'),
        status: form.keywordInFirstParagraph ? 'pass' : 'warn',
        detail: form.keywordInFirstParagraph
          ? t('onpage.checklist.items.introPass')
          : t('onpage.checklist.items.introWarn'),
      },
      {
        id: 'chk-links',
        label: t('onpage.checklist.items.linksLabel'),
        status: form.internalLinksCount >= 3 ? 'pass' : 'warn',
        detail: t('onpage.checklist.items.linksDetail', {
          internal: form.internalLinksCount,
          external: form.externalLinksCount,
        }),
      },
      {
        id: 'chk-images',
        label: t('onpage.checklist.items.imagesLabel'),
        status:
          form.imagesTotal === 0 || form.imagesWithAlt === form.imagesTotal
            ? 'pass'
            : 'warn',
        detail: t('onpage.checklist.items.imagesDetail', {
          withAlt: form.imagesWithAlt,
          total: form.imagesTotal,
        }),
      },
      {
        id: 'chk-tech',
        label: t('onpage.checklist.items.techLabel'),
        status: form.hasCanonical && form.hasSchema ? 'pass' : form.hasCanonical ? 'warn' : 'fail',
        detail: t('onpage.checklist.items.techDetail', {
          canonical: form.hasCanonical
            ? t('onpage.checklist.items.present')
            : t('onpage.checklist.items.missing'),
          schema: form.hasSchema
            ? t('onpage.checklist.items.present')
            : t('onpage.checklist.items.missing'),
        }),
      },
    ];
  }, [form, t, formatNumber]);

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.url.trim().startsWith('/')) {
      setUrlError(t('onpage.form.urlError'));
      return;
    }
    setUrlError('');
    saveOnPageProfile({
      ...form,
      lastChecked: new Date().toISOString().slice(0, 10),
    });
  };

  const handleSendFixesToPlanner = () => {
    const actionable = checks.filter((c) => c.status !== 'pass');
    addTask({
      title: t('onpage.plannerTask.title', { url: form.url }),
      description:
        actionable.length > 0
          ? actionable.map((a) => `${a.label}: ${a.detail}`).join(' | ')
          : t('onpage.plannerTask.periodicReview', { url: form.url }),
      category: 'Content',
      priority: failCount > 0 ? 'High' : 'Medium',
      status: 'To Do',
      dueDate: '2026-12-16',
      relatedUrl: form.url,
      linkedRef: form.url,
      assignee: settings.profileName,
    });
    setActivePage('seo-planner');
  };

  if (!hasProjects) {
    return (
      <NoProjectEmptyState
        moduleName={t('onpage.heading')}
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
            {t('onpage.heading')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('onpage.subtitle', { domain: activeProject.domain })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {projectOnPageProfiles.length > 0 && (
            <select
              value={selectedProfileId}
              onChange={(e) => handleSelectProfile(e.target.value)}
              aria-label={t('onpage.loadProfileAria')}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {projectOnPageProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.url} ({p.targetKeyword})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleSendFixesToPlanner}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            {t('onpage.createTaskBtn')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Page Signals Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('onpage.form.heading')}
            </h2>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Save className="h-3.5 w-3.5" />
              {t('onpage.form.saveBtn')}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.urlLabel')}
              </label>
              <input
                type="text"
                value={form.url}
                onChange={(e) => {
                  setForm((f) => ({ ...f, url: e.target.value }));
                  setUrlError('');
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {urlError && <p className="mt-1 text-xs text-red-600">{urlError}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.keywordLabel')}
              </label>
              <input
                type="text"
                value={form.targetKeyword}
                onChange={(e) => setForm((f) => ({ ...f, targetKeyword: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.titleTagLabel')}
              </label>
              <span className="tabular-nums text-slate-400">{form.titleTag.length} / 60</span>
            </div>
            <input
              type="text"
              value={form.titleTag}
              onChange={(e) => setForm((f) => ({ ...f, titleTag: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.metaDescLabel')}
              </label>
              <span className="tabular-nums text-slate-400">{form.metaDescription.length} / 160</span>
            </div>
            <textarea
              rows={3}
              value={form.metaDescription}
              onChange={(e) => setForm((f) => ({ ...f, metaDescription: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('onpage.form.h1Label')}
            </label>
            <input
              type="text"
              value={form.h1}
              onChange={(e) => setForm((f) => ({ ...f, h1: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.wordCountLabel')}
              </label>
              <input
                type="number"
                min={0}
                value={form.wordCount}
                onChange={(e) => setForm((f) => ({ ...f, wordCount: Number(e.target.value) }))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.internalLinksLabel')}
              </label>
              <input
                type="number"
                min={0}
                value={form.internalLinksCount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, internalLinksCount: Number(e.target.value) }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.imagesTotalLabel')}
              </label>
              <input
                type="number"
                min={0}
                value={form.imagesTotal}
                onChange={(e) => setForm((f) => ({ ...f, imagesTotal: Number(e.target.value) }))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('onpage.form.imagesWithAltLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={form.imagesTotal}
                value={form.imagesWithAlt}
                onChange={(e) => setForm((f) => ({ ...f, imagesWithAlt: Number(e.target.value) }))}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.keywordInFirstParagraph}
                onChange={(e) =>
                  setForm((f) => ({ ...f, keywordInFirstParagraph: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              {t('onpage.form.keywordInIntroCheck')}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.hasCanonical}
                onChange={(e) => setForm((f) => ({ ...f, hasCanonical: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              {t('onpage.form.validCanonicalCheck')}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.hasSchema}
                onChange={(e) => setForm((f) => ({ ...f, hasSchema: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              {t('onpage.form.schemaCheck')}
            </label>
          </div>
        </form>

        {/* Right: SERP Preview & Live Checklist */}
        <div className="space-y-5 lg:col-span-6">
          {/* Google SERP Preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Search className="h-3.5 w-3.5" />
              {t('onpage.serpPreview.heading')}
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                https://{activeProject.domain}
                {form.url}
              </div>
              <div className="mt-1 truncate text-base font-medium text-blue-700 dark:text-blue-400">
                {form.titleTag || t('onpage.serpPreview.untitled')}
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {form.metaDescription || t('onpage.serpPreview.noMetaDesc')}
              </p>
            </div>
          </div>

          {/* Audit Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('onpage.checklist.heading')}
              </h2>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  {t('onpage.checklist.passedCount', { count: passedCount })}
                </span>
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {t('onpage.checklist.warnCount', { count: warnCount })}
                </span>
                <span className="font-medium text-red-600 dark:text-red-400">
                  {t('onpage.checklist.failCount', { count: failCount })}
                </span>
              </div>
            </div>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {checks.map((chk) => {
                const Icon =
                  chk.status === 'pass'
                    ? CheckCircle2
                    : chk.status === 'warn'
                    ? AlertTriangle
                    : XCircle;
                const color =
                  chk.status === 'pass'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : chk.status === 'warn'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400';

                return (
                  <li key={chk.id} className="flex items-start gap-3 px-5 py-3">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {chk.label}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {chk.detail}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

