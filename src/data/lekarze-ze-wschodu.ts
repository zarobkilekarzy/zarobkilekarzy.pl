/**
 * Analiza /analizy/lekarze-ze-wschodu/: liczby do wykresów i tabel. Tekst i przypisy są
 * w content/articles/lekarze-ze-wschodu.mdx — liczby w zdaniach są tam wpisane ręcznie,
 * więc przy nowym odczycie trzeba je poprawić razem z tym plikiem.
 *
 * Źródła (odczyt 16.10.2026):
 * - LEW: dane CEM przygotowane dla „Rzeczpospolitej” (16.06.2026) — podejścia i zdane od 2021 r.;
 * - wygaszenia PWZ po terminie B1 (1.05.2026): Rzeczpospolita (13.05 i 11.06.2026, dane NIL),
 *   Rynek Zdrowia (2.06 i 12.06.2026);
 * - stan PWZ: NIL, „Zestawienie ilościowe wg rodzaju PWZ” (zestawienie nr 7) na 31.12.2024 i 30.06.2026.
 * Odsetki liczymy tu z liczb bezwzględnych, żeby wykres i tekst nie rozjechały się z danymi.
 */
import type { BarRow, CompareTable } from '@/types';
import { formatPL } from '@/lib/format';

/** Publikacje, na które powołują się podpisy ilustracji i StatRow (w treści — przypisy). */
export const LINKS = {
  nil2026: 'https://nil.org.pl/uploaded_files/1783510889_30062026-zestawienie-nr-7.pdf',
  nil2024: 'https://nil.org.pl/uploaded_files/1737380333_zestawienie-nr-7-31122024.pdf',
  rzLew: 'https://www.rp.pl/zdrowie/art44618561-lekarze-z-ukrainy-i-bialorusi-oblewaja-polski-egzamin-medyczny',
  rzWeto: 'https://www.rp.pl/ochrona-zdrowia/art44609441-prezydent-wetuje-lekarzy-bez-znajomosci-polskiego-czesc-medykow-z-ukrainy-straci-prawo-do-wykonywania-zawodu',
  rzMaj: 'https://www.rp.pl/ochrona-zdrowia/art44364801-lekarze-z-ukrainy-traca-prawo-do-pracy-szpitale-alarmuja-zabraknie-rak-do-leczenia',
  rynek300: 'https://www.rynekzdrowia.pl/Prawo/Juz-300-lekarzy-spoza-Unii-stracilo-uprawnienia-Czekaja-na-decyzje-prezydenta,285018,2.html',
  rynek800: 'https://www.rynekzdrowia.pl/Prawo/Efekt-weta-nawet-800-lekarzy-z-Ukrainy-straci-uprawnienia-Moga-nostryfikowac-dyplom,285405,2.html',
} as const;

const share = (part: number, whole: number) => (part / whole) * 100;
/** 8,55 → „8,6%” */
const pct = (v: number, decimals = 1) => `${formatPL(v, decimals)}%`;
const MINUS = '−';
const signed = (v: number) => `${v < 0 ? MINUS : '+'}${formatPL(Math.abs(v))}`;

/* ---------- 1. LEW od 2021 r. do sesji wiosennej 2026: podejścia i zdane (CEM dla Rz) ---------- */

interface Attempts {
  label: string;
  passed: number;
  attempts: number;
}

/** Liczby podejść, nie osób: ta sama osoba może zdawać kilka razy. Bez „innych narodowości” — źródło ich nie sumuje. */
export const LEW: Attempts[] = [
  { label: 'Obywatele Białorusi', passed: 280, attempts: 1925 },
  { label: 'Polacy z dyplomem spoza UE', passed: 26, attempts: 279 },
  { label: 'Obywatele Ukrainy', passed: 165, attempts: 1928 },
];

export const LEW_TOTAL: Attempts = {
  label: 'Trzy grupy razem',
  passed: LEW.reduce((s, r) => s + r.passed, 0),
  attempts: LEW.reduce((s, r) => s + r.attempts, 0),
};

/** 471 z 4 132 → 11,4% */
export const lewTotalPct = pct(share(LEW_TOTAL.passed, LEW_TOTAL.attempts));

export const lewRows: BarRow[] = [...LEW, LEW_TOTAL].map((r) => ({
  label: r.label,
  note: `· ${formatPL(r.passed)} z ${formatPL(r.attempts)} podejść`,
  value: share(r.passed, r.attempts),
  display: pct(share(r.passed, r.attempts)),
  highlight: r === LEW_TOTAL,
}));

/* ---------- 1a. LEK i LEW: reguły i zdawalność (infografika „Ten sam egzaminator, inne reguły”) ---------- */

/**
 * Reguły obu egzaminów — ustawa o zawodach lekarza (tekst jedn. Dz.U. 2026 poz. 37): LEK art. 14c ust. 3–5 (baza pytań
 * udostępniana przed egzaminem, 70% pytań z bazy, publikacja pytań z odpowiedziami w 7 dni), art. 14e ust. 4 (próg 56%);
 * LEW art. 6e ust. 3–5 (test niedostępny, pytania z odpowiedziami po 5 latach), art. 6g ust. 4 (próg 60%).
 * Opłata za LEW: rozporządzenie MZ, Dz.U. 2021 poz. 341, § 16.
 */
export const EXAM_RULES = {
  lek: { fromBank: 70, publishedAfterDays: 7, passMark: 56 },
  lew: { fromBank: 0, publishedAfterYears: 5, passMark: 60, fee: 700 },
} as const;

/** Okres danych LEW (CEM dla Rz) — podpis wyniku na infografice. */
export const LEW_PERIOD = { from: '2021', to: 'wiosna 2026' };

/**
 * LEK w sesjach od wiosny 2023 do wiosny 2026: pierwsza tabela „Zbiorcze wyniki” statystyki CEM (lep_s.php, odczyt
 * 12.12.2026) — przystąpiło i zdało, wszyscy (OGÓŁEM) i wiersz „uczelnie zagraniczne”. Jesienią 2024 r. pod nią są
 * jeszcze tabele według ukończenia studiów i podejścia — nie te. Tabele z lat 2021–2022 mają inny układ (wiosna 2021
 * bez tabeli), dlatego okres zaczyna się od 2023 r.
 */
const LEK_SESSIONS = [
  { session: 'wiosna 2023', all: { sat: 8483, passed: 8237 }, foreign: { sat: 467, passed: 436 } },
  { session: 'jesień 2023', all: { sat: 8442, passed: 8282 }, foreign: { sat: 597, passed: 566 } },
  { session: 'wiosna 2024', all: { sat: 9818, passed: 9608 }, foreign: { sat: 718, passed: 679 } },
  { session: 'jesień 2024', all: { sat: 8852, passed: 8474 }, foreign: { sat: 864, passed: 782 } },
  { session: 'wiosna 2025', all: { sat: 10714, passed: 10554 }, foreign: { sat: 1030, passed: 997 } },
  { session: 'jesień 2025', all: { sat: 9850, passed: 9679 }, foreign: { sat: 1189, passed: 1141 } },
  { session: 'wiosna 2026', all: { sat: 11030, passed: 10677 }, foreign: { sat: 911, passed: 816 } },
];
export const LEK_PERIOD = { from: LEK_SESSIONS[0].session, to: LEK_SESSIONS.at(-1)!.session };

/** Absolwenci polskich uczelni (z egzaminem po angielsku) = OGÓŁEM bez „uczelni zagranicznych”, z powtórkami — ta sama miara co LEW_TOTAL. */
export const LEK_POLISH: Attempts = {
  label: 'LEK, polskie uczelnie',
  passed: LEK_SESSIONS.reduce((s, r) => s + r.all.passed - r.foreign.passed, 0),
  attempts: LEK_SESSIONS.reduce((s, r) => s + r.all.sat - r.foreign.sat, 0),
};

/** 60 094 z 61 413 → 97,9% */
export const lekPolishPct = pct(share(LEK_POLISH.passed, LEK_POLISH.attempts));

/* ---------- 2. Wygaszone PWZ po terminie B1 (1.05.2026): narastająco ---------- */

/** Jedna seria w kolejnych dniach, a nie różne miary; ostatni wiersz to szacunek, nie dane. */
export const lapsedRows: BarRow[] = [
  { label: 'do 12 maja 2026', note: '· Rzeczpospolita', value: 207, display: '207' },
  { label: 'początek czerwca', note: '· Rynek Zdrowia', value: 300, display: 'ok. 300' },
  { label: 'do 11 czerwca', note: '· dane NIL', value: 441, display: '441', highlight: true },
  { label: 'docelowo', note: '· szacunek NIL', value: 800, display: 'ok. 800', secondary: true },
];

/* ---------- 3. Wygaszone PWZ do 12 maja 2026 według województw (Rzeczpospolita) ---------- */

/** Osiem województw podanych przez Rz; razem 200, a „łącznie 207” — 7 źródło nie przypisuje. */
export const REGIONS_MAY: { label: string; n: number }[] = [
  { label: 'mazowieckie', n: 107 },
  { label: 'warmińsko-mazurskie', n: 26 },
  { label: 'podlaskie', n: 19 },
  { label: 'lubelskie', n: 16 },
  { label: 'śląskie', n: 15 },
  { label: 'dolnośląskie', n: 8 },
  { label: 'wielkopolskie', n: 5 },
  { label: 'małopolskie', n: 4 },
];

export const REGIONS_MAY_TOTAL = 207;
export const regionsListed = REGIONS_MAY.reduce((s, r) => s + r.n, 0); // 200

export const regionRows: BarRow[] = [
  ...REGIONS_MAY.map((r, i) => ({ label: r.label, value: r.n, display: formatPL(r.n), highlight: i === 0 })),
  {
    label: 'bez przypisania w źródle',
    value: REGIONS_MAY_TOTAL - regionsListed,
    display: formatPL(REGIONS_MAY_TOTAL - regionsListed),
    secondary: true,
  },
];

/* ---------- 4. Prawa wykonywania zawodu lekarzy spoza UE i cudzoziemców (NIL, zestawienie nr 7) ---------- */

interface Stock {
  label: string;
  /** 31.12.2024 */
  before: number;
  /** 30.06.2026 */
  after: number;
}

/** Tylko lekarze (bez lekarzy dentystów). Pozycje zestawienia: 17, 18 oraz 13+14. */
export const STOCK: Stock[] = [
  { label: 'Warunkowe PWZ lekarza spoza UE (poz. 18)', before: 2607, after: 1867 },
  { label: 'PWZ lekarza spoza UE na określony zakres czynności (poz. 17)', before: 756, after: 619 },
  { label: 'PWZ lekarza cudzoziemca, bez obywateli UE (poz. 13 i 14)', before: 36 + 1296, after: 32 + 2783 },
];

export const stockTable: CompareTable = {
  columns: ['', '31.12.2024', '30.06.2026', 'Zmiana'],
  rows: STOCK.map((s) => ({
    cells: [
      s.label,
      formatPL(s.before),
      formatPL(s.after),
      `${signed(s.after - s.before)} (${s.after < s.before ? MINUS : '+'}${formatPL(Math.abs(share(s.after - s.before, s.before)))}%)`,
    ],
  })),
};
