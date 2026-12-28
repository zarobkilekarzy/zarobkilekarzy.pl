/**
 * Wersje językowe serwisu. Polski jest źródłem prawdy i stoi pod adresami bez prefiksu,
 * angielski — pod /en/ (decyzje i proces: AGENTS.md → „Wersja angielska”).
 *
 * Język strony wynika z jej adresu, więc komponenty nie dostają go w propsach:
 * `localeOf(Astro.url.pathname)` na serwerze, `pageLocale()` (src/i18n/client.ts) w przeglądarce.
 * Wbudowanego i18n Astro celowo nie włączamy — jego middleware nie jest potrzebne statycznej stronie.
 */
export const LOCALES = ['pl', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * Język treści strony. Hiszpański ma tylko pojedyncze artykuły (src/content/es/articles, pod /es/): menu, stopka,
 * wyszukiwarka i pozostałe strony są tam po angielsku, więc `localeOf()` daje dla /es/ „en”, a `langOf()` — „es”.
 */
export type Lang = Locale | 'es';

export const LOCALE_META: Record<Lang, {
  /** atrybut lang na <html> */
  html: string;
  /** hreflang w <link rel="alternate"> */
  hreflang: string;
  /** inLanguage w JSON-LD */
  schema: string;
  /** og:locale */
  og: string;
  /** prefiks adresów */
  prefix: string;
  /** nazwa języka w przełączniku, w tym języku */
  name: string;
}> = {
  pl: { html: 'pl', hreflang: 'pl', schema: 'pl-PL', og: 'pl_PL', prefix: '', name: 'Polski' },
  // brytyjska odmiana: pisownia jak w dokumentach UE i OECD („licence”, „programme”)
  en: { html: 'en-GB', hreflang: 'en', schema: 'en-GB', og: 'en_GB', prefix: '/en', name: 'English' },
  // jedna wersja dla wszystkich krajów hiszpańskojęzycznych, słownictwo zrozumiałe w Ameryce Łacińskiej
  es: { html: 'es', hreflang: 'es', schema: 'es', og: 'es_LA', prefix: '/es', name: 'Español' },
};

const under = (prefix: string, pathname: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Język szkieletu strony (menu, stopka, bloki wspólne). */
export const localeOf = (pathname: string): Locale => (under('/en', pathname) || under('/es', pathname) ? 'en' : 'pl');

/** Język treści strony: `<html lang>`, SEO i napisy artykułu. */
export const langOf = (pathname: string): Lang => (under('/es', pathname) ? 'es' : localeOf(pathname));
