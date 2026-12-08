import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CheckSquare,
  FileText,
  FolderKanban,
  KeyRound,
  Languages,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_OPTIONS } from '../../i18n/types';
import { NavPage } from '../../types/seo';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

type SearchGroupKey = 'projects' | 'keywords' | 'content' | 'tasks' | 'issues';

interface SearchHit {
  id: string;
  group: SearchGroupKey;
  label: string;
  meta: string;
  projectName?: string;
  page: NavPage;
  projectId: string;
}

const GROUP_ICONS: Record<SearchGroupKey, React.ComponentType<{ className?: string }>> = {
  projects: FolderKanban,
  keywords: KeyRound,
  content: FileText,
  tasks: CheckSquare,
  issues: AlertTriangle,
};

const GROUP_ORDER: SearchGroupKey[] = ['projects', 'keywords', 'content', 'tasks', 'issues'];

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    activePage,
    setActivePage,
    openProjectDetail,
    activeProject,
    hasProjects,
    projects,
    setActiveProjectId,
    allKeywords,
    allContentItems,
    allIssues,
    allTasks,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    theme,
    toggleTheme,
  } = useWorkspace();

  const { locale, setLocale, t, tEnum, tRelativeTime, formatNumber } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        searchInputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const groupedHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups: Record<SearchGroupKey, SearchHit[]> = {
      projects: [],
      keywords: [],
      content: [],
      tasks: [],
      issues: [],
    };
    if (!q) return groups;

    projects.forEach((p) => {
      if (
        p.name.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q)
      ) {
        groups.projects.push({
          id: `p-${p.id}`,
          group: 'projects',
          label: p.name,
          meta: `${p.domain} · ${tEnum('websiteType', p.websiteType)}`,
          page: 'projects',
          projectId: p.id,
        });
      }
    });

    allKeywords.forEach((k) => {
      if (
        k.term.toLowerCase().includes(q) ||
        (k.targetUrl ?? '').toLowerCase().includes(q) ||
        k.intent.toLowerCase().includes(q) ||
        tEnum('searchIntent', k.intent).toLowerCase().includes(q)
      ) {
        const proj = projectById.get(k.projectId);
        const intentLabel = tEnum('searchIntent', k.intent);
        groups.keywords.push({
          id: `k-${k.id}`,
          group: 'keywords',
          label: k.term,
          meta:
            k.searchVolume !== null
              ? t('layout.topbar.searchMeta.intentVolume', {
                  intent: intentLabel,
                  volume: formatNumber(k.searchVolume),
                })
              : intentLabel,
          projectName: proj?.name,
          page: 'keyword-research',
          projectId: k.projectId,
        });
      }
    });

    allContentItems.forEach((c) => {
      if (
        c.title.toLowerCase().includes(q) ||
        c.targetKeyword.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
      ) {
        const proj = projectById.get(c.projectId);
        groups.content.push({
          id: `c-${c.id}`,
          group: 'content',
          label: c.title,
          meta: `${tEnum('contentStatus', c.status)} · ${tEnum('contentType', c.contentType)}`,
          projectName: proj?.name,
          page: 'content-studio',
          projectId: c.projectId,
        });
      }
    });

    allTasks.forEach((task) => {
      if (
        task.title.toLowerCase().includes(q) ||
        task.relatedKeyword.toLowerCase().includes(q) ||
        task.relatedUrl.toLowerCase().includes(q)
      ) {
        const proj = projectById.get(task.projectId);
        groups.tasks.push({
          id: `t-${task.id}`,
          group: 'tasks',
          label: task.title,
          meta: t('layout.topbar.searchMeta.priorityMeta', {
            status: tEnum('taskStatus', task.status),
            priority: tEnum('taskPriority', task.priority),
          }),
          projectName: proj?.name,
          page: 'seo-planner',
          projectId: task.projectId,
        });
      }
    });

    allIssues.forEach((i) => {
      if (
        i.title.toLowerCase().includes(q) ||
        i.sampleUrl.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        tEnum('issueCategory', i.category).toLowerCase().includes(q)
      ) {
        const proj = projectById.get(i.projectId);
        groups.issues.push({
          id: `i-${i.id}`,
          group: 'issues',
          label: i.title,
          meta: `${tEnum('issueSeverity', i.severity)} · ${tEnum('issueCategory', i.category)}`,
          projectName: proj?.name,
          page: 'technical-audit',
          projectId: i.projectId,
        });
      }
    });

    return {
      projects: groups.projects.slice(0, 4),
      keywords: groups.keywords.slice(0, 4),
      content: groups.content.slice(0, 4),
      tasks: groups.tasks.slice(0, 4),
      issues: groups.issues.slice(0, 4),
    };
  }, [searchQuery, projects, allKeywords, allContentItems, allTasks, allIssues, projectById, t, tEnum, formatNumber]);

  const totalHitsCount = useMemo(
    () => GROUP_ORDER.reduce((sum, key) => sum + groupedHits[key].length, 0),
    [groupedHits]
  );

  const handleSelectHit = (hit: SearchHit) => {
    if (hit.group === 'projects') {
      openProjectDetail(hit.projectId);
    } else {
      if (hit.projectId && hit.projectId !== activeProject.id) {
        setActiveProjectId(hit.projectId);
      }
      setActivePage(hit.page);
    }
    setSearchFocused(false);
    setSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 lg:px-6">
      {/* Left: Mobile Menu + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t('layout.nav.openMenu')}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label={t('layout.nav.breadcrumb')} className="flex min-w-0 items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="hidden text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 sm:inline whitespace-nowrap shrink-0"
          >
            {t('layout.brandName')}
          </button>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:inline" />
          <button
            type="button"
            onClick={() => {
              if (hasProjects && activeProject.id) {
                openProjectDetail(activeProject.id);
              } else {
                setActivePage('projects');
              }
            }}
            className="hidden max-w-[160px] truncate text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 md:inline"
          >
            {hasProjects ? activeProject.name : t('context.fallbackProject.name')}
          </button>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 md:inline" />
          <span className="truncate font-medium text-slate-900 dark:text-slate-100">
            {t(`layout.pageMeta.${activePage}.title`)}
          </span>
        </nav>
      </div>

      {/* Right: Global Search, Project Selector, Language Switcher, Notifications, Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Global Workspace Search */}
        <div ref={searchRef} className="relative hidden sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder={t('layout.topbar.searchPlaceholder')}
            aria-label={t('layout.topbar.searchAria')}
            className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:w-76 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:bg-slate-900"
          />

          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label={t('layout.topbar.clearSearchAria')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500">
              ⌘K
            </kbd>
          )}

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[380px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {totalHitsCount === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('layout.topbar.noSearchMatches')}
                </div>
              ) : (
                <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                  {GROUP_ORDER.map((groupKey) => {
                    const items = groupedHits[groupKey];
                    if (items.length === 0) return null;
                    const GroupIcon = GROUP_ICONS[groupKey];
                    return (
                      <div key={groupKey} className="py-1.5">
                        <div className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          <GroupIcon className="h-3.5 w-3.5" />
                          <span>{t(`layout.topbar.searchGroups.${groupKey}`)}</span>
                        </div>
                        <ul>
                          {items.map((hit) => (
                            <li key={hit.id}>
                              <button
                                type="button"
                                onClick={() => handleSelectHit(hit)}
                                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                    {hit.label}
                                  </div>
                                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                                    {hit.meta}
                                  </div>
                                </div>
                                {hit.projectName && (
                                  <span className="shrink-0 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                                    {hit.projectName}
                                  </span>
                                )}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top Bar Project Selector */}
        <div className="relative hidden md:block">
          <select
            aria-label={t('layout.topbar.switchProject')}
            disabled={!hasProjects}
            value={activeProject.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="h-9 max-w-[180px] appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {hasProjects ? (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            ) : (
              <option value="">{t('layout.nav.noWebsitesShort')}</option>
            )}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        {/* Interface Language Switcher (EN / VI) */}
        <div
          role="group"
          aria-label={t('layout.topbar.languageLabel')}
          className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <Languages className="ml-1.5 mr-1 hidden h-3.5 w-3.5 text-slate-400 sm:block" />
          {LOCALE_OPTIONS.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code)}
                title={opt.nativeName}
                aria-pressed={active}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label={t('layout.topbar.openNotifications')}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold tabular-nums text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {t('layout.topbar.notifications')}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    {t('layout.topbar.markAllRead')}
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('layout.topbar.noNotifications')}
                </div>
              ) : (
                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                  {notifications.map((n) => {
                    const hasSeedTranslation =
                      n.id === 'not-1' || n.id === 'not-2' || n.id === 'not-3';
                    const title = hasSeedTranslation
                      ? t(`context.notifications.${n.id}.title`)
                      : n.title;
                    const detail = hasSeedTranslation
                      ? t(`context.notifications.${n.id}.detail`)
                      : n.detail;
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setActivePage(n.targetPage);
                            setNotifOpen(false);
                          }}
                          className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                            !n.read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {title}
                            </span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              {tRelativeTime(n.timeAgo)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === 'light' ? t('layout.topbar.switchToDark') : t('layout.topbar.switchToLight')
          }
          title={
            theme === 'light' ? t('layout.topbar.switchToDark') : t('layout.topbar.switchToLight')
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
