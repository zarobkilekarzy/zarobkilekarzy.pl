/**
 * Historia kolejek na SOR liczona przy buildzie: tabela wszystkich SOR, fakty pod mapą i profil
 * „zwykle o tej porze” w dymkach mapy (lib/sor/map). Surowe pomiary zapisuje co 2 minuty Worker
 * workers/sor do D1 `zarobki-sor` (tabela `pomiary`: czas crona w sekundach unix, partia jako JSON + gzip).
 * Wejścia na stronę nie odpytują ani D1, ani Workera — liczby są w plikach statycznych.
 *
 * D1 czyta jeden build na dobę (jak statystyki /egzamin/, lib/egzamin/site-stats.ts):
 *   - SOR_HISTORIA=d1 — `wrangler d1 execute --remote` (w CI z CLOUDFLARE_API_TOKEN i CLOUDFLARE_ACCOUNT_ID).
 *     Ustawia go deploy.yml dla nocnego i ręcznego przebiegu. Okno 28 dni = ok. 21 tys. wierszy na noc;
 *   - bez zmiennej — migawki z produkcji, /prawa-pacjenta/sor/dane.json i archiwum.json (pliki statyczne).
 *     Gdy produkcja nie ma historii, build w CI raz czyta okno D1; brakującego archiwum nie zakłada (robi to
 *     przebieg nocny). Lokalny build nigdy nie czyta D1 i pomija to, czego produkcja nie ma;
 *   - SOR_HISTORIA=<katalog> — pliki z `wrangler d1 execute --json` (kolumny `uruchomienie` i `h` = hex(gz)),
 *     do pracy bez sieci; klucz może być w sekundach unix (`pomiary`) albo ISO (dawne `archiwum`);
 *   - SOR_HISTORIA=0 — bez historii i archiwum.
 * Każdy build publikuje wynik z powrotem (pages/prawa-pacjenta/sor/dane.json.ts), więc migawka przechodzi
 * z deployu na deploy aż do następnego odczytu D1; nieudany odczyt nocny zostawia migawki z produkcji.
 * Bez danych zwracamy null — sekcje znikają.
 *
 * Z tego samego odczytu build dopisuje zamknięte dni do archiwum miesięcy (lib/sor/archive, CSV na
 * /dane/do-pobrania/). Archiwum z produkcji urywa się zwykle na przedwczoraj, więc wystarcza okno 28 dni;
 * dłuższą przerwę odczyt zaczyna od pierwszego brakującego dnia, a bez archiwum (pierwszy deploy, zły plik,
 * zmiana liczników) albo po zmianie odczytu czasu (READING w lib/sor/measure) przebieg nocny czyta raz od początku pomiarów: dziś ok. 40 tys. wierszy, po roku ok. 260 tys.
 *
 * Odczyt sprawdza też zapisy czasu z ostatniej doby (lib/sor/unread): nieznane wypisuje w logu, a raport zapisuje
 * do pliku ze zmiennej SOR_RAPORT, z którego deploy.yml robi zgłoszenie.
 *
 * Liczby (definicje dla czytelnika: legenda tabeli, components/sor/grid.ts):
 *   - odczyt = kategoria żółta, zielona albo niebieska, w której w danym pomiarze ktoś czeka i portal podał
 *     czas; „ponad normą” = czas powyżej normy (lib/sor/measure), także „powyżej 60 minut” i dawne „powyżej
 *     2 godzin”. Czerwona i pomarańczowa mają w API zawsze tekst normy — poza liczbami;
 *   - „powyżej…” = portal nie podaje liczby (reguła portalu, ta sama dla wszystkich SOR). Do połowy grudnia
 *     2026 r. od 120 min w żółtej, 240 w zielonej, 360 w niebieskiej („powyżej 2 (4, 6) godzin”, sprawdzone na
 *     pomiarach z 17–28.10.2026), potem już od normy („powyżej 60 (120, 240) minut”) — odsetki „powyżej…” sprzed
 *     zmiany i po niej są nieporównywalne. „Ponad normą” też: w chwili zmiany skoczyło (żółta z ok. 41% do ok. 68%),
 *     choć liczba czekających nie wzrosła — portal zmienił coś więcej niż zapis, przyczyna nieznana (30.12.2026);
 *   - czeka = osoby przed kontaktem z lekarzem (suma etapów), jak w dymku mapy;
 *   - braki = pomiary bez danych ze źródła („brak danych”, „nieaktualne”, zły format); błędy połączenia
 *     po naszej stronie (limit czasu, HTTP) się nie liczą.
 * Dni i godziny — czasu polskiego, według chwili uruchomienia crona.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { lowerMinutes, STAGES, type Entry } from './measure';
import { isArchive, isCurrent, mergeArchive, type SorArchive } from './archive';
import { sorByKey, sorCity, sorTitle } from './places';
import { OVER } from './text';
import { addUnread, newUnread, unreadReport, type Unread } from './unread';

export { usualCalm } from './usual';

/** Okno tabeli i faktów: pełne dni przed dniem ostatniego pomiaru. */
export const WINDOW_DAYS = 28;
export const WEEK_DAYS = 7;
/** „Zwykle o tej porze” dopiero z tylu dni pomiarów… */
export const USUAL_MIN_DAYS = 7;
/** …i z tylu poprawnych pomiarów w danej godzinie (co 10 minut = 6 na godzinę na dobę). */
const USUAL_MIN_SAMPLES = 24;
/** Przerwa w źródle: kolejne uruchomienia z mniej niż 10% poprawnych odpowiedzi, razem co najmniej godzina. */
const OUTAGE_SHARE = 0.1;
const OUTAGE_MIN_MS = 3_600_000;
const SOURCE_ERRORS = new Set(['brak danych', 'nieaktualne', 'format']);
/** indeksy etapów żółtego, zielonego i niebieskiego w STAGES */
const COLORS = [4, 5, 6] as const;

/** Liczby jednego SOR w oknie; null = nie było z czego liczyć. Procenty z jednym miejscem po przecinku. */
export interface SorStats {
  /** % odczytów ponad normą (trzy kategorie razem) */
  over: number | null;
  /** to samo w kategoriach żółtej, zielonej, niebieskiej */
  byColor: (number | null)[];
  /** osoby przed kontaktem z lekarzem: średnio i najwięcej */
  waitingAvg: number | null;
  waitingMax: number | null;
  /** % odczytów „powyżej…” (portal nie podał liczby) */
  overCap: number | null;
  /** % pomiarów bez danych ze źródła */
  missing: number | null;
  /** zapytania o ten SOR w oknie */
  requests: number;
}

export interface SorHistoryRow {
  /** numer TOPSOR */
  key: string;
  title: string;
  city: string;
  region: string;
  /** miasto drugiego SOR z tym samym numerem (jedna kolejka) */
  twin?: string;
  window: SorStats;
  week: SorStats;
  /** średnio osób przed lekarzem w godzinach 0–23 (okno); puste = za mało dni, null = za mało pomiarów w godzinie */
  usual: (number | null)[];
}

export interface SorHistory {
  version: 1;
  /** ostatni pomiar, ISO UTC */
  asOf: string;
  /** pełne dni czasu polskiego, RRRR-MM-DD */
  window: { from: string; to: string; days: number };
  week: { from: string; to: string };
  rows: SorHistoryRow[];
  facts: {
    /** % ponad normą w całej Polsce: okno i ostatnie 7 dni */
    over: { window: number | null; week: number | null };
    /** % odczytów „powyżej…” w żółtej, zielonej, niebieskiej (okno) */
    overCap: (number | null)[];
    /** % ponad normą według województw, malejąco (okno) */
    regions: { region: string; over: number }[];
    /** najdłuższa przerwa bez poprawnych odpowiedzi portalu w oknie (≥ 1 h) */
    outage: { from: string; to: string; requests: number } | null;
    /** cała Polska: średnio osób przed lekarzem na jeden SOR w godzinach 0–23 (puste = za mało dni) */
    usual: (number | null)[];
  };
}

/* ---------- liczenie ---------- */

export interface Acc {
  requests: number;
  missing: number;
  /** żółta, zielona, niebieska: [odczyty, ponad normą, „powyżej…”] */
  byColor: [number, number, number][];
  waitSum: number;
  waitN: number;
  waitMax: number;
  /** godziny 0–23: [suma czekających, pomiary] */
  hours: [number, number][];
}

const acc = (): Acc => ({
  requests: 0, missing: 0, byColor: COLORS.map(() => [0, 0, 0]),
  waitSum: 0, waitN: 0, waitMax: 0, hours: Array.from({ length: 24 }, () => [0, 0]),
});

function add(to: Acc, a: Acc) {
  for (const k of ['requests', 'missing', 'waitSum', 'waitN'] as const) to[k] += a[k];
  to.waitMax = Math.max(to.waitMax, a.waitMax);
  a.byColor.forEach((c, i) => c.forEach((v, j) => (to.byColor[i][j] += v)));
  a.hours.forEach(([s, n], h) => { to.hours[h][0] += s; to.hours[h][1] += n; });
  return to;
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const pct = (part: number, all: number) => (all ? r1((100 * part) / all) : null);
/** suma kolumny `j` liczników kolorów */
const colors = (a: Acc, j: number) => a.byColor.reduce((s, c) => s + c[j], 0);

const stats = (a: Acc): SorStats => ({
  over: pct(colors(a, 1), colors(a, 0)),
  byColor: a.byColor.map(([n, o]) => pct(o, n)),
  waitingAvg: a.waitN ? r1(a.waitSum / a.waitN) : null,
  waitingMax: a.waitN ? a.waitMax : null,
  overCap: pct(colors(a, 2), colors(a, 0)),
  missing: pct(a.missing, a.requests),
  requests: a.requests,
});

const WARSAW = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
function local(ms: number) {
  const p = Object.fromEntries(WARSAW.formatToParts(ms).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Jedno uruchomienie crona: chwila (ms) i rozpakowana partia (workers/sor: { sor: { numer: wpis } }). */
export interface Run {
  at: number;
  sor: Record<string, Entry>;
}

/**
 * Liczniki dzień po dniu (czasu polskiego) zbierane z kolejnych porcji uruchomień — odczyt D1 idzie
 * tygodniami, więc porcji nie trzeba trzymać w pamięci (archiwum od początku pomiarów: lib/sor/archive).
 * `fullFrom` = pierwszy dzień z kompletem pomiarów w odczycie (dzień, w którym odczyt się zaczyna, jest
 * niepełny); null = wszystkie dni (pliki lokalne).
 */
export interface Days {
  perDay: Map<string, Map<string, Acc>>;
  health: { at: number; day: string; ok: number; all: number }[];
  /** ostatnie uruchomienie (ms) */
  last: number;
  fullFrom: string | null;
}

export const newDays = (fullFrom: string | null = null): Days => ({ perDay: new Map(), health: [], last: 0, fullFrom });

/** Dopisuje porcję uruchomień do liczników. */
export function addRuns(to: Days, runs: Iterable<Run>) {
  for (const run of runs) {
    const { day, hour } = local(run.at);
    to.last = Math.max(to.last, run.at);
    const bySor = to.perDay.get(day) ?? to.perDay.set(day, new Map()).get(day)!;
    let ok = 0;
    let all = 0;
    for (const [key, entry] of Object.entries(run.sor)) {
      if (!sorByKey.has(key)) continue;
      const a = bySor.get(key) ?? bySor.set(key, acc()).get(key)!;
      a.requests++;
      all++;
      if (entry.blad) {
        if (SOURCE_ERRORS.has(entry.blad)) a.missing++;
        continue;
      }
      if (!entry.e) continue;
      ok++;
      const waiting = entry.e.reduce((sum, [count]) => sum + (count ?? 0), 0);
      a.waitSum += waiting;
      a.waitN++;
      a.waitMax = Math.max(a.waitMax, waiting);
      a.hours[hour][0] += waiting;
      a.hours[hour][1]++;
      COLORS.forEach((stage, c) => {
        const [count, wait] = entry.e![stage] ?? [null, null];
        const minutes = count ? lowerMinutes(wait) : null;
        if (minutes == null) return;
        a.byColor[c][0]++;
        if (minutes > STAGES[stage].norm!) a.byColor[c][1]++;
        if (OVER.test(wait!.trim())) a.byColor[c][2]++;
      });
    }
    to.health.push({ at: run.at, day, ok, all });
  }
  return to;
}

/** Dni zamknięte: z kompletem pomiarów w odczycie i sprzed dnia ostatniego pomiaru, rosnąco. */
export function closedDays(d: Days): string[] {
  if (!d.last) return [];
  const today = local(d.last).day;
  return [...d.perDay.keys()].filter((day) => day < today && (d.fullFrom == null || day >= d.fullFrom)).sort();
}

/** Historia z uruchomień crona; okna kończą się na dniu przed ostatnim pomiarem. */
export const aggregate = (runs: Run[]) => summarize(addRuns(newDays(), runs));

/** Okno 28 dni i ostatnie 7 z liczników dzień po dniu. */
export function summarize(d: Days): SorHistory | null {
  const { perDay } = d;
  const health = [...d.health].sort((a, b) => a.at - b.at);
  const last = d.last;
  const days = closedDays(d).slice(-WINDOW_DAYS);
  if (!days.length) return null;
  const week = days.slice(-WEEK_DAYS);
  const inWindow = new Set(days);
  const sum = (keys: string[], key: string) => keys.reduce((to, day) => { const a = perDay.get(day)!.get(key); return a ? add(to, a) : to; }, acc());

  const rows: SorHistoryRow[] = [...sorByKey.entries()].map(([key, places]) => {
    const w = sum(days, key);
    const [first, twin] = places;
    return {
      key,
      title: sorTitle(first),
      city: sorCity(first),
      region: first.wojewodztwo,
      ...(twin && { twin: sorCity(twin) }),
      window: stats(w),
      week: stats(sum(week, key)),
      usual: days.length < USUAL_MIN_DAYS ? [] : w.hours.map(([s, n]) => (n >= USUAL_MIN_SAMPLES ? r1(s / n) : null)),
    };
  });

  const total = (keys: string[]) => rows.reduce((to, r) => add(to, sum(keys, r.key)), acc());
  const all = total(days);
  const lastWeek = total(week);
  const regions = new Map<string, Acc>();
  for (const r of rows) add(regions.get(r.region) ?? regions.set(r.region, acc()).get(r.region)!, sum(days, r.key));

  // najdłuższa przerwa w źródle w oknie
  let outage: SorHistory['facts']['outage'] = null;
  let from = 0;
  let requests = 0;
  for (const h of health.filter((x) => inWindow.has(x.day))) {
    if (!h.all || h.ok / h.all >= OUTAGE_SHARE) {
      from = 0;
      continue;
    }
    if (!from) [from, requests] = [h.at, 0];
    requests += h.all;
    const longest = outage ? Date.parse(outage.to) - Date.parse(outage.from) : OUTAGE_MIN_MS - 1;
    if (h.at - from > longest) outage = { from: new Date(from).toISOString(), to: new Date(h.at).toISOString(), requests };
  }

  return {
    version: 1,
    asOf: new Date(last).toISOString(),
    window: { from: days[0], to: days.at(-1)!, days: days.length },
    week: { from: week[0], to: week.at(-1)! },
    rows,
    facts: {
      over: { window: pct(colors(all, 1), colors(all, 0)), week: pct(colors(lastWeek, 1), colors(lastWeek, 0)) },
      overCap: all.byColor.map(([n, , capped]) => pct(capped, n)),
      regions: [...regions.entries()]
        .map(([region, a]) => ({ region, over: pct(colors(a, 1), colors(a, 0)) }))
        .filter((r): r is { region: string; over: number } => r.over != null)
        .sort((a, b) => b.over - a.over),
      outage,
      usual: days.length < USUAL_MIN_DAYS ? [] : all.hours.map(([sum, n]) => (n ? r1(sum / n) : null)),
    },
  };
}

/* ---------- źródła danych ---------- */

/** Wiersz z `wrangler d1 execute --json`: czas crona (s unix albo ISO) i partia jako hex(gz). */
interface RawRow {
  uruchomienie: number | string;
  h: string;
}

const toRun = (r: RawRow): Run => ({
  at: typeof r.uruchomienie === 'number' ? r.uruchomienie * 1000 : Date.parse(r.uruchomienie),
  sor: (JSON.parse(gunzipSync(Buffer.from(r.h, 'hex')).toString('utf8')) as { sor: Record<string, Entry> }).sor,
});

const parseWrangler = (out: string) => (JSON.parse(out.slice(out.indexOf('['))) as { results: RawRow[] }[]).flatMap((d) => d.results);

/** Pierwszy dzień pomiarów (najpierw tabela `archiwum`, od listopada 2026 `pomiary`). */
export const FIRST_DAY = '2026-10-17';
const DAY_S = 86_400;
const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + DAY_S * 1000).toISOString().slice(0, 10);
/** Początek odczytu, od którego `day` ma komplet pomiarów: północ UTC dzień wcześniej — zawsze jeszcze poprzedni dzień czasu polskiego. */
export const readFrom = (day: string) => Date.parse(`${day}T00:00:00Z`) / 1000 - DAY_S;

/** Nieznane zapisy czasu: ostrzeżenie w logu i raport dla przebiegu nocnego. */
function reportUnread(unread: Unread) {
  const report = unreadReport(unread);
  for (const x of report.nieznane) console.warn(`[sor] nieznany zapis czasu: „${x.przyklad}” (${x.ile} ×, ${x.etapy.join(', ')})`);
  if (process.env.SOR_RAPORT) writeFileSync(process.env.SOR_RAPORT, JSON.stringify(report));
}

/**
 * Uruchomienia z D1 od `from` (s unix) do teraz, prosto do liczników dzień po dniu (bez trzymania partii).
 * Tydzień na zapytanie: ok. 5 tys. wierszy, kilkanaście MB tekstu — jedna odpowiedź dla całego okna byłaby zbyt duża.
 */
function fromD1(from: number): Days | null {
  const wrangler = resolve('node_modules/wrangler/bin/wrangler.js');
  const now = Math.floor(Date.now() / 1000);
  const days = newDays(nextDay(local(from * 1000).day));
  const unread = newUnread();
  let rows = 0;
  try {
    for (let start = from; start <= now; start += 7 * DAY_S) {
      const sql = `SELECT uruchomienie, hex(gz) AS h FROM pomiary WHERE uruchomienie >= ${start} AND uruchomienie < ${start + 7 * DAY_S}`;
      const out = execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'zarobki-sor', '--remote', '--json', '--command', sql], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120_000, maxBuffer: 256 * 1024 * 1024,
      });
      const batch = parseWrangler(out).map(toRun);
      rows += batch.length;
      addRuns(days, batch);
      addUnread(unread, batch.filter((r) => r.at >= (now - DAY_S) * 1000));
    }
  } catch (e) {
    console.warn(`[sor] D1 niedostępne (${(e as Error).message.split('\n')[0]})`);
    return null;
  }
  console.info(`[sor] D1: ${rows} uruchomień od ${days.fullFrom}`);
  reportUnread(unread);
  return days;
}

function fromFiles(dir: string): Days {
  const days = newDays();
  const unread = newUnread();
  let rows = 0;
  for (const f of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    const batch = parseWrangler(readFileSync(join(dir, f), 'utf8')).map(toRun);
    rows += batch.length;
    addRuns(days, batch);
    addUnread(unread, batch);
  }
  console.info(`[sor] pliki ${dir}: ${rows} uruchomień`);
  reportUnread(unread);
  return days;
}

const isHistory = (v: unknown): v is SorHistory => {
  const h = v as SorHistory | null;
  return h?.version === 1 && typeof h.asOf === 'string' && Array.isArray(h.rows) && Array.isArray(h.facts?.regions);
};

/** Migawki na produkcji — te same pliki publikuje każdy build (pages/prawa-pacjenta/sor/dane.json.ts, archiwum.json.ts). */
const SNAPSHOT_URL = new URL('/prawa-pacjenta/sor/dane.json', import.meta.env.SITE).href;
const ARCHIVE_URL = new URL('/prawa-pacjenta/sor/archiwum.json', import.meta.env.SITE).href;

async function fromProduction<T>(url: string, valid: (v: unknown) => v is T): Promise<T | null> {
  let error = '';
  // Drugie podejście tylko po błędzie sieci albo 5xx: brak archiwum przez chwilowy błąd kosztowałby nocny odczyt D1
  // od początku pomiarów. 404 i zła treść się nie zmienią.
  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    } catch (e) {
      error = (e as Error).message;
      continue;
    }
    error = `HTTP ${res.status}`;
    if (res.status >= 500) continue;
    if (!res.ok) break;
    try {
      const data: unknown = await res.json();
      if (valid(data)) return data;
      error = 'nieprawidłowy plik';
    } catch (e) {
      error = (e as Error).message;
      if (!(e instanceof SyntaxError)) continue; // przerwane pobieranie treści
    }
    break;
  }
  console.warn(`[sor] brak migawki ${url} (${error})`);
  return null;
}

async function fromSnapshot() {
  const history = await fromProduction(SNAPSHOT_URL, isHistory);
  if (history) console.info(`[sor] historia z migawki produkcji (${history.window.from}–${history.window.to})`);
  return history;
}

/** Okno historii: 28 pełnych dni i zapas na niepełny dzień, w którym odczyt się zaczyna. */
const windowStart = () => Math.floor(Date.now() / 1000) - (WINDOW_DAYS + 2) * DAY_S;

/** Odczyt D1: okno historii; wcześniej tylko wtedy, gdy archiwum urywa się przed oknem, a bez archiwum — od początku pomiarów. */
const readStart = (archive: SorArchive | null) => Math.min(windowStart(), readFrom(archive ? nextDay(archive.days.at(-1)!) : FIRST_DAY));

function withDays(prev: SorArchive | null, days: Days): SorArchive | null {
  const next = mergeArchive(prev, days, closedDays(days));
  if (!next.days.length) return null;
  console.info(`[sor] archiwum: ${next.days[0]}–${next.days.at(-1)}, dopisane dni: ${next.days.length - (prev?.days.length ?? 0)}`);
  return next;
}

function withHistory(days: Days) {
  const history = summarize(days);
  if (history) console.info(`[sor] historia: ${history.window.from}–${history.window.to}`);
  return history;
}

interface Loaded {
  history: SorHistory | null;
  archive: SorArchive | null;
}

let cache: Promise<Loaded> | undefined;

/** Historia dla tego buildu; strona, mapa i plik migawki dzielą jeden odczyt. */
export const sorHistory = async () => (await (cache ??= load())).history;
/** Archiwum miesięcy (lib/sor/archive) — z tego samego odczytu co historia. */
export const sorArchive = async () => (await (cache ??= load())).archive;

async function load(): Promise<Loaded> {
  const mode = process.env.SOR_HISTORIA;
  if (mode === '0') return { history: null, archive: null };
  if (mode && mode !== 'd1' && existsSync(mode) && statSync(mode).isDirectory()) {
    const days = fromFiles(mode);
    return { history: withHistory(days), archive: withDays(null, days) };
  }
  if (mode === 'd1') {
    // Nocny i ręczny przebieg — jedyny, który zakłada archiwum od początku pomiarów, gdy produkcja go nie ma
    // albo ma policzone innym odczytem czasu
    const prev = await fromProduction(ARCHIVE_URL, isArchive);
    const base = prev && isCurrent(prev) ? prev : null;
    if (prev && !base) console.info('[sor] zmienił się odczyt czasu: archiwum liczone od początku pomiarów');
    const days = fromD1(readStart(base));
    if (days) return { history: withHistory(days), archive: withDays(base, days) };
    // nieudany odczyt: obie migawki z produkcji przechodzą dalej bez zmian, następna noc nadrobi dni z okna
    return { history: await fromSnapshot(), archive: prev };
  }
  const [prev, history] = await Promise.all([fromProduction(ARCHIVE_URL, isArchive), fromSnapshot()]);
  // Lokalny build nigdy nie czyta bazy, a build po pushu w CI tylko wtedy, gdy produkcja nie ma migawki historii (okno 28 dni).
  // Archiwum, którego produkcja nie ma, zakłada dopiero przebieg nocny — do tego czasu pliku nie ma w spisie.
  if (process.env.CI !== 'true' || history) return { history, archive: prev };
  const days = fromD1(prev ? readStart(prev) : windowStart());
  return { history: days && withHistory(days), archive: days && prev ? withDays(prev, days) : prev };
}
