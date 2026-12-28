/**
 * Tłumaczenia artykułów: adresy, pary PL↔EN i stan względem polskiego oryginału.
 * Komponenty i strony nie wołają getCollection('articlesEn') bezpośrednio — tak jak lib/content.ts dla polskich.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Category } from '@/types';
import { articleHref, type Article } from '@/lib/content';
import type { Lang } from './locales';
import { readFileSync } from 'node:fs';
import { ratesNoteFor, tokenPeriods } from '@/i18n/money';
import { ratesNoteEs } from '@/i18n/money-es';
import { getRates, getRatesFor } from '@/i18n/rates';
import { formatDateIn } from '@/lib/format';
import { lastChange, sourceHash } from '../../integrations/i18n/source.mjs';

export type ArticleEn = CollectionEntry<'articlesEn'>;
export type ArticleEs = CollectionEntry<'articlesEs'>;

/**
 * Działy po angielsku: Analiza → /en/analysis/…. `page: false` — dział nie ma jeszcze strony /en/<path>/,
 * więc okruszek działu w artykule jest bez linku (ArticleLayout).
 */
export const SECTIONS_EN: Record<Category, { path: string; label: string; page?: false }> = {
  Mechanizm: { path: 'mechanisms', label: 'Mechanisms' },
  Analiza: { path: 'analysis', label: 'Analysis' },
  Dane: { path: 'data', label: 'Data' },
  Przewodnik: { path: 'guides', label: 'Guides', page: false },
  // /en/demand/ to strona postulatu (src/pages/en/demand/)
  'Projekt ustawy': { path: 'demand', label: 'Our demand' },
  Narzędzie: { path: 'tools', label: 'Tools', page: false },
};

export interface Translated {
  article: ArticleEn;
  /** polski oryginał */
  source: Article;
}

/** Tłumaczenie na hiszpański (/es/…): pojedyncze artykuły, bez spisów, wyszukiwarki i stron działów. */
export interface TranslatedEs {
  article: ArticleEs;
  source: Article;
}

let cached: Promise<Translated[]> | undefined;

/**
 * Tłumaczenia z oryginałami; brak oryginału to błąd budowania. Build liczy listę raz (woła ją każda strona
 * artykułu i każda strona EN), `astro dev` — za każdym razem, żeby widać było zmiany w treści.
 */
export const getTranslations = (): Promise<Translated[]> => (import.meta.env.DEV ? load() : (cached ??= load()));

async function load(): Promise<Translated[]> {
  return withSource(await getCollection('articlesEn'));
}

const withSource = <T extends ArticleEn | ArticleEs>(all: T[]) =>
  Promise.all(
    all.map(async (article) => {
      const source = await getEntry(article.data.translation.of);
      if (!source) throw new Error(`[i18n] ${article.id}: brak polskiego oryginału „${article.data.translation.of.id}”`);
      return { article, source };
    }),
  );

let cachedEs: Promise<TranslatedEs[]> | undefined;
const loadEs = async () => withSource(await getCollection('articlesEs'));
export const getTranslationsEs = (): Promise<TranslatedEs[]> => (import.meta.env.DEV ? loadEs() : (cachedEs ??= loadEs()));

/** Jedyny dział po hiszpańsku to na razie przewodniki. */
export const SECTION_ES = 'Guías';
export const esHref = ({ article }: TranslatedEs) => `/es/guias/${article.id}/`;

export const enHref = ({ article, source }: Translated) => `/en/${SECTIONS_EN[source.data.category].path}/${article.id}/`;

/** Tłumaczenie polskiego artykułu, jeśli istnieje. */
export async function translationOf(source: Article): Promise<Translated | undefined> {
  return (await getTranslations()).find((t) => t.source.id === source.id);
}

/** Wszystkie wersje językowe polskiego artykułu, od polskiej — do przełącznika języka i hreflang. */
export async function versionsOf(source: Article): Promise<{ locale: Lang; path: string; indexable: boolean }[]> {
  const en = await translationOf(source);
  const es = (await getTranslationsEs()).find((t) => t.source.id === source.id);
  return [
    { locale: 'pl', path: articleHref(source), indexable: !source.data.noindex },
    ...(en ? [{ locale: 'en' as const, path: enHref(en), indexable: !en.article.data.noindex }] : []),
    ...(es ? [{ locale: 'es' as const, path: esHref(es), indexable: !es.article.data.noindex }] : []),
  ];
}

/** Polskie pliki, z których powstało tłumaczenie: oryginał i pliki dodatkowe (np. moduł danych). */
export const sourceFiles = ({ article, source }: Translated | TranslatedEs) => [source.filePath!, ...article.data.translation.files];

export interface Freshness {
  /** oryginał zmienił się od tłumaczenia */
  stale: boolean;
  /** kiedy (z gita); brak, gdy nie da się ustalić */
  changed?: Date;
}

const warned = new Set<string>();

/** Porównanie stempla z bieżącym skrótem oryginału. Nieaktualne tłumaczenie to ostrzeżenie, nie błąd. */
export function freshnessOf(t: Translated | TranslatedEs): Freshness {
  const files = sourceFiles(t);
  const stale = sourceHash(files) !== t.article.data.translation.hash;
  if (stale && !warned.has(t.article.id)) {
    warned.add(t.article.id);
    console.warn(`[i18n] ${t.article.id}: polski oryginał zmienił się od tłumaczenia — przejrzyj i uruchom npm run i18n:stamp`);
  }
  return { stale, changed: stale ? lastChange(files) : undefined };
}

/** Treść, z której nota o kursach zbiera lata: tekst MDX, keyPoints i stanowisko redakcji. */
type EuroSource = { body?: string; data: { keyPoints?: string[]; editorial?: string[]; [key: string]: unknown } };

/**
 * Z jakich kursów liczy euro tłumaczenie albo wpis aktualności (linijka o kursach pod treścią): `periods` — lata
 * i okresy z `year` w `<Money>`, z `getRatesFor('…')` w treści i w modułach src/data/en/, które czyta, oraz ze znaczników
 * `{{…|rok}}` w keyPoints i `editorial`; `day` — coś liczy po kursie z buildu (Money albo znacznik bez roku, `getRates()`).
 * `currencies` — waluty inne niż złoty i euro, z których liczono euro, po kluczu okresu (`''` = kurs z buildu); bierze
 * je z `currency="…"` w Money, z drugiego argumentu `getRatesFor(…, 'CAD')` i z walut znaczników. Rok i waluta muszą
 * być literałami — tylko takie trafią do noty. Komentarze MDX (`{/* … *\/}`) pomija. Okres niezamknięty i tak trafi
 * na kurs z buildu (rates.ts, getRatesFor).
 */
export function euroPeriods(article: EuroSource): { day: boolean; periods: string[]; currencies: Record<string, string[]> } {
  const body = (article.body ?? '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const periods = new Set<string>();
  const currencies = new Map<string, Set<string>>();
  let day = false;
  const add = (period: string | undefined, currency?: string) => {
    if (period) periods.add(period);
    else day = true;
    if (currency && currency !== 'PLN' && currency !== 'EUR') {
      const key = period ?? '';
      currencies.set(key, (currencies.get(key) ?? new Set()).add(currency));
    }
  };
  const calls = (code: string) => {
    for (const [, year, currency] of code.matchAll(YEAR_CALL)) add(year, currency);
  };
  for (const [tag] of body.matchAll(/<Money\b[\s\S]*?\/>/g)) {
    add(tag.match(/\byear=\{?\s*["'`]?(\d{4}(?:\s*[–-]\s*\d{4})?)/)?.[1], tag.match(/\bcurrency=\{?\s*["'`]([A-Z]{3})/)?.[1]);
  }
  calls(body);
  for (const text of [...(article.data.keyPoints ?? []), ...(article.data.editorial ?? [])]) {
    for (const { period, currency } of tokenPeriods(text)) add(period, currency);
  }
  if (/\bgetRates\(\)/.test(body)) day = true;
  // moduły danych z src/data/en/, które same liczą euro: lata z `getRatesFor(<rok>)`, kurs z buildu z `getRates()`
  for (const [, name] of body.matchAll(/from '@\/data\/(e[ns]\/[^']+)'/g)) {
    const code = readFileSync(`src/data/${name}.ts`, 'utf8');
    if (!/\b(withEur|withEurEs|eurEs|eurApprox|chartRates)\(/.test(code)) continue;
    calls(code);
    if (/\bgetRates\(\)/.test(code)) day = true;
  }
  return { day, periods: [...periods], currencies: Object.fromEntries([...currencies].map(([k, v]) => [k, [...v]])) };
}

/** `getRatesFor('2020-2022')`, `getRatesFor(2024, 'CAD')` — rok (i waluta) literałem */
const YEAR_CALL = /getRatesFor\(\s*["'`]?(\d{4}(?:\s*[–-]\s*\d{4})?)["'`]?\s*(?:,\s*["'`]([A-Z]{3})["'`])?/g;

/**
 * Linijka o kursach pod treścią strony angielskiej (artykuł, wpis aktualności): lata z `euroPeriods()`, ich średnie
 * roczne z kursami walut, z których liczono euro, i kurs z buildu, gdy coś liczy po nim. Pusta, gdy strona nie ma euro.
 */
export async function euroNote(entry: EuroSource, lang: Lang = 'en'): Promise<string> {
  const { day, periods, currencies } = euroPeriods(entry);
  const yearRates = await Promise.all(periods.map((p) => getRatesFor(p, currencies[p] ?? [])));
  // okres niezamknięty (2026, 2024-2026) dostaje kurs z buildu — jego waluty też idą do kursu dnia
  const open = periods.filter((_, i) => !yearRates[i].period);
  const dayCurrencies = [...new Set([...(currencies[''] ?? []), ...open.flatMap((p) => currencies[p] ?? [])])];
  const dayRates = day || open.length ? await getRates() : undefined;
  if (lang === 'es') return ratesNoteEs({ day: dayRates, periods: yearRates.filter((r) => r.period) });
  return ratesNoteFor({
    day: dayRates,
    dayDate: dayRates && formatDateIn(new Date(dayRates.date), 'en'),
    periods: yearRates.filter((r) => r.period),
    dayCurrencies,
  });
}
