import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { enDictionary, TranslationDictionary } from './locales/en';
import { viDictionary } from './locales/vi';
import { Locale, LOCALE_STORAGE_KEY, TranslationParams } from './types';

export type EnumGroup = keyof TranslationDictionary['enums'];

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en: enDictionary,
  vi: viDictionary as unknown as TranslationDictionary,
};

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  } catch {
    // Ignore storage read error
  }
  return 'en';
}

function getNestedValue(obj: unknown, path: string): unknown {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function translateFromDictionary(
  locale: Locale,
  key: string,
  params?: TranslationParams
): string {
  const primary = getNestedValue(DICTIONARIES[locale], key);
  const fallback = primary === undefined ? getNestedValue(DICTIONARIES.en, key) : primary;
  if (typeof fallback !== 'string') {
    return key;
  }
  if (!params) return fallback;
  return fallback.replace(/\{\{(\w+)\}\}/g, (_match, paramName: string) => {
    const val = params[paramName];
    return val === undefined ? '' : String(val);
  });
}

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  dict: TranslationDictionary;
  t: (key: string, params?: TranslationParams) => string;
  tEnum: (group: EnumGroup, value: string) => string;
  tCountry: (country: string) => string;
  tSeoLanguage: (language: string) => string;
  tRelativeTime: (raw: string) => string;
  tActivityAction: (raw: string) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDuration: (seconds: number) => string;
}

const SEED_ACTIVITY_MAP: Record<string, string> = {
  'Completed technical crawl': 'context.activities.seedCompletedTechnicalCrawl',
  'Updated content brief': 'context.activities.seedUpdatedContentBrief',
  'Added 12 keywords to cluster': 'context.activities.seedAddedClusterKeywords',
  'Flagged Core Web Vitals regression': 'context.activities.seedFlaggedCwv',
  'Created SEO project': 'context.activities.createdProject',
  'Updated project configuration': 'context.activities.updatedProject',
  'Added keyword': 'context.activities.addedKeyword',
  'Bulk deleted keywords': 'context.activities.deletedKeywords',
  'Imported keywords from CSV': 'context.activities.importedKeywords',
  'Created keyword group': 'context.activities.createdGroup',
  'Mapped keyword to URL': 'context.activities.mappedKeywordsToUrl',
  'Changed target URL mapping': 'context.activities.changedTargetUrl',
  'Assigned keyword to URL': 'context.activities.mappedKeywordsToUrl',
  'Updated URL keyword mapping': 'context.activities.updatedMappingStatus',
  'Created content brief': 'context.activities.createdContentBrief',
  'Marked issue Open': 'context.activities.markedIssueOpen',
  'Marked issue In Progress': 'context.activities.markedIssueInProgress',
  'Marked issue Fixed': 'context.activities.markedIssueFixed',
  'Marked issue Ignored': 'context.activities.markedIssueIgnored',
  'Completed simulated site crawl': 'context.activities.completedCrawl',
  'Ran on-page SEO check': 'context.activities.updatedOnPage',
  'Added competitor domain': 'context.activities.addedCompetitor',
  'Imported competitor gap keyword': 'context.activities.importedGapKeyword',
  'Created SEO task': 'context.activities.createdTask',
};

const RELATIVE_TIME_MAP: Record<string, string> = {
  'Just now': 'common.states.justNow',
  '1 hour ago': 'common.states.oneHourAgo',
  '2 hours ago': 'common.states.twoHoursAgo',
  '4 hours ago': 'common.states.fourHoursAgo',
  Yesterday: 'common.states.yesterday',
  '1h ago': 'common.states.oneHourShort',
  '6h ago': 'common.states.sixHoursShort',
  '1d ago': 'common.states.oneDayShort',
};

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage write error
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === 'en' ? 'vi' : 'en'));
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams) => translateFromDictionary(locale, key, params),
    [locale]
  );

  const tEnum = useCallback(
    (group: EnumGroup, value: string) => {
      const groupDict = DICTIONARIES[locale].enums[group] as Record<string, string> | undefined;
      if (groupDict && value in groupDict) return groupDict[value];
      const fallbackDict = DICTIONARIES.en.enums[group] as Record<string, string> | undefined;
      if (fallbackDict && value in fallbackDict) return fallbackDict[value];
      return value;
    },
    [locale]
  );

  const tCountry = useCallback(
    (country: string) => {
      const map = DICTIONARIES[locale].common.countries as Record<string, string>;
      return map[country] ?? country;
    },
    [locale]
  );

  const tSeoLanguage = useCallback(
    (language: string) => {
      const map = DICTIONARIES[locale].common.seoLanguages as Record<string, string>;
      return map[language] ?? language;
    },
    [locale]
  );

  const tRelativeTime = useCallback(
    (raw: string) => {
      const key = RELATIVE_TIME_MAP[raw];
      return key ? translateFromDictionary(locale, key) : raw;
    },
    [locale]
  );

  const tActivityAction = useCallback(
    (raw: string) => {
      if (raw.startsWith('context.activities.')) {
        return translateFromDictionary(locale, raw);
      }
      const mapped = SEED_ACTIVITY_MAP[raw];
      return mapped ? translateFromDictionary(locale, mapped) : raw;
    },
    [locale]
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', options).format(value),
    [locale]
  );

  const formatDuration = useCallback(
    (seconds: number) => {
      if (seconds < 60) {
        return translateFromDictionary(locale, 'common.units.secondsShort', { count: seconds });
      }
      const mins = Math.floor(seconds / 60);
      const rem = seconds % 60;
      return translateFromDictionary(locale, 'common.units.minutesSecondsShort', {
        minutes: mins,
        seconds: rem,
      });
    },
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      dict: DICTIONARIES[locale],
      t,
      tEnum,
      tCountry,
      tSeoLanguage,
      tRelativeTime,
      tActivityAction,
      formatNumber,
      formatDuration,
    }),
    [
      locale,
      setLocale,
      toggleLocale,
      t,
      tEnum,
      tCountry,
      tSeoLanguage,
      tRelativeTime,
      tActivityAction,
      formatNumber,
      formatDuration,
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
