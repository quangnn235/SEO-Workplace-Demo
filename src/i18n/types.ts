export type Locale = 'en' | 'vi';

export const LOCALE_STORAGE_KEY = 'seo_workspace_locale';

export const LOCALE_OPTIONS: Array<{ code: Locale; label: string; shortLabel: string; nativeName: string }> = [
  { code: 'en', label: 'English', shortLabel: 'EN', nativeName: 'English' },
  { code: 'vi', label: 'Vietnamese', shortLabel: 'VI', nativeName: 'Tiếng Việt' },
];

export type TranslationParams = Record<string, string | number | undefined>;

export type TranslateFn = (key: string, params?: TranslationParams) => string;

export type DeepStringRecord<T> = T extends string
  ? string
  : T extends ReadonlyArray<infer U>
  ? DeepStringRecord<U>[]
  : T extends Record<string, unknown>
  ? { [K in keyof T]: DeepStringRecord<T[K]> }
  : T;
