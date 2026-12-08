import React, { useMemo } from 'react';
import { Globe, HardDrive, Info, Keyboard, Layers } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';

export const AboutSection: React.FC = () => {
  const {
    projects,
    allKeywords,
    allMappings,
    allContentItems,
    allIssues,
    allTasks,
    exportWorkspaceJson,
  } = useWorkspace();
  const { t, dict, formatNumber } = useI18n();

  const storageSizeKb = useMemo(() => {
    try {
      const json = exportWorkspaceJson();
      const bytes = new Blob([json]).size;
      return bytes / 1024;
    } catch {
      return 0;
    }
  }, [exportWorkspaceJson]);

  const formattedKb = formatNumber(storageSizeKb, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const stats = [
    { label: t('settings.about.stats.projects'), value: projects.length },
    { label: t('settings.about.stats.keywords'), value: allKeywords.length },
    { label: t('settings.about.stats.mappings'), value: allMappings.length },
    { label: t('settings.about.stats.contentItems'), value: allContentItems.length },
    { label: t('settings.about.stats.issues'), value: allIssues.length },
    { label: t('settings.about.stats.tasks'), value: allTasks.length },
  ];

  return (
    <div className="space-y-6">
      {/* Product Overview Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {t('settings.about.appName')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settings.about.tagline')}
              </p>
            </div>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {t('settings.about.badge')}
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('settings.about.overview')}
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">{t('settings.about.noticeLabel')}</span>{' '}
            {t('settings.about.noticeBody')}
          </div>
        </div>
      </div>

      {/* Browser Storage & Record Counts */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.about.footprintTitle')}
            </h3>
          </div>
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {t('settings.about.storageSize', { kb: formattedKb })}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatNumber(item.value)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modules & Shortcuts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.about.includedModulesTitle')}
            </h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            {dict.settings.about.modules.map((mod) => (
              <li key={mod}>• {mod}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.about.shortcutsTitle')}
            </h3>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {dict.settings.about.shortcuts.map((s) => (
              <div key={s.keys} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="text-xs text-slate-600 dark:text-slate-300">{s.action}</span>
                <kbd className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
