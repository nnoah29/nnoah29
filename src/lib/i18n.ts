import en from '@/i18n/en.json';
import fr from '@/i18n/fr.json';

export type Lang = 'en' | 'fr';

export const SUPPORTED_LANGS: readonly Lang[] = ['en', 'fr'];

const DICTIONARIES: Record<Lang, Record<string, unknown>> = {
  en,
  fr,
};

export function isSupportedLang(value: string | undefined | null): value is Lang {
  return value === 'en' || value === 'fr';
}

export function translate(
  lang: Lang,
  key: string,
  params?: Record<string, string | number>
): string {
  return translateWithOverrides(lang, key, undefined, params);
}

export function translateWithOverrides(
  lang: Lang,
  key: string,
  overrides?: Record<string, string>,
  params?: Record<string, string | number>
): string {
  const overrideValue = overrides?.[key];
  if (typeof overrideValue === 'string' && overrideValue.length > 0) {
    if (!params) return overrideValue;
    return overrideValue.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) =>
      name in params ? String(params[name]) : ''
    );
  }
  const parts = key.split('.');
  let current: unknown = DICTIONARIES[lang] ?? DICTIONARIES.en;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  if (typeof current !== 'string') return key;
  if (!params) return current;
  return current.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) =>
    name in params ? String(params[name]) : ''
  );
}

export function savedLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    return 'en';
  }
  return 'en';
}

export function saveLang(lang: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('lang', lang);
  } catch {
    // storage unavailable
  }
}
