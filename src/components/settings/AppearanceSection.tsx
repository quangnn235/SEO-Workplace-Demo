import React from 'react';
import {
  Check,
  Columns,
  Languages,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Rows3,
  Sun,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';

export const AppearanceSection: React.FC = () => {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    settings,
    updateSettings,
  } = useWorkspace();
  const { t, locale, setLocale } = useI18n();

  return (
    <div className="space-y-6">
      {/* Theme Selection */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.appearance.themeLabel')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('settings.appearance.themeDesc')}
            </p>
          </div>
          <Monitor className="h-4 w-4 shrink-0 text-slate-400" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`group flex flex-col rounded-xl border p-4 text-left transition-all ${
              theme === 'light'
                ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/15 dark:bg-blue-950/20'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            {/* Mini Light UI Preview */}
            <div className="mb-3 flex h-20 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <div className="w-10 border-r border-slate-200 bg-white p-1.5 space-y-1">
                <div className="h-2 w-2 rounded-sm bg-blue-600" />
                <div className="h-1.5 w-full rounded-sm bg-slate-200" />
                <div className="h-1.5 w-4/5 rounded-sm bg-slate-200" />
              </div>
              <div className="flex-1 p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-2 w-14 rounded-sm bg-slate-300" />
                  <div className="h-2 w-6 rounded-sm bg-blue-500" />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="h-7 rounded border border-slate-200 bg-white" />
                  <div className="h-7 rounded border border-slate-200 bg-white" />
                  <div className="h-7 rounded border border-slate-200 bg-white" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sun className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t('settings.appearance.lightTheme')}
                </span>
              </div>
              {theme === 'light' && (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('settings.appearance.lightThemeDesc')}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`group flex flex-col rounded-xl border p-4 text-left transition-all ${
              theme === 'dark'
                ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20 dark:bg-blue-950/30'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            {/* Mini Dark UI Preview */}
            <div className="mb-3 flex h-20 w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
              <div className="w-10 border-r border-slate-800 bg-slate-900 p-1.5 space-y-1">
                <div className="h-2 w-2 rounded-sm bg-blue-500" />
                <div className="h-1.5 w-full rounded-sm bg-slate-700" />
                <div className="h-1.5 w-4/5 rounded-sm bg-slate-700" />
              </div>
              <div className="flex-1 p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-2 w-14 rounded-sm bg-slate-700" />
                  <div className="h-2 w-6 rounded-sm bg-blue-500" />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="h-7 rounded border border-slate-800 bg-slate-900" />
                  <div className="h-7 rounded border border-slate-800 bg-slate-900" />
                  <div className="h-7 rounded border border-slate-800 bg-slate-900" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t('settings.appearance.darkTheme')}
                </span>
              </div>
              {theme === 'dark' && (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('settings.appearance.darkThemeDesc')}
            </p>
          </button>
        </div>
      </div>

      {/* Display Language Selection */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('settings.appearance.languageLabel')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('settings.appearance.languageDesc')}
            </p>
          </div>
          <Languages className="h-4 w-4 shrink-0 text-slate-400" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setLocale('en')}
            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              locale === 'en'
                ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {t('settings.appearance.englishLabel')}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t('settings.appearance.englishDesc')}
              </div>
            </div>
            {locale === 'en' && <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />}
          </button>

          <button
            type="button"
            onClick={() => setLocale('vi')}
            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              locale === 'vi'
                ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {t('settings.appearance.vietnameseLabel')}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t('settings.appearance.vietnameseDesc')}
              </div>
            </div>
            {locale === 'vi' && <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />}
          </button>
        </div>
      </div>

      {/* Sidebar & Table Density */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t('settings.appearance.layoutTitle')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t('settings.appearance.layoutDesc')}
        </p>

        {/* Sidebar Collapse Preference */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('settings.appearance.sidebarLabel')}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                !sidebarCollapsed
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <PanelLeftOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t('settings.appearance.sidebarExpanded')}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('settings.appearance.sidebarExpandedDesc')}
                  </div>
                </div>
              </div>
              {!sidebarCollapsed && <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />}
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                sidebarCollapsed
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <PanelLeftClose className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t('settings.appearance.sidebarCollapsed')}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('settings.appearance.sidebarCollapsedDesc')}
                  </div>
                </div>
              </div>
              {sidebarCollapsed && <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />}
            </button>
          </div>
        </div>

        {/* Table Density Preference */}
        <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('settings.appearance.densityLabel')}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateSettings({ tableDensity: 'comfortable' })}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                settings.tableDensity === 'comfortable'
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Columns className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t('settings.appearance.comfortable')}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('settings.appearance.comfortableDesc')}
                  </div>
                </div>
              </div>
              {settings.tableDensity === 'comfortable' && (
                <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ tableDensity: 'compact' })}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                settings.tableDensity === 'compact'
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Rows3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t('settings.appearance.compact')}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('settings.appearance.compactDesc')}
                  </div>
                </div>
              </div>
              {settings.tableDensity === 'compact' && (
                <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
