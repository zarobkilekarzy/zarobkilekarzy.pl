/**
 * Archiwum kolejek na SOR od początku pomiarów (17.10.2026), miesiąc po miesiącu — plik CSV na
 * /dane/do-pobrania/ (lib/media/dane.ts). Liczby z tych samych liczników dzień po dniu co historia
 * (lib/sor/history), ale bez czytania D1 od nowa: zamknięte dni leżą w pliku statycznym
 * /prawa-pacjenta/sor/archiwum.json (pages/prawa-pacjenta/sor/archiwum.json.ts). Każdy build go publikuje,
 * a następny pobiera z produkcji i dopisuje tylko dni, których w nim nie ma — z okna 28 dni, które nocny
 * przebieg i tak czyta z D1, więc archiwum nie dokłada odczytów. Od początku pomiarów D1 czyta tylko przebieg
 * nocny i tylko wtedy, gdy produkcja nie ma ważnego archiwum (pierwszy deploy, uszkodzony plik, zmiana COUNTERS)
 * albo ma policzone innym odczytem czasu (READING w lib/sor/measure): dni raz dopisane same się nie poprawią;
 * przebieg odczytów: lib/sor/history.ts, `load()`.
 *
 * Plik trzyma liczniki, nie odsetki: miesiąc → numer TOPSOR → liczby w kolejności COUNTERS. Dzień raz
 * dopisany do `days` już się nie zmienia; dochodzą tylko dni z kompletem pomiarów w odczycie (closedDays).
 * Definicje liczb — komentarz na górze lib/sor/history.ts.
 */
import type { Acc, Days } from './history';
import { READING } from './measure';
import { sorByKey, sorCity, sorTitle } from './places';

/** Liczniki w kolejności zapisu. Zmiana listy unieważnia archiwum — build liczy je wtedy od nowa z D1. */
export const COUNTERS = [
  'dni z pomiarami',
  'pomiary',
  'bez danych ze źródła',
  'z danymi o kolejce',
  'suma osób przed lekarzem',
  'najwięcej osób przed lekarzem',
  'żółta: odczyty',
  'żółta: ponad normą',
  'żółta: „powyżej…”',
  'zielona: odczyty',
  'zielona: ponad normą',
  'zielona: „powyżej…”',
  'niebieska: odczyty',
  'niebieska: ponad normą',
  'niebieska: „powyżej…”',
] as const;
/** jedyny licznik, który się nie sumuje */
const MAX = COUNTERS.indexOf('najwięcej osób przed lekarzem');

export interface SorArchive {
  version: 1;
  /** dni czasu polskiego w archiwum, RRRR-MM-DD, rosnąco */
  days: string[];
  counters: string[];
  /** odczyt czasu, którym policzono dni (READING); inny albo brak = przebieg nocny liczy archiwum od nowa */
  reading?: string;
  /** numer TOPSOR → [nazwa, miasto, województwo, miasto drugiego SOR z tym numerem?] — ostatnie znane; numery spoza listy zostają */
  places: Record<string, string[]>;
  /** RRRR-MM → numer TOPSOR → liczniki w kolejności `counters` */
  months: Record<string, Record<string, number[]>>;
}

const counters = (a: Acc) => [1, a.requests, a.missing, a.waitN, a.waitSum, a.waitMax, ...a.byColor.flat()];

/** Archiwum z dopisanymi dniami `closed`, których w nim jeszcze nie ma. Starsze dni zostają, więc i ich `reading`. */
export function mergeArchive(prev: SorArchive | null, d: Days, closed: string[]): SorArchive {
  const have = new Set(prev?.days);
  const months = structuredClone(prev?.months ?? {});
  const added = closed.filter((day) => !have.has(day));
  for (const day of added) {
    const bySor = (months[day.slice(0, 7)] ??= {});
    for (const [key, a] of d.perDay.get(day) ?? []) {
      const c = counters(a);
      const to = bySor[key];
      bySor[key] = to ? to.map((v, i) => (i === MAX ? Math.max(v, c[i]) : v + c[i])) : c;
    }
  }
  const places = { ...prev?.places };
  for (const [key, [first, twin]] of sorByKey) places[key] = [sorTitle(first), sorCity(first), first.wojewodztwo, ...(twin ? [sorCity(twin)] : [])];
  const reading = prev ? prev.reading : READING;
  return { version: 1, days: [...(prev?.days ?? []), ...added].sort(), counters: [...COUNTERS], ...(reading && { reading }), places, months };
}

/** Czy wszystkie dni archiwum policzono obecnym odczytem czasu. */
export const isCurrent = (a: SorArchive) => a.reading === READING;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;

/**
 * Plik z produkcji, któremu można zaufać. Wszystko, co nie przejdzie, build traktuje jak brak archiwum
 * (przebieg nocny liczy je od nowa z D1) — zła treść nie może wywrócić buildu dalej, w dane.ts.
 */
export function isArchive(v: unknown): v is SorArchive {
  if (!isObject(v) || v.version !== 1 || JSON.stringify(v.counters) !== JSON.stringify(COUNTERS)) return false;
  const { days, places, months } = v;
  if (!Array.isArray(days) || !days.length || !isObject(places) || !isObject(months)) return false;
  // dni: daty RRRR-MM-DD, rosnąco, bez powtórzeń
  if (!days.every((day, i) => typeof day === 'string' && DAY.test(day) && !Number.isNaN(Date.parse(day)) && (i === 0 || day > days[i - 1]))) return false;
  if (!Object.values(places).every((p) => Array.isArray(p) && p.length >= 3 && p.every((x) => typeof x === 'string'))) return false;
  return Object.entries(months).every(
    ([month, bySor]) =>
      MONTH.test(month) &&
      isObject(bySor) &&
      Object.values(bySor).every((c) => Array.isArray(c) && c.length === COUNTERS.length && c.every((x) => Number.isFinite(x) && x >= 0)),
  );
}

/* ---------- miesiące do pliku CSV ---------- */

/** Jeden SOR w jednym miesiącu. Odsetki i średnia z jednym miejscem po przecinku, jak w tabeli na stronie SOR. */
export interface SorMonth {
  /** RRRR-MM */
  month: string;
  key: string;
  title: string;
  city: string;
  region: string;
  twin: string | null;
  days: number;
  requests: number;
  /** % pomiarów bez danych ze źródła */
  missing: number | null;
  waitingAvg: number | null;
  waitingMax: number | null;
  /** % odczytów ponad normą, trzy kategorie razem */
  over: number | null;
  /** żółta, zielona, niebieska: odczyty, % ponad normą, % „powyżej…” */
  byColor: { n: number; over: number | null; capped: number | null }[];
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const pct = (part: number, all: number) => (all ? r1((100 * part) / all) : null);
const byPl = (a: string, b: string) => a.localeCompare(b, 'pl');

export function archiveMonths(a: SorArchive): SorMonth[] {
  const rows: SorMonth[] = [];
  for (const [month, bySor] of Object.entries(a.months)) {
    for (const [key, c] of Object.entries(bySor)) {
      const [title = key, city = '', region = '', twin = null] = a.places[key] ?? [];
      const [days, requests, missing, waitN, waitSum, waitMax, ...colors] = c;
      const byColor = [0, 3, 6].map((i) => ({ n: colors[i], over: pct(colors[i + 1], colors[i]), capped: pct(colors[i + 2], colors[i]) }));
      const n = colors[0] + colors[3] + colors[6];
      rows.push({
        month, key, title, city, region, twin, days, requests,
        missing: pct(missing, requests),
        waitingAvg: waitN ? r1(waitSum / waitN) : null,
        waitingMax: waitN ? waitMax : null,
        over: pct(colors[1] + colors[4] + colors[7], n),
        byColor,
      });
    }
  }
  return rows.sort((x, y) => byPl(x.month, y.month) || byPl(x.region, y.region) || byPl(x.city, y.city) || byPl(x.title, y.title));
}

/** Liczba dni miesiąca RRRR-MM. */
export const daysInMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();

/** Miesiące kalendarzowe ściśle między `from` a `to` (RRRR-MM) — bez żadnego dnia w archiwum, gdy oba w nim są. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5)) + 1; ; m++) {
    if (m > 12) [y, m] = [y + 1, 1];
    const month = `${y}-${String(m).padStart(2, '0')}`;
    if (month >= to) return out;
    out.push(month);
  }
}

/** Miesiące w archiwum: pierwszy i ostatni dzień, liczba dni w archiwum i w kalendarzu. */
export function archiveCoverage(a: SorArchive) {
  const months = new Map<string, string[]>();
  for (const day of a.days) months.set(day.slice(0, 7), [...(months.get(day.slice(0, 7)) ?? []), day]);
  return [...months].map(([month, days]) => ({ month, first: days[0], last: days.at(-1)!, days: days.length, of: daysInMonth(month) }));
}
