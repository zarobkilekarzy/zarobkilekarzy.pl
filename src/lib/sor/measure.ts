/**
 * Kolejka jednego SOR wobec norm czasu — wspólne dla buildu (lib/sor/map) i adaptera danych na żywo
 * (lib/sor/live). Schemat pliku z migawkami: workers/sor/src/index.js.
 *
 * Normy: rozporządzenie Ministra Zdrowia w sprawie szpitalnego oddziału ratunkowego, § 6 ust. 9
 * (t.j. Dz.U. 2025 poz. 1646) — najdłuższy czas oczekiwania na pierwszy kontakt z lekarzem w każdej
 * z pięciu kategorii pilności. Etapy API „Priorytet najwyższy … najniższy” przypisujemy kolorom
 * kategorii w tej samej kolejności.
 *
 * Czasy z portalu to „średnie przybliżone czasy oczekiwania” (rozporządzenie o TOPSOR, Dz.U. 2021
 * poz. 1182, § 3 pkt 1), podawane tekstem i ucinane. Od połowy grudnia 2026 r. liczba kończy się na normie:
 * dalej jest tylko „powyżej 60 minut” (żółta), „powyżej 120 minut” (zielona), „powyżej 240 minut” (niebieska),
 * więc wiadomo, że norma jest przekroczona, ale nie — o ile. Wcześniej portal podawał liczbę dalej i kończył na
 * „powyżej 2 (4, 6) godzin”; pomiary z tamtego czasu czyta historia (lib/sor/history), stąd oba zapisy.
 * W kategoriach czerwonej i pomarańczowej portal zawsze pokazuje tekst normy („natychmiast”,
 * „poniżej 10 minut”), więc tych dwóch nie da się porównać z normą.
 */
import { fill, OVER, SOR_TEXT_PL, type SorText } from './text';

export interface Stage {
  label: string;
  /** kolor kategorii pilności */
  color?: string;
  /** norma w minutach (0 = natychmiast) */
  norm?: number;
}

/** Etapy w kolejności pliku migawek (`etapy`). */
export const ETAPY = ['Rejestracja', 'Triaż', 'Priorytet najwyższy', 'Priorytet wysoki', 'Priorytet średni', 'Priorytet niski', 'Priorytet najniższy'] as const;

export const STAGES: Stage[] = [
  { label: 'Rejestracja' },
  { label: 'Triaż' },
  { label: 'Najwyższy', color: 'czerwony', norm: 0 },
  { label: 'Wysoki', color: 'pomarańczowy', norm: 10 },
  { label: 'Średni', color: 'żółty', norm: 60 },
  { label: 'Niski', color: 'zielony', norm: 120 },
  { label: 'Najniższy', color: 'niebieski', norm: 240 },
];

/** Norma tekstem: „natychmiast”, „do 60 min” — w języku napisów `t` (domyślnie po polsku, lib/sor/text). */
export const normText = (norm: number, t: Pick<SorText, 'normNow' | 'normUpTo'> = SOR_TEXT_PL) => (norm === 0 ? t.normNow : fill(t.normUpTo, { n: norm }));

/** Wpis jednego SOR w sor/teraz.json. */
export interface Entry {
  /** chwila zapytania (ISO, UTC) */
  t: string;
  /** chwila wygenerowania odpowiedzi przez portal */
  ts?: string;
  /** wszyscy pacjenci w SOR */
  w?: number | null;
  /** 7 par [liczba osób, czas tekstem] w kolejności ETAPY */
  e?: [number | null, string | null][];
  /** etapy spoza listy, surowo: [nazwa, liczba, czas] */
  inne?: [string, number | null, string | null][];
  blad?: string;
  /** ostatni poprawny pomiar przy błędzie */
  poprzedni?: Entry;
}

export interface Snapshot {
  zrodlo: string;
  aktualizacja: string;
  etapy: string[];
  sor: Record<string, Entry>;
}

/**
 * Zapisy, z których czytamy minuty: [wzorzec, minuty z dopasowania]. Wzorzec obejmuje cały zapis: „60 min i więcej”
 * to nie 60 minut, więc ma zostać nieznany (lib/sor/unread go zgłosi). Nowy zapis portalu = nowa pozycja.
 */
const READS: [RegExp, (m: RegExpExecArray) => number][] = [
  [/^(\d+)\s*min(?:ut[ay]?)?$/, (m) => Number(m[1])],
  [OVER, (m) => Number(m[1]) * (m[2] === 'godzin' ? 60 : 1) + 1],
];

/** Znak odczytu dla archiwum (lib/sor/archive): inne wzorce = archiwum policzone od nowa z zapisanych pomiarów. */
export const READING = READS.map(([re]) => re.source).join(' | ');

/** Dolna granica czasu w minutach; null = „-”, brak albo tekst bez pomiaru („natychmiast”, „poniżej 10 minut”). */
export function lowerMinutes(wait: string | null): number | null {
  const text = wait?.trim();
  if (!text) return null;
  for (const [re, minutes] of READS) {
    const m = re.exec(text);
    if (m) return minutes(m);
  }
  return null;
}

/**
 * Pierwszy dzień w całości po zmianie w portalu (opis na górze pliku). W chwili zmiany odsetek ponad normą skoczył,
 * choć liczba czekających nie wzrosła, więc okres, który zaczyna się wcześniej, miesza dwie nieporównywalne serie.
 */
const NEW_SERIES = '2026-12-18';
export const isMixed = (period: { from: string; to: string }) => period.from < NEW_SERIES && period.to >= NEW_SERIES;

export interface Measure {
  /**
   * 0 = nikt nie czeka w kategoriach pilności, 1 = czas w normie, 2 = ponad normę (o ile — portal nie
   * podaje); null = czekają tylko pacjenci czerwoni i pomarańczowi (czasu nie podano)
   */
  cls: 0 | 1 | 2 | null;
  /** osoby przed kontaktem z lekarzem (suma etapów) */
  before: number;
  /** osoby we wszystkich kategoriach z czasem ponad normę */
  overCount: number;
  /** czas ponad normę, po etapach */
  over: boolean[];
}

export function measure(e: NonNullable<Entry['e']>): Measure {
  let anyone = false, cls: 0 | 1 | 2 = 0;
  let overCount = 0;
  const over = e.map(([count, wait], i) => {
    const norm = STAGES[i].norm;
    if (norm == null || !count) return false;
    anyone = true;
    const low = lowerMinutes(wait);
    if (norm === 0 || low == null) return false;
    if (low <= norm) {
      cls ||= 1;
      return false;
    }
    cls = 2;
    overCount += count;
    return true;
  });
  const before = e.reduce((sum, [count]) => sum + (count ?? 0), 0);
  return { cls: anyone && cls === 0 ? null : cls, before, overCount, over };
}
