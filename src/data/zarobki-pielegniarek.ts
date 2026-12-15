/**
 * Analiza /analizy/zarobki-pielegniarek/: płace pielęgniarek szpitalnych na tle Unii według OECD
 * (Health at a Glance: Europe 2026) i ustawowa siatka płac. Tekst i przypisy są w
 * content/articles/zarobki-pielegniarek.mdx.
 *
 * Skąd liczby (sprawdzone 15.12.2026):
 * - EU23: arkusz rysunku 7.19 raportu (StatLink 9c40nw): relacja do przeciętnej płacy i euro PPP,
 *   2024 albo najbliższy rok, średnia nieważona 23 krajów;
 * - kurs walutowy: OECD Data Explorer, DSD_HEALTH_REAC_EMP@DF_REMUN, RINF, USD_EXC, płeć _T,
 *   ten sam rok co na rys. 7.19 (raport tej miary nie pokazuje);
 * - szereg Polski: ten sam zbiór, miary FCTR_WG_A_SAL_A i XDC (zł rocznie);
 * - kadra: arkusze rysunków 7.17 (52drwc) i 7.18 (qwy2xe).
 */
import type { ChronoEvent } from '@/data/kanada-lekarze-ustawa-specjalna';

export const LINKS = {
  report: 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/11/health-at-a-glance-europe-2026_9f30332f/64707ff8-en.pdf',
  fig719: 'https://stat.link/9c40nw',
  fig720: 'https://stat.link/gkioca',
  oecdData: 'https://data-explorer.oecd.org/s/5kr',
  aotmit2025: 'https://bip.aotm.gov.pl/assets/files/zlecenia_mz/2025/091/REK/Raport%20WT.543.4.2025.pdf',
  act: 'https://api.sejm.gov.pl/eli/acts/DU/2022/2139/text.pdf',
  amendment2022: 'https://api.sejm.gov.pl/eli/acts/DU/2022/1352/text.pdf',
  consolidated2021: 'https://api.sejm.gov.pl/eli/acts/DU/2021/1801/text.pdf',
  gus2023: 'https://api.sejm.gov.pl/eli/acts/MP/2024/110/text.pdf',
  gus2025: 'https://api.sejm.gov.pl/eli/acts/MP/2026/192/text.pdf',
  aotmit2026: 'https://politykazdrowotna.com/artykul/ile-zarabiaja-pielegniarki-n2323918',
  aotmit2026rp: 'https://www.rp.pl/ochrona-zdrowia/art44858771-pokazali-ile-na-pasku-maja-pielegniarki-srednia-to-15-305-zl-brutto-miesiecznie',
  bankierOecd: 'https://www.bankier.pl/wiadomosc/Pielegniarki-zarabiaja-65-proc-powyzej-sredniej-krajowej-Polska-liderem-w-UE-9234630.html',
  bankierReaction: 'https://www.bankier.pl/wiadomosc/Jedna-liczba-wielkie-oburzenie-Pielegniarki-ostro-o-danych-OECD-9238395.html',
  gus2024: 'https://stat.gov.pl/obszary-tematyczne/rynek-pracy/pracujacy-zatrudnieni-wynagrodzenia-koszty-pracy/struktura-wynagrodzen-wedlug-zawodow-za-pazdziernik-2024-r-,4,12.html',
  gus2024tables: 'https://stat.gov.pl/download/gfx/portalinformacyjny/pl/defaultaktualnosci/5474/4/12/1/tablice_struktura_wynagrodzen_wedlug_zawodow_za_pazdziernik_2024_v01.xlsx',
} as const;

/** Rok, którego dotyczy porównanie (u części krajów najbliższy dostępny). */
export const YEAR = 2024;

export interface Country {
  name: string;
  /** kod flagi w pakiecie flag-icons (jak w data/kraje.ts) — dla infografiki */
  flag: string;
  /** wynagrodzenie pielęgniarki szpitalnej ÷ przeciętna płaca pełnoetatowego pracownika w kraju */
  ratio: number;
  /** tys. euro rocznie po parytecie siły nabywczej (PPP) */
  eurPpp: number;
  /** tys. USD rocznie po rynkowym kursie walut z danego roku */
  usd: number;
  /** rok danych, gdy inny niż YEAR */
  year?: number;
}

/** 23 kraje Unii z rysunku 7.19; Francja 2023, pięć krajów 2022. */
export const COUNTRIES: Country[] = [
  { name: 'Polska', flag: 'pl', ratio: 1.66, eurPpp: 48.72, usd: 38.12 },
  { name: 'Czechy', flag: 'cz', ratio: 1.48, eurPpp: 37.88, usd: 36.25 },
  { name: 'Węgry', flag: 'hu', ratio: 1.4, eurPpp: 32.24, usd: 25.89 },
  { name: 'Luksemburg', flag: 'lu', ratio: 1.38, eurPpp: 87.81, usd: 124.56 },
  { name: 'Hiszpania', flag: 'es', ratio: 1.34, eurPpp: 48.42, usd: 47.83 },
  { name: 'Słowacja', flag: 'sk', ratio: 1.34, eurPpp: 32.17, usd: 29.45 },
  { name: 'Grecja', flag: 'gr', ratio: 1.33, eurPpp: 28.35, usd: 26.54 },
  { name: 'Holandia', flag: 'nl', ratio: 1.23, eurPpp: 62.28, usd: 77.57 },
  { name: 'Bułgaria', flag: 'bg', ratio: 1.23, eurPpp: 48.87, usd: 29.91, year: 2022 },
  { name: 'Łotwa', flag: 'lv', ratio: 1.19, eurPpp: 29.28, usd: 24.91, year: 2022 },
  { name: 'Belgia', flag: 'be', ratio: 1.19, eurPpp: 60.22, usd: 76.04 },
  { name: 'Niemcy', flag: 'de', ratio: 1.17, eurPpp: 49.3, usd: 56.27, year: 2022 },
  { name: 'Estonia', flag: 'ee', ratio: 1.17, eurPpp: 30.42, usd: 33.0 },
  { name: 'Irlandia', flag: 'ie', ratio: 1.16, eurPpp: 46.98, usd: 69.56 },
  { name: 'Słowenia', flag: 'si', ratio: 1.14, eurPpp: 47.44, usd: 45.96 },
  { name: 'Chorwacja', flag: 'hr', ratio: 1.12, eurPpp: 26.94, usd: 20.73, year: 2022 },
  { name: 'Dania', flag: 'dk', ratio: 1.04, eurPpp: 52.16, usd: 79.38 },
  { name: 'Litwa', flag: 'lt', ratio: 1.03, eurPpp: 31.54, usd: 26.35, year: 2022 },
  { name: 'Szwecja', flag: 'se', ratio: 0.99, eurPpp: 39.52, usd: 49.75 },
  { name: 'Francja', flag: 'fr', ratio: 0.96, eurPpp: 37.66, usd: 45.48, year: 2023 },
  { name: 'Finlandia', flag: 'fi', ratio: 0.95, eurPpp: 37.98, usd: 50.25 },
  { name: 'Portugalia', flag: 'pt', ratio: 0.94, eurPpp: 25.26, usd: 23.69 },
  { name: 'Włochy', flag: 'it', ratio: 0.94, eurPpp: 32.06, usd: 33.65 },
];

/** Średnie nieważone 23 krajów: dwie pierwsze z rysunku 7.19, trzecia policzona z tych samych krajów. */
export const EU23 = { ratio: 1.19, eurPpp: 42.33, usd: 46.57 } as const;

export type Measure = 'ratio' | 'eurPpp' | 'usd';

/** Miejsce Polski wśród 23 krajów w danej mierze (1 = najwyżej). */
export const rank = (key: Measure) => [...COUNTRIES].sort((a, b) => b[key] - a[key]).findIndex((c) => c.name === 'Polska') + 1;

export const POLAND = COUNTRIES[0];

/** Polska, pielęgniarki szpitalne: relacja do przeciętnej płacy i roczne wynagrodzenie brutto w zł (OECD, dane co dwa lata). */
export const POLAND_SERIES = [
  { year: 2016, ratio: 1.13, pln: 54_904.61 },
  { year: 2018, ratio: 1.27, pln: 70_859.4 },
  { year: 2020, ratio: 1.35, pln: 85_477.93 },
  { year: 2022, ratio: 1.65, pln: 119_694.37 },
  { year: 2024, ratio: 1.66, pln: 151_743.06 },
] as const;

/** Realny wzrost wynagrodzeń pielęgniarek, % rocznie, 2019–2024 (rys. 7.20 i tekst raportu). */
export const REAL_GROWTH = { poland: 6.6, hungary: 7.1, eu: 1.5, euCountries: 19 } as const;

/** Najwyżej w relacji do przeciętnej płacy w całym zbiorze OECD (38 krajów z tą miarą): Polska trzecia. */
export const OECD_TOP = [
  { name: 'Meksyk', ratio: 1.76, year: 2024 },
  { name: 'Kostaryka', ratio: 1.69, year: 2023 },
  { name: 'Polska', ratio: 1.66, year: 2024 },
] as const;
export const OECD_COUNT = 38;

/** Kadra, 2024 albo najbliższy rok (rys. 7.17 i 7.18, średnie nieważone UE27). */
export const STAFF = { perThousand: 6.0, perThousand2014: 5.2, perThousandEu: 8.6, perThousandEu2014: 7.7, perDoctor: 1.6, perDoctorEu: 2.1 } as const;

/**
 * Współczynniki ustawy z 8 czerwca 2017 r. dla trzech grup pielęgniarek: najniższa (bez specjalizacji),
 * środkowa i najwyższa (magister ze specjalizacją). Od lipca 2021 r. — tekst jednolity Dz.U. 2021 poz. 1801,
 * od lipca 2022 r. — nowelizacja Dz.U. 2022 poz. 1352 (grupy 6, 5 i 2 załącznika).
 */
export const COEFS = {
  2021: [0.73, 0.81, 1.06],
  2022: [0.94, 1.02, 1.29],
} as const;

/** Kwota bazowa od 1 lipca 2024 r.: przeciętne wynagrodzenie w 2023 r. (komunikat GUS, M.P. 2024 poz. 110). */
export const BASE_2024 = 7155.48;

/** Udział wynagrodzenia zasadniczego w całym wynagrodzeniu brutto na umowie o pracę, luty 2025 r. (AOTMiT, rys. 7). */
export const BASE_SHARE = [
  { group: 2, share: 69.21 },
  { group: 5, share: 73.83 },
  { group: 6, share: 71.22 },
] as const;

/** Pracowników placówek z umową z NFZ w ankiecie AOTMiT 2025 (wszystkie zawody, tabela 6). */
export const AOTMIT_SURVEYED = 701_353;

/**
 * Pielęgniarka a lekarz: ta sama baza OECD (DF_REMUN, pracownicy najemni — ICSE93_1, SEX _T), relacja do przeciętnej
 * płacy. EMPLSPMP = lekarze specjaliści na etacie, EMPLGENP = lekarze ogólni (rodzinni) na etacie. Lekarze na własny
 * rachunek i na kontraktach nie są w tej mierze. Pobrane z OECD Data Explorer 15.12.2026.
 */
export const DOCTORS_SERIES = [
  { year: 2016, nurse: 1.13, specialist: 2.14, gp: 2.22 },
  { year: 2018, nurse: 1.27, specialist: 2.55, gp: 2.11 },
  { year: 2020, nurse: 1.35, specialist: 2.51, gp: 2.27 },
  { year: 2022, nurse: 1.65, specialist: 2.91, gp: 2.43 },
  { year: 2024, nurse: 1.66, specialist: 2.86, gp: 2.44 },
] as const;

/** Płaca pielęgniarki szpitalnej ÷ płaca specjalisty na etacie, ostatni wspólny rok (Luksemburg pominięty: ostatni wspólny rok 2015). */
export const NURSE_VS_SPECIALIST: { name: string; flag: string; nurse: number; specialist: number; year: number }[] = [
  { name: 'Bułgaria', flag: 'bg', nurse: 1.23, specialist: 1.83, year: 2022 },
  { name: 'Belgia', flag: 'be', nurse: 1.19, specialist: 1.95, year: 2024 },
  { name: 'Słowenia', flag: 'si', nurse: 1.14, specialist: 1.88, year: 2024 },
  { name: 'Polska', flag: 'pl', nurse: 1.66, specialist: 2.86, year: 2024 },
  { name: 'Czechy', flag: 'cz', nurse: 1.48, specialist: 2.74, year: 2024 },
  { name: 'Łotwa', flag: 'lv', nurse: 1.19, specialist: 2.2, year: 2022 },
  { name: 'Grecja', flag: 'gr', nurse: 1.33, specialist: 2.55, year: 2024 },
  { name: 'Litwa', flag: 'lt', nurse: 1.03, specialist: 2.01, year: 2022 },
  { name: 'Hiszpania', flag: 'es', nurse: 1.34, specialist: 2.66, year: 2024 },
  { name: 'Estonia', flag: 'ee', nurse: 1.17, specialist: 2.48, year: 2024 },
  { name: 'Słowacja', flag: 'sk', nurse: 1.34, specialist: 2.91, year: 2024 },
  { name: 'Szwecja', flag: 'se', nurse: 0.99, specialist: 2.17, year: 2024 },
  { name: 'Portugalia', flag: 'pt', nurse: 0.94, specialist: 2.13, year: 2024 },
  { name: 'Dania', flag: 'dk', nurse: 1.04, specialist: 2.38, year: 2024 },
  { name: 'Francja', flag: 'fr', nurse: 0.96, specialist: 2.29, year: 2023 },
  { name: 'Chorwacja', flag: 'hr', nurse: 1.12, specialist: 2.69, year: 2022 },
  { name: 'Finlandia', flag: 'fi', nurse: 0.95, specialist: 2.57, year: 2024 },
  { name: 'Holandia', flag: 'nl', nurse: 1.23, specialist: 3.45, year: 2024 },
  { name: 'Niemcy', flag: 'de', nurse: 1.17, specialist: 3.33, year: 2022 },
  { name: 'Włochy', flag: 'it', nurse: 0.94, specialist: 2.79, year: 2024 },
  { name: 'Węgry', flag: 'hu', nurse: 1.4, specialist: 4.41, year: 2024 },
  { name: 'Irlandia', flag: 'ie', nurse: 1.16, specialist: 4.24, year: 2024 },
];
/** płaca pielęgniarki jako % płacy specjalisty na etacie (z relacji OECD zaokrąglonych do setnych) */
export const nurseShare = (c: { nurse: number; specialist: number }) => (c.nurse / c.specialist) * 100;

/**
 * Struktura wynagrodzenia brutto na umowie o pracę w grupach płac, do których należą pielęgniarki (2, 5, 6), i u lekarzy
 * (1 — specjaliści, 3 — bez specjalizacji, 4 — stażyści), %: AOTMiT, raport WT.543.4.2025, rys. 7 (ankiety za luty 2025 r.).
 * `rest` = 100 − podpisane składniki: nadgodziny i dyżury, premie i dodatek za gotowość, których udziału rysunek nie podpisuje.
 * W grupach 2, 5 i 6 są też inne zawody (fizjoterapeuci, ratownicy, diagności i in.).
 */
export const PAY_STRUCTURE = {
  nurses: [
    { group: 2, base: 69.21, seniority: 16.58, nightHoliday: 9.35 },
    { group: 5, base: 73.83, seniority: 13.24, nightHoliday: 8.96 },
    { group: 6, base: 71.22, seniority: 14.42, nightHoliday: 10.86 },
  ].map((g) => ({ ...g, rest: Math.round((100 - g.base - g.seniority - g.nightHoliday) * 100) / 100 })),
  doctorsOvertime: [
    { group: 1, overtime: 17.97 },
    { group: 3, overtime: 29.45 },
    { group: 4, overtime: 18.78 },
  ],
} as const;

/** Liczebność grup płac w ankiecie AOTMiT (luty 2025 r.), tabela 6: wszystkie zawody w grupie. */
export const AOTMIT_GROUPS = { g2: 65_814, g5: 121_972, g6: 144_806, all: 696_765 } as const;
/** lekarze i lekarze dentyści — udział w wartości umów cywilnoprawnych (AOTMiT, rys. 5), % */
export const CIVIL_CONTRACTS_DOCTORS = 78.81;

/** Oś zdarzeń „Jak do tego doszło” (komponent kanada/Chronology); każde zdarzenie ze źródłem pierwotnym. */
export const HISTORY: ChronoEvent[] = [
  { date: '2015-09-23', kind: 'porozumienie', text: 'Porozumienie związku zawodowego i samorządu pielęgniarek z ministrem zdrowia i prezesem NFZ: podwyżki po 400 zł rocznie przez cztery lata („4×400”).', source: { label: 'MZ, odpowiedź na interpelację nr 21141', href: 'https://api.sejm.gov.pl/sejm/term8/interpellations/21141/reply/493F7144/body' } },
  { date: '2015-10-14', kind: 'rzad', text: 'Rozporządzenie: NFZ dopłaca placówkom do umów, żeby średnia płaca pielęgniarek z dodatkami i składkami rosła co rok, do 1600 zł miesięcznie na etat od września 2018 r.', source: { label: 'Dz.U. 2015 poz. 1628', href: 'https://api.sejm.gov.pl/eli/acts/DU/2015/1628/text.pdf' } },
  { date: '2017-06-08', kind: 'sejm', text: 'Sejm uchwala ustawę o najniższych płacach w podmiotach leczniczych. Pielęgniarka bez specjalizacji: współczynnik 0,64, ze specjalizacją 0,73, magister ze specjalizacją 1,05 — mnożone do końca 2019 r. przez 3900 zł. Dojście do minimum etapami do 2021 r.', source: { label: 'Dz.U. 2017 poz. 1473', href: 'https://api.sejm.gov.pl/eli/acts/DU/2017/1473/text.pdf' } },
  { date: '2018-08-29', kind: 'rzad', text: 'Rozporządzenie: z tych pieniędzy co najmniej 1100 zł, a od lipca 2019 r. 1200 zł miesięcznie ma podnieść pensję zasadniczą pielęgniarki na etacie.', source: { label: 'Dz.U. 2018 poz. 1681', href: 'https://api.sejm.gov.pl/eli/acts/DU/2018/1681/text.pdf' } },
  { date: '2020-11-27', kind: 'sejm', text: 'Ustawa o kadrach medycznych w czasie epidemii dopisuje coroczną podwyżkę minimów na 1 lipca, od 2022 r.', source: { label: 'Dz.U. 2020 poz. 2401, art. 13', href: 'https://api.sejm.gov.pl/eli/acts/DU/2020/2401/text.pdf' } },
  { date: '2021-05-28', kind: 'sejm', text: 'Nowelizacja: minima od 1 lipca 2021 r. liczone od przeciętnego wynagrodzenia; współczynniki pielęgniarek 0,73, 0,81 i 1,06.', source: { label: 'Dz.U. 2021 poz. 1104', href: 'https://api.sejm.gov.pl/eli/acts/DU/2021/1104/text.pdf' } },
  { date: '2022-05-26', kind: 'sejm', text: 'Nowelizacja po porozumieniu w Trójstronnym Zespole: od 1 lipca 2022 r. współczynniki pielęgniarek 0,94, 1,02 i 1,29.', source: { label: 'Dz.U. 2022 poz. 1352', href: 'https://api.sejm.gov.pl/eli/acts/DU/2022/1352/text.pdf' } },
];

/**
 * GUS, „Struktura wynagrodzeń według zawodów za październik 2024 r.” (badanie Z-12, publikacja 10.02.2026), tablice 4, 5, 6, 8 i 13.
 * Tylko stosunek pracy (umowa o pracę, powołanie, mianowanie, wybór), zakłady pracy z co najmniej 10 pracującymi, osoby, które
 * przepracowały cały październik; miesięczne wynagrodzenie brutto w przeliczeniu na pełny etat, z nadgodzinami i dodatkami
 * (uwagi metodologiczne). Grupy średnie KZiS: 222 „Pielęgniarki”, 223 „Położne”, 221 „Lekarze”; `all` = ogółem.
 * `d1` i `d9` — górne granice pierwszej i dziewiątej grupy decylowej; `hourly` — za godzinę opłaconą przez zakład pracy;
 * `employees` — tys. osób (tablica 4).
 */
export const GUS_2024 = {
  nurses: { avg: 11046.62, median: 10650.9, d1: 7909.04, d9: 14488.86, hourly: 62.65, publicSector: 11307.63, privateSector: 9283.24, employees: 128.8 },
  midwives: { avg: 10955.09, median: 10606.92, d1: 7974.22, d9: 14226.53, hourly: 62.62 },
  doctors: { avg: 17440.1, median: 15451.2, d1: 8763.02, d9: 28244.3, hourly: 86.86 },
  all: { avg: 8944.79, median: 7404.69, d1: 4561.52, d9: 14350.89, hourly: 49.62 },
  /** struktura wynagrodzenia ogółem, % (tablica 8): pielęgniarki i nadgodziny lekarzy */
  structure: { base: 71.3, shift: 9.9, bonuses: 2.6, overtime: 1.4, doctorsOvertime: 16.2 },
} as const;

/** Udział pielęgniarek w wartości umów cywilnoprawnych w placówkach z umową z NFZ, % (AOTMiT, raport WT.543.4.2025, rys. 5). */
export const CIVIL_CONTRACTS_NURSES = 9.77;
/** Pielęgniarki poza umową o pracę w placówkach z umową z NFZ, % (dane AOTMiT za Rzeczpospolitą, 23.07.2026): zlecenie lub dzieło + kontrakt. */
export const NURSES_OUTSIDE_EMPLOYMENT = { civil: 16.64, contract: 10.94 } as const;
