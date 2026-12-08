import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Globe,
  Info,
  Languages,
  Palette,
  RotateCcw,
  Save,
  User,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useI18n } from '../i18n/I18nContext';
import { WebsiteType } from '../types/seo';
import { AppearanceSection } from '../components/settings/AppearanceSection';
import { DataManagementSection } from '../components/settings/DataManagementSection';
import { AboutSection } from '../components/settings/AboutSection';

type SettingsTab =
  | 'general'
  | 'appearance'
  | 'project-defaults'
  | 'data-management'
  | 'about';

const COUNTRIES = [
  'United States',
  'United Kingdom',
  'Canada',
  'Germany',
  'Australia',
  'France',
  'Singapore',
];
const LANGUAGES = ['English', 'German', 'French', 'Spanish', 'Japanese'];
const WEBSITE_TYPES: WebsiteType[] = [
  'SaaS',
  'SEO Agency',
  'E-commerce',
  'Tech Blog',
  'Editorial',
  'Lead Gen',
  'Marketplace',
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings } = useWorkspace();
  const { t, tCountry, tSeoLanguage, tEnum, locale, setLocale } = useI18n();

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  // General form state
  const [profileName, setProfileName] = useState(settings.profileName);
  const [profileRole, setProfileRole] = useState(settings.profileRole);
  const [profileEmail, setProfileEmail] = useState(settings.profileEmail);
  const [weeklyDigest, setWeeklyDigest] = useState(settings.weeklyDigest);
  const [issueAlerts, setIssueAlerts] = useState(settings.issueAlerts);
  const [generalError, setGeneralError] = useState('');

  // Project defaults form state
  const [defaultCountry, setDefaultCountry] = useState(settings.defaultCountry);
  const [defaultLanguage, setDefaultLanguage] = useState(settings.defaultLanguage);
  const [defaultWebsiteType, setDefaultWebsiteType] = useState<WebsiteType>(
    settings.defaultWebsiteType
  );
  const [currency, setCurrency] = useState(settings.currency);
  const [defaultCrawlDepth, setDefaultCrawlDepth] = useState(
    String(settings.defaultCrawlDepth)
  );
  const [defaultMaxCrawlUrls, setDefaultMaxCrawlUrls] = useState(
    String(settings.defaultMaxCrawlUrls)
  );
  const [defaultRespectRobotsTxt, setDefaultRespectRobotsTxt] = useState(
    settings.defaultRespectRobotsTxt
  );
  const [defaultsError, setDefaultsError] = useState('');

  const settingsNav = useMemo<
    Array<{
      id: SettingsTab;
      label: string;
      description: string;
      icon: React.ComponentType<{ className?: string }>;
    }>
  >(
    () => [
      {
        id: 'general',
        label: t('settings.tabs.general'),
        description: t('settings.tabs.generalShort'),
        icon: User,
      },
      {
        id: 'appearance',
        label: t('settings.tabs.appearance'),
        description: t('settings.tabs.appearanceShort'),
        icon: Palette,
      },
      {
        id: 'project-defaults',
        label: t('settings.tabs.defaults'),
        description: t('settings.tabs.defaultsShort'),
        icon: Globe,
      },
      {
        id: 'data-management',
        label: t('settings.tabs.data'),
        description: t('settings.tabs.dataShort'),
        icon: Database,
      },
      {
        id: 'about',
        label: t('settings.tabs.about'),
        description: t('settings.tabs.aboutShort'),
        icon: Info,
      },
    ],
    [t]
  );

  useEffect(() => {
    setProfileName(settings.profileName);
    setProfileRole(settings.profileRole);
    setProfileEmail(settings.profileEmail);
    setWeeklyDigest(settings.weeklyDigest);
    setIssueAlerts(settings.issueAlerts);
    setDefaultCountry(settings.defaultCountry);
    setDefaultLanguage(settings.defaultLanguage);
    setDefaultWebsiteType(settings.defaultWebsiteType);
    setCurrency(settings.currency);
    setDefaultCrawlDepth(String(settings.defaultCrawlDepth));
    setDefaultMaxCrawlUrls(String(settings.defaultMaxCrawlUrls));
    setDefaultRespectRobotsTxt(settings.defaultRespectRobotsTxt);
  }, [settings]);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = profileName.trim();
    const cleanRole = profileRole.trim();
    const cleanEmail = profileEmail.trim();

    if (cleanName.length < 2) {
      setGeneralError(t('settings.general.errors.nameRequired'));
      return;
    }
    if (cleanRole.length < 2) {
      setGeneralError(t('settings.general.errors.roleRequired'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setGeneralError(t('settings.general.errors.invalidEmail'));
      return;
    }

    setGeneralError('');
    updateSettings({
      profileName: cleanName,
      profileRole: cleanRole,
      profileEmail: cleanEmail,
      weeklyDigest,
      issueAlerts,
    });
  };

  const handleSaveProjectDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    const depthNum = Number(defaultCrawlDepth);
    const maxUrlsNum = Number(defaultMaxCrawlUrls);

    if (!Number.isInteger(depthNum) || depthNum < 1 || depthNum > 10) {
      setDefaultsError(t('settings.defaults.errors.depthRange'));
      return;
    }
    if (!Number.isFinite(maxUrlsNum) || maxUrlsNum < 50 || maxUrlsNum > 25000) {
      setDefaultsError(t('settings.defaults.errors.maxUrlsRange'));
      return;
    }

    setDefaultsError('');
    updateSettings({
      defaultCountry,
      defaultLanguage,
      defaultWebsiteType,
      currency,
      defaultCrawlDepth: depthNum,
      defaultMaxCrawlUrls: Math.round(maxUrlsNum),
      defaultRespectRobotsTxt,
    });
  };

  const handleRestoreRecommendedDefaults = () => {
    setDefaultsError('');
    setDefaultCountry('United States');
    setDefaultLanguage('English');
    setDefaultWebsiteType('SaaS');
    setCurrency('USD');
    setDefaultCrawlDepth('4');
    setDefaultMaxCrawlUrls('500');
    setDefaultRespectRobotsTxt(true);
    updateSettings({
      defaultCountry: 'United States',
      defaultLanguage: 'English',
      defaultWebsiteType: 'SaaS',
      currency: 'USD',
      defaultCrawlDepth: 4,
      defaultMaxCrawlUrls: 500,
      defaultRespectRobotsTxt: true,
    });
  };

  const activeNavMeta = settingsNav.find((n) => n.id === activeTab)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {t('settings.heading')}
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {t('settings.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Settings Sub-Navigation */}
        <nav
          aria-label={t('settings.navAria')}
          className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {settingsNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-blue-200 bg-blue-50/70 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-transparent bg-transparent text-slate-600 hover:border-slate-200 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-800 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium whitespace-nowrap">{item.label}</div>
                  <div className="hidden text-[11px] text-slate-500 dark:text-slate-400 lg:block">
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Sub-Page Content */}
        <div className="min-w-0 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeNavMeta.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeTab === 'general' && t('settings.tabs.generalDesc')}
                {activeTab === 'appearance' && t('settings.tabs.appearanceDesc')}
                {activeTab === 'project-defaults' && t('settings.tabs.defaultsDesc')}
                {activeTab === 'data-management' && t('settings.tabs.dataDesc')}
                {activeTab === 'about' && t('settings.tabs.aboutDesc')}
              </p>
            </div>
          </div>

          {/* 1. General */}
          {activeTab === 'general' && (
            <form
              onSubmit={handleSaveGeneral}
              className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              {generalError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {generalError}
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('settings.general.profileTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('settings.general.profileSubtitle')}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-profile-name"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.general.nameLabel')}
                    </label>
                    <input
                      id="settings-profile-name"
                      type="text"
                      value={profileName}
                      onChange={(e) => {
                        setProfileName(e.target.value);
                        setGeneralError('');
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-profile-role"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.general.roleLabel')}
                    </label>
                    <input
                      id="settings-profile-role"
                      type="text"
                      value={profileRole}
                      onChange={(e) => {
                        setProfileRole(e.target.value);
                        setGeneralError('');
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="settings-profile-email"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.general.emailLabel')}
                    </label>
                    <input
                      id="settings-profile-email"
                      type="email"
                      value={profileEmail}
                      onChange={(e) => {
                        setProfileEmail(e.target.value);
                        setGeneralError('');
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <Languages className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      {t('settings.general.languageTitle')}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {t('settings.general.languageHelp')}
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setLocale('en')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        locale === 'en'
                          ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {t('settings.appearance.englishLabel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocale('vi')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        locale === 'vi'
                          ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {t('settings.appearance.vietnameseLabel')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('settings.general.notificationsTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('settings.general.notificationsSubtitle')}
                </p>

                <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {t('settings.general.weeklyDigest')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('settings.general.weeklyDigestHelp')}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={weeklyDigest}
                      onChange={(e) => setWeeklyDigest(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </label>

                  <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                    <label className="flex cursor-pointer items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {t('settings.general.issueAlerts')}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('settings.general.issueAlertsHelp')}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={issueAlerts}
                        onChange={(e) => setIssueAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  {t('settings.general.saveBtn')}
                </button>
              </div>
            </form>
          )}

          {/* 2. Appearance */}
          {activeTab === 'appearance' && <AppearanceSection />}

          {/* 3. Project defaults */}
          {activeTab === 'project-defaults' && (
            <form
              onSubmit={handleSaveProjectDefaults}
              className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              {defaultsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {defaultsError}
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('settings.defaults.presetsTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('settings.defaults.presetsSubtitle')}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="default-country"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.countryLabel')}
                    </label>
                    <select
                      id="default-country"
                      value={defaultCountry}
                      onChange={(e) => setDefaultCountry(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {tCountry(c)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="default-language"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.languageLabel')}
                    </label>
                    <select
                      id="default-language"
                      value={defaultLanguage}
                      onChange={(e) => setDefaultLanguage(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {tSeoLanguage(l)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="default-website-type"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.websiteTypeLabel')}
                    </label>
                    <select
                      id="default-website-type"
                      value={defaultWebsiteType}
                      onChange={(e) => setDefaultWebsiteType(e.target.value as WebsiteType)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {WEBSITE_TYPES.map((wt) => (
                        <option key={wt} value={wt}>
                          {tEnum('websiteType', wt)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="default-currency"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.currencyLabel')}
                    </label>
                    <select
                      id="default-currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP')}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="USD">{t('settings.defaults.currencies.USD')}</option>
                      <option value="EUR">{t('settings.defaults.currencies.EUR')}</option>
                      <option value="GBP">{t('settings.defaults.currencies.GBP')}</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('settings.defaults.crawlerTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('settings.defaults.crawlerSubtitle')}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="default-crawl-depth"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.crawlDepthLabel')}
                    </label>
                    <input
                      id="default-crawl-depth"
                      type="number"
                      min={1}
                      max={10}
                      value={defaultCrawlDepth}
                      onChange={(e) => {
                        setDefaultCrawlDepth(e.target.value);
                        setDefaultsError('');
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="default-max-urls"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('settings.defaults.maxUrlsLabel')}
                    </label>
                    <input
                      id="default-max-urls"
                      type="number"
                      min={50}
                      max={25000}
                      step={50}
                      value={defaultMaxCrawlUrls}
                      onChange={(e) => {
                        setDefaultMaxCrawlUrls(e.target.value);
                        setDefaultsError('');
                      }}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {t('settings.defaults.respectRobotsLabel')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('settings.defaults.respectRobotsHelp')}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={defaultRespectRobotsTxt}
                    onChange={(e) => setDefaultRespectRobotsTxt(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleRestoreRecommendedDefaults}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('settings.defaults.restoreBtn')}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  {t('settings.defaults.saveBtn')}
                </button>
              </div>
            </form>
          )}

          {/* 4. Data management */}
          {activeTab === 'data-management' && <DataManagementSection />}

          {/* 5. About */}
          {activeTab === 'about' && <AboutSection />}
        </div>
      </div>
    </div>
  );
};
