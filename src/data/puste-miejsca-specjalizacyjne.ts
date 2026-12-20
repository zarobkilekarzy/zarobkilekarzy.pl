/**
 * Analiza /analizy/puste-miejsca-specjalizacyjne/: dlaczego miejsca specjalizacyjne zostają puste.
 *
 * Sesje jesienne 2022–2025 bierzemy z data/dlaczego-brakuje-lekarzy.ts (AUTUMN), jesień 2026 dopisujemy
 * tutaj, dopóki nie trafi do AUTUMN (tam zmieniłaby tekst innej analizy — zakresy i liczbę sesji).
 *
 * Obsada według dziedzin i województw — liczenie własne z ostatecznej listy zakwalifikowanych CMKP
 * (jesień 2026: 4 428 rezydentur i 1 163 miejsca pozarezydenckie, zgodnie z komunikatem CMKP z 19.11.2026)
 * i wykazu miejsc. Lista nie podaje jednostki szkolącej, więc najmniejsza jednostka to województwo.
 * Tabele i skrypt: research/specjalizacja-lekarska/obsada-cmkp/ (poza repo). Liczby „po dwóch etapach”:
 * trzeci etap (tylko rezydentury priorytetowe) CMKP podaje bez rozbicia na dziedziny i województwa.
 */
import { AUTUMN, type Session } from '@/data/dlaczego-brakuje-lekarzy';
import { PRIORITY_FIELDS } from '@/data/wedlug-specjalizacji';
import { ROWS as PIT_ROWS } from '@/data/dochody-w-pit';

export const LINKS = {
  /** CMKP, wykaz miejsc na postępowanie jesień 2026 (rezydenckie i pozarezydenckie według dziedzin i województw) */
  places2026: 'https://www.cmkp.edu.pl/wp-content/uploads/2026/08/LICZBA-miejsc-na-postepowanie-jesien-2026.pdf',
  /** CMKP, ostateczna lista zakwalifikowanych jesień 2026 (dziedzina, województwo, tryb) */
  qualified2026: 'https://www.cmkp.edu.pl/wp-content/uploads/2026/11/Lista-lekarzy-zakwalikowanych-wyniki-ostateczne-jesien-2026.pdf',
  /** CMKP, 19.11.2026 — wyniki po dwóch etapach */
  results2026: 'https://www.cmkp.edu.pl/aktualnosci/opublikowano-ostateczne-wyniki-rekrutacji-na-specjalizacje-w-sesji-jesien-2026',
  /** CMKP — wyniki po trzecim etapie (5 940, w tym 4 777 rezydentur) */
  thirdStage2026: 'https://www.cmkp.edu.pl/aktualnosci/ostateczne-wyniki-jesiennego-naboru-na-specjalizacje',
  /** CMKP, wykaz miejsc jesień 2025 */
  places2025: 'https://www.cmkp.edu.pl/wp-content/uploads/2025/08/Liczba-miejsc-szkoleniowych-jesien-2025.pdf',
  /** CMKP, lista zakwalifikowanych jesień 2025 */
  qualified2025: 'https://www.cmkp.edu.pl/wp-content/uploads/2025/11/Lista-rankingowa-lekarzy-i-lekarzy-dentystow-ZAKWALIFIKOWANYCH-po-postepowaniu-jesien-2025.pdf',
  /** CMKP, lista niezakwalifikowanych jesień 2025 — same numery wniosków */
  notQualified2025: 'https://www.cmkp.edu.pl/wp-content/uploads/2025/11/Lista-lekarzy-i-lekarzy-dentystow-NIEZAKWALIFIKOWANYCH-do-szkolenia-specjalizacyjnego-po-postepowaniu-jesien-2025.pdf',
  /** NIK, „Zasoby kadry medycznej”, 2023 — s. 41–42 */
  nik: 'https://www.nik.gov.pl/plik/id,28020,vp,30841.pdf',
  /** Gazeta Lekarska, rozmowa z prof. Michałem Holeckim, 12.11.2026 */
  holecki: 'https://gazetalekarska.pl/prof-michal-holecki-interna-wymaga-gruntownych-zmian/',
  /** PAP / Bankier, rozmowa z Sebastianem Goncerzem, 20.07.2026 */
  goncerz: 'https://www.bankier.pl/wiadomosc/Szef-Porozumienia-Rezydentow-Mlodzi-lekarze-chca-lepszego-szkolenia-nie-podwyzek-9170122.html',
  /** Kupis i in., Scientific Reports 2024 — ankieta absolwentów */
  kupis: 'https://doi.org/10.1038/s41598-024-79079-7',
  /** CMKP, 11.09.2024 — ponowna akredytacja jednostek */
  accreditation: 'https://www.cmkp.edu.pl/aktualnosci/nadal-mozna-uzyskac-akredytacje-na-szkolenia-specjalizacyjne-lekarzy',
  /** Ustawa o zawodach lekarza i lekarza dentysty, t.j. Dz.U. 2026 poz. 37 */
  act: 'https://api.sejm.gov.pl/eli/acts/DU/2026/37/text.pdf',
} as const;

/** Jesień 2026 po dwóch etapach (CMKP, 19.11.2026). */
export const AUTUMN_2026: Session = {
  label: 'Jesień 2026',
  residency: { offered: 6530, filled: 4428 },
  nonResidency: { offered: 7752, filled: 1163 },
  applications: 8486,
  source: { label: 'CMKP', href: LINKS.results2026 },
};

/** Sesje jesienne 2022–2026. */
export const SESSIONS: Session[] = [...AUTUMN, AUTUMN_2026];

/** Trzeci, dodatkowy etap jesieni 2026: tylko rezydentury w dziedzinach priorytetowych (art. 16ca u.z.l.). */
export const THIRD_STAGE_2026 = { rez: 349, rezAfter: 4777, totalAfter: 5940 } as const;

/** Jesień 2025: 2 428 numerów wniosków na liście niezakwalifikowanych (policzone z PDF). */
export const NOT_QUALIFIED_2025 = 2428;

export const pct = (part: number, whole: number, decimals = 0) => Math.round((part / whole) * 100 * 10 ** decimals) / 10 ** decimals;

/** Razem w pięciu sesjach: rezydentury ogłoszone i obsadzone. */
export const RES_TOTAL = SESSIONS.reduce(
  (s, x) => ({ offered: s.offered + x.residency.offered, filled: s.filled + x.residency.filled }),
  { offered: 0, filled: 0 },
);

/* ── Dziedziny, jesień 2026 ─────────────────────────────────────────────────── */

export interface Field {
  name: string;
  rez: number;
  rezFilled: number;
  non: number;
  nonFilled: number;
  dental: boolean;
  priority: boolean;
}

/** [dziedzina, rezydentury, obsadzone, pozarezydenckie, obsadzone, stomatologiczna?] — 83 dziedziny, sumy = CMKP. */
const RAW_2026: [string, number, number, number, number, boolean?][] = [
  ['Alergologia', 21, 20, 16, 16],
  ['Anestezjologia i intensywna terapia', 182, 175, 55, 33],
  ['Angiologia', 0, 0, 20, 7],
  ['Audiologia i foniatria', 0, 0, 53, 17],
  ['Balneologia i medycyna fizykalna', 8, 3, 20, 12],
  ['Chirurgia dziecięca', 37, 32, 7, 3],
  ['Chirurgia klatki piersiowej', 15, 11, 9, 3],
  ['Chirurgia naczyniowa', 21, 19, 11, 7],
  ['Chirurgia ogólna', 297, 240, 139, 21],
  ['Chirurgia onkologiczna', 43, 31, 27, 26],
  ['Chirurgia plastyczna', 10, 8, 1, 1],
  ['Chirurgia stomatologiczna', 36, 32, 3, 2, true],
  ['Chirurgia szczękowo-twarzowa', 22, 20, 0, 0, true],
  ['Choroby płuc', 84, 75, 35, 15],
  ['Choroby płuc dzieci', 15, 10, 12, 8],
  ['Choroby wewnętrzne', 774, 426, 2373, 19],
  ['Choroby zakaźne', 134, 39, 62, 12],
  ['Dermatologia i wenerologia', 28, 28, 15, 10],
  ['Diabetologia', 43, 42, 21, 20],
  ['Diagnostyka laboratoryjna', 3, 0, 0, 0],
  ['Endokrynologia', 22, 21, 11, 9],
  ['Endokrynologia ginekologiczna i rozrodczość', 0, 0, 8, 8],
  ['Endokrynologia i diabetologia dziecięca', 22, 20, 4, 4],
  ['Epidemiologia', 9, 3, 3, 2],
  ['Farmakologia kliniczna', 7, 1, 10, 2],
  ['Gastroenterologia', 36, 34, 23, 23],
  ['Gastroenterologia dziecięca', 11, 11, 6, 5],
  ['Genetyka kliniczna', 12, 10, 4, 4],
  ['Geriatria', 87, 24, 87, 17],
  ['Ginekologia onkologiczna', 0, 0, 47, 22],
  ['Hematologia', 90, 49, 49, 8],
  ['Hipertensjologia', 0, 0, 74, 1],
  ['Immunologia kliniczna', 8, 1, 17, 13],
  ['Intensywna terapia', 0, 0, 35, 4],
  ['Kardiochirurgia', 40, 22, 23, 2],
  ['Kardiologia', 201, 184, 386, 74],
  ['Kardiologia dziecięca', 15, 14, 17, 9],
  ['Medycyna lotnicza', 0, 0, 0, 0],
  ['Medycyna morska i tropikalna', 5, 1, 0, 0],
  ['Medycyna nuklearna', 39, 31, 18, 9],
  ['Medycyna paliatywna', 27, 6, 100, 38],
  ['Medycyna pracy', 22, 20, 35, 26],
  ['Medycyna ratunkowa', 331, 73, 283, 35],
  ['Medycyna rodzinna', 749, 523, 1429, 75],
  ['Medycyna sportowa', 5, 0, 5, 5],
  ['Medycyna sądowa', 20, 7, 14, 0],
  ['Mikrobiologia lekarska', 8, 0, 7, 1],
  ['Nefrologia', 117, 65, 61, 21],
  ['Nefrologia dziecięca', 21, 13, 18, 5],
  ['Neonatologia', 144, 48, 105, 4],
  ['Neurochirurgia', 19, 17, 3, 2],
  ['Neurologia', 287, 214, 193, 13],
  ['Neurologia dziecięca', 16, 16, 14, 10],
  ['Neuropatologia', 0, 0, 4, 0],
  ['Okulistyka', 85, 81, 90, 83],
  ['Onkologia i hematologia dziecięca', 19, 8, 29, 12],
  ['Onkologia kliniczna', 177, 117, 111, 16],
  ['Ortodoncja', 28, 27, 4, 4, true],
  ['Ortopedia i traumatologia narządu ruchu', 173, 160, 347, 59],
  ['Otorynolaryngologia', 50, 43, 16, 14],
  ['Otorynolaryngologia dziecięca', 10, 9, 8, 4],
  ['Patomorfologia', 85, 41, 30, 2],
  ['Pediatria', 443, 311, 248, 16],
  ['Pediatria metaboliczna', 7, 1, 3, 1],
  ['Perinatologia', 0, 0, 17, 17],
  ['Periodontologia', 22, 19, 1, 1, true],
  ['Położnictwo i ginekologia', 264, 235, 67, 22],
  ['Protetyka stomatologiczna', 35, 31, 4, 4, true],
  ['Psychiatria', 265, 252, 46, 30],
  ['Psychiatria dzieci i młodzieży', 41, 41, 15, 15],
  ['Radiologia i diagnostyka obrazowa', 176, 164, 163, 93],
  ['Radioterapia onkologiczna', 100, 39, 88, 3],
  ['Rehabilitacja medyczna', 150, 35, 315, 26],
  ['Reumatologia', 38, 33, 10, 9],
  ['Seksuologia', 0, 0, 6, 6],
  ['Stomatologia dziecięca', 41, 34, 0, 0, true],
  ['Stomatologia zachowawcza z endodoncją', 65, 44, 2, 2],
  ['Toksykologia kliniczna', 17, 0, 20, 1],
  ['Transfuzjologia kliniczna', 32, 1, 24, 3],
  ['Transplantologia kliniczna', 0, 0, 92, 23],
  ['Urologia', 64, 63, 12, 11],
  ['Urologia dziecięca', 0, 0, 10, 2],
  ['Zdrowie publiczne', 0, 0, 2, 1],
];

const PRIORITY = new Set<string>(PRIORITY_FIELDS);

export const FIELDS_2026: Field[] = RAW_2026.map(([name, rez, rezFilled, non, nonFilled, dental]) => ({
  name, rez, rezFilled, non, nonFilled, dental: !!dental, priority: PRIORITY.has(name.toLowerCase()),
}));

export const field = (name: string) => {
  const f = FIELDS_2026.find((x) => x.name === name);
  if (!f) throw new Error(`[puste-miejsca] brak dziedziny „${name}”`);
  return f;
};

const sumRez = (fs: Field[]) => fs.reduce((s, f) => ({ rez: s.rez + f.rez, filled: s.filled + f.rezFilled }), { rez: 0, filled: 0 });

/** Rezydentury w dziedzinach priorytetowych i pozostałych, jesień 2026 po dwóch etapach. */
export const PRIORITY_2026 = { priority: sumRez(FIELDS_2026.filter((f) => f.priority)), other: sumRez(FIELDS_2026.filter((f) => !f.priority)) };
/** To samo jesienią 2025 (liczenie z listy i wykazu 2025, tabela dziedziny_2025.csv). */
export const PRIORITY_2025 = { priority: { rez: 4903, filled: 2783 }, other: { rez: 1750, filled: 1313 } } as const;

{
  const t = sumRez(FIELDS_2026);
  if (t.rez !== AUTUMN_2026.residency.offered || t.filled !== AUTUMN_2026.residency.filled) {
    throw new Error(`[puste-miejsca] suma dziedzin ${t.rez}/${t.filled} ≠ CMKP`);
  }
}

/** Dziedziny z co najmniej `min` rezydenturami, od najniższej obsady. */
export const fieldsByFill = (min = 20) =>
  FIELDS_2026.filter((f) => f.rez >= min).sort((a, b) => a.rezFilled / a.rez - b.rezFilled / b.rez || b.rez - a.rez);

/* ── Województwa ────────────────────────────────────────────────────────────── */

/**
 * Rezydentury według województw. `expected` — obsada, jaką województwo miałoby, gdyby każda jego dziedzina
 * obsadzała się tak jak w całym kraju (te same dziedziny i liczby miejsc, krajowe odsetki) — liczenie własne.
 */
export const REGIONS = [
  { name: 'dolnośląskie', rez: 456, filled: 334, expected: 67.5, y2025: [454, 345] },
  { name: 'kujawsko-pomorskie', rez: 400, filled: 233, expected: 67.0, y2025: [378, 207] },
  { name: 'lubelskie', rez: 404, filled: 239, expected: 65.9, y2025: [398, 217] },
  { name: 'lubuskie', rez: 198, filled: 88, expected: 64.9, y2025: [207, 94] },
  { name: 'łódzkie', rez: 493, filled: 351, expected: 68.2, y2025: [434, 303] },
  { name: 'małopolskie', rez: 588, filled: 436, expected: 67.3, y2025: [651, 373] },
  { name: 'mazowieckie', rez: 712, filled: 594, expected: 70.2, y2025: [915, 678] },
  { name: 'opolskie', rez: 226, filled: 121, expected: 70.6, y2025: [208, 94] },
  { name: 'podkarpackie', rez: 369, filled: 222, expected: 69.2, y2025: [414, 208] },
  { name: 'podlaskie', rez: 328, filled: 192, expected: 65.2, y2025: [303, 180] },
  { name: 'pomorskie', rez: 418, filled: 319, expected: 63.3, y2025: [414, 272] },
  { name: 'śląskie', rez: 574, filled: 435, expected: 69.6, y2025: [612, 399] },
  { name: 'świętokrzyskie', rez: 259, filled: 125, expected: 66.9, y2025: [203, 107] },
  { name: 'warmińsko-mazurskie', rez: 289, filled: 138, expected: 69.3, y2025: [281, 115] },
  { name: 'wielkopolskie', rez: 499, filled: 398, expected: 69.0, y2025: [431, 323] },
  { name: 'zachodniopomorskie', rez: 317, filled: 203, expected: 67.7, y2025: [350, 181] },
] as const;

{
  const t = REGIONS.reduce((s, r) => [s[0] + r.rez, s[1] + r.filled], [0, 0]);
  if (t[0] !== AUTUMN_2026.residency.offered || t[1] !== AUTUMN_2026.residency.filled) {
    throw new Error(`[puste-miejsca] suma województw ${t[0]}/${t[1]} ≠ CMKP`);
  }
}

export const regionFill = (r: (typeof REGIONS)[number]) => pct(r.filled, r.rez, 1);
export const EXPECTED_RANGE = { min: Math.min(...REGIONS.map((r) => r.expected)), max: Math.max(...REGIONS.map((r) => r.expected)) };
export const ACTUAL_RANGE = { min: Math.min(...REGIONS.map(regionFill)), max: Math.max(...REGIONS.map(regionFill)) };

/* ── Obsada a późniejsze dochody (PIT) ──────────────────────────────────────── */

/** Mediana rocznej sumy w PIT za 2025 r. (data/dochody-w-pit.ts) dla dziedzin z co najmniej 20 rezydenturami. */
export const PIT_POINTS = fieldsByFill(20)
  .map((f) => ({ f, pit: PIT_ROWS.find((r) => r.name === f.name) }))
  .filter((x): x is { f: Field; pit: (typeof PIT_ROWS)[number] } => !!x.pit)
  .map(({ f, pit }) => ({ name: f.name, median: pit.d[4], fill: pct(f.rezFilled, f.rez, 1), rez: f.rez, filled: f.rezFilled, dental: f.dental }));

/** Współczynnik korelacji Pearsona. */
export function pearson(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let k = 0; k < n; k++) {
    sxy += (xs[k] - mx) * (ys[k] - my);
    sxx += (xs[k] - mx) ** 2;
    syy += (ys[k] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}

export const PIT_CORR = pearson(PIT_POINTS.map((p) => p.median), PIT_POINTS.map((p) => p.fill));

/**
 * Lekarze z tytułem specjalisty albo II stopniem specjalizacji, wykonujący zawód — NIL, zestawienie nr 4,
 * stan 30.11.2026 (wiersz „Lekarska”, kolumna wykonujących). Tylko dziedziny lekarskie z co najmniej 300 osobami.
 */
export const SPECIALISTS_DATE = '30.11.2026';
export const SPECIALISTS_2026: Record<string, number> = {
  'Alergologia': 1563,
  'Anestezjologia i intensywna terapia': 6630,
  'Angiologia': 307,
  'Audiologia i foniatria': 399,
  'Balneologia i medycyna fizykalna': 648,
  'Chirurgia dziecięca': 901,
  'Chirurgia naczyniowa': 702,
  'Chirurgia ogólna': 6604,
  'Chirurgia onkologiczna': 1117,
  'Chirurgia plastyczna': 315,
  'Choroby płuc': 2723,
  'Choroby wewnętrzne': 20258,
  'Choroby zakaźne': 1028,
  'Dermatologia i wenerologia': 2199,
  'Diabetologia': 1745,
  'Endokrynologia': 1861,
  'Gastroenterologia': 1281,
  'Geriatria': 603,
  'Ginekologia onkologiczna': 407,
  'Hematologia': 647,
  'Hipertensjologia': 384,
  'Kardiochirurgia': 403,
  'Kardiologia': 5700,
  'Medycyna nuklearna': 344,
  'Medycyna paliatywna': 682,
  'Medycyna pracy': 1747,
  'Medycyna ratunkowa': 1220,
  'Medycyna rodzinna': 12327,
  'Nefrologia': 1486,
  'Neonatologia': 1808,
  'Neurochirurgia': 663,
  'Neurologia': 3987,
  'Neurologia dziecięca': 536,
  'Okulistyka': 4236,
  'Onkologia kliniczna': 1283,
  'Ortopedia i traumatologia narządu ruchu': 4413,
  'Otorynolaryngologia': 2394,
  'Patomorfologia': 681,
  'Pediatria': 8857,
  'Położnictwo i ginekologia': 7048,
  'Psychiatria': 4545,
  'Psychiatria dzieci i młodzieży': 602,
  'Radiologia i diagnostyka obrazowa': 4366,
  'Radioterapia onkologiczna': 742,
  'Rehabilitacja medyczna': 1946,
  'Reumatologia': 1882,
  'Transplantologia kliniczna': 613,
  'Urologia': 1577,
};

/** Miejsca jesienią 2026 r. (rezydenckie i pozarezydenckie) na 100 specjalistów wykonujących zawód. */
export const PLACES_PER_SPEC = FIELDS_2026.filter((f) => SPECIALISTS_2026[f.name]).map((f) => ({
  name: f.name,
  specialists: SPECIALISTS_2026[f.name],
  places: f.rez + f.non,
  per100: ((f.rez + f.non) / SPECIALISTS_2026[f.name]) * 100,
  median: PIT_ROWS.find((r) => r.name === f.name && r.count.total >= 50)?.d[4],
}));
if (PLACES_PER_SPEC.length !== Object.keys(SPECIALISTS_2026).length) throw new Error('SPECIALISTS_2026: nazwa spoza listy dziedzin');

export const placesPerSpec = (name: string) => {
  const p = PLACES_PER_SPEC.find((x) => x.name === name);
  if (!p) throw new Error(`Brak dziedziny w PLACES_PER_SPEC: ${name}`);
  return p;
};

/** W ilu dziedzinach (z PLACES_PER_SPEC) na 100 specjalistów przypada więcej miejsc niż w danej. */
export const morePlacesThan = (name: string) => PLACES_PER_SPEC.filter((p) => p.per100 > placesPerSpec(name).per100).length;

const ranks = (xs: number[]) => {
  const order = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(xs.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) out[order[k][1]] = (i + j) / 2;
    i = j + 1;
  }
  return out;
};

/** Dziedziny z medianą w PIT (co najmniej 50 osób) i korelacja rang mediany z liczbą miejsc na 100 specjalistów. */
export const PLACES_PIT = PLACES_PER_SPEC.filter((p): p is typeof p & { median: number } => p.median != null);
export const PLACES_PIT_RHO = pearson(ranks(PLACES_PIT.map((p) => p.median)), ranks(PLACES_PIT.map((p) => p.per100)));
/** Mediana median w PIT wszystkich dziedzin lekarskich z co najmniej 50 osobami. */
export const PIT_MEDIAN_OF_FIELDS = (() => {
  const xs = PIT_ROWS.filter((r) => r.count.total >= 50).map((r) => r.d[4]).sort((a, b) => a - b);
  return xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2;
})();

/**
 * Jesień 2026 według województw i dziedzin (po dwóch etapach): dla każdej dziedziny 16 grup
 * „rezydentury,przyjęci,pozarezydenckie,przyjęci” w kolejności REGIONS. Liczenie własne z wykazu miejsc
 * i ostatecznych list zakwalifikowanych CMKP (te same źródła co RAW_2026); sumy sprawdzane niżej.
 */
const RAW_REGION_FIELDS: [string, string][] = [
  ['Alergologia', '0,0,0,0 2,2,0,0 2,2,5,5 0,0,0,0 3,3,2,2 3,3,1,1 3,2,0,0 1,1,0,0 0,0,1,1 2,2,3,3 1,1,0,0 1,1,2,2 0,0,0,0 3,3,1,1 0,0,0,0 0,0,1,1'],
  ['Anestezjologia i intensywna terapia', '15,14,1,1 3,3,2,1 6,6,2,2 2,2,0,0 16,14,5,3 18,18,2,2 26,26,1,1 4,3,0,0 13,12,0,0 8,8,0,0 10,10,0,0 18,16,26,8 6,6,0,0 6,6,0,0 18,18,16,15 13,13,0,0'],
  ['Angiologia', '0,0,0,0 0,0,0,0 0,0,1,1 0,0,0,0 0,0,1,1 0,0,3,1 0,0,2,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,11,2 0,0,0,0 0,0,0,0 0,0,2,1 0,0,0,0'],
  ['Audiologia i foniatria', '0,0,2,2 0,0,4,1 0,0,2,2 0,0,0,0 0,0,8,0 0,0,1,1 0,0,18,6 0,0,1,0 0,0,0,0 0,0,3,0 0,0,3,0 0,0,1,0 0,0,3,3 0,0,0,0 0,0,7,2 0,0,0,0'],
  ['Balneologia i medycyna fizykalna', '1,0,0,0 0,0,4,2 0,0,0,0 0,0,0,0 1,1,1,0 1,1,7,5 0,0,0,0 0,0,0,0 2,0,1,1 1,1,1,1 0,0,0,0 1,0,5,3 1,0,1,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Chirurgia dziecięca', '2,1,1,1 2,2,0,0 2,0,0,0 1,1,0,0 1,1,0,0 3,2,0,0 4,3,0,0 2,2,0,0 2,2,0,0 4,4,2,0 3,3,0,0 4,4,0,0 1,1,0,0 2,2,0,0 3,3,4,2 1,1,0,0'],
  ['Chirurgia klatki piersiowej', '1,1,1,0 0,0,2,0 1,0,0,0 0,0,0,0 1,1,1,1 2,2,1,1 1,1,0,0 0,0,0,0 0,0,0,0 0,0,0,0 2,1,2,0 2,1,0,0 0,0,1,1 1,0,0,0 2,2,0,0 2,2,1,0'],
  ['Chirurgia naczyniowa', '4,4,0,0 0,0,0,0 0,0,0,0 0,0,2,2 0,0,2,1 1,1,0,0 3,3,3,2 1,1,0,0 0,0,0,0 0,0,0,0 2,1,0,0 4,4,3,1 2,2,0,0 1,1,0,0 2,2,0,0 1,0,1,1'],
  ['Chirurgia ogólna', '20,18,8,3 18,10,6,1 12,10,3,0 8,2,10,1 29,26,11,0 25,22,1,0 48,43,0,0 15,6,0,0 13,9,5,1 12,12,12,2 7,6,1,1 25,23,26,2 10,10,10,1 19,8,4,4 30,29,39,4 6,6,3,1'],
  ['Chirurgia onkologiczna', '5,4,2,2 2,2,1,1 1,1,1,1 3,0,2,2 3,2,2,1 1,0,4,4 10,8,6,6 0,0,0,0 1,0,0,0 1,1,0,0 2,2,3,3 4,2,5,5 0,0,0,0 3,2,1,1 4,4,0,0 3,3,0,0'],
  ['Chirurgia plastyczna', '0,0,1,1 0,0,0,0 1,0,0,0 0,0,0,0 2,2,0,0 0,0,0,0 1,1,0,0 0,0,0,0 0,0,0,0 0,0,0,0 2,2,0,0 3,2,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,1,0,0'],
  ['Chirurgia stomatologiczna', '2,2,0,0 1,1,0,0 6,6,0,0 0,0,0,0 2,2,0,0 3,3,0,0 2,1,0,0 2,2,0,0 2,2,0,0 3,3,0,0 2,2,2,1 5,5,1,1 2,1,0,0 2,1,0,0 2,1,0,0 0,0,0,0'],
  ['Chirurgia szczękowo-twarzowa', '1,1,0,0 2,1,0,0 0,0,0,0 0,0,0,0 4,3,0,0 3,3,0,0 1,1,0,0 1,1,0,0 0,0,0,0 1,1,0,0 2,2,0,0 2,2,0,0 0,0,0,0 4,4,0,0 1,1,0,0 0,0,0,0'],
  ['Choroby płuc', '7,6,0,0 6,6,1,0 2,2,0,0 4,4,0,0 8,7,3,2 9,9,7,6 9,7,15,2 5,2,0,0 0,0,0,0 5,5,0,0 2,2,3,3 10,9,6,2 4,4,0,0 1,1,0,0 6,5,0,0 6,6,0,0'],
  ['Choroby płuc dzieci', '1,0,3,1 2,1,1,1 1,1,0,0 0,0,0,0 2,1,1,1 2,2,2,2 5,4,0,0 0,0,0,0 0,0,3,1 0,0,1,1 0,0,1,1 0,0,0,0 1,0,0,0 0,0,0,0 1,1,0,0 0,0,0,0'],
  ['Choroby wewnętrzne', '60,39,131,3 35,18,125,2 40,18,173,0 25,8,23,3 50,36,232,1 60,44,255,1 60,51,455,1 24,6,53,2 50,21,75,0 60,17,95,0 60,52,134,2 60,36,287,1 60,10,38,0 30,15,61,0 40,34,206,2 60,21,30,1'],
  ['Choroby zakaźne', '3,2,0,0 8,1,6,0 14,2,15,1 2,0,0,0 6,2,9,0 10,7,5,4 19,10,10,0 3,1,0,0 10,2,3,1 19,1,0,0 6,3,1,1 13,4,1,1 2,2,1,1 7,0,1,1 10,1,9,2 2,1,1,0'],
  ['Dermatologia i wenerologia', '1,1,0,0 2,2,0,0 2,2,2,2 0,0,0,0 3,3,2,1 2,2,0,0 2,2,5,4 0,0,0,0 1,1,0,0 2,2,0,0 4,4,5,3 3,3,1,0 1,1,0,0 1,1,0,0 1,1,0,0 3,3,0,0'],
  ['Diabetologia', '2,2,3,3 3,3,1,1 5,5,1,1 1,1,1,1 5,4,6,5 1,1,1,1 4,4,2,2 2,2,0,0 0,0,0,0 5,5,0,0 2,2,0,0 6,6,0,0 0,0,0,0 2,2,1,1 1,1,2,2 4,4,3,3'],
  ['Diagnostyka laboratoryjna', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,0,0,0 1,0,0,0 0,0,0,0'],
  ['Endokrynologia', '0,0,0,0 2,2,1,1 0,0,2,2 0,0,1,1 1,1,0,0 3,3,0,0 5,5,3,2 2,2,1,1 1,1,0,0 2,2,0,0 0,0,0,0 1,1,1,1 1,1,0,0 1,0,0,0 2,2,2,1 1,1,0,0'],
  ['Endokrynologia ginekologiczna i rozrodczość', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,2,2 0,0,0,0 0,0,0,0 0,0,4,4 0,0,1,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,1,1'],
  ['Endokrynologia i diabetologia dziecięca', '1,1,1,1 0,0,0,0 0,0,0,0 0,0,0,0 2,2,0,0 1,1,0,0 7,6,1,1 0,0,0,0 0,0,0,0 3,2,0,0 0,0,0,0 3,3,1,1 0,0,1,1 1,1,0,0 2,2,0,0 2,2,0,0'],
  ['Epidemiologia', '1,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,0,3,2 0,0,0,0 1,1,0,0 0,0,0,0 0,0,0,0 0,0,0,0 6,2,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Farmakologia kliniczna', '0,0,0,0 0,0,1,0 0,0,0,0 0,0,0,0 2,0,3,0 0,0,0,0 2,0,4,2 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 2,1,2,0 0,0,0,0 0,0,0,0 0,0,0,0 1,0,0,0'],
  ['Gastroenterologia', '3,3,0,0 1,1,1,1 1,1,4,4 0,0,4,4 6,5,0,0 0,0,0,0 2,2,4,4 0,0,0,0 7,7,3,3 6,6,2,2 1,1,0,0 5,5,3,3 0,0,1,1 2,2,0,0 0,0,1,1 2,1,0,0'],
  ['Gastroenterologia dziecięca', '0,0,0,0 2,2,3,3 0,0,0,0 0,0,0,0 4,4,0,0 0,0,0,0 4,4,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,1,1 1,1,2,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Genetyka kliniczna', '0,0,0,0 1,1,1,1 1,0,1,1 0,0,0,0 1,1,0,0 3,3,0,0 1,1,0,0 0,0,0,0 0,0,0,0 3,2,0,0 0,0,0,0 1,1,1,1 0,0,0,0 0,0,0,0 0,0,0,0 1,1,1,1'],
  ['Geriatria', '4,2,2,2 10,1,3,0 7,2,8,2 2,0,3,0 4,2,5,0 10,0,7,1 10,4,11,6 2,1,2,0 2,1,2,0 4,0,0,0 4,1,1,0 20,7,36,4 1,0,3,1 2,1,0,0 4,2,2,1 1,0,2,0'],
  ['Ginekologia onkologiczna', '0,0,0,0 0,0,6,1 0,0,3,1 0,0,2,2 0,0,5,2 0,0,4,0 0,0,8,3 0,0,3,3 0,0,1,1 0,0,1,0 0,0,1,1 0,0,0,0 0,0,2,2 0,0,1,1 0,0,9,4 0,0,1,1'],
  ['Hematologia', '5,5,3,1 7,7,14,1 8,2,3,0 8,2,8,0 5,4,5,3 11,6,1,0 10,9,2,0 2,1,0,0 3,0,1,0 3,1,0,0 16,7,7,1 3,2,3,2 2,2,1,0 2,1,0,0 2,0,0,0 3,0,1,0'],
  ['Hipertensjologia', '0,0,8,0 0,0,5,0 0,0,0,0 0,0,0,0 0,0,6,0 0,0,11,1 0,0,16,0 0,0,0,0 0,0,5,0 0,0,4,0 0,0,8,0 0,0,1,0 0,0,0,0 0,0,1,0 0,0,7,0 0,0,2,0'],
  ['Immunologia kliniczna', '1,1,0,0 0,0,0,0 1,0,3,3 0,0,0,0 3,0,0,0 1,0,3,3 0,0,5,3 0,0,0,0 0,0,0,0 1,0,0,0 0,0,5,3 0,0,0,0 1,0,1,1 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Intensywna terapia', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,3,0 0,0,0,0 0,0,9,0 0,0,1,1 0,0,0,0 0,0,3,0 0,0,4,0 0,0,0,0 0,0,9,2 0,0,3,0 0,0,3,1 0,0,0,0 0,0,0,0'],
  ['Kardiochirurgia', '1,1,0,0 1,1,2,0 4,2,4,0 1,1,0,0 1,0,2,0 3,3,0,0 5,5,5,2 0,0,0,0 3,2,0,0 2,0,3,0 2,1,2,0 4,3,3,0 1,0,2,0 3,0,0,0 8,2,0,0 1,1,0,0'],
  ['Kardiologia', '15,13,26,2 24,18,3,1 20,20,26,6 11,8,0,0 15,15,38,2 11,11,38,9 20,19,98,21 5,5,3,0 10,10,11,3 3,2,18,8 15,14,24,5 9,8,73,5 8,8,12,2 7,6,1,0 20,19,13,9 8,8,2,1'],
  ['Kardiologia dziecięca', '2,1,3,2 0,0,1,1 0,0,0,0 0,0,0,0 1,1,3,0 1,1,0,0 4,4,3,3 0,0,0,0 1,1,0,0 1,1,0,0 0,0,1,0 4,4,0,0 0,0,0,0 0,0,0,0 1,1,6,3 0,0,0,0'],
  ['Medycyna lotnicza', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Medycyna morska i tropikalna', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 4,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,1,0,0 0,0,0,0'],
  ['Medycyna nuklearna', '1,1,0,0 3,0,2,1 1,1,0,0 0,0,0,0 3,2,3,2 3,3,2,0 9,8,1,1 2,2,0,0 0,0,0,0 4,4,0,0 3,1,0,0 5,4,9,4 2,2,1,1 0,0,0,0 2,2,0,0 1,1,0,0'],
  ['Medycyna paliatywna', '5,1,9,8 4,0,8,3 1,0,6,1 0,0,2,2 2,1,3,1 2,2,4,3 2,1,17,7 1,0,3,1 1,0,0,0 0,0,0,0 2,0,5,5 2,1,15,2 1,0,0,0 1,0,9,1 2,0,15,1 1,0,4,3'],
  ['Medycyna pracy', '3,3,0,0 1,1,0,0 1,1,0,0 0,0,1,1 3,3,21,16 0,0,0,0 3,3,3,3 0,0,0,0 1,1,1,1 1,1,0,0 0,0,0,0 2,1,1,1 3,3,7,3 0,0,1,1 2,2,0,0 2,1,0,0'],
  ['Medycyna ratunkowa', '25,6,22,7 30,3,1,1 15,1,17,3 10,5,3,3 38,10,0,0 25,6,22,5 30,9,57,8 6,1,5,0 11,2,10,1 20,2,24,1 39,9,0,0 30,6,19,0 10,1,4,0 20,1,12,0 18,11,73,2 4,0,14,4'],
  ['Medycyna rodzinna', '60,55,133,5 50,30,95,3 60,28,102,6 45,12,5,0 60,36,77,5 60,56,126,8 60,52,220,14 40,19,17,1 50,40,130,4 30,26,81,3 60,55,14,7 20,15,254,6 35,18,42,2 39,9,9,1 50,44,119,5 30,28,5,5'],
  ['Medycyna sportowa', '0,0,1,1 1,0,0,0 1,0,1,1 0,0,2,2 3,0,0,0 0,0,0,0 0,0,0,0 0,0,1,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Medycyna sądowa', '4,3,2,0 2,0,0,0 1,0,0,0 0,0,0,0 1,1,3,0 2,0,0,0 1,0,3,0 1,0,2,0 0,0,0,0 2,0,0,0 1,0,3,0 0,0,0,0 0,0,0,0 1,1,0,0 1,1,1,0 3,1,0,0'],
  ['Mikrobiologia lekarska', '0,0,0,0 2,0,2,0 0,0,5,1 0,0,0,0 1,0,0,0 0,0,0,0 2,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 3,0,0,0'],
  ['Nefrologia', '15,7,5,2 15,3,9,1 5,3,4,0 5,2,2,0 10,6,7,2 4,3,1,1 12,11,5,5 3,2,0,0 6,5,5,2 10,2,3,0 0,0,0,0 14,9,6,3 5,4,4,1 3,1,0,0 6,5,6,3 4,2,4,1'],
  ['Nefrologia dziecięca', '3,2,2,0 2,0,2,0 2,2,0,0 2,0,0,0 3,1,3,1 3,3,2,0 2,2,1,1 0,0,0,0 0,0,0,0 0,0,1,1 0,0,2,0 2,2,1,1 0,0,0,0 0,0,0,0 0,0,2,1 2,1,2,0'],
  ['Neonatologia', '15,2,12,0 8,4,7,0 11,1,2,1 5,0,1,0 3,2,21,0 20,5,8,0 18,11,2,0 1,1,0,0 4,2,1,1 7,2,2,1 10,5,4,0 10,2,35,0 6,0,2,0 2,0,1,0 20,9,4,1 4,2,3,0'],
  ['Neurochirurgia', '1,1,0,0 1,1,0,0 0,0,1,1 0,0,0,0 1,1,0,0 3,2,0,0 1,1,1,1 0,0,1,0 1,1,0,0 2,2,0,0 1,1,0,0 3,3,0,0 0,0,0,0 0,0,0,0 2,2,0,0 3,2,0,0'],
  ['Neurologia', '6,6,19,2 20,10,0,0 30,21,12,0 7,5,4,0 26,25,21,0 31,28,2,1 26,25,28,5 20,11,2,0 26,12,1,0 4,4,2,0 16,16,5,0 20,19,68,1 11,4,6,0 15,4,8,0 19,19,15,4 10,5,0,0'],
  ['Neurologia dziecięca', '0,0,0,0 2,2,2,0 0,0,1,1 0,0,2,2 1,1,2,2 0,0,2,2 2,2,1,1 3,3,0,0 3,3,1,1 0,0,0,0 0,0,2,1 3,3,0,0 0,0,0,0 0,0,1,0 1,1,0,0 1,1,0,0'],
  ['Neuropatologia', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,4,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Okulistyka', '4,4,5,5 6,6,9,9 4,4,5,5 3,3,1,1 3,3,7,7 6,5,7,6 2,2,24,19 5,4,0,0 4,4,1,1 2,2,2,1 3,3,4,4 10,10,21,21 3,3,0,0 7,6,0,0 15,14,4,4 8,8,0,0'],
  ['Onkologia i hematologia dziecięca', '0,0,0,0 0,0,7,3 2,1,1,0 0,0,3,2 0,0,3,1 1,1,2,2 6,2,0,0 0,0,0,0 2,0,0,0 1,1,1,0 0,0,1,1 2,0,0,0 0,0,2,1 1,0,1,0 2,1,5,1 2,2,3,1'],
  ['Onkologia kliniczna', '16,7,1,0 3,3,0,0 11,11,11,4 2,0,1,1 8,8,11,3 28,18,2,0 32,26,7,2 4,2,2,0 11,3,0,0 2,2,0,0 8,7,2,1 10,10,66,3 11,3,0,0 6,3,0,0 15,9,8,2 10,5,0,0'],
  ['Ortodoncja', '3,3,1,1 0,0,0,0 0,0,0,0 0,0,0,0 3,3,0,0 1,1,0,0 5,5,0,0 1,1,0,0 0,0,0,0 1,1,0,0 4,4,1,1 3,3,1,1 0,0,0,0 2,1,0,0 3,3,1,1 2,2,0,0'],
  ['Ortopedia i traumatologia narządu ruchu', '8,7,23,7 4,3,22,6 10,10,12,1 6,5,0,0 10,10,32,0 15,15,36,3 10,10,47,16 14,11,1,1 12,10,6,3 5,5,13,1 6,5,7,3 20,20,67,7 15,14,21,1 10,9,4,0 16,16,56,10 12,10,0,0'],
  ['Otorynolaryngologia', '1,1,0,0 6,5,1,1 3,3,0,0 0,0,0,0 2,1,6,4 4,4,0,0 12,11,1,1 1,1,0,0 4,3,0,0 1,1,2,2 3,3,0,0 4,4,1,1 1,0,1,1 1,0,2,2 4,3,2,2 3,3,0,0'],
  ['Otorynolaryngologia dziecięca', '0,0,0,0 2,2,1,1 0,0,0,0 0,0,0,0 2,2,1,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 3,2,2,1 2,2,0,0 1,1,0,0 0,0,1,1 0,0,3,0 0,0,0,0'],
  ['Patomorfologia', '3,0,1,0 3,1,3,0 4,3,1,0 5,1,0,0 3,2,0,0 3,1,0,0 3,3,14,1 1,1,0,0 3,1,0,0 0,0,0,0 6,6,0,0 8,8,8,1 5,0,0,0 5,0,1,0 18,12,0,0 15,2,2,0'],
  ['Pediatria', '33,21,11,1 20,10,48,1 18,13,13,0 10,10,16,0 40,24,9,2 60,40,27,1 41,37,20,4 19,7,0,0 30,15,4,0 20,16,22,0 25,25,0,0 50,40,9,3 12,4,0,0 20,4,9,1 30,30,54,3 15,15,6,0'],
  ['Pediatria metaboliczna', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,1,0,0 0,0,0,0 0,0,0,0 0,0,0,0 3,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 1,0,2,1 2,0,1,0'],
  ['Perinatologia', '0,0,0,0 0,0,1,1 0,0,1,1 0,0,0,0 0,0,2,2 0,0,0,0 0,0,8,8 0,0,2,2 0,0,1,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,2,2 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Periodontologia', '1,1,0,0 1,1,0,0 0,0,0,0 0,0,0,0 4,4,1,1 3,2,0,0 2,2,0,0 1,1,0,0 0,0,0,0 2,1,0,0 1,1,0,0 0,0,0,0 0,0,0,0 4,3,0,0 3,3,0,0 0,0,0,0'],
  ['Położnictwo i ginekologia', '18,18,3,2 7,7,5,1 19,16,3,0 2,2,2,2 15,14,32,1 25,23,6,4 38,36,5,5 9,5,0,0 16,10,0,0 12,6,1,1 12,12,0,0 40,37,4,2 7,7,1,0 10,9,3,2 31,30,2,2 3,3,0,0'],
  ['Protetyka stomatologiczna', '2,2,0,0 4,4,0,0 0,0,0,0 0,0,0,0 3,3,0,0 1,1,0,0 6,5,4,4 0,0,0,0 2,2,0,0 3,3,0,0 2,2,0,0 3,3,0,0 0,0,0,0 4,4,0,0 4,2,0,0 1,0,0,0'],
  ['Psychiatria', '20,20,6,4 10,10,1,1 6,6,4,3 6,6,1,0 21,20,8,3 38,36,2,2 54,52,9,7 4,3,0,0 20,18,0,0 11,11,0,0 12,12,3,3 30,30,4,4 5,3,0,0 6,5,1,1 18,16,2,2 4,4,5,0'],
  ['Psychiatria dzieci i młodzieży', '9,9,1,1 6,6,5,5 1,1,0,0 1,1,0,0 5,5,0,0 2,2,0,0 0,0,4,4 1,1,0,0 1,1,0,0 2,2,3,3 3,3,0,0 2,2,1,1 0,0,0,0 4,4,1,1 3,3,0,0 1,1,0,0'],
  ['Radiologia i diagnostyka obrazowa', '12,11,13,11 25,22,2,2 15,15,20,6 3,3,4,4 7,7,22,13 8,8,11,6 9,7,25,17 5,5,0,0 9,7,1,1 7,7,8,2 8,7,9,6 20,20,24,6 8,7,9,6 9,8,0,0 12,12,15,13 19,18,0,0'],
  ['Radioterapia onkologiczna', '6,6,5,0 3,2,0,0 17,1,4,0 4,0,0,0 6,1,0,0 16,6,7,0 10,9,3,0 3,1,2,0 8,0,0,0 2,1,1,0 1,1,9,0 7,7,42,2 3,0,0,0 3,0,0,0 3,2,15,1 8,2,0,0'],
  ['Rehabilitacja medyczna', '4,2,9,1 9,1,0,0 7,0,21,0 9,0,0,0 12,1,34,1 17,3,45,7 8,8,65,2 8,3,4,3 10,1,20,1 5,1,5,1 9,4,14,2 16,5,58,1 5,0,12,2 6,1,12,0 13,3,11,2 12,2,5,3'],
  ['Reumatologia', '0,0,1,1 1,1,1,1 2,2,1,1 0,0,0,0 5,5,2,2 2,2,0,0 6,5,2,2 0,0,0,0 2,2,0,0 0,0,0,0 7,7,0,0 5,3,0,0 2,1,0,0 3,3,1,0 2,1,1,1 1,1,1,1'],
  ['Seksuologia', '0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,2,2 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,3,3 0,0,0,0 0,0,0,0 0,0,1,1 0,0,0,0'],
  ['Stomatologia dziecięca', '4,4,0,0 2,1,0,0 3,3,0,0 0,0,0,0 2,2,0,0 1,1,0,0 8,6,0,0 0,0,0,0 1,1,0,0 6,5,0,0 4,4,0,0 4,3,0,0 0,0,0,0 2,2,0,0 2,1,0,0 2,1,0,0'],
  ['Stomatologia zachowawcza z endodoncją', '9,7,0,0 5,3,0,0 4,3,0,0 0,0,0,0 2,2,0,0 9,7,0,0 9,7,0,0 0,0,0,0 1,1,0,0 9,4,0,0 2,2,0,0 6,3,1,1 0,0,0,0 2,1,1,1 7,4,0,0 0,0,0,0'],
  ['Toksykologia kliniczna', '3,0,2,0 0,0,0,0 5,0,2,0 0,0,0,0 1,0,3,1 3,0,1,0 1,0,2,0 0,0,0,0 0,0,0,0 0,0,0,0 2,0,3,0 0,0,1,0 0,0,0,0 0,0,0,0 2,0,6,0 0,0,0,0'],
  ['Transfuzjologia kliniczna', '2,0,0,0 2,0,0,0 1,0,1,0 1,0,0,0 0,0,0,0 0,0,3,0 3,0,4,0 2,0,0,0 3,0,3,0 4,0,0,0 4,0,2,1 1,0,1,0 2,0,3,0 0,0,0,0 5,1,4,2 2,0,3,0'],
  ['Transplantologia kliniczna', '0,0,15,3 0,0,1,0 0,0,4,1 0,0,0,0 0,0,2,0 0,0,0,0 0,0,27,8 0,0,0,0 0,0,0,0 0,0,1,0 0,0,3,3 0,0,14,3 0,0,0,0 0,0,0,0 0,0,10,3 0,0,15,2'],
  ['Urologia', '2,2,0,0 6,6,1,1 7,7,1,1 4,4,0,0 2,2,5,4 4,4,1,1 8,8,0,0 0,0,0,0 6,6,0,0 2,2,1,1 3,3,0,0 6,6,1,1 2,2,1,1 2,2,0,0 5,4,1,1 5,5,0,0'],
  ['Urologia dziecięca', '0,0,1,0 0,0,0,0 0,0,0,0 0,0,2,1 0,0,1,1 0,0,2,0 0,0,2,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,2,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
  ['Zdrowie publiczne', '0,0,2,1 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0 0,0,0,0'],
];

export interface RegionCell { rez: number; rezFilled: number; non: number; nonFilled: number }
export const REGION_FIELDS: { name: string; cells: RegionCell[] }[] = RAW_REGION_FIELDS.map(([name, s]) => ({
  name,
  cells: s.split(' ').map((g) => {
    const [rez, rezFilled, non, nonFilled] = g.split(',').map(Number);
    return { rez, rezFilled, non, nonFilled };
  }),
}));
for (const f of REGION_FIELDS) {
  const t = field(f.name);
  const sum = (k: keyof RegionCell) => f.cells.reduce((a, c) => a + c[k], 0);
  if (f.cells.length !== REGIONS.length || sum('rez') !== t.rez || sum('rezFilled') !== t.rezFilled || sum('non') !== t.non || sum('nonFilled') !== t.nonFilled)
    throw new Error(`REGION_FIELDS: suma województw ≠ dziedzina „${f.name}”`);
}
if (REGION_FIELDS.length !== FIELDS_2026.length) throw new Error('REGION_FIELDS: inna lista dziedzin niż FIELDS_2026');
REGIONS.forEach((r, i) => {
  const rez = REGION_FIELDS.reduce((a, f) => a + f.cells[i].rez, 0);
  const filled = REGION_FIELDS.reduce((a, f) => a + f.cells[i].rezFilled, 0);
  if (rez !== r.rez || filled !== r.filled) throw new Error(`REGION_FIELDS: suma dziedzin ≠ województwo „${r.name}”`);
});

/**
 * Ile pustych rezydentur to „geografia”: puste ponad to, co dałaby w województwie krajowa obsada tej
 * samej dziedziny (suma nadwyżek; gdyby każda dziedzina obsadzała się wszędzie jednakowo, wyszłoby 0).
 */
export const GEO_EXCESS_2026 = REGION_FIELDS.reduce((acc, f) => {
  const t = field(f.name);
  if (!t.rez) return acc;
  const empty = 1 - t.rezFilled / t.rez;
  return acc + f.cells.reduce((a, c) => a + Math.max(0, c.rez - c.rezFilled - c.rez * empty), 0);
}, 0);
/** Puste rezydentury w dziedzinach, w których co najmniej jedno województwo (od 3 miejsc) miało komplet. */
export const EMPTY_WHERE_FULL_ELSEWHERE = REGION_FIELDS.reduce((acc, f) =>
  f.cells.some((c) => c.rez >= 3 && c.rezFilled === c.rez) ? acc + f.cells.reduce((a, c) => a + c.rez - c.rezFilled, 0) : acc, 0);
/** Puste rezydentury w dziedzinach obsadzonych w kraju co najmniej w 90%. */
export const EMPTY_IN_FULL_FIELDS = FIELDS_2026.filter((f) => f.rez && f.rezFilled / f.rez >= 0.9).reduce((a, f) => a + f.rez - f.rezFilled, 0);
/** Rozrzut obsady dziedziny między województwami (od `min` miejsc w województwie). */
export const regionSpread = (name: string, min = 8) => {
  const f = REGION_FIELDS.find((x) => x.name === name);
  if (!f) throw new Error(`Brak dziedziny w REGION_FIELDS: ${name}`);
  const cells = f.cells.map((c, i) => ({ region: REGIONS[i].name, ...c, fill: (100 * c.rezFilled) / c.rez })).filter((c) => c.rez >= min);
  const lo = cells.reduce((a, c) => (c.fill < a.fill ? c : a));
  const hi = cells.reduce((a, c) => (c.fill > a.fill ? c : a));
  return { lo, hi };
};
