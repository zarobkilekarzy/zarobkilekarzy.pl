/**
 * Kursy średnie NBP (tabela A) do przeliczeń na euro na stronach angielskich — pobierane RAZ na build
 * i wspólne dla wszystkich stron, więc każda kwota w euro ma ten sam kurs i tę samą datę.
 * Kwota z zamkniętego roku (ui/Money z `year`) idzie po średniej rocznej z src/data/kurs-nbp-roczne.json —
 * `getRatesFor()` niżej.
 *
 * Gdy NBP nie odpowiada (albo w `astro dev`, żeby nie pytać API przy każdym przeładowaniu),
 * build bierze ostatnią tabelę zapisaną w src/data/kurs-nbp.json i pokazuje JEJ datę.
 * Ten plik odświeża się ręcznie przy okazji (np. przy dodawaniu tłumaczenia) — wartość z niego jest uczciwa,
 * bo strona zawsze podaje numer i datę tabeli, z której liczy.
 */
import fallback from '@/data/kurs-nbp.json';
import annual from '@/data/kurs-nbp-roczne.json';

export interface Rates {
  /** numer tabeli, np. „208/A/NBP/2026” */
  table: string;
  /** data obowiązywania, RRRR-MM-DD */
  date: string;
  /** zł za jednostkę waluty (JPY, HUF itp. — też za 1 jednostkę) */
  mid: Record<string, number>;
  /** false = tabela zapasowa z repozytorium */
  live: boolean;
  /** okres średniej rocznej („2022”, „2020–2022”); brak = tabela dzienna z buildu */
  period?: string;
}

const API = 'https://api.nbp.pl/api/exchangerates/tables/A/?format=json';

interface NbpTable {
  no: string;
  effectiveDate: string;
  rates: { code: string; mid: number }[];
}

async function load(): Promise<Rates> {
  const stored = { ...fallback, live: false };
  if (import.meta.env.DEV) return stored;
  try {
    const res = await fetch(API, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const [table] = (await res.json()) as NbpTable[];
    return { table: table.no, date: table.effectiveDate, mid: Object.fromEntries(table.rates.map((r) => [r.code, r.mid])), live: true };
  } catch (error) {
    console.warn(`[kursy] NBP niedostępny (${(error as Error).message}) — tabela zapasowa ${stored.table} z ${stored.date}`);
    return stored;
  }
}

let cached: Promise<Rates> | undefined;

/** Tabela kursów dla całego buildu (jedno zapytanie do NBP). */
export const getRates = () => (cached ??= load());

/* ---------- Średnie roczne: kwota liczona po kursie roku, którego dotyczy ---------- */

/** Rok albo okres, którego dotyczy kwota: 2022, '2022', '2020-2022' lub '2020–2022'. */
export type Period = number | string;

const ANNUAL = annual.years as Record<string, Record<string, number>>;

function parsePeriod(period: Period): [number, number] {
  const m = String(period).match(/^(\d{4})(?:\s*[–-]\s*(\d{4}))?$/);
  if (!m) throw new Error(`[kursy] nieczytelny okres „${period}” (oczekiwano 2022 albo 2020-2022)`);
  const from = Number(m[1]);
  const to = Number(m[2] ?? m[1]);
  if (to < from) throw new Error(`[kursy] okres „${period}” kończy się przed początkiem`);
  return [from, to];
}

/** Okres do noty o kursie: „2022”, „2020–2022”. */
export function periodLabel(period: Period): string {
  const [from, to] = parsePeriod(period);
  return from === to ? String(from) : `${from}–${to}`;
}

const yearCache = new Map<string, Promise<number | undefined>>();

/** Średnia roczna z pliku; brakującą (np. w styczniu za miniony rok) build dociąga z NBP i prosi o dopisanie. */
function yearMid(year: number, currency: string): Promise<number | undefined> {
  const stored = ANNUAL[year]?.[currency];
  if (stored) return Promise.resolve(stored);
  if (import.meta.env.DEV) {
    console.warn(`[kursy] brak średniej ${currency} za ${year} w src/data/kurs-nbp-roczne.json — w dev kurs z buildu`);
    return Promise.resolve(undefined);
  }
  const key = `${year}/${currency}`;
  if (!yearCache.has(key)) yearCache.set(key, fetchYear(year, currency));
  return yearCache.get(key)!;
}

async function fetchYear(year: number, currency: string): Promise<number | undefined> {
  const url = `https://api.nbp.pl/api/exchangerates/rates/a/${currency.toLowerCase()}/${year}-01-01/${year}-12-31/?format=json`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { rates } = (await res.json()) as { rates: { mid: number }[] };
    const mid = Number((rates.reduce((sum, r) => sum + r.mid, 0) / rates.length).toFixed(4));
    console.warn(`[kursy] brak średniej ${currency} za ${year} w src/data/kurs-nbp-roczne.json — z NBP: ${mid}; dopisz ją do pliku`);
    return mid;
  } catch (error) {
    console.warn(`[kursy] średnia ${currency} za ${year} niedostępna (${(error as Error).message}) — kwoty z tego okresu po kursie z buildu`);
    return undefined;
  }
}

/**
 * Kursy dla kwoty z danego roku albo okresu. Zamknięty rok → średnia roczna NBP (src/data/kurs-nbp-roczne.json);
 * okres kilku zamkniętych lat → średnia ze średnich rocznych. Rok bieżący, przyszły, okres, który do nich sięga,
 * albo kwota bez roku → tabela dzienna z buildu (getRates), bo średniej za niezamknięty rok jeszcze nie ma.
 * `currency` — waluta kwoty (albo kilka: nota o kursach pod tekstem prosi o wszystkie waluty danego okresu).
 */
export async function getRatesFor(period: Period | undefined, currency: string | string[] = 'PLN'): Promise<Rates> {
  if (period === undefined) return getRates();
  const [from, to] = parsePeriod(period);
  if (to >= new Date().getFullYear()) return getRates();
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const mid: Record<string, number> = {};
  for (const code of new Set(['EUR', ...[currency].flat()].filter((c) => c !== 'PLN'))) {
    const values = await Promise.all(years.map((y) => yearMid(y, code)));
    if (values.some((v) => v === undefined)) return getRates();
    mid[code] = (values as number[]).reduce((sum, v) => sum + v, 0) / values.length;
  }
  const label = periodLabel(period);
  return { table: `średnia ${label}`, date: `${to}-12-31`, mid, live: true, period: label };
}

/** Kwota w danej walucie przeliczona na euro przez złotego (kursy krzyżowe z tej samej tabeli). */
export function toEur(amount: number, currency: string, rates: Rates): number {
  const pln = currency === 'PLN' ? amount : amount * rateOf(currency, rates);
  return pln / rateOf('EUR', rates);
}

function rateOf(currency: string, rates: Rates): number {
  const rate = rates.mid[currency];
  if (!rate) throw new Error(`[kursy] brak waluty ${currency} w tabeli ${rates.table}`);
  return rate;
}
