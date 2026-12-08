import React, { useState } from 'react';
import {
  ChevronDown,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';
import { NAV_SECTIONS } from './navConfig';

const AVATAR_URL = '/src/assets/images/avatar_seo_specialist_1796659163443.jpg';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    activePage,
    setActivePage,
    setSelectedProjectDetailId,
    activeProject,
    hasProjects,
    projects,
    setActiveProjectId,
    sidebarCollapsed,
    toggleSidebar,
    settings,
  } = useWorkspace();
  const { t } = useI18n();

  const [avatarError, setAvatarError] = useState(false);

  const initials = settings.profileName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Brand & Collapse Header */}
      <div
        className={`flex h-15 items-center border-b border-slate-200 px-4 dark:border-slate-800 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => {
              setActivePage('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Globe className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t('layout.brandName')}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleSidebar}
          title={isCollapsed ? t('layout.nav.expandSidebar') : t('layout.nav.collapseSidebar')}
          aria-label={isCollapsed ? t('layout.nav.expandSidebar') : t('layout.nav.collapseSidebar')}
          className="hidden rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:inline-flex"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t('layout.nav.closeMenu')}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Project Selector */}
      <div className={`border-b border-slate-200 px-3 py-3 dark:border-slate-800 ${isCollapsed ? 'flex justify-center' : ''}`}>
        {isCollapsed ? (
          <div className="group relative">
            <button
              type="button"
              onClick={() => setActivePage('projects')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label={t('layout.nav.activeProjectPrefix', { name: activeProject.name })}
            >
              {hasProjects ? activeProject.name.slice(0, 2).toUpperCase() : '--'}
            </button>
            <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block dark:border-slate-700">
              {hasProjects ? `${activeProject.name} · ${activeProject.domain}` : t('layout.nav.noWebsitesTooltip')}
            </div>
          </div>
        ) : (
          <div className="relative">
            <label htmlFor="sidebar-project-select" className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t('layout.nav.activeWebsite')}
            </label>
            <div className="relative">
              <select
                id="sidebar-project-select"
                disabled={!hasProjects}
                value={activeProject.id}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
              >
                {hasProjects ? (
                  projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} ({project.domain})
                    </option>
                  ))
                ) : (
                  <option value="">{t('layout.nav.noWebsitesWorkspace')}</option>
                )}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5" aria-label={t('layout.nav.mainNavigation')}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.id}>
            {!isCollapsed && (
              <div className="mb-1.5 px-2.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                {t(section.titleKey)}
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                const itemLabel = t(item.labelKey);
                return (
                  <li key={item.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.id === 'projects') {
                          setSelectedProjectDetailId(null);
                        }
                        setActivePage(item.id);
                        onCloseMobile();
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        isCollapsed ? 'justify-center' : ''
                      } ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{itemLabel}</span>}
                    </button>

                    {isCollapsed && (
                      <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 hidden -translate-y-1/2 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block">
                        {itemLabel}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User Profile Footer */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            setActivePage('settings');
            onCloseMobile();
          }}
          className={`group relative flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          {!avatarError ? (
            <img
              src={AVATAR_URL}
              alt={settings.profileName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              {initials}
            </div>
          )}
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {settings.profileName}
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {settings.profileRole}
              </div>
            </div>
          )}
          {isCollapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 hidden -translate-y-1/2 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block">
              {settings.profileName} · {settings.profileRole}
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(sidebarCollapsed)}</div>
      </aside>

      {/* Mobile & Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-64 shrink-0">
            {sidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
