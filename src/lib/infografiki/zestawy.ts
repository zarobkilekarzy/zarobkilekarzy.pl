/**
 * Zestawy infografik do pobrania (szablon: ./render.ts, endpoint: pages/infografiki/,
 * sekcja na dole strony: blocks/InfographicsSection — artykuły z ArticleLayout). Klucz = ostatni człon trasy strony.
 *
 * Liczby wyłącznie z modułów danych stron — te same funkcje, z których liczy tekst artykułu,
 * więc aktualizacja danych zmienia grafiki w następnym buildzie.
 */
import { pearson } from '@/lib/stats';
import * as cuba from '@/data/kuba-polska-usa';
import { COUNTRIES, DE_RATE, DE_SURVEY, FIRST_YEAR, LAST_YEAR, REVOCATIONS, WINDOW, ratePer100k, total, type CountryKey } from '@/data/odpowiedzialnosc-zawodowa-lekarzy';
import { EXAMS_2025, passRate } from '@/data/zdawalnosc-egzaminow';
import { EARLY_LIMITS, LATEST, LIMITS } from '@/data/english-division';
import { BEFORE, BOTTOM, dayRows } from '@/data/ciecie-limitow-na-medycyne';
import { EXAM_RULES, LEK_PERIOD, LEK_POLISH, LEW_PERIOD, LEW_TOTAL, lekPolishPct, lewTotalPct } from '@/data/lekarze-ze-wschodu';
import { ORIGIN_TABLE } from '@/data/egzamin';
import { formatMld } from '@/data/budzet-nfz';
import { MEDIAN_WAGES, MIN_WAGE, OUT_OF_POCKET, SPECIALISTS_2025, WHC_EDITIONS, WHC_LATEST, contribution } from '@/data/kolejki';
import { LAST_EXECUTED, LAST_PLANNED, PUBLIC_HEALTH, publicHealth } from '@/data/naklady-oz';
import { SPZOZ_QUARTERS } from '@/data/zadluzenie';
import { AGE_BASE, AGE_LADDER } from '@/data/pielegniarstwo-w-polsce';
import { FIRST_YEAR as STUDENTS_FIRST_YEAR, LINKS as ODSIEW_LINKS, PES_2025, PES_2025_ALL, PES_LINK, funnelRows, pesYear } from '@/data/odsiew-na-medycynie';
import { DEFAULTS, LIMIT_TODAY, PRESETS, REGISTER_TOTAL, YEAR0, YEAR_MIN, seats, simulate } from '@/lib/podaz/model';
import { AOS_FIRST, AOS_LAST, LINKS as WIZYTA_LINKS, NIL_N, NO_CLINICAL, WHC_2022, WHC_2024, WORK_MODEL, combined, pct as change } from '@/data/wizyty-prywatne-kolejka-cena';
import { BEAN, NORI } from '@/data/ai-w-medycynie-2026';
import { SELF_GOVERNMENT_STANCES, SURPLUS_YEAR } from '@/data/reglamentacja-dostepu';
import { DOBA_MODEL } from '@/data/film';
import { uwQueueRows } from '@/data/studia-lekarskie';
import { OVER_60_GROUPS, REGISTER_BY_AGE, over60Share } from '@/data/dlaczego-brakuje-lekarzy';
import { SESSIONS as SPEC_SESSIONS, RES_TOTAL as SPEC_RES_TOTAL } from '@/data/puste-miejsca-specjalizacyjne';
import { STUDIES } from '@/data/zadowolenie-z-ochrony-zdrowia';
import { GUS_MAY_2026, INTERN_FLOOR, MODEL_RATIO, PAY_MODEL, POLES_MEDIAN_YEARLY, doctorsModelDensity, polesDensity } from '@/data/rozklad-wynagrodzen';
import { BASE } from '@/data/personel-medyczny';
import { RESIDENT_PAY } from '@/data/wedlug-specjalizacji';
import { METRICS as KRAJE_METRICS, country as krajCountry, hubRanking, type MetricKey } from '@/data/kraje';
import { COUNTRIES as NURSE_COUNTRIES, EU23 as NURSE_EU, POLAND as NURSE_PL, YEAR as NURSE_YEAR, rank as nurseRank, type Measure as NurseMeasure } from '@/data/zarobki-pielegniarek';
import { RAISES } from '@/data/ustawa-podwyzkowa';
import { wospFinal } from '@/data/wosp';
import { ROWS as PIT_ROWS, SOURCE as PIT_SOURCE } from '@/data/dochody-w-pit';
import { MONTH_POINTS, MONTH_VALUE, NOTICE_DATE, ORDER as JGP_ORDER, PER_VISIT, POINT_PRICE, PROCEDURES, VISITS, WEEKS, visitValue } from '@/data/lekarze-walizkowi';
import { KALISZ_2025, MAZOWSZE, RANKING_2025 } from '@/data/rekordy';
import { DAYS_2024, FULL_TIME_2024, HOURS_2024, HOURS_RECORDS, type HoursRecord } from '@/data/rekordy-godzin';
import { AS_OF as SUCHA_AS_OF, EMPLOYEES as SUCHA_EMPLOYEES, LIABILITIES as SUCHA_DEBT, OVERDUE as SUCHA_OVERDUE, PAYROLL as SUCHA_PAY, SOCIAL_FUND_2026, SOURCES as SUCHA_SOURCES, TRIPS as SUCHA_TRIPS, TRIPS_TOTAL, suchaDebt, suchaDebtRange } from '@/data/sucha-beskidzka';
import { formatPL, plural } from '@/lib/format';
import { monitoring } from '@/lib/monitoring';
import { monitoringMap, opennessP } from '@/lib/monitoring/map';
import type { CalendarCell, ComparisonRow, DataTable, InfographicSet, RosterMember, SplitBar, SplitSegment, SpreadRow, TableSeries, ViewPart } from './render';

const span = `${WINDOW.from}–${WINDOW.to}`;
// na grafice liczby całkowite: to porównanie rzędu wielkości, nie co do przecinka
const country = (key: CountryKey): ComparisonRow => {
  const c = COUNTRIES.find((x) => x.key === key)!;
  const value = ratePer100k(key);
  return { label: c.name, sub: c.body, value, display: formatPL(value), highlight: key === 'pl', flag: c.flag };
};
// Niemcy: jedna liczba z lat 2020–2024 (ankieta „Spiegla” w landach), bez podziału na lata — więc tylko tu,
// nie w tabeli rok po roku; inne okno niż reszta, dlatego lata przy nazwie kraju (decyzja usera 9.12.2026)
const germany: ComparisonRow = { label: `Niemcy (${DE_SURVEY.from}–${DE_SURVEY.to})`, sub: 'urząd landu', value: DE_RATE, display: formatPL(DE_RATE), flag: 'de' };
const rows = [country('no'), country('se'), country('uk'), germany, country('pl')];

// tabela rok po roku: Polska na końcu (w pionie skrajna prawa kolumna), jak na grafice z porównaniem
// krajów; pod latami suma i wskaźnik na 100 tys. z okna porównania — liczby całkowite
const years = `${FIRST_YEAR}–${LAST_YEAR}`;
const tableCountries = [...COUNTRIES.filter((c) => c.key !== 'pl'), ...COUNTRIES.filter((c) => c.key === 'pl')];
const revocationTable: DataTable = {
  periods: REVOCATIONS.map((r) => String(r.year)),
  series: tableCountries.map((c) => ({ label: c.name, sub: c.body, values: REVOCATIONS.map((r) => r[c.key]), highlight: c.key === 'pl', flag: c.flag })),
  summary: [
    { label: 'Razem', sub: years, values: tableCountries.map((c) => formatPL(total(c.key))) },
    { label: 'Na 100 tys. lekarzy', sub: `rocznie ${span}`, values: tableCountries.map((c) => formatPL(ratePer100k(c.key))) },
  ],
};

const odpowiedzialnosc: InfographicSet = {
  route: '/analizy/odpowiedzialnosc-zawodowa-lekarzy/',
  page: 'Analiza: Najwyższa kara, której prawie się nie orzeka',
  filePrefix: 'zarobkilekarzy-prawo-do-zawodu',
  items: [
    {
      id: 'porownanie-krajow',
      title: 'Ilu lekarzom odebrano prawo do zawodu',
      measure: `na 100 tys. lekarzy rocznie · ${span}`,
      rows,
      sources: 'Źródła: Helsetilsynet, HSAN, GMC, ankieta „Spiegla” w landach, BÄK, NIL · definicje różnią się między krajami',
      alt: `Infografika: odebrania prawa do zawodu lekarzom na 100 tys. lekarzy, średnio rocznie w latach ${span}: ${rows.map((r) => `${r.label} ${r.display}`).join(', ')}. Niemcy: lata ${DE_SURVEY.from}–${DE_SURVEY.to}, ${DE_SURVEY.total} odebrań według ankiety „Spiegla” w ministerstwach zdrowia landów. Definicje różnią się między krajami. Źródła: Helsetilsynet, HSAN, GMC, „Der Spiegel”, Bundesärztekammer, NIL.`,
    },
    {
      id: 'rok-po-roku',
      title: 'Ilu lekarzom odebrano prawo do zawodu',
      measure: `liczba odebrań rok po roku · ${years}`,
      table: revocationTable,
      sources: 'Źródła: Helsetilsynet, HSAN, GMC, NIL · definicje różnią się między krajami',
      alt: `Infografika: liczba odebrań prawa do zawodu lekarzom rok po roku w latach ${years}. Razem: ${tableCountries.map((c) => `${c.name} ${total(c.key)}`).join(', ')}. Średnio rocznie na 100 tys. lekarzy w latach ${span}: ${tableCountries.map((c) => `${c.name} ${formatPL(ratePer100k(c.key))}`).join(', ')}. ${REVOCATIONS.map((r) => `${r.year}: ${tableCountries.map((c) => `${c.name} ${r[c.key]}`).join(', ')}`).join('; ')}. Definicje różnią się między krajami. Źródła: Helsetilsynet, HSAN, GMC, NIL.`,
    },
  ],
};

// odsetki z jednym miejscem po przecinku — tak podają je źródła (CEM liczymy z dwóch liczb); szacunek MF z dopiskiem pod liczbą
const examRows: ComparisonRow[] = EXAMS_2025.map((e) => ({
  label: e.name,
  sub: e.note,
  value: passRate(e),
  display: formatPL(passRate(e), 1),
  valueNote: e.approx ? 'szacunek' : undefined,
  highlight: e.key === 'lek',
}));

const egzamin: InfographicSet = {
  route: '/egzamin/',
  page: 'Egzamin LEK online: jawna baza pytań',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'zdawalnosc-egzaminow',
      title: 'Jaka część zdających zdaje egzamin',
      measure: 'odsetek przystępujących z wynikiem pozytywnym · 2025',
      unit: '%',
      rows: examRows,
      sources: 'Źródła: CEM, Min. Sprawiedliwości, PIIB, IARP, Min. Infrastruktury, Min. Finansów · wszystkie podejścia',
      alt: `Infografika: odsetek zdających, którzy zdali egzamin w 2025 r. (wszystkie podejścia): ${EXAMS_2025.map((e) => `${e.name} ${formatPL(passRate(e), 1)}%${e.approx ? ' (szacunek)' : ''} (${e.note})`).join(', ')}. Doradca podatkowy: szacunek Ministerstwa Finansów podany w Sejmie, bez liczb za 2025 r. Źródła: CEM, Ministerstwo Sprawiedliwości, PIIB, Izba Architektów RP, Ministerstwo Infrastruktury, Ministerstwo Finansów.`,
    },
  ],
};

/* ---------- Miejsca na medycynie i English Division ---------- */

// stacjonarne po polsku (z pulą dla cudzoziemców) z tego samego rozporządzenia co LATEST; brak roku wywraca build
const stationaryRow = dayRows.find((r) => r.label === LATEST.year);
if (!stationaryRow) throw new Error(`[infografiki] brak miejsc stacjonarnych ${LATEST.year} w ciecie-limitow-na-medycyne`);
const stationary = stationaryRow.value;
const extramural = LATEST.total - LATEST.foreign - stationary;
const shareOf = (n: number) => `${formatPL((100 * n) / LATEST.total, 1)}%`;
const seatSegments: SplitSegment[] = [
  { label: 'Stacjonarne', sub: 'po polsku', value: stationary, display: formatPL(stationary), share: shareOf(stationary), tone: 'slate' },
  { label: 'Niestacjonarne', sub: 'po polsku, płatne', value: extramural, display: formatPL(extramural), share: shareOf(extramural), tone: 'soft' },
  { label: 'W języku obcym', sub: 'English Division, płatne', value: LATEST.foreign, display: formatPL(LATEST.foreign), share: shareOf(LATEST.foreign), tone: 'blue' },
];

const foreignShare = (100 * LATEST.foreign) / LATEST.total;
const edBars: SplitBar[] = [
  {
    label: `Miejsca na I roku, ${LATEST.year}`,
    segments: [
      { label: 'po angielsku', sub: 'English Division', value: foreignShare, display: formatPL(foreignShare, 1), tone: 'blue' },
      { label: 'po polsku', value: 100 - foreignShare, display: formatPL(100 - foreignShare, 1), tone: 'slate' },
    ],
  },
  {
    // ELA: < 1% absolwentów-cudzoziemców nauk medycznych pracuje w Polsce rok po dyplomie (dyplomy z 2021 r.);
    // segment rysowany jako 1% — górna granica
    label: 'Absolwenci-cudzoziemcy rok po dyplomie',
    segments: [
      { label: 'pracuje w Polsce', value: 1, display: '<1', tone: 'blue' },
      { label: 'nie pracuje w Polsce', value: 99, display: '>99', tone: 'slate' },
    ],
  },
];

const englishDivision: InfographicSet = {
  route: '/analizy/english-division/',
  page: 'Analiza: English Division — kogo naprawdę kształcimy',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'miejsca-na-medycynie',
      title: 'Ile miejsc na medycynie i na jakich studiach',
      measure: `limit przyjęć na kierunek lekarski · ${LATEST.year} · razem ${formatPL(LATEST.total)}`,
      split: { bars: [{ segments: seatSegments }] },
      sources: `Źródło: rozporządzenie MZ, Dz.U. ${LATEST.act.label} · miejsca w limicie, nie liczba przyjętych`,
      alt: `Infografika: limit przyjęć na kierunek lekarski w roku ${LATEST.year} — razem ${formatPL(LATEST.total)} miejsc: studia stacjonarne po polsku ${formatPL(stationary)}, niestacjonarne po polsku (płatne) ${formatPL(extramural)}, w języku obcym (English Division, płatne) ${formatPL(LATEST.foreign)}. Źródło: rozporządzenie Ministra Zdrowia, Dz.U. ${LATEST.act.label}.`,
    },
    {
      id: 'english-division',
      title: 'Co szóste miejsce na medycynie jest po angielsku',
      measure: `udział w limicie przyjęć ${LATEST.year} · praca w Polsce rok po dyplomie`,
      split: { unit: '%', bars: edBars },
      sources: `Źródła: Dz.U. ${LATEST.act.label}, ELA (dyplomy z 2021 r.) · osobna rekrutacja, pełne czesne`,
      alt: `Infografika: studia w języku obcym (English Division) to ${formatPL(foreignShare, 1)}% miejsc w limicie przyjęć na kierunek lekarski w roku ${LATEST.year} (${formatPL(LATEST.foreign)} z ${formatPL(LATEST.total)}). Rok po dyplomie w Polsce pracuje mniej niż 1% absolwentów-cudzoziemców nauk medycznych (ELA, dyplomy z 2021 r.). To osobna rekrutacja i płatne studia. Źródła: rozporządzenie Ministra Zdrowia, Dz.U. ${LATEST.act.label}; Ekonomiczne Losy Absolwentów.`,
    },
    {
      // to samo co wyżej na planszach po 100 pól: 17,1% → 17 kropek w kobalcie; ELA podaje „mniej niż 1%”,
      // więc po prawej jedno pole pośrednie (mniejsza kropka), nie pełne
      id: 'na-eksport',
      title: 'Kształcimy lekarzy',
      titleAccent: 'na eksport',
      measure: `limit przyjęć ${LATEST.year} · praca w Polsce rok po dyplomie`,
      unit: '%',
      dots: {
        panels: [
          { display: formatPL(foreignShare, 1), label: 'miejsc na kierunku lekarskim to studia po angielsku', sub: `English Division · ${LATEST.year}`, blue: Math.round(foreignShare), blueCell: 'on', rest: 'on', from: 'end' },
          { display: '<1', label: 'z absolwentów-cudzoziemców pracuje w Polsce rok po dyplomie', sub: 'ELA · dyplomy z 2021 r.', blue: 1, blueCell: 'mid', rest: 'off', from: 'start' },
        ],
      },
      sources: `Źródła: Dz.U. ${LATEST.act.label}; ELA, dyplomy z 2021 r. · osobna rekrutacja, pełne czesne`,
      alt: `Infografika „Kształcimy lekarzy na eksport”: dwie plansze po 100 pól. Na pierwszej ${Math.round(foreignShare)} pól w kobalcie — studia w języku obcym (English Division) to ${formatPL(foreignShare, 1)}% miejsc w limicie przyjęć na kierunek lekarski w roku ${LATEST.year} (${formatPL(LATEST.foreign)} z ${formatPL(LATEST.total)}). Na drugiej jedno mniejsze pole: rok po dyplomie w Polsce pracuje mniej niż 1% absolwentów-cudzoziemców nauk medycznych (ELA, dyplomy z 2021 r.). To osobna rekrutacja i płatne studia. Źródła: rozporządzenie Ministra Zdrowia, Dz.U. ${LATEST.act.label}; Ekonomiczne Losy Absolwentów.`,
    },
  ],
};

/* ---------- Cięcie limitów: miejsca na medycynie od 1987 r. ---------- */

// Dwie linie z tych samych danych co wykres i tabela w tekstach: stacjonarne po polsku (dayRows, z pulą dla cudzoziemców
// na tych studiach) i limit łączny rok po roku (LIMITS, od 2012/13). Rok akademicki stoi na osi w roku swojego początku.
// Wiersz „1994–2000” to przedział bez danych rocznych — na wykresie go nie ma, a odcinek 1990→2003 jest kropkowany.
const academicX = (label: string) => Number(label.slice(0, 4));
const dayPoints = dayRows.filter((r) => !r.label.includes('–'));
const dayLast = dayPoints.at(-1)!;
if (dayLast.label !== LATEST.year) throw new Error(`[infografiki] miejsca stacjonarne kończą się na ${dayLast.label}, limit łączny na ${LATEST.year}`);
// pierwszy rok po 1987 r. z naborem powyżej poziomu sprzed cięcia (2023/24)
const recovered = dayPoints.find((r, k) => k > 0 && r.value > BEFORE)!;
const cutRatio = formatPL(dayLast.value / BOTTOM, 1);
// limit łączny od 2009/10: wcześniejsze akty nie mają kolumny w języku obcym (english-division.ts → EARLY_LIMITS)
const totalRows = [...EARLY_LIMITS, ...LIMITS];
const totalFirst = totalRows[0];

const ciecieLimitow: InfographicSet = {
  route: '/analizy/ciecie-limitow-na-medycyne/',
  page: 'Analiza: Cięcie limitów na medycynę — Polska już raz to zrobiła',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'miejsca-od-1987',
      title: `Miejsca na medycynie: ${cutRatio} raza więcej niż na dnie w 2003 r.`,
      measure: `limit przyjęć na kierunek lekarski, tys. miejsc · 1987 – ${LATEST.year}`,
      chart: {
        xMin: 1986,
        xMax: 2028.5,
        yMin: 0,
        yMax: 12,
        yTicks: [0, 3, 6, 9, 12],
        xTicks: [1987, 1995, 2003, 2011, 2019, academicX(LATEST.year)].map((y) => ({ x: y, label: String(y) })),
        markers: 'all',
        // poziom sprzed cięcia bez podpisu: podpis stoi przy prawej krawędzi, gdzie linia go przecina; objaśnia go opis pod liczbą
        baseline: { v: BEFORE / 1000, label: '' },
        series: [
          {
            label: 'Stacjonarne po polsku',
            tone: 'blue',
            points: dayPoints.map((r) => ({ x: academicX(r.label), v: r.value / 1000, ...(r.label === '2003' ? { gapBefore: true } : {}) })),
            value: formatPL(dayLast.value),
            detail: `stacjonarne po polsku, ${dayLast.label}; w 1987 r. ponad ${formatPL(BEFORE)} (linia przerywana)`,
          },
          {
            label: 'Limit łączny',
            tone: 'slate',
            points: totalRows.map((r) => ({ x: academicX(r.year), v: r.total / 1000 })),
            value: formatPL(LATEST.total),
            detail: `wszystkie miejsca, ${LATEST.year}; z płatnymi i po angielsku`,
          },
        ],
        // dopisek pod dnem, w pustym polu nad osią (x i v to położenie podpisu, nie punkt danych)
        note: { x: 2004.5, v: 0.2, lines: [`dno: ${formatPL(BOTTOM)} miejsc w 2003 r.`] },
      },
      sources: 'Źródła: prasa (do 2010 r.), rozporządzenia MZ · liczby do 2003 r. bez źródła pierwotnego',
      alt: `Infografika, wykres: miejsca na kierunku lekarskim od 1987 r. Studia stacjonarne po polsku: ${dayPoints.map((r) => `${r.label} — ${r.display}`).join(', ')}; w latach 1994–2000 niewiele ponad 2 000, bez danych rocznych. Dziś to ${cutRatio} raza więcej niż w 2003 r. Poziom z 1987 r. (linia przerywana) studia stacjonarne przekroczyły dopiero w roku ${recovered.label}. Limit łączny, ze studiami niestacjonarnymi i w języku obcym: ${formatPL(totalFirst.total)} miejsc w roku ${totalFirst.year}, ${formatPL(LATEST.total)} w ${LATEST.year}. Liczby do 2003 r. pochodzą z prasy, bez źródła pierwotnego. Źródła: Rynek Zdrowia, Polityka Zdrowotna, Forum Akademickie, rozporządzenia Ministra Zdrowia.`,
    },
  ],
};

/* ---------- Lekarze ze wschodu: reguły LEK i LEW obok siebie, zdawalność pod kreską ---------- */

// trafność na nowych pytaniach LEK (obliczenie redakcji na wskaźnikach trudności CEM, strona /egzamin/)
const freshQuestions = ORIGIN_TABLE.rows.find((r) => r.label === 'nowe');
if (!freshQuestions) throw new Error('[infografiki] brak wiersza „nowe” w ORIGIN_TABLE (data/egzamin.ts)');
const freshShare = `${formatPL(freshQuestions.share, 1)}%`;
const lekLewResult = (p: { passed: number; attempts: number }, period: { from: string; to: string }) =>
  `${formatPL(p.passed)} z ${formatPL(p.attempts)} · ${period.from} – ${period.to}`;

const lekarzeZeWschodu: InfographicSet = {
  route: '/analizy/lekarze-ze-wschodu/',
  page: 'Analiza: Lekarze ze wschodu — trzy drogi do zawodu z dyplomem spoza UE',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'lek-lew-reguly',
      title: 'Ten sam egzaminator, inne reguły',
      measure: 'LEK i LEW · reguły z ustawy i zdawalność, stan 2026',
      rules: {
        columns: [{ label: 'LEK', sub: 'dyplom polskiej uczelni' }, { label: 'LEW', sub: 'dyplom spoza UE', highlight: true }],
        rows: [
          { label: 'Pytania znane przed egzaminem', values: [`${EXAM_RULES.lek.fromBank}%`, `${EXAM_RULES.lew.fromBank}%`], big: true },
          { label: 'Pytania jawne po egzaminie', values: [`po ${EXAM_RULES.lek.publishedAfterDays} dniach`, `po ${EXAM_RULES.lew.publishedAfterYears} latach`] },
          { label: 'Próg zdania', values: [`${EXAM_RULES.lek.passMark}%`, `${EXAM_RULES.lew.passMark}%`], big: true },
          { label: 'Język testu', values: ['polski albo obcy', 'tylko polski'] },
          { label: 'Opłata za podejście', values: ['pierwsze bez opłaty', `${formatPL(EXAM_RULES.lew.fee)} zł każde`] },
          { label: 'Egzaminy na drodze do zawodu', values: ['jeden: LEK', 'dwa: LEW, potem LEK'] },
        ],
        result: {
          label: 'Zdało',
          sub: 'przystępujących, z powtórkami',
          values: [lekPolishPct, lewTotalPct],
          subs: [lekLewResult(LEK_POLISH, LEK_PERIOD), lekLewResult(LEW_TOTAL, LEW_PERIOD)],
        },
        note: { text: `Na nowych pytaniach LEK, nieznanych przed egzaminem jak wszystkie w LEW, zdający odpowiadali dobrze średnio w ${freshShare} — tuż nad progiem LEW.`, strong: [freshShare] },
      },
      sources: 'Źródła: ustawa o zawodach lekarza (art. 5, 6c–6g, 14a–14e), rozp. MZ Dz.U. 2021 poz. 341, CEM (statystyki LEK), dane CEM o LEW za: Rzeczpospolita',
      alt: `Infografika, tabela: reguły Lekarskiego Egzaminu Końcowego (LEK, dyplom polskiej uczelni) i Lekarskiego Egzaminu Weryfikacyjnego (LEW, dyplom spoza UE). Pytania znane przed egzaminem: LEK ${EXAM_RULES.lek.fromBank}% (z jawnej bazy), LEW ${EXAM_RULES.lew.fromBank}%. Pytania jawne po egzaminie: LEK po ${EXAM_RULES.lek.publishedAfterDays} dniach, LEW po ${EXAM_RULES.lew.publishedAfterYears} latach. Próg zdania: ${EXAM_RULES.lek.passMark}% i ${EXAM_RULES.lew.passMark}%. Język testu: LEK po polsku albo w języku obcym, LEW tylko po polsku. Opłata: pierwsze podejście do LEK bez opłaty, LEW ${formatPL(EXAM_RULES.lew.fee)} zł za każde. Egzaminy na drodze do zawodu: z polskim dyplomem jeden (LEK), z dyplomem spoza UE dwa (LEW, potem LEK). Zdało, licząc wszystkie podejścia: LEK ${lekPolishPct} (${formatPL(LEK_POLISH.passed)} z ${formatPL(LEK_POLISH.attempts)}, sesje ${LEK_PERIOD.from} – ${LEK_PERIOD.to}), LEW ${lewTotalPct} (${formatPL(LEW_TOTAL.passed)} z ${formatPL(LEW_TOTAL.attempts)}, ${LEW_PERIOD.from} – ${LEW_PERIOD.to}). Na nowych pytaniach LEK zdający odpowiadali dobrze średnio w ${freshShare}. Źródła: ustawa o zawodach lekarza i lekarza dentysty, rozporządzenie Ministra Zdrowia w sprawie LEW, Centrum Egzaminów Medycznych, Rzeczpospolita.`,
    },
  ],
};

/* ---------- Symulator podaży: nabór jak dziś i dwa warianty zespołu NIL ---------- */

const HORIZON = 2050;
// losy rocznika jak w symulatorze (DEFAULTS = wartości zmierzone): odsiew na studiach, wyjazdy, napływ z zagranicy, emerytury, zgony
const scenario = (id: string) => {
  const intake = PRESETS.find((p) => p.id === id)!.intake();
  const points = simulate(intake, DEFAULTS).filter((p) => p.year <= HORIZON);
  return { intake, points, doctors: points.at(-1)!.doctors };
};
const [base, nilB, nilA] = [scenario('baza'), scenario('nil-b'), scenario('nil-a')];
const from2027 = (s: { intake: number[] }) => s.intake.slice(2027 - YEAR_MIN);
// na grafice w tysiącach: to projekcja modelu, nie liczenie co do osoby
const thousands = (n: number) => formatPL(Math.round(n / 1000));
const line = (s: { points: { year: number; doctors: number }[] }) => s.points.map((p) => ({ x: p.year, v: p.doctors / 1000 }));

const symulator: InfographicSet = {
  route: '/analizy/symulator-podazy-lekarzy/',
  page: 'Symulator podaży lekarzy 1987–2050',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: `lekarze-${HORIZON}`,
      title: `Ilu lekarzy będzie w ${HORIZON} roku`,
      measure: `lekarze wykonujący zawód, w tys. · studia kończy ${formatPL(DEFAULTS.graduate * 100)}%, ${formatPL(DEFAULTS.abroad * 100)}% wyjeżdża`,
      chart: {
        xMin: YEAR0,
        xMax: HORIZON + 9,
        yMin: 150,
        yMax: 290,
        yTicks: [160, 200, 240, 280],
        xTicks: [YEAR0, 2030, 2035, 2040, 2045, HORIZON].map((y) => ({ x: y, label: String(y) })),
        markers: 'last',
        baseline: { v: REGISTER_TOTAL / 1000, label: `${formatPL(REGISTER_TOTAL)} — tylu jest dzisiaj.`, accent: 'Za mało.' },
        series: [
          { label: 'Limity bez zmian', tone: 'blue', points: line(base), value: thousands(base.doctors), unit: 'tys.', detail: `${seats(LIMIT_TODAY)} rocznie, jak dziś` },
          { label: 'Cięcie: wariant B NIL', tone: 'amber', points: line(nilB), value: thousands(nilB.doctors), unit: 'tys.', detail: `−9% rocznie, do ${seats(Math.min(...from2027(nilB)))}` },
          { label: 'Cięcie: wariant A NIL', tone: 'red', points: line(nilA), value: thousands(nilA.doctors), unit: 'tys.', detail: `od 2027 r. ${seats(from2027(nilA)[0])} rocznie` },
        ],
        // klamra między końcem linii bez cięcia a wariantem A — podpis po prawej, w zapasie osi za rokiem HORIZON
        gap: { x: HORIZON, from: base.doctors / 1000, to: nilA.doctors / 1000, lines: [`${thousands(base.doctors - nilA.doctors)} tys. lekarzy mniej`, 'po cięciu limitów (wariant A)'] },
      },
      sources: `Model: rejestr NIL, limity MZ, warianty NIL, zgony GUS · napływ ${formatPL(DEFAULTS.inflow)}/rok, praca do ${DEFAULTS.retireAge} lat`,
      alt: `Infografika, wykres: projekcja liczby lekarzy wykonujących zawód do ${HORIZON} r. Dziś ${formatPL(REGISTER_TOTAL)} według rejestru NIL — tylu jest dzisiaj, za mało. W ${HORIZON} r.: przy limitach przyjęć bez zmian (${seats(LIMIT_TODAY)} po polsku rocznie, jak dziś) ok. ${thousands(base.doctors)} tys., po cięciu limitów w wariancie B zespołu NIL ok. ${thousands(nilB.doctors)} tys., w wariancie A ok. ${thousands(nilA.doctors)} tys., czyli o ${thousands(base.doctors - nilA.doctors)} tys. mniej niż bez cięcia. Model zarobkilekarzy.pl uwzględnia odsiew na studiach (kończy ${formatPL(DEFAULTS.graduate * 100)}%), wyjazdy (${formatPL(DEFAULTS.abroad * 100)}%), napływ lekarzy z dyplomem zagranicznym (${formatPL(DEFAULTS.inflow)} rocznie), pracę do ${DEFAULTS.retireAge} lat i zgony według tablic trwania życia GUS.`,
    },
  ],
};

/* ---------- Pieniądze a kolejka: wykres indeksowy ---------- */

/*
 * Publiczne nakłady na zdrowie (art. 131c: budżet państwa i NFZ razem, bez liczenia dwa razy), składka
 * i dopłaty z kieszeni (co płacimy) obok kolejki. Nakłady: wykonanie do ostatniego roku zamkniętego,
 * potem plan linią przerywaną — wykonanie bywa wyższe od planu o 5–21 mld zł, więc spłaszczenie na styku
 * to zmiana miary, nie hamowanie; liczba nad wykresem tylko z wykonania (decyzja usera 8.12.2026).
 * Rok bazowy 2022 — jedyny, dla którego są wszystkie cztery serie: składka (mediana płac GUS, co dwa lata
 * i od 2024 co rok) i dopłaty (NRZ) zaczynają się w 2020 r., a w 2020 r. nie było Barometru WHC.
 * Zmiana w liczbach nad wykresem: od 2022 r. do ostatniego pomiaru danej serii.
 */
const BASE_YEAR = 2022;
const DRAFT_YEAR = LAST_PLANNED.year;
const SINCE = 2020;
const pct = (to: number, from: number) => `+${formatPL((to / from - 1) * 100)}%`;
const publicBase = publicHealth(BASE_YEAR).executed!;
const publicIndex = (v: number) => (v / publicBase) * 100;
const publicValue = (r: (typeof PUBLIC_HEALTH)[number]) => r.executed ?? r.plan;
const medianOf = (year: number) => MEDIAN_WAGES.find((m) => m.year === year)!.median;
const oopOf = (year: number) => OUT_OF_POCKET.find((o) => o.year === year)!.value;
const whcOf = (year: number) => WHC_EDITIONS.find((e) => e.year === year)!;
const lastMedian = MEDIAN_WAGES.at(-1)!;
const lastOop = OUT_OF_POCKET.at(-1)!;
const yearly = (n: number) => formatPL(Math.round(n));
const queueLatestYear = Number(WHC_LATEST.label.slice(-4));

// najdłuższe kolejki i dwie częste poradnie, na końcu średnia ze wszystkich 41 (Barometr WHC)
const specialistRows: ComparisonRow[] = [
  ...SPECIALISTS_2025.rows.map((r) => ({ label: r.label, value: r.value, display: formatPL(r.value, 1) })),
  { label: 'Średnio', sub: '41 rodzajów poradni', value: SPECIALISTS_2025.average, display: formatPL(SPECIALISTS_2025.average, 1), highlight: true },
];

const kolejki: InfographicSet = {
  route: '/dane/budzet-nfz/',
  page: 'Dane: Budżet NFZ i kolejki',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'pieniadze-a-kolejka',
      title: 'Pieniądze rosną.',
      titleAccent: 'Kolejka nie maleje.',
      measure: `indeks, ${BASE_YEAR} = 100 · zmiana od ${BASE_YEAR} r.`,
      chart: {
        xMin: SINCE,
        xMax: DRAFT_YEAR + 1,
        yMin: 70,
        yMax: 200,
        yTicks: [80, 100, 120, 140, 160, 180],
        xTicks: Array.from({ length: DRAFT_YEAR - SINCE + 1 }, (_, k) => ({ x: SINCE + k + 0.5, label: String(SINCE + k) })),
        series: [
          {
            // pełna nazwa „Wydatki publiczne na zdrowie” łamie się w legendzie
            label: 'Wydatki publiczne',
            tone: 'blue',
            points: PUBLIC_HEALTH.filter((r) => r.year >= SINCE).map((r) => ({ x: r.year + 0.5, v: publicIndex(publicValue(r)) })),
            dashedFrom: LAST_EXECUTED.year + 1.5,
            value: pct(LAST_EXECUTED.executed!, publicBase),
            detail: `wykonanie: z ${formatMld(publicBase)} do ${formatMld(LAST_EXECUTED.executed!)} mld zł (${LAST_EXECUTED.year})`,
          },
          {
            label: 'Składka zdrowotna',
            tone: 'amber',
            // mediana z października
            points: MEDIAN_WAGES.map((m) => ({ x: m.year + 0.8, v: (m.median / medianOf(BASE_YEAR)) * 100 })),
            value: pct(lastMedian.median, medianOf(BASE_YEAR)),
            detail: `z ${yearly(contribution(medianOf(BASE_YEAR)))} do ${yearly(contribution(lastMedian.median))} zł/rok (${lastMedian.year})`,
          },
          {
            label: 'Dopłaty z kieszeni',
            tone: 'slate',
            points: OUT_OF_POCKET.map((o) => ({ x: o.year + 0.5, v: (o.value / oopOf(BASE_YEAR)) * 100 })),
            value: pct(lastOop.value, oopOf(BASE_YEAR)),
            detail: `z ${formatMld(oopOf(BASE_YEAR))} do ${formatMld(lastOop.value)} mld zł (${lastOop.year})`,
          },
          {
            label: 'Kolejka',
            tone: 'red',
            points: WHC_EDITIONS.filter((e) => e.x >= SINCE).map((e) => ({ x: e.x, v: (e.single / whcOf(BASE_YEAR).single) * 100 })),
            value: pct(WHC_LATEST.single, whcOf(BASE_YEAR).single),
            detail: `z ${formatPL(whcOf(BASE_YEAR).single, 1)} do ${formatPL(WHC_LATEST.single, 1)} mies. (${queueLatestYear})`,
          },
        ],
        note: {
          x: DRAFT_YEAR + 0.5,
          v: publicIndex(LAST_PLANNED.plan),
          lines: [`${DRAFT_YEAR}: ${formatMld(LAST_PLANNED.plan)} mld zł w projekcie budżetu`],
        },
      },
      sources: 'Źródła: GUS i MZ (art. 131c), GUS, Barometr WHC · składka przy medianie płac: rachunek własny',
      alt: `Infografika, wykres indeksowy (${BASE_YEAR} = 100), lata ${SINCE}–${DRAFT_YEAR}. Od ${BASE_YEAR} r.: wykonane publiczne nakłady na ochronę zdrowia według art. 131c ustawy o świadczeniach (budżet państwa i NFZ razem) ${pct(LAST_EXECUTED.executed!, publicBase)} (z ${formatMld(publicBase)} do ${formatMld(LAST_EXECUTED.executed!)} mld zł w ${LAST_EXECUTED.year} r.), składka zdrowotna przy medianie płac ${pct(lastMedian.median, medianOf(BASE_YEAR))} (do ${yearly(contribution(lastMedian.median))} zł rocznie w ${lastMedian.year} r.), wydatki gospodarstw domowych na leczenie z własnej kieszeni ${pct(lastOop.value, oopOf(BASE_YEAR))} (do ${formatMld(lastOop.value)} mld zł w ${lastOop.year} r.), a średni czas oczekiwania na świadczenie według Barometru WHC ${pct(WHC_LATEST.single, whcOf(BASE_YEAR).single)} (z ${formatPL(whcOf(BASE_YEAR).single, 1)} do ${formatPL(WHC_LATEST.single, 1)} mies.). Od ${LAST_EXECUTED.year + 1} r. linia pokazuje plan: ${PUBLIC_HEALTH.filter((r) => r.year > LAST_EXECUTED.year).map((r) => `${r.year} — ${formatMld(r.plan)} mld zł`).join(', ')} (${DRAFT_YEAR} — projekt ustawy budżetowej).`,
    },
    {
      id: 'kolejki-do-specjalistow',
      title: 'Ile miesięcy czeka się na specjalistę',
      measure: `średni czas oczekiwania na poradę · Barometr WHC ${WHC_LATEST.label}`,
      unit: 'mies.',
      rows: specialistRows,
      sources: `Źródło: Fundacja Watch Health Care, Barometr WHC ${WHC_LATEST.label}`,
      alt: `Infografika: średni czas oczekiwania na poradę specjalisty według Barometru WHC (${WHC_LATEST.label}): ${SPECIALISTS_2025.rows.map((r) => `${r.label.toLowerCase()} ${formatPL(r.value, 1)} mies.`).join(', ')}; średnio w 41 rodzajach poradni ${formatPL(SPECIALISTS_2025.average, 1)} mies. Źródło: Fundacja Watch Health Care.`,
    },
  ],
};

/* ---------- Zadłużenie: zobowiązania SPZOZ kwartał po kwartale ---------- */

const DEBT_FROM = 2020;
const debtQuarters = SPZOZ_QUARTERS.filter(([label]) => Number(label.split(' ')[1]) >= DEBT_FROM);
const ROMAN = ['I', 'II', 'III', 'IV'];
/** „III 2024” → 2024,625 (środek kwartału na osi lat) */
const quarterX = (label: string) => {
  const [q, y] = label.split(' ');
  return Number(y) + (ROMAN.indexOf(q) + 0.5) / 4;
};
const quarterName = (label: string) => label.replace(' ', ' kw. ');
const [debtFirst, debtLast] = [debtQuarters[0], debtQuarters.at(-1)!];
const yearAgo = SPZOZ_QUARTERS[SPZOZ_QUARTERS.length - 5];
const debtGrowth = (debtLast[1] / yearAgo[1] - 1) * 100;
const bn = (mln: number) => formatPL(mln / 1000, 1);

const zadluzenie: InfographicSet = {
  route: '/dane/zadluzenie-szpitali/',
  page: 'Dane: Zadłużenie szpitali — pensje wypłacane na kredyt',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'dlug-spzoz',
      title: `Długi publicznych placówek: ${formatPL(debtLast[1] / debtFirst[1], 1)} raza więcej niż w ${DEBT_FROM} r.`,
      measure: `zobowiązania wszystkich SPZOZ, mld zł · ${quarterName(debtFirst[0])} – ${quarterName(debtLast[0])}`,
      chart: {
        xMin: DEBT_FROM,
        xMax: Number(debtLast[0].split(' ')[1]) + 0.5,
        yMin: 0,
        yMax: 40,
        yTicks: [0, 10, 20, 30],
        xTicks: Array.from({ length: Number(debtLast[0].split(' ')[1]) - DEBT_FROM + 1 }, (_, k) => ({ x: DEBT_FROM + k + 0.5, label: String(DEBT_FROM + k) })),
        series: [
          {
            label: 'Zobowiązania ogółem',
            tone: 'blue',
            points: debtQuarters.map(([label, total]) => ({ x: quarterX(label), v: total / 1000 })),
            value: bn(debtLast[1]),
            unit: 'mld zł',
            detail: `z ${bn(debtFirst[1])} mld zł w ${quarterName(debtFirst[0])}`,
          },
          {
            label: 'W tym wymagalne',
            tone: 'red',
            points: debtQuarters.map(([label, , overdue]) => ({ x: quarterX(label), v: overdue / 1000 })),
            value: bn(debtLast[2]),
            unit: 'mld zł',
            detail: `po terminie płatności; z ${bn(debtFirst[2])} mld zł`,
          },
        ],
        note: { x: quarterX(debtLast[0]), v: debtLast[1] / 1000, lines: ['w ciągu ostatniego roku', `+${formatPL(debtGrowth, 1)}%`] },
      },
      sources: 'Źródło: Ministerstwo Zdrowia, zobowiązania ogółem i wymagalne SPZOZ (dane kwartalne)',
      alt: `Infografika, wykres: zobowiązania wszystkich samodzielnych publicznych zakładów opieki zdrowotnej (SPZOZ) wzrosły z ${bn(debtFirst[1])} mld zł w ${quarterName(debtFirst[0])} do ${bn(debtLast[1])} mld zł w ${quarterName(debtLast[0])}, w ciągu ostatniego roku o ${formatPL(debtGrowth, 1)}%. Zobowiązania wymagalne, czyli po terminie płatności, wzrosły z ${bn(debtFirst[2])} do ${bn(debtLast[2])} mld zł. Źródło: Ministerstwo Zdrowia.`,
    },
  ],
};

/* ---------- Pielęgniarstwo: wiek zarejestrowanych pielęgniarek ---------- */

const agePct = (groups: string[]) => Math.round(AGE_LADDER.filter((g) => groups.includes(g.group)).reduce((n, g) => n + g.pct, 0) * 10) / 10;
const nursesOld = agePct(['71 lat i więcej', '61–70 lat']);
const nursesMid = agePct(['51–60 lat', '41–50 lat']);
const nursesYoung = agePct(['31–40 lat', '20–30 lat']);
const nurses71 = AGE_LADDER.find((g) => g.group === '71 lat i więcej')!.pct;

const pielegniarstwo: InfographicSet = {
  route: '/analizy/pielegniarstwo-w-polsce/',
  page: 'Analiza: Pielęgniarstwo w Polsce — drabina wieku',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'wiek-pielegniarek',
      title: 'Co trzecia pielęgniarka ma ponad 60 lat',
      measure: `zarejestrowane pielęgniarki według wieku · ${AGE_BASE.date} · razem ${formatPL(AGE_BASE.nurses)}`,
      split: {
        unit: '%',
        bars: [
          {
            segments: [
              { label: '61 lat i więcej', sub: `w tym ${formatPL(nurses71, 1)}% powyżej 70 lat`, value: nursesOld, display: formatPL(nursesOld, 1), tone: 'blue' },
              { label: '41–60 lat', value: nursesMid, display: formatPL(nursesMid, 1), tone: 'slate' },
              { label: 'do 40 lat', value: nursesYoung, display: formatPL(nursesYoung, 1), tone: 'soft' },
            ],
          },
        ],
      },
      sources: 'Źródło: Naczelna Izba Pielęgniarek i Położnych, raport o stanie pielęgniarstwa (2023)',
      alt: `Infografika: wiek pielęgniarek zarejestrowanych w Centralnym Rejestrze Pielęgniarek i Położnych (${AGE_BASE.date}, razem ${formatPL(AGE_BASE.nurses)}): ${formatPL(nursesOld, 1)}% ma 61 lat i więcej (w tym ${formatPL(nurses71, 1)}% powyżej 70 lat), ${formatPL(nursesMid, 1)}% — 41–60 lat, ${formatPL(nursesYoung, 1)}% — do 40 lat. Źródło: Naczelna Izba Pielęgniarek i Położnych.`,
    },
  ],
};

/* ---------- Od studiów do NFZ: na 100 rozpoczynających (analiza o odsiewie) ---------- */

/*
 * Kroki z wykresu w artykule (funnelRows, na 100 Polaków), poprzedzone krokiem „w tym Polacy”: udział
 * Polaków wśród studentów I semestru tego samego rocznika 2018/19 (POL-on, narodowość). Kolejne kroki
 * to te same proporcje przyłożone do tego udziału. Na grafice liczby całkowite — to zestawienie
 * proporcji z kilku roczników, a nie śledzenie jednej grupy osób.
 */
const fy2018 = STUDENTS_FIRST_YEAR.find((r) => r.year === '2018/19')!;
const firstAll = fy2018.pl.first + fy2018.foreign.first;
const plShare = fy2018.pl.first / firstAll;
// w artykule kroki 4–5 mają w dopisku sam odsetek (kontekst daje krok 3); na grafice dopisujemy, czego dotyczy
const funnelSub = (note?: string) => {
  const text = note?.replace(/^·\s*/, '');
  return text && /^[\d,]+%$/.test(text) ? `${text} absolwentów po 6 latach` : text;
};
const funnel: ComparisonRow[] = [
  { label: 'Zaczyna studia', sub: `${formatPL(firstAll)} osób na I semestrze 2018/19`, value: 100, display: '100' },
  {
    label: 'W tym Polacy',
    sub: `${formatPL(Math.round((1 - plShare) * 100))} na 100 to cudzoziemcy, wielu studiuje po angielsku`,
    value: plShare * 100,
    display: formatPL(Math.round(plShare * 100)),
  },
  ...funnelRows.slice(1).map((r) => ({ label: r.label, sub: funnelSub(r.note), value: r.value * plShare, display: formatPL(Math.round(r.value * plShare)) })),
].map((r, i, all) => ({ ...r, highlight: i === all.length - 1 }));
const funnelEnd = funnel.at(-1)!.display;

// PES: siedem największych dziedzin i wszystkie dziedziny, od najwyższego odsetka; wyróżnione „wszystkie”
const pesRows: ComparisonRow[] = [
  ...PES_2025.map((d) => ({ label: d.field, y: pesYear(d), highlight: false })),
  { label: 'Wszystkie dziedziny', y: pesYear(PES_2025_ALL), highlight: true },
]
  .map(({ label, y, highlight }) => ({ label, sub: `${formatPL(y.passed)} z ${formatPL(y.n)} podejść`, value: y.rate, display: formatPL(y.rate, 1), highlight }))
  .sort((a, b) => b.value - a.value);

const odsiew: InfographicSet = {
  route: '/analizy/odsiew-na-medycynie/',
  page: 'Analiza: Kto odpada z medycyny, a kto wyjeżdża',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'od-studiow-do-nfz',
      title: `Od studiów do NFZ: ze 100 osób ok. ${funnelEnd}`,
      measure: 'na 100 osób, które zaczynają kierunek lekarski',
      rows: funnel,
      sources: 'Źródło: MZ BASiW (POL-on, ZUS, NFZ), obliczenia własne · proporcje z kilku roczników',
      alt: `Infografika: na 100 osób, które zaczynają kierunek lekarski (I semestr 2018/19, ${formatPL(firstAll)} osób), ${funnel.slice(1).map((r) => `${r.display} — ${r.label.toLowerCase()}`).join(', ')}. Pozostali na starcie to cudzoziemcy, z których wielu studiuje po angielsku. Kroki 1–3: studenci I semestru 2018/19 i absolwenci-Polacy 2023/24; dalsze kroki — losy rocznika 2016/17 w 2023 r. To zestawienie proporcji z kilku roczników, a nie śledzenie jednej grupy osób. Źródło: Ministerstwo Zdrowia, Baza Analiz Systemowych i Wdrożeniowych (${ODSIEW_LINKS.mz}).`,
    },
    {
      id: 'zdawalnosc-pes',
      title: 'Jaka część zdających zdaje test egzaminu specjalizacyjnego',
      measure: 'PES, część testowa · odsetek podejść z wynikiem co najmniej 60% · 2025',
      unit: '%',
      rows: pesRows,
      sources: 'Źródło: CEM, wyniki części testowej PES, sesje wiosna i jesień 2025, obliczenia własne · wszystkie podejścia',
      alt: `Infografika: odsetek podejść do części testowej Państwowego Egzaminu Specjalizacyjnego z wynikiem co najmniej 60% w 2025 r. (sesje wiosenna i jesienna, wszystkie podejścia): ${pesRows.map((r) => `${r.label} ${r.display}% (${r.sub})`).join(', ')}. Siedem dziedzin z największą liczbą podejść. Grafika nie obejmuje części ustnej egzaminu — jej wyników Centrum Egzaminów Medycznych nie publikuje. Źródło: CEM, listy wyników części testowej PES (${PES_LINK}), obliczenia własne.`,
    },
  ],
};

/* ---------- Monitoring Watchdog: mapy (warstwy z lib/monitoring/map, ten sam renderer co mapa na stronie) ---------- */
const mapLayer = (id: string) => monitoringMap.layers.find((l) => l.id === id)!;
const openness = mapLayer('jawnosc');
const pay = mapLayer('zarobki');
const monitoringMaps: InfographicSet = {
  route: '/dane/monitoring-watchdog/',
  page: 'Przeglądarka monitoringu płac lekarzy',
  filePrefix: 'zarobkilekarzy-mapa-monitoringu',
  items: [
    {
      id: 'mapa-jawnosc',
      title: 'Kto ujawnił dane o płacach lekarzy',
      measure: `monitoring Watchdog Polska · płace lekarzy za ${monitoring.year} r.`,
      map: { set: 'monitoring', layer: 'jawnosc' },
      sources: `Źródło: Watchdog Polska (fedrowanie), granice: PRG, GUGiK, wybrzeże: GISCO © EuroGeographics${opennessP >= 0.05 ? ' · różnice między województwami w granicach przypadku' : ''}`,
      alt: `Mapa województw: ${openness.summary!.text.replace(/\u00A0/g, ' ')} — ${openness.summary!.value}. ${openness.kind === 'regions' ? [...openness.regions].sort((a, b) => b.value - a.value).map((r) => `${r.tip.title} ${r.exact ?? r.display} (${r.detail})`).join(', ') : ''}. Źródło: Watchdog Polska, monitoring „${monitoring.source.monitoring}”.`,
    },
    {
      id: 'mapa-zarobki',
      title: 'Ile płacą szpitale, które ujawniły listy płac',
      measure: `monitoring Watchdog Polska · płace lekarzy za ${monitoring.year} r.`,
      map: { set: 'monitoring', layer: 'zarobki' },
      sources: 'Źródło: Watchdog Polska (fedrowanie), granice: PRG, GUGiK, wybrzeże: GISCO © EuroGeographics · każda kwota to wypłata jednej placówki',
      alt: `Mapa Polski: ${pay.summary!.value} ${pay.summary!.text.replace(/\u00A0/g, ' ')}. Koło = placówka w gminie siedziby, kolor = mediana rocznych wypłat (${pay.scale.labels.map((l, i) => `${l}: ${pay.scale.counts![i]}`).join(', ')}), wielkość = liczba pozycji na liście. Szare punkty: placówki bez pełnej listy. Źródło: Watchdog Polska, monitoring „${monitoring.source.monitoring}”.`,
    },
  ],
};

/* ---------- Wizyty prywatne: pieniądze, świadczenia i czekanie; lekarze w dwóch sektorach ---------- */

// zmiany jak w tekście analizy: AOS z jednym miejscem po przecinku (dokładne kwoty NFZ), kolejka w całych
// procentach — Barometr WHC podaje miesiące z jednym miejscem, więc dziesiąte części procentu byłyby pozorne
const aosCost = change(AOS_FIRST.cost, AOS_LAST.cost);
const aosServices = change(AOS_FIRST.services, AOS_LAST.services);
const queueGrowth = change(WHC_2022.single, WHC_2024.single);
const aosRows: ComparisonRow[] = [
  { label: 'Pieniądze NFZ', sub: `z ${formatPL(AOS_FIRST.cost / 1e6, 1)} do ${formatPL(AOS_LAST.cost / 1e6, 1)} mld zł`, value: aosCost, display: `+${formatPL(aosCost, 1)}`, highlight: true },
  { label: 'Świadczenia', sub: `z ${formatPL(AOS_FIRST.services / 1e6, 1)} do ${formatPL(AOS_LAST.services / 1e6, 1)} mln`, value: aosServices, display: `+${formatPL(aosServices, 1)}` },
  { label: 'Czas oczekiwania', sub: `z ${formatPL(WHC_2022.single, 1)} do ${formatPL(WHC_2024.single, 1)} mies.`, value: queueGrowth, display: `+${formatPL(queueGrowth)}` },
];

const shareIn = (n: number) => `${formatPL(n, 1)}%`;
const wizytyPrywatne: InfographicSet = {
  route: '/analizy/wizyty-prywatne-kolejka-cena/',
  page: 'Analiza: Wizyty prywatne — im dłuższa kolejka, tym drożej',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'pieniadze-a-swiadczenia',
      title: 'Dokładanie pieniędzy nie skraca kolejek',
      measure: `poradnie specjalistyczne z umową z NFZ · zmiana ${AOS_FIRST.year}–${AOS_LAST.year}`,
      unit: '%',
      rows: aosRows,
      sources: `Źródła: NFZ, sprawozdanie za ${AOS_LAST.year} r. (tab. II.19–20), Barometr WHC · świadczenia: porady i badania`,
      alt: `Infografika: w latach ${AOS_FIRST.year}–${AOS_LAST.year} koszty NFZ na ambulatoryjną opiekę specjalistyczną wzrosły o ${formatPL(aosCost, 1)}% (z ${formatPL(AOS_FIRST.cost / 1e6, 1)} do ${formatPL(AOS_LAST.cost / 1e6, 1)} mld zł), liczba świadczeń o ${formatPL(aosServices, 1)}% (z ${formatPL(AOS_FIRST.services / 1e6, 1)} do ${formatPL(AOS_LAST.services / 1e6, 1)} mln), a średni czas oczekiwania na świadczenie według Barometru WHC o ${formatPL(queueGrowth)}% (z ${formatPL(WHC_2022.single, 1)} do ${formatPL(WHC_2024.single, 1)} mies.). Źródła: NFZ, sprawozdanie z działalności za ${AOS_LAST.year} r. (${WIZYTA_LINKS.nfz2024}); Fundacja Watch Health Care, Barometr WHC.`,
    },
    {
      id: 'lekarze-w-obu-sektorach',
      title: 'Ponad połowa ankietowanych lekarzy pracuje w obu sektorach',
      measure: `ankieta NIL „Perspektywa 27” · 2026 · ${formatPL(NIL_N)} lekarzy i dentystów`,
      split: {
        unit: '%',
        bars: [
          {
            segments: [
              { label: 'Tylko publicznie', sub: 'świadczenia z NFZ', value: WORK_MODEL.publicOnly, display: formatPL(WORK_MODEL.publicOnly, 1), share: shareIn(WORK_MODEL.publicOnly), tone: 'slate' },
              { label: 'Publicznie i prywatnie', sub: `w tym ${formatPL(WORK_MODEL.both, 1)}% po równo`, value: combined, display: formatPL(combined, 1), share: shareIn(combined), tone: 'blue' },
              { label: 'Tylko prywatnie', value: WORK_MODEL.privateOnly, display: formatPL(WORK_MODEL.privateOnly, 1), share: shareIn(WORK_MODEL.privateOnly), tone: 'slate' },
              { label: 'Bez pracy klinicznej', value: NO_CLINICAL, display: formatPL(NO_CLINICAL, 1), tone: 'soft' },
            ],
          },
        ],
      },
      sources: 'Źródło: Naczelna Izba Lekarska, „Perspektywa 27” (V 2026) · ankieta internetowa, próba nielosowa',
      alt: `Infografika: model pracy klinicznej w ankiecie Naczelnej Izby Lekarskiej „Perspektywa 27” (29.04–4.05.2026, ${formatPL(NIL_N)} lekarzy i lekarzy dentystów, próba nielosowa): ${formatPL(WORK_MODEL.publicOnly, 1)}% pracowało wyłącznie przy świadczeniach finansowanych publicznie, ${formatPL(combined, 1)}% łączyło pracę publiczną i prywatną (${formatPL(WORK_MODEL.mostlyPublic, 1)}% głównie publicznie, ${formatPL(WORK_MODEL.both, 1)}% w podobnym zakresie, ${formatPL(WORK_MODEL.mostlyPrivate, 1)}% głównie prywatnie), ${formatPL(WORK_MODEL.privateOnly, 1)}% wyłącznie prywatnie, a ${formatPL(NO_CLINICAL, 1)}% nie wykonywało pracy klinicznej. Źródło: ${WIZYTA_LINKS.nil}.`,
    },
  ],
};

/* ---------- AI w medycynie: model sam a ludzie, którzy z niego korzystają ---------- */

const ai: InfographicSet = {
  route: '/analizy/ai-w-medycynie-2026/',
  page: 'Analiza: Sztuczna inteligencja w medycynie — stan na 2026',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'ai-a-lekarze',
      // mnożnik w tytule tylko dla trudnych przypadków; w SOR przewaga mniejsza — widać to w wierszach
      title: `W trudnych przypadkach AI trafiała w rozpoznanie ${formatPL(NORI.nejm.ai / NORI.nejm.doctors, 1)} raza częściej niż lekarze`,
      measure: 'trafne rozpoznania w symulacji · odsetek przypadków',
      unit: '%',
      rows: [
        { label: 'AI (MAI-DxO)', sub: 'trudne przypadki z NEJM', value: NORI.nejm.ai, display: formatPL(NORI.nejm.ai, 1), highlight: true },
        { label: 'Lekarze', sub: 'trudne przypadki z NEJM', value: NORI.nejm.doctors, display: formatPL(NORI.nejm.doctors, 1) },
        { label: 'AI (MAI-DxO)', sub: 'pacjenci przyjęci z SOR', value: NORI.sor.ai, display: formatPL(NORI.sor.ai, 1), highlight: true },
        { label: 'Lekarze', sub: 'pacjenci przyjęci z SOR', value: NORI.sor.doctors, display: formatPL(NORI.sor.doctors, 1) },
      ],
      sources: `Źródło: Nori i in., Science (2026), Microsoft AI · symulacja na ${formatPL(NORI.cases)} przypadkach, bez pacjentów`,
      alt: `Infografika: w symulacji opisanej w Science (2026) system AI Microsoftu MAI-DxO trafiał w rozpoznanie w ${formatPL(NORI.nejm.ai, 1)}% trudnych przypadków z New England Journal of Medicine, a lekarze w ${formatPL(NORI.nejm.doctors, 1)}% — ${formatPL(NORI.nejm.ai / NORI.nejm.doctors, 1)} raza rzadziej. U pacjentów przyjętych z SOR: AI ${formatPL(NORI.sor.ai, 1)}%, lekarze ${formatPL(NORI.sor.doctors, 1)}%. ${formatPL(NORI.cases)} przypadków, bez udziału pacjentów. Źródło: H. Nori i in., ${NORI.href}.`,
    },
    {
      id: 'model-a-pacjent',
      title: 'Sam model trafia częściej niż człowiek, który go używa',
      measure: 'trafne wskazanie choroby z opisu objawów · odsetek przypadków',
      unit: '%',
      rows: [
        { label: 'Sam model językowy', sub: 'GPT-4o, Llama 3, Command R+', value: BEAN.modelAlone, display: formatPL(BEAN.modelAlone, 1) },
        { label: 'Osoby korzystające z modelu', sub: `${formatPL(BEAN.participants)} uczestników badania`, value: BEAN.withModelBelow, display: `<${formatPL(BEAN.withModelBelow, 1)}`, highlight: true },
      ],
      sources: 'Źródło: Bean i in., Nature Medicine 32 (2026), Uniwersytet Oksfordzki · scenariusze, nie prawdziwi pacjenci',
      alt: `Infografika: w badaniu Uniwersytetu Oksfordzkiego (Nature Medicine, 2026) same modele językowe (GPT-4o, Llama 3, Command R+) wskazywały właściwą chorobę na podstawie opisu objawów w ${formatPL(BEAN.modelAlone, 1)}% przypadków, a ${formatPL(BEAN.participants)} uczestników badania, którzy z nich korzystali — w mniej niż ${formatPL(BEAN.withModelBelow, 1)}%. Źródło: A. M. Bean i in., ${BEAN.href}.`,
    },
  ],
};

/* ---------- Samorząd lekarski o ustawie z 19.06.2026 (cytat) ---------- */

// cytat dosłownie za relacją Gazety Prawnej, tak jak w artykule; bez nazwiska — podpis funkcją.
// „Użyjemy wszelkich środków” to parafraza dziennikarza, nie cytat — na grafikę nie trafia.
const nil: InfographicSet = {
  route: '/analizy/nil-a-kontrakty-lekarskie/',
  page: 'Analiza: Naczelna Izba Lekarska a kontrakty lekarskie',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'cytat-trybunaly',
      title: 'Samorząd lekarski o ustawie z 19 czerwca 2026',
      measure: 'Samorząd lekarski o ustawie z 19.06.2026',
      quote: {
        lines: {
          poziom: ['Jeżeli prezydent podpisze ustawę,', 'pójdziemy do **Trybunałów Europejskich**', 'i będziemy domagać się jej uchylenia”.'],
          pion: ['Jeżeli prezydent', 'podpisze ustawę,', 'pójdziemy do', '**Trybunałów Europejskich**', 'i będziemy domagać', 'się jej uchylenia”.'],
        },
        who: 'prezes Naczelnej Izby Lekarskiej',
        where: 'w RMF FM, czerwiec 2026',
        facts: [
          { label: 'Co robi ustawa', text: 'Placówki przekazują ministrowi zdrowia, na jego wniosek, dane o wynagrodzeniach z PESEL i numerem PWZ. **Ustawa nie przewiduje ich publikacji.**' },
          { label: 'Prezydent', text: '**Podpisał ustawę 17.07.2026.**\nDz.U. 2026 poz. 972' },
        ],
      },
      sources: 'Źródło: Gazeta Prawna, 27.06.2026 (relacja z RMF FM) · Dz.U. 2026 poz. 972',
      alt: 'Infografika z cytatem. Prezes Naczelnej Izby Lekarskiej w RMF FM w czerwcu 2026 r.: „Jeżeli prezydent podpisze ustawę, pójdziemy do Trybunałów Europejskich i będziemy domagać się jej uchylenia”. Co robi ustawa z 19 czerwca 2026 r.: placówki przekazują ministrowi zdrowia, na jego wniosek, dane o wynagrodzeniach z PESEL i numerem PWZ; ustawa nie przewiduje ich publikacji. Prezydent podpisał ustawę 17 lipca 2026 r. (Dz.U. 2026 poz. 972). Źródło: Gazeta Prawna, 27.06.2026.',
    },
  ],
};

/* ---------- Reglamentacja dostępu: sprzeciwy samorządu na osi czasu ---------- */

// porada specjalisty: najnowsza edycja Barometru WHC wobec średniej z edycji 2015 r. (2,4; 2,3; 2,4)
const specialist2015 = WHC_EDITIONS.filter((e) => e.year === 2015 && e.specialist !== null);
const specialistFrom = specialist2015.reduce((sum, e) => sum + e.specialist!, 0) / specialist2015.length;
const specialistNow = WHC_LATEST.specialist!;
const stanceYears = `${SELF_GOVERNMENT_STANCES[0].year}–${SELF_GOVERNMENT_STANCES.at(-1)!.year}`;

const reglamentacja: InfographicSet = {
  route: '/mechanizmy/reglamentacja-dostepu/',
  page: 'Mechanizm: Reglamentacja dostępu do zawodu',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'dekada-jednego-nie',
      title: 'Dekada jednego',
      titleAccent: '„nie”',
      measure: `samorząd lekarski wobec zwiększania liczby lekarzy · ${stanceYears}`,
      timeline: {
        events: SELF_GOVERNMENT_STANCES.map((e) => ({ year: String(e.year), text: e.text, who: e.who })),
        note: 'Uzasadnienie samorządu: jakość kształcenia i bezpieczeństwo pacjentów.',
        figures: [
          { value: formatPL(specialistNow, 1), unit: 'mies.', text: `średnio czeka się na poradę specjalisty (${WHC_LATEST.year}); w 2015 r. — ${formatPL(specialistFrom, 1)} mies.`, highlight: true },
          { value: String(SURPLUS_YEAR), text: 'od tego roku liczba lekarzy ma przekroczyć popyt — według ekspertyzy izby lekarskiej' },
        ],
      },
      sources: `Źródła: NIL — stanowiska NRL i Prezydium NRL ${stanceYears} (nil.org.pl, MedExpress, Puls Medycyny, Prawo.pl) · Barometr WHC ${WHC_LATEST.label}`,
      alt: `Infografika „Dekada jednego «nie»”: oś czasu sprzeciwów samorządu lekarskiego wobec zwiększania liczby lekarzy, ${stanceYears}. ${SELF_GOVERNMENT_STANCES.map((e) => `${e.year} (${e.who}): ${e.text.charAt(0).toLowerCase()}${e.text.slice(1)}`).join('; ')}. Samorząd uzasadnia stanowiska jakością kształcenia i bezpieczeństwem pacjentów. Na poradę specjalisty czeka się średnio ${formatPL(specialistNow, 1)} mies. (Barometr WHC ${WHC_LATEST.label}), w 2015 r. ${formatPL(specialistFrom, 1)} mies. Według ekspertyzy izby lekarskiej od ${SURPLUS_YEAR} r. liczba lekarzy ma przekroczyć popyt.`,
    },
  ],
};

/* ---------- Film „Doba”: trzy umowy jednego lekarza (wpis w aktualnościach) ---------- */

/*
 * Jedna kropka = 10 000 zł rocznie: 24 + 40 + 36 = 100 pól, więc części ułożone jedna za drugą
 * wypełniają całą planszę (399 999 zł zaokrągla się do 40 pól — brakującą złotówkę mówi podpis).
 */
const DOT_ZL = 10_000;
const dobaParts = [
  { who: 'widzi szpital A', label: 'etat', value: DOBA_MODEL.etat },
  { who: 'widzi szpital B', label: 'kontrakt, % od procedur', value: DOBA_MODEL.kontrakt },
  { who: 'widzi podmiot C', label: 'umowa cywilnoprawna', value: DOBA_MODEL.ucp },
];
const dobaSum = dobaParts.reduce((n, p) => n + p.value, 0);
const dobaViews: ViewPart[] = dobaParts.reduce<ViewPart[]>((acc, p) => {
  const from = acc.reduce((n, x) => n + x.dots, 0);
  return [...acc, { who: p.who, label: p.label, display: formatPL(p.value), from, dots: Math.round(p.value / DOT_ZL) }];
}, []);
const dobaHours = DOBA_MODEL.hours * dobaParts.length;

const filmDoba: InfographicSet = {
  route: '/aktualnosci/film-doba/',
  page: 'Aktualności: film „Doba” — jeden lekarz, trzy umowy',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'trzy-okna',
      title: 'Każdy widzi swój kawałek. Sumy nie widzi nikt',
      measure: `przykład modelowy · trzy umowy · jeden rok · 1 kropka = ${formatPL(DOT_ZL)} zł brutto`,
      views: {
        parts: dobaViews,
        total: { display: formatPL(dobaSum), label: 'jeden lekarz, jeden rok', sub: `do miliona brakuje ${formatPL(1_000_000 - dobaSum)} zł` },
        slogan: 'Jedna osoba. Jedna suma. Anonimowo.',
        brackets: { part: `${DOBA_MODEL.hours} h`, total: `${dobaHours} h w jednej dobie` },
      },
      sources: 'Przykład modelowy z filmu „Doba” · kwoty brutto · każda umowa zgodna z obowiązującym prawem',
      alt: `Infografika „Każdy widzi swój kawałek. Sumy nie widzi nikt” — przykład modelowy z filmu „Doba”, jeden lekarz z trzema umowami, kwoty brutto za rok, jedna kropka to ${formatPL(DOT_ZL)} zł. Trzy małe plansze po 100 pól, na każdej zapalone tylko pola jednej umowy: szpital A widzi etat — ${formatPL(DOBA_MODEL.etat)} zł, szpital B widzi kontrakt z procentem od procedur — ${formatPL(DOBA_MODEL.kontrakt)} zł, podmiot C widzi umowę cywilnoprawną — ${formatPL(DOBA_MODEL.ucp)} zł. Nad każdą planszą nawias „${DOBA_MODEL.hours} h”: każda umowa rozlicza pełną dobę. Obok pełna plansza w kobalcie z nawiasem „${dobaHours} h w jednej dobie”: razem ${formatPL(dobaSum)} zł, jeden lekarz, jeden rok, do miliona brakuje ${formatPL(1_000_000 - dobaSum)} zł — tej sumy nie widzi nikt. Hasło: Jedna osoba. Jedna suma. Anonimowo.`,
    },
  ],
};

// kolejka i próg na UW: te same wiersze co wykres w artykule (od najwyższego progu)
const studiaLekarskie: InfographicSet = {
  route: '/analizy/studia-lekarskie/',
  page: 'Analiza: Studia lekarskie: od matury do LEK',
  filePrefix: 'zarobkilekarzy-studia-lekarskie',
  // porównanie zdawalności LEK z innymi egzaminami — ten sam wykres jest w sekcji o LEK;
  // z analizy o odsiewie: lejek od studiów do NFZ (sekcja o stażu) i zdawalność PES (sekcja o specjalizacji)
  also: ['egzamin', 'odsiew-na-medycynie'],
  items: [
    {
      id: 'kolejka-i-prog',
      title: 'Na lekarski najdłuższa kolejka. Próg — jak na prawie',
      measure: 'Uniwersytet Warszawski · rekrutacja 2026/27 · zgłoszenia na jedno miejsce i próg w pkt na 100',
      queue: { rows: uwQueueRows, countLabel: 'zgłoszenia na jedno miejsce', barLabel: 'próg', barMax: 100 },
      sources: 'Źródło: Uniwersytet Warszawski 2026/27 · zgłoszenia, nie osoby · kierunki liczą punkty z różnych matur',
      alt: `Infografika „Na lekarski najdłuższa kolejka. Próg — jak na prawie”: rekrutacja na Uniwersytet Warszawski 2026/27, zgłoszenia na jedno miejsce i próg (wynik ostatniej osoby przyjętej, punkty na 100), od najwyższego progu: ${uwQueueRows.map((r) => `${r.label} — ${r.countDisplay} zgłoszenia na miejsce, próg ${r.barDisplay}`).join('; ')}. Każde zgłoszenie to jedno pole: kropka to miejsce, plusy to pozostałe zgłoszenia.`,
    },
  ],
};

// specjalizacja: własnych grafik nie ma; zdawalność testu PES (2025) pochodzi z analizy o odsiewie
const specjalizacja: InfographicSet = {
  route: '/analizy/specjalizacja-lekarska/',
  page: 'Analiza: Specjalizacja lekarska: od stażu do tytułu specjalisty',
  filePrefix: 'zarobkilekarzy-specjalizacja-lekarska',
  also: ['odsiew-na-medycynie#zdawalnosc-pes'],
  items: [],
};

/* ---------- Dlaczego brakuje lekarzy: wiek lekarzy i lekarzy dentystów ---------- */

// tabela jak wydruk NIL: grupy wieku × (lekarze, lekarze dentyści) × (z prawem wykonywania zawodu, wykonujący zawód);
// grupy 61+ wyróżnione, pod tabelą razem i odsetek ponad 60 lat
const AGE = REGISTER_BY_AGE;
const ageSeries: TableSeries[] = [
  { label: 'Lekarze', sub: 'z prawem wykonywania zawodu', values: AGE.doctors.members },
  { label: 'Lekarze', sub: 'wykonujący zawód', values: AGE.doctors.practising },
  { label: 'Lekarze dentyści', sub: 'z prawem wykonywania zawodu', values: AGE.dentists.members },
  { label: 'Lekarze dentyści', sub: 'wykonujący zawód', values: AGE.dentists.practising },
];
const sumOf = (v: number[]) => v.reduce((n, x) => n + x, 0);

const brakujeLekarzy: InfographicSet = {
  route: '/analizy/dlaczego-brakuje-lekarzy/',
  page: 'Analiza: Dlaczego brakuje lekarzy',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'wiek-lekarzy',
      title: 'Co trzeci lekarz ma ponad 60 lat',
      measure: `lekarze i lekarze dentyści według wieku · ${AGE.date}`,
      table: {
        periods: AGE.groups,
        highlightPeriods: OVER_60_GROUPS,
        series: ageSeries,
        summary: [
          { label: 'Razem', values: ageSeries.map((s) => formatPL(sumOf(s.values))) },
          { label: 'Ponad 60 lat', values: ageSeries.map((s) => `${formatPL(over60Share(s.values), 1)}%`) },
        ],
      },
      sources: `Źródło: Naczelna Izba Lekarska, rejestr lekarzy, zestawienie nr 3, stan na ${AGE.date}`,
      alt: `Infografika, tabela „Co trzeci lekarz ma ponad 60 lat”: lekarze i lekarze dentyści według wieku, rejestr Naczelnej Izby Lekarskiej, stan na ${AGE.date}. ${ageSeries.map((s) => `${s.label} ${s.sub}: razem ${formatPL(sumOf(s.values))}, ponad 60 lat ${formatPL(over60Share(s.values), 1)}%; według wieku ${AGE.groups.map((g, k) => `${g} — ${formatPL(s.values[k])}`).join(', ')}`).join('. ')}.`,
    },
  ],
};

// puste rezydentury w sesjach jesiennych: przyjęte i wszystkie, miejsca pozarezydenckie w podpisie sesji
const specPct = (a: number, b: number) => Math.round((100 * a) / b);
const specEmpty = SPEC_RES_TOTAL.offered - SPEC_RES_TOTAL.filled;
const specRows = SPEC_SESSIONS.map((x) => ({
  label: x.label,
  sub: `pozarezydenckie: ${formatPL(x.nonResidency.filled)} z ${formatPL(x.nonResidency.offered)} (${specPct(x.nonResidency.filled, x.nonResidency.offered)}%)`,
  a: x.residency.filled,
  aDisplay: formatPL(x.residency.filled),
  b: x.residency.offered,
  bDisplay: formatPL(x.residency.offered),
  ratio: `${specPct(x.residency.filled, x.residency.offered)}%`,
}));

const pusteMiejsca: InfographicSet = {
  route: '/analizy/puste-miejsca-specjalizacyjne/',
  page: 'Analiza: Dlaczego miejsca na specjalizacjach zostają puste',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'puste-rezydentury',
      title: 'Co trzecia rezydentura zostaje pusta',
      titleAccent: `W pięciu naborach ${formatPL(specEmpty)} z ${formatPL(SPEC_RES_TOTAL.offered)}.`,
      titleAccentTone: 'blue',
      measure: 'sesje jesienne · miejsca rezydenckie i przyjęte (po dwóch etapach)',
      pairs: { legend: ['przyjęte rezydentury', 'wszystkie rezydentury'], ratioHead: 'obsadzone', rows: specRows },
      sources: 'Źródła: CMKP (2025–2026), Rynek Zdrowia (2022), Puls Medycyny (2023–2024) · obliczenia własne · bez etapu dodatkowego',
      alt: `Infografika „Co trzecia rezydentura zostaje pusta”: w pięciu jesiennych naborach na specjalizacje (2022–2026) pustych zostało ${formatPL(specEmpty)} z ${formatPL(SPEC_RES_TOTAL.offered)} rezydentur. ${SPEC_SESSIONS.map((x) => `${x.label}: przyjęto ${formatPL(x.residency.filled)} z ${formatPL(x.residency.offered)} rezydentur (${specPct(x.residency.filled, x.residency.offered)}%), miejsc pozarezydenckich ${formatPL(x.nonResidency.filled)} z ${formatPL(x.nonResidency.offered)} (${specPct(x.nonResidency.filled, x.nonResidency.offered)}%).`).join(' ')} Liczby po dwóch etapach naboru, bez etapu dodatkowego. Źródła: CMKP, Rynek Zdrowia, Puls Medycyny; obliczenia własne.`,
    },
  ],
};

// wynik Polski w każdym z czterech badań; paski w skali 0–100%, żeby 38% nie wyglądało jak całość
const satisfactionNote = (s: (typeof STUDIES)[number]) =>
  s.average !== undefined ? `średnia ${s.average}%` : s.rank ? `${s.rank.place}. z ${s.rank.of} krajów` : 'tylko Polska';
const satisfactionRows: ComparisonRow[] = STUDIES.map((s) => ({ label: s.headline, sub: `${s.name} · ${s.when}`, value: s.poland, display: String(s.poland) }));

const zadowolenie: InfographicSet = {
  route: '/analizy/zadowolenie-z-ochrony-zdrowia/',
  page: 'Analiza: Zadowolenie z ochrony zdrowia',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'cztery-badania',
      title: 'Ilu Polaków dobrze ocenia ochronę zdrowia',
      measure: 'wynik Polski w czterech badaniach · 2025–2026',
      unit: '%',
      max: 100,
      rows: satisfactionRows,
      sources: 'Źródła: IRIS Network 2025, CBOS 86/2025, Ipsos 2026, STADA 2026 · każde badanie zadaje inne pytanie',
      alt: `Infografika: ilu Polaków dobrze ocenia ochronę zdrowia, wynik Polski w czterech badaniach z lat 2025–2026. ${STUDIES.map((s) => `${s.name}, ${s.measure} (${s.when}): ${s.poland}%, ${satisfactionNote(s)}`).join('. ')}. Każde badanie zadaje inne pytanie.`,
    },
  ],
};

// Skład i funkcje: zestawienie Senatu (stan na 12.11.2026); zawody z sylwetek senatorów; te same osoby i źródła
// co w grafie /konstelacja/ (src/data/konstelacja/graf.json). Przy zmianie składu komisji poprawić oba miejsca.
const SENATE_HEALTH: RosterMember[] = [
  { name: 'Beata Małecka-Libera', role: 'przewodnicząca', party: 'KO', note: 'lekarka, laryngolog; dyrektorka szpitala w latach 2001–2005', marked: true },
  { name: 'Agnieszka Gorgoń-Komor', role: 'zastępczyni przewodniczącej', party: 'KO', note: 'lekarka, kardiolog', marked: true, link: 'żona wiceprezesa Naczelnej Rady Lekarskiej' },
  { name: 'Wojciech Konieczny', role: 'zastępca przewodniczącej', party: 'Lewica', note: 'lekarz, neurolog; były dyrektor szpitala w Częstochowie', marked: true },
  { name: 'Waldemar Kraska', role: 'zastępca przewodniczącej', party: 'PiS', note: 'lekarz, chirurg', marked: true },
  { name: 'Tomasz Grodzki', role: 'członek', party: 'KO', note: 'lekarz, torakochirurg; dyrektor szpitala w latach 1998–2016', marked: true },
  { name: 'Andrzej Kalata', role: 'członek', party: 'PiS', note: 'starosta żywiecki w latach 2014–2023' },
  { name: 'Ewa Matecka', role: 'członkini', party: 'KO', note: 'zastępczyni prezydenta Ostrowa Wielkopolskiego w latach 2014–2019' },
];
const senateDoctors = SENATE_HEALTH.filter((m) => m.marked).length;

const konstelacja: InfographicSet = {
  route: '/konstelacja/',
  page: 'Konstelacja ochrony zdrowia',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'komisja-zdrowia-senatu',
      title: `Komisja Zdrowia Senatu: ${senateDoctors} z ${SENATE_HEALTH.length} członków to lekarze`,
      measure: 'Konstelacja ochrony zdrowia · Senat · stan na 12.11.2026',
      roster: { members: SENATE_HEALTH, legend: ['lekarz', 'inny zawód'] },
      sources: 'Źródła: Senat RP (skład komisji, sylwetki i oświadczenia senatorów), Naczelna Izba Lekarska, „Rzeczpospolita”.',
      alt: `Skład senackiej Komisji Zdrowia, stan na 12.11.2026: ${SENATE_HEALTH.map((m) => `${m.name} (${m.party}, ${m.role}) — ${m.note}${m.link ? `, ${m.link}` : ''}`).join('; ')}. Lekarzami jest ${senateDoctors} z ${SENATE_HEALTH.length} członków.`,
    },
  ],
};

/* ---------- Rozkład wynagrodzeń: pensje Polaków i model zarobków lekarzy ---------- */

// kwoty na osi: roczne (×12); znaczniki: płaca minimalna i przeciętna z 2025 r., stażysta i rezydent (pensja zasadnicza w pierwszych dwóch latach, dziedzina niepriorytetowa)
const MIN_WAGE_2025 = MIN_WAGE.find((m) => m.year === 2025)!.value;
const monthly = (zl: number) => `${formatPL(Math.round(zl))} zł/mies.`;
const thousandsPL = (zl: number) => formatPL(zl / 1000, zl % 1000 ? 1 : 0);
const internsK = formatPL(PAY_MODEL.interns.n / 1000, 1);
const traineesK = formatPL(PAY_MODEL.trainees.n / 1000, 1);
const topPersons = formatPL((PAY_MODEL.active * PAY_MODEL.topShare) / 100 / 1000);
const payNote = `Standardowy rozkład płac (log-normalny), dostrojony do znanych liczb. Na ${formatPL(PAY_MODEL.active / 1000)} tys. aktywnych lekarzy: ${internsK} tys. stażystów z pensją z ustawy i ${traineesK} tys. lekarzy w szkoleniu specjalizacyjnym, w tym rezydentów, z medianą ${formatPL(PAY_MODEL.trainees.monthly / 1000, 1)} tys. zł mies. w jednej placówce. Pozostałych dobrano tak, by mediana wyniosła ${thousandsPL(PAY_MODEL.median)} tys. zł (szacunek), a ${PAY_MODEL.topShare}%, czyli ${topPersons} tys. osób, dostawało ponad ${formatPL(PAY_MODEL.threshold / 12 / 1000)} tys. zł mies. (górna granica szacunku 5–10%).`;

const rozklad: InfographicSet = {
  route: '/dane/rozklad-wynagrodzen/',
  page: 'Dane: Rozkład wynagrodzeń lekarzy',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'pensje-polakow-i-zarobki-lekarzy',
      title: 'Pensje Polaków i zarobki lekarzy',
      measure: 'roczne brutto, zł, skala logarytmiczna · lekarze: model, nie pomiar',
      distribution: {
        xMin: 40_000,
        xMax: 2_600_000,
        yMax: 1.04,
        xTicks: [[50e3, '50 tys.'], [100e3, '100 tys.'], [200e3, '200 tys.'], [500e3, '500 tys.'], [1e6, '1 mln'], [2e6, '2 mln']].map(([x, label]) => ({ x: x as number, label: label as string })),
        series: [
          { label: 'Polacy · GUS, maj 2026', tone: 'slate', curve: 'Polacy', peakRange: [50e3, 150e3], density: polesDensity, value: formatPL(POLES_MEDIAN_YEARLY / 1000, 1), unit: 'tys. zł', amount: POLES_MEDIAN_YEARLY, detail: `mediana: ${formatPL(Math.round(GUS_MAY_2026.deciles[4]))} zł mies. × 12` },
          { label: 'Lekarze · model', tone: 'blue', curve: 'Lekarze (model)', peakRange: [300e3, 1.5e6], density: doctorsModelDensity, value: thousandsPL(PAY_MODEL.median), unit: 'tys. zł', amount: PAY_MODEL.median, detail: 'mediana: szacunek' },
        ],
        ratio: { value: `${formatPL(MODEL_RATIO, 1)}×`, note: 'wynik modelu' },
        markers: [
          { x: MIN_WAGE_2025 * 12, tone: 'slate', label: 'Płaca minimalna 2025', amount: monthly(MIN_WAGE_2025) },
          { x: INTERN_FLOOR.monthly * 12, tone: 'blue', label: 'Lekarz stażysta', amount: monthly(INTERN_FLOOR.monthly) },
          { x: BASE.amount * 12, tone: 'slate', label: 'Przeciętna płaca 2025', amount: monthly(BASE.amount) },
          { x: RESIDENT_PAY.other.first * 12, tone: 'blue', label: 'Rezydent', amount: monthly(RESIDENT_PAY.other.first) },
        ],
        threshold: { x: PAY_MODEL.threshold, lines: [`${formatPL(PAY_MODEL.threshold / 1e6, 1)} mln zł`, `${PAY_MODEL.topShare}% lekarzy`] },
        note: { lead: 'Jak powstał model lekarzy.', text: payNote },
      },
      sources: 'Źródła: GUS (rozkład płac, maj 2026; przeciętne 2025) · Dz.U. 2024 poz. 1362 · NIL (stażyści, 30.06.2026) · MZ (szkolenie specjalizacyjne, 31.12.2025) · AOTMiT (mediana, luty 2026) · szacunek: prezes AOTMiT, Rynek Zdrowia',
      alt: `Infografika: rozkład rocznych pensji brutto Polaków (GUS, maj 2026; mediana ${formatPL(Math.round(GUS_MAY_2026.deciles[4]))} zł miesięcznie, czyli ${formatPL(POLES_MEDIAN_YEARLY / 1000, 1)} tys. zł rocznie) i modelowy rozkład rocznych zarobków lekarzy ze wszystkich miejsc pracy (mediana ${thousandsPL(PAY_MODEL.median)} tys. zł — szacunek), na osi logarytmicznej. Mediana modelu jest ${formatPL(MODEL_RATIO, 1)} raza wyższa — to wynik modelu, nie pomiar. Znaczniki: płaca minimalna 2025 ${monthly(MIN_WAGE_2025)}, lekarz stażysta ${monthly(INTERN_FLOOR.monthly)}, przeciętna płaca 2025 ${monthly(BASE.amount)}, rezydent ${monthly(RESIDENT_PAY.other.first)}. Próg ${formatPL(PAY_MODEL.threshold / 1e6, 1)} mln zł rocznie: ${PAY_MODEL.topShare}% lekarzy w modelu. ${payNote}`,
    },
  ],
};

/* ---------- Kraje: Polska na tle krajów Unii z huba /kraje/ (cztery miary Eurostatu i zadowolenie OECD/Gallup) ---------- */

// kolejność i opis wierszy; liczby, lata i flagi z src/data/kraje.ts (te same kraje w każdym wierszu — zob. hubRanking)
const KRAJE_RANKING: { key: MetricKey; label: string; sub: string; unit?: string; lowerBetter: boolean; ends: [string, string] }[] = [
  { key: 'treatable', label: 'Zgony do uniknięcia leczeniem', sub: 'na 100 tys.', lowerBetter: true, ends: ['najwięcej', 'najmniej'] },
  { key: 'lifeExp', label: 'Długość życia', sub: 'lata', lowerBetter: false, ends: ['najkrócej', 'najdłużej'] },
  { key: 'unmetWait', label: 'Rezygnacja z wizyty przez kolejkę', sub: '', unit: '%', lowerBetter: true, ends: ['najczęściej', 'najrzadziej'] },
  { key: 'doctors', label: 'Lekarze pracujący z pacjentami', sub: 'na 100 tys.', lowerBetter: false, ends: ['najmniej', 'najwięcej'] },
  // ankieta, nie rejestr: „zadowoleni z dostępności dobrej opieki w miejscu zamieszkania”; średniej UE źródło nie podaje
  { key: 'satOecd', label: 'Zadowoleni z dostępności opieki', sub: 'OECD/Gallup', unit: '%', lowerBetter: false, ends: ['najmniej', 'najwięcej'] },
];
const krajeYears = KRAJE_RANKING.map((r) => KRAJE_METRICS[r.key].year!);
const krajeRows: SpreadRow[] = KRAJE_RANKING.map(({ key, label, sub, unit, lowerBetter, ends }) => {
  const m = KRAJE_METRICS[key];
  const fmt = (v: number) => `${formatPL(v, m.decimals)}${unit ?? ''}`;
  const r = hubRanking(key, lowerBetter);
  return {
    label, unit, lowerBetter, ends,
    sub: [sub, m.year].filter(Boolean).join(' · '),
    value: r.value,
    display: formatPL(r.value, m.decimals),
    dots: r.others.map((o) => ({ label: krajCountry(o.code).name, value: o.value, display: fmt(o.value), flag: o.flag })),
    average: r.average === undefined ? undefined : { value: r.average, display: fmt(r.average) },
    place: `${r.place}.`,
    of: r.of,
  };
});
const krajeOthers = krajeRows[0].dots.length;
const krajeAlt = krajeRows.map((r, k) => {
  const { lowerBetter } = KRAJE_RANKING[k];
  const others = [...r.dots].sort((p, q) => (lowerBetter ? p.value - q.value : q.value - p.value));
  return `${r.label} (${r.sub}): Polska ${r.display}${r.unit ?? ''}, ${r.place} miejsce na ${r.of}${r.average ? `, średnia UE ${r.average.display}` : ''}; pozostałe kraje od najlepszego: ${others.map((d) => `${d.label} ${d.display}`).join(', ')}`;
});

// seria „jedna miara = jedna grafika” (styl `solo`, decyzja usera 15.12.2026): te same wiersze co rozrzut wyżej,
// do tego podpis pod liczbą, jedno–dwa zdania o mierze i źródło; w stopce kraje Unii bez danych
const KRAJE_SOLO: Partial<Record<MetricKey, { id: string; caption: string; note: string; source: string; extra?: string }>> = {
  treatable: { id: 'zgony-do-unikniecia-leczeniem', caption: 'zgonów na 100 tys. mieszkańców', note: 'Zgony przed 75. rokiem życia, których przy dobrym leczeniu w porę dałoby się uniknąć. Współczynnik wyrównany dla wieku.', source: 'Eurostat, hlth_cd_apr' },
  lifeExp: { id: 'dlugosc-zycia', caption: 'lat — oczekiwana długość życia przy urodzeniu', note: 'Zależy od stylu życia i zamożności, nie tylko od ochrony zdrowia.', source: 'Eurostat, demo_mlexpec' },
  unmetWait: { id: 'rezygnacja-z-wizyty-przez-kolejke', caption: 'osób w wieku 16+', note: 'Odsetek osób, które w ciągu ostatnich 12 miesięcy zrezygnowały z potrzebnego badania lub leczenia z powodu kolejki. Deklaracja w ankiecie EU-SILC, nie pomiar kolejek.', source: 'Eurostat, hlth_silc_08' },
  doctors: { id: 'lekarze-pracujacy-z-pacjentami', caption: 'lekarzy na 100 tys. mieszkańców', note: 'Liczone są osoby, nie etaty: lekarze pracujący z pacjentami, a nie wszyscy uprawnieni do wykonywania zawodu.', source: 'Eurostat, hlth_rs_prs2' },
  // Luksemburg: OECD podaje wynik z 2023 r. (CELL_NOTES 'LU:satOecd' w src/data/kraje.ts)
  satOecd: { id: 'zadowoleni-z-dostepnosci-opieki', caption: 'ankietowanych', note: 'Odsetek zadowolonych z dostępności dobrej opieki zdrowotnej w miejscu zamieszkania. Ankieta, nie pomiar dostępności.', source: 'OECD/Gallup, Health at a Glance 2025', extra: 'Luksemburg: 2023 r.' },
};
const krajeSolo = KRAJE_RANKING.map(({ key, lowerBetter }, k) => {
  const s = KRAJE_SOLO[key]!;
  const row = krajeRows[k];
  const year = KRAJE_METRICS[key].year;
  const { missing } = hubRanking(key, lowerBetter);
  const others = [...row.dots].sort((p, q) => (lowerBetter ? p.value - q.value : q.value - p.value));
  return {
    id: s.id,
    title: row.label,
    titleAccent: `${row.place} miejsce na ${row.of}.`,
    titleAccentTone: 'blue' as const,
    measure: `Polska na tle ${row.dots.length} krajów Unii · ${s.source.split(',')[0]}, ${year}`,
    solo: { row, caption: s.caption, note: s.note, subject: 'Polska', averageLabel: 'średnia UE', and: 'i' },
    // spacje nierozdzielające: lista krajów bez danych łamie się w stopce jako całość, a „·” zostaje na końcu linii
    sources: [`Źródło: ${s.source}`, missing.length ? `bez\u00a0danych:\u00a0${missing.map((c) => krajCountry(c).name).join(',\u00a0')}` : 'wszystkie kraje UE', s.extra].filter(Boolean).join('\u00a0· '),
    alt: `Infografika: ${row.label}, ${year}. Polska: ${row.display}${row.unit ?? ''} ${s.caption}, ${row.place} miejsce wśród ${row.of} krajów Unii z danymi${row.average ? `, średnia UE ${row.average.display}` : ''}. Pozostałe kraje od najlepszego: ${others.map((d) => `${d.label} ${d.display}`).join(', ')}. ${s.note} Źródło: ${s.source}${missing.length ? `; bez danych: ${missing.map((c) => krajCountry(c).name).join(', ')}` : ''}.`,
  };
});

const kraje: InfographicSet = {
  route: '/kraje/',
  page: 'Ochrona zdrowia w innych krajach',
  filePrefix: 'zarobkilekarzy',
  items: [
    {
      id: 'polska-na-tle-unii',
      title: `Polska na tle ${krajeOthers} krajów Unii`,
      titleAccent: 'W dolnej części stawki.',
      titleAccentTone: 'blue',
      measure: `zdrowie, dostęp do lekarza i zadowolenie · Eurostat i OECD, ${Math.min(...krajeYears)}–${Math.max(...krajeYears)}`,
      spread: { rows: krajeRows, subject: 'Polska', averageLabel: 'średnia UE', placeOf: 'miejsce na', and: 'i' },
      sources: 'Źródła: Eurostat (hlth_cd_apr, demo_mlexpec, hlth_silc_08, hlth_rs_prs2), OECD/Gallup (Health at a Glance 2025) · wszystkie kraje UE, dla których źródło ma dane',
      alt: `Infografika: Polska na tle ${krajeOthers} krajów Unii Europejskiej, w czterech miarach Eurostatu i w ankiecie OECD/Gallup. ${krajeAlt.join('. ')}. Zgony do uniknięcia leczeniem to zgony przed 75. rokiem życia, których przy dobrym leczeniu w porę dałoby się uniknąć, na 100 tys. mieszkańców. Zadowoleni z dostępności opieki: odsetek ankietowanych zadowolonych z dostępności dobrej opieki w miejscu zamieszkania.`,
    },
    ...krajeSolo,
  ],
};

// zarobki pielęgniarek (OECD, rys. 7.19 + kurs walut z OECD Data Explorer): ta sama Polska w trzech miarach,
// końce osi „najmniej / najwięcej”, nie „najgorzej / najlepiej” — wyższa płaca nie jest tu oceną
const NURSE_ROWS: { key: NurseMeasure; label: string; sub: string; decimals: number; unit?: string }[] = [
  { key: 'ratio', label: 'Względem przeciętnej płacy w kraju', sub: 'wielokrotność', decimals: 2, unit: '×' },
  { key: 'eurPpp', label: 'W sile nabywczej', sub: 'tys. euro PPP rocznie', decimals: 1 },
  { key: 'usd', label: 'Po kursie walutowym', sub: 'tys. USD rocznie', decimals: 1 },
];
const nurseRows = NURSE_ROWS.map(({ key, label, sub, decimals, unit }) => ({
  label,
  sub,
  value: NURSE_PL[key],
  display: formatPL(NURSE_PL[key], decimals),
  unit,
  dots: NURSE_COUNTRIES.filter((c) => c !== NURSE_PL).map((c) => ({ label: c.year ? `${c.name} (${c.year})` : c.name, value: c[key], display: `${formatPL(c[key], decimals)}${unit ?? ''}`, flag: c.flag })),
  average: { value: NURSE_EU[key], display: `${formatPL(NURSE_EU[key], decimals)}${unit ?? ''}` },
  place: `${nurseRank(key)}.`,
  of: NURSE_COUNTRIES.length,
  ends: ['najmniej', 'najwięcej'] as [string, string],
}));

const zarobkiPielegniarek: InfographicSet = {
  route: '/analizy/zarobki-pielegniarek/',
  page: 'Analiza: Zarobki pielęgniarek na tle Unii',
  filePrefix: 'zarobkilekarzy-pielegniarki',
  items: [
    {
      id: 'trzy-miary',
      title: 'Ile zarabia pielęgniarka szpitalna',
      titleAccent: 'Pierwsze, siódme i dwunaste miejsce.',
      titleAccentTone: 'blue',
      measure: `Polska na tle ${NURSE_COUNTRIES.length - 1} krajów Unii · OECD, ${NURSE_YEAR}`,
      spread: { rows: nurseRows, subject: 'Polska', averageLabel: 'średnia 23 krajów', placeOf: 'miejsce na', and: 'i' },
      sources: 'Źródło: OECD/KE, Health at a Glance: Europe 2026 (rys. 7.19), OECD Data Explorer · Francja 2023, Bułgaria, Chorwacja, Litwa, Łotwa i Niemcy 2022 · średnia po kursie: wyliczenie redakcji',
      alt: `Infografika: wynagrodzenie pielęgniarki szpitalnej w Polsce na tle ${NURSE_COUNTRIES.length - 1} krajów Unii w ${NURSE_YEAR} r., trzy miary. ${nurseRows.map((r) => `${r.label} (${r.sub}): Polska ${r.display}${r.unit ?? ''}, ${r.place} miejsce na ${r.of}, średnia ${r.average.display}`).join('. ')}. Źródło: OECD i Komisja Europejska, Health at a Glance: Europe 2026, oraz OECD Data Explorer.`,
    },
  ],
};

/* ---------- Ustawa podwyżkowa: koszt lipcowej waloryzacji w Finałach WOŚP ---------- */

// Jednostka = cały Finał WOŚP z tego samego roku co waloryzacja. Koszt waloryzacji: zatwierdzony wariant rekomendacji
// AOTMiT w skali 12 miesięcy od 1 lipca (RAISES) — obejmuje też inflację i zmiany niektórych wycen, stąd dopisek w stopce.
// Klucz zestawu = id artykułu i aktualności o ustawie, więc grafika jest na obu stronach.
const RAISE_YEAR = 2026;
const raiseNow = RAISES.find((r) => r.year === RAISE_YEAR)!;
const wospNow = wospFinal(RAISE_YEAR);
const finalsInRaise = (raiseNow.cost * 1e9) / wospNow.amount;
const finalsRounded = Math.round(finalsInRaise);

const ustawaPodwyzkowa: InfographicSet = {
  route: '/mechanizmy/ustawa-podwyzkowa/',
  page: 'Mechanizm: Ustawa podwyżkowa — ile kosztuje i dlaczego koszt rośnie sam',
  filePrefix: 'zarobkilekarzy-ustawa-podwyzkowa',
  items: [
    {
      id: 'podwyzka-w-finalach-wosp',
      title: `Jedna lipcowa podwyżka płac kosztuje NFZ ${formatPL(finalsRounded)} ${plural(finalsRounded, ['Finał', 'Finały', 'Finałów'])} WOŚP`,
      measure: `${RAISE_YEAR} · ustawa o najniższych płacach w ochronie zdrowia · 1 klocek = 1 Finał`,
      blocks: {
        unit: { display: formatPL(wospNow.amount / 1e6, 1), unit: 'mln zł', label: `zebrał cały ${wospNow.no}. Finał WOŚP`, sub: `styczeń ${wospNow.year} · kwota zebrana · 1 klocek` },
        count: finalsInRaise,
        total: {
          display: formatPL(finalsRounded),
          label: `takich ${plural(finalsRounded, ['Finał', 'Finały', 'Finałów'])} kosztuje NFZ jedna lipcowa podwyżka płac`,
          sub: `${formatPL(raiseNow.cost, 2)} mld zł · od 1.07.${RAISE_YEAR} · w skali 12 miesięcy`,
        },
      },
      sources: 'Źródła: AOTMiT, rekomendacja 84/2026 (wariant z inflacją; bez niej 7,69 mld zł); Fundacja WOŚP · ustawa dotyczy pracowników na etacie, nie tylko lekarzy',
      alt: `Infografika „Jedna lipcowa podwyżka płac kosztuje NFZ ${formatPL(finalsRounded)} Finałów WOŚP”. Jeden ciemny klocek to cały ${wospNow.no}. Finał Wielkiej Orkiestry Świątecznej Pomocy ze stycznia ${wospNow.year} r.: ${formatPL(wospNow.amount / 1e6, 1)} mln zł według fundacji. Pod nim ${formatPL(finalsRounded)} niebieskich klocków tej samej wielkości: tyle kosztuje NFZ waloryzacja z 1 lipca ${RAISE_YEAR} r. wynikająca z ustawy o najniższym wynagrodzeniu w podmiotach leczniczych — ${formatPL(raiseNow.cost, 2)} mld zł w ciągu 12 miesięcy według rekomendacji AOTMiT 84/2026 (wariant z inflacją i zmianami niektórych wycen; bez inflacji 7,69 mld zł). Ustawa dotyczy pracowników zatrudnionych na etacie, nie tylko lekarzy. Kwota Finału to darowizny prywatne. Źródła: AOTMiT, Fundacja WOŚP.`,
    },
  ],
};

// Dochody w PIT (MF, 2025): mediana i próg górnych 10% (wybrane przez usera 18.12.2026 z trzech szkiców). Dane z opracowania KR Consulting na CC BY-NC-SA 4.0 — grafiki
// to adaptacja, więc ta sama licencja w stopce. Osiem największych specjalizacji: progi nie zależą od pojedynczych osób.
const pitBig = [...PIT_ROWS].sort((a, b) => b.count.total - a.count.total).slice(0, 8);
const pitPeople = (n: number) => `${formatPL(n)} ${plural(n, ['osoba', 'osoby', 'osób'])}`;
const pitByMedian = [...pitBig].sort((a, b) => b.d[4] - a.d[4]);
const pitByD9 = [...pitBig].sort((a, b) => b.d[8] - a.d[8]);
// na grafice nazwy zwyczajowe: w poziomie dwie linie nazwy wchodzą na następny wiersz (pełne nazwy w opisie alternatywnym)
const PIT_SHORT: Record<string, string> = { 'Anestezjologia i intensywna terapia': 'Anestezjologia', 'Ortopedia i traumatologia narządu ruchu': 'Ortopedia i traumatologia' };
const pitLabel = (name: string) => PIT_SHORT[name] ?? name;
const pitK = (v: number) => formatPL(Math.round(v / 1000));
const pitMln = (v: number) => formatPL(v / 1e6, 2);
const pitOverMln = pitBig.filter((r) => r.d[8] > 1e6).length;
const pitLow = pitByMedian[pitByMedian.length - 1];
const pitHigh = pitByMedian[0];
const PIT_SRC = `Źródło: Ministerstwo Finansów, pismo ${PIT_SOURCE.sign}, opracowanie © 2026 KR Consulting · grafika na licencji CC BY-NC-SA 4.0 · kwota: dochód ze skali i liniowego + przychód z ryczałtu przed kosztami · lista NIP od wnioskodawcy, z przewagą osób z własną firmą`;
// Trzy infografiki z wykresami (wybrane przez usera 19.12.2026): milion w PIT, ryczałt i skala, ryczałt a mediana. Każda ma
// medianę płac w Polsce (GUS, maj 2026 × 12) bursztynem — dla porównania, to inna miara niż suma w PIT (płaca brutto z umowy o pracę).
const pitByD9All = [...PIT_ROWS].sort((a, b) => b.d[8] - a.d[8]);
const pitMillion = pitByD9All.filter((r) => r.d[8] > 1e6);
const pitRow = (name: string) => PIT_ROWS.find((r) => r.name === name)!;
const pitIndex = (name: string) => pitByD9All.findIndex((r) => r.name === name);
const PIT_DENTAL = new Set(['Ortodoncja', 'Chirurgia stomatologiczna', 'Periodontologia', 'Protetyka stomatologiczna', 'Stomatologia dziecięca', 'Stomatologia zachowawcza z endodoncją']);
const pitShare = (r: (typeof PIT_ROWS)[number]) => r.count.flat / r.count.total;
const pitByShare = [...PIT_ROWS].sort((a, b) => pitShare(a) - pitShare(b));
/** korelacja Pearsona: odsetek osób z ryczałtem a mediana rocznej sumy */
const pitCorr = (rows: readonly (typeof PIT_ROWS)[number][]) => pearson(rows.map(pitShare), rows.map((r) => r.d[4]));
const pitFormRatio = (r: (typeof PIT_ROWS)[number]) => r.forms.flat[4] / r.forms.scale[4];
const pitByRatio = [...pitBig].sort((a, b) => pitFormRatio(b) - pitFormRatio(a));
const pitRatioRange = `${formatPL(pitFormRatio(pitByRatio[pitByRatio.length - 1]), 1)}–${formatPL(pitFormRatio(pitByRatio[0]), 1)}`;
const pitPay = `${pitK(POLES_MEDIAN_YEARLY)} tys. zł`;
const PIT_FORMS_SRC = `Źródła: MF, pismo ${PIT_SOURCE.sign}, opracowanie © 2026 KR Consulting; GUS, płaca brutto, maj 2026 × 12 · grafika: CC BY-NC-SA 4.0 · mediana w każdej formie wśród osób, które ją wykazały · lista NIP od wnioskodawcy`;
const PIT_GUS_SRC = `Źródła: MF, pismo ${PIT_SOURCE.sign}, opracowanie © 2026 KR Consulting; mediana płac: GUS, brutto, maj 2026 × 12 · grafika: CC BY-NC-SA 4.0 · PIT: dochód ze skali i liniowego + przychód z ryczałtu przed kosztami · lista NIP od wnioskodawcy, z przewagą osób z własną firmą`;
const PIT_ALT_END = `Mediana płac to płaca brutto z maja 2026 r. razy 12, a w PIT liczy się dochód ze skali i podatku liniowego oraz przychód z ryczałtu przed kosztami. Źródła: Ministerstwo Finansów, opracowanie KR Consulting; GUS.`;
const PIT_SCATTER: Record<string, { text: string; side?: 'left' | 'right' | 'above' | 'below'; labelAt?: [number, number] }> = {
  Neurochirurgia: { text: 'Neurochirurgia', side: 'right' },
  'Endokrynologia ginekologiczna i rozrodczość': { text: 'Endokrynologia ginekologiczna', side: 'left' },
  'Anestezjologia i intensywna terapia': { text: 'Anestezjologia', labelAt: [76, 440] },
  'Medycyna rodzinna': { text: 'Medycyna rodzinna', labelAt: [36, 228] },
  Pediatria: { text: 'Pediatria', side: 'below' },
  Ortodoncja: { text: 'Ortodoncja', side: 'above' },
  'Stomatologia zachowawcza z endodoncją': { text: 'Stomatologia zachowawcza', side: 'right' },
};

const dochodyWPit: InfographicSet = {
  route: '/dane/dochody-w-pit/',
  page: 'Dane: Dochody lekarzy w PIT według specjalizacji',
  filePrefix: 'zarobkilekarzy-dochody-w-pit',
  items: [
    {
      id: 'mediany-najwieksze-specjalizacje',
      title: 'Mediana rocznej sumy w PIT',
      titleAccent: `Od ${pitK(pitLow.d[4])} tys. zł do ${pitK(pitHigh.d[4])} tys. zł.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · osiem największych specjalizacji · tys. zł rocznie`,
      unit: 'tys. zł',
      rows: pitByMedian.map((r, k) => ({ label: pitLabel(r.name), sub: pitPeople(r.count.total), value: r.d[4], display: pitK(r.d[4]), highlight: k === 0 })),
      sources: PIT_SRC,
      alt: `Infografika „Mediana rocznej sumy w PIT” za ${PIT_SOURCE.year} r. w ośmiu największych specjalizacjach: ${pitByMedian.map((r) => `${r.name.toLowerCase()} ${pitK(r.d[4])} tys. zł (${pitPeople(r.count.total)})`).join(', ')}. Kwota to suma dochodu ze skali i podatku liniowego oraz przychodu z ryczałtu przed kosztami. Źródło: Ministerstwo Finansów, opracowanie KR Consulting.`,
    },
    {
      id: 'gorne-10-procent',
      title: 'Próg górnych 10% w PIT',
      titleAccent: `${pitOverMln} z 8 ponad 1 mln zł.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · osiem największych specjalizacji · D9 · mln zł rocznie`,
      unit: 'mln zł',
      rows: pitByD9.map((r) => ({ label: pitLabel(r.name), sub: pitPeople(r.count.total), value: r.d[8], display: pitMln(r.d[8]), highlight: r.d[8] > 1e6 })),
      sources: PIT_SRC,
      alt: `Infografika „Próg górnych 10% w PIT” za ${PIT_SOURCE.year} r. w ośmiu największych specjalizacjach — kwota, powyżej której wykazała co dziesiąta osoba: ${pitByD9.map((r) => `${r.name.toLowerCase()} ${pitMln(r.d[8])} mln zł`).join(', ')}. Kwota to suma dochodu ze skali i podatku liniowego oraz przychodu z ryczałtu przed kosztami. Źródło: Ministerstwo Finansów, opracowanie KR Consulting.`,
    },
    {
      id: 'milion-w-pit',
      title: 'Co dziesiąta osoba wykazała ponad milion zł',
      titleAccent: `Tak jest w ${pitMillion.length} z ${PIT_ROWS.length} specjalizacji.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · próg górnych 10% (D9) rocznej sumy w PIT · mln zł`,
      columns: {
        bars: pitByD9All.map((r) => ({ label: r.name, value: r.d[8] / 1e6, highlight: r.d[8] > 1e6 })),
        yMax: 2.5,
        yTicks: [0, 0.5, 1, 1.5, 2, 2.5].map((v) => ({ v, label: formatPL(v, v % 1 ? 1 : 0) })),
        threshold: { v: 1, label: '1 mln zł' },
        reference: { v: POLES_MEDIAN_YEARLY / 1e6, label: `Mediana płac w Polsce: ${pitPay}` },
        legend: [`ponad 1 mln zł · ${pitMillion.length} specjalizacji`, `poniżej · ${PIT_ROWS.length - pitMillion.length}`],
        callouts: [
          { index: 0, text: `${pitByD9All[0].name} ${pitMln(pitByD9All[0].d[8])} mln` },
          { index: pitIndex('Anestezjologia i intensywna terapia'), text: `Anestezjologia ${pitMln(pitRow('Anestezjologia i intensywna terapia').d[8])}`, at: 1.45 },
          { index: pitIndex('Medycyna rodzinna'), text: `Medycyna rodzinna ${pitMln(pitRow('Medycyna rodzinna').d[8])}`, at: 1.45, align: 'start' },
        ],
        list: { head: 'Ponad 1 mln zł, od najwyższego progu', items: pitMillion.map((r) => pitLabel(r.name)) },
      },
      sources: PIT_GUS_SRC,
      alt: `Infografika „Co dziesiąta osoba wykazała ponad milion zł” za ${PIT_SOURCE.year} r.: wykres słupkowy progu górnych 10% (D9) rocznej sumy w PIT w ${PIT_ROWS.length} specjalizacjach, od najwyższego. Próg przekracza 1 mln zł w ${pitMillion.length} specjalizacjach: ${pitMillion.map((r) => `${r.name.toLowerCase()} ${pitMln(r.d[8])} mln zł`).join(', ')}. Najniższy próg ma ${pitByD9All[pitByD9All.length - 1].name.toLowerCase()}, ${pitMln(pitByD9All[pitByD9All.length - 1].d[8])} mln zł. Dla porównania bursztynowa linia: mediana płac w Polsce, ${pitPay} rocznie. ${PIT_ALT_END}`,
    },
    {
      id: 'ryczalt-i-skala',
      title: 'Ta sama specjalizacja, dwie mediany',
      titleAccent: `Na ryczałcie ${pitRatioRange} raza wyższa.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · 8 największych specjalizacji · tys. zł · ryczałt: przychód, skala: dochód`,
      pairs: {
        legend: ['firma na ryczałcie', 'skala: m.in. etat i zlecenia'],
        ratioHead: 'ile razy',
        reference: { value: POLES_MEDIAN_YEARLY, label: `Mediana płac w Polsce: ${pitPay}` },
        rows: pitByRatio.map((r) => ({
          label: pitLabel(r.name),
          sub: `${formatPL(r.count.flat)} na ryczałcie · ${formatPL(r.count.scale)} na skali`,
          a: r.forms.flat[4],
          aDisplay: pitK(r.forms.flat[4]),
          b: r.forms.scale[4],
          bDisplay: pitK(r.forms.scale[4]),
          ratio: `${formatPL(pitFormRatio(r), 1)}×`,
        })),
      },
      sources: PIT_FORMS_SRC,
      alt: `Infografika „Ta sama specjalizacja, dwie mediany” za ${PIT_SOURCE.year} r. w ośmiu największych specjalizacjach: mediana rocznej sumy u osób z firmą na ryczałcie i u osób rozliczanych według skali podatkowej (m.in. etat i umowy zlecenia). ${pitByRatio.map((r) => `${r.name}: ryczałt ${pitK(r.forms.flat[4])} tys. zł (${pitPeople(r.count.flat)}), skala ${pitK(r.forms.scale[4])} tys. zł (${pitPeople(r.count.scale)}), ${formatPL(pitFormRatio(r), 1)} raza więcej.`).join(' ')} Bursztynowy pas sięga mediany płac w Polsce, ${pitPay} rocznie: mediany na skali leżą tuż za nim, mediany na ryczałcie daleko poza nim. Na ryczałcie liczy się przychód przed kosztami, na skali dochód; mediana w każdej formie dotyczy osób, które ją wykazały. Źródła: Ministerstwo Finansów, opracowanie KR Consulting; GUS.`,
    },
    {
      id: 'ryczalt-a-mediana',
      title: 'Więcej ryczałtu, wyższa mediana',
      titleAccent: `Korelacja ${formatPL(pitCorr(PIT_ROWS), 2)} w ${PIT_ROWS.length} specjalizacjach.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · odsetek osób z ryczałtem i mediana rocznej sumy w PIT`,
      scatter: {
        xMin: 20,
        xMax: 90,
        yMin: 0,
        yMax: 900,
        xTicks: [20, 30, 40, 50, 60, 70, 80, 90].map((v) => ({ v, label: `${v}%` })),
        yTicks: [0, 300, 600, 900].map((v) => ({ v, label: String(v) })),
        reference: { v: POLES_MEDIAN_YEARLY / 1000, label: `Mediana płac w Polsce: ${pitPay}` },
        xTitle: 'odsetek osób z ryczałtem',
        yTitle: 'mediana w PIT, tys. zł',
        points: PIT_ROWS.map((r) => ({ x: pitShare(r) * 100, y: r.d[4] / 1000, tone: PIT_DENTAL.has(r.name) ? ('slate' as const) : ('blue' as const), label: PIT_SCATTER[r.name]?.text, side: PIT_SCATTER[r.name]?.side, labelAt: PIT_SCATTER[r.name]?.labelAt })),
        legend: [
          { tone: 'blue', label: `specjalizacje lekarskie · ${PIT_ROWS.length - PIT_DENTAL.size}` },
          { tone: 'slate', label: `stomatologiczne · ${PIT_DENTAL.size}` },
        ],
        trend: true,
        note: `Bez specjalizacji stomatologicznych korelacja wynosi ${formatPL(pitCorr(PIT_ROWS.filter((r) => !PIT_DENTAL.has(r.name))), 2)}. Część zależności wynika z samej miary: przy ryczałcie do sumy wchodzi przychód przed kosztami.`,
      },
      sources: PIT_GUS_SRC,
      alt: `Infografika „Więcej ryczałtu, wyższa mediana” za ${PIT_SOURCE.year} r.: wykres punktowy ${PIT_ROWS.length} specjalizacji. Na osi poziomej odsetek osób rozliczających firmę ryczałtem, od ${formatPL(pitShare(pitByShare[0]) * 100, 0)}% (${pitByShare[0].name.toLowerCase()}) do ${formatPL(pitShare(pitByShare[pitByShare.length - 1]) * 100, 0)}% (${pitByShare[pitByShare.length - 1].name.toLowerCase()}); na osi pionowej mediana rocznej sumy w PIT. Punkty układają się wzdłuż rosnącej linii trendu: korelacja ${formatPL(pitCorr(PIT_ROWS), 2)}, a bez ${PIT_DENTAL.size} specjalizacji stomatologicznych ${formatPL(pitCorr(PIT_ROWS.filter((r) => !PIT_DENTAL.has(r.name))), 2)}. Wszystkie mediany leżą nad bursztynową linią mediany płac w Polsce, ${pitPay} rocznie. Część zależności wynika z samej miary: przy ryczałcie do sumy wchodzi przychód przed kosztami. Mediana płac to płaca brutto z maja 2026 r. razy 12. Źródła: Ministerstwo Finansów, opracowanie KR Consulting; GUS.`,
    },
  ],
};

/* ---------- Wieloetatowość: lekarz walizkowy w kalendarzu ---------- */

const NBSP = '\u00a0';
/** kwota w tysiącach z jednym miejscem po przecinku, bez „,0” */
const walizkaK = (zl: number) => formatPL(Math.round(zl / 100) / 10, 1).replace(/,0$/, '');
const WALIZKA_DAYS = ['Pn', 'Wt', 'Śr', 'Cz'];
const walizkaWeeks: CalendarCell[][] = Array.from({ length: WEEKS }, (_, w) => [
  ...VISITS.map((v, k) => ({ date: String(w * 7 + k + 1), tag: `szpital ${v.hospital}`, what: `${PER_VISIT} × ${v.name}`, amount: `ok. ${walizkaK(visitValue(v))} tys. zł` })),
  { date: `${w * 7 + VISITS.length + 1}–${w * 7 + 7}`, tag: 'bez zabiegów' },
]);
const walizkaTotal = Math.round(MONTH_VALUE / 1e4) * 10;
const walizkaPoint = formatPL(POINT_PRICE, 2);

// rekordy godzin: podium i jedna liczba, te same dane (data/rekordy-godzin.ts)
const GODZINY_SZPITAL: Record<HoursRecord['id'], [city: string, kind: string]> = {
  braniewo: ['Braniewo', 'powiatowy'],
  bielsk: ['Bielsk Podlaski', 'powiatowy'],
  polsat: ['Nazwy nie podano', 'z reportażu Polsatu'],
  sosnowiec: ['Sosnowiec', 'miejski'],
  ostrowiec: ['Ostrowiec Św.', 'powiatowy'],
  warszawa: ['Warszawa', 'miejski'],
};
/** liczba w grafikach i tekście: odstęp dopiero od pięciu cyfr („7530”, „11 577”) */
const godz = (n: number) => (n < 10_000 ? String(n) : formatPL(n));
const godzinyMiejsca = HOURS_RECORDS.map((r) => {
  const [label, kind] = GODZINY_SZPITAL[r.id];
  return { label, sub: `szpital ${kind}${r.year ? ` · ${r.year}` : ''}`, value: r.hours, display: godz(r.hours) };
});
const godzinyRekord = HOURS_RECORDS[0];
const godzinyDoba = formatPL(godzinyRekord.hours / DAYS_2024, 1);
const godzinyLista = godzinyMiejsca.map((x, n) => `${n + 1}. ${x.label} (${x.sub.replace(' ·', ',')}) ${x.display}`);
const godzinyUwaga = 'To godziny wykazane w dokumentach, a nie potwierdzony czas pracy: część mogła być liczona w kilku miejscach naraz, np. w Braniewie i Bielsku Podlaskim. Szpital z reportażu Polsat News podał najpierw 7161 godzin, a po pytaniach dziennikarzy poprawił na 5345; roku źródło nie podaje.';

const wieloetatowosc: InfographicSet = {
  route: '/mechanizmy/wieloetatowosc/',
  page: 'Mechanizm: Wieloetatowość i równoległe kontrakty',
  filePrefix: 'zarobkilekarzy-wieloetatowosc',
  items: [
    {
      id: 'lekarz-walizkowy',
      title: 'Lekarz walizkowy przyjeżdża, operuje i wyjeżdża.',
      titleAccent: 'Dalsza opieka zostaje na miejscu.',
      titleAccentTone: 'blue',
      measure: `Przykład modelowy · ortopeda · cztery szpitale powiatowe · ${WEEKS} tygodnie`,
      calendar: {
        head: [...WALIZKA_DAYS, 'Pt–Nd'],
        weeks: walizkaWeeks,
        quote: { text: '„Nie wybrałbym placówki, w której chirurg pojawia się raz w tygodniu”', by: '— prezes Towarzystwa Chirurgów Polskich w komunikacie NFZ' },
        figures: [
          { display: String(PROCEDURES), unit: plural(PROCEDURES, ['zabieg', 'zabiegi', 'zabiegów']), label: 'w czterech szpitalach, w każdym raz w tygodniu' },
          { display: String(walizkaTotal), unit: 'tys. zł', label: 'ok. tyle wynosi ich wycena w NFZ: przychód szpitali, nie pensja lekarza', accent: true },
          { display: '0', unit: 'dyżurów', label: 'opiekę po zabiegu i powikłania przejmuje personel oddziału' },
        ],
      },
      sources: `Model: ${PER_VISIT} zabiegi na wizytę · wyceny z katalogu JGP NFZ (zarządzenie ${JGP_ORDER}), 1 pkt to ok.${NBSP}${walizkaPoint}${NBSP}zł · NFZ, komunikat z ${NOTICE_DATE}`,
      alt: `Infografika w formie kalendarza „Lekarz walizkowy przyjeżdża, operuje i wyjeżdża. Dalsza opieka zostaje na miejscu.” Przykład modelowy, nie konkretny przypadek: ortopeda przez ${WEEKS} tygodnie objeżdża cztery szpitale powiatowe, w każdym bywa raz w tygodniu i wykonuje ${PER_VISIT} zabiegi: ${VISITS.map((v) => `szpital ${v.hospital} — ${v.name} (grupa ${v.jgp}, ${formatPL(v.points)} pkt), ok. ${walizkaK(visitValue(v))} tys. zł za wizytę`).join('; ')}. Od piątku do niedzieli bez zabiegów. Razem ${PROCEDURES} zabiegów, ${formatPL(MONTH_POINTS)} pkt, czyli ok. ${walizkaTotal} tys. zł wyceny w NFZ — to przychód szpitali, nie pensja lekarza. Zero dyżurów: opiekę po zabiegu i powikłania przejmuje personel oddziału. Cytat prezesa Towarzystwa Chirurgów Polskich z komunikatu NFZ: „Nie wybrałbym placówki, w której chirurg pojawia się raz w tygodniu”. Wartości punktowe z katalogu JGP (zarządzenie Prezesa NFZ ${JGP_ORDER}); przeliczenie po ok. ${walizkaPoint} zł za punkt to szacunek, bo cena punktu zależy od umowy szpitala. Definicja lekarza walizkowego: NFZ, komunikat z ${NOTICE_DATE}.`,
    },
    {
      id: 'podium-godzin',
      title: 'Podium godzin:',
      titleAccent: `${godz(godzinyRekord.hours)} w roku, który miał ${godz(HOURS_2024)}`,
      titleAccentTone: 'blue',
      measure: 'Godziny jednego lekarza w jednym szpitalu za rok · część może się nakładać',
      podium: {
        // na liście pod podium samo „powiatowy · 2023”: z dłuższą nazwą miasta pełny podpis się nie mieści
        places: godzinyMiejsca.map((x, n) => (n < 3 ? x : { ...x, sub: x.sub.replace('szpital ', '') })),
        facts: [
          { display: godz(HOURS_2024), label: 'tyle godzin miał cały 2024 r., z nocami i świętami' },
          { display: godz(FULL_TIME_2024), label: 'tyle godzin wynosił w 2024 r. pełny etat' },
        ],
      },
      sources: 'Źródła: Interia, Bielsk.eu, Polsat News, TVN24, naOSTRO.info, TVN Warszawa · wymiar etatu: nasze obliczenie według Kodeksu pracy',
      alt: `Infografika „Podium godzin: ${godz(godzinyRekord.hours)} w roku, który miał ${godz(HOURS_2024)}”. Najwyższe znane liczby godzin jednego lekarza w jednym szpitalu za rok: ${godzinyLista.join('; ')}. Trzy pierwsze miejsca stoją na podium z pucharami, wysokość podestu odpowiada liczbie godzin. Dla porównania: cały 2024 r. miał ${godz(HOURS_2024)} godziny, a pełny etat wynosił w nim ${godz(FULL_TIME_2024)} godzin (nasze obliczenie). ${godzinyUwaga}`,
    },
    {
      id: 'jeden-lekarz-godziny',
      title: 'Jeden lekarz. Jeden szpital. Jeden rok.',
      measure: 'najwyższa znana liczba godzin · szpital powiatowy w Braniewie, 2024 r.',
      poster: {
        display: godz(godzinyRekord.hours),
        unit: 'godzin',
        facts: [
          { display: `${godzinyDoba} godz.`, label: 'średnio na dobę, która ma 24. Część godzin może się nakładać' },
          { display: `${godz(HOURS_2024)} godz.`, label: 'miał cały 2024 r., z nocami i świętami' },
          { display: `${godz(FULL_TIME_2024)} godz.`, label: 'wynosił w 2024 r. pełny etat' },
        ],
        next: {
          heading: 'Kolejne szpitale · godziny za rok',
          places: godzinyMiejsca.slice(1).map((x) => ({ ...x, sub: x.sub.replace('szpital z reportażu Polsatu', 'za Polsat News').replace('szpital ', '') })),
        },
      },
      sources: 'Źródła: Interia, Bielsk.eu, Polsat News, TVN24, naOSTRO.info, TVN Warszawa · średnia i wymiar etatu: nasze obliczenia',
      alt: `Infografika „Jeden lekarz. Jeden szpital. Jeden rok.” z jedną dużą liczbą: ${godz(godzinyRekord.hours)} godzin. Tyle wykazano za 2024 r. przy jednym lekarzu w szpitalu powiatowym w Braniewie. To średnio ${godzinyDoba} godziny na dobę, która ma 24 (nasze obliczenie). Cały 2024 r. miał ${godz(HOURS_2024)} godziny, a pełny etat wynosił w nim ${godz(FULL_TIME_2024)} godzin (nasze obliczenie). Pod spodem kolejne szpitale: ${godzinyLista.slice(1).join('; ')}. ${godzinyUwaga}`,
    },
  ],
};

// rekordy roczne: te same kwoty co w tabeli /dane/rekordy/ (RANKING_2025); średnie z najwyższej kwoty to nasze obliczenia
const recordMln = (n: number) => formatPL(n / 1e6, 2);
const recordTop = RANKING_2025[0];
const recordMonth = Math.max(...MAZOWSZE.map((r) => r.kontrakt));
const recordList = RANKING_2025.map((r, n) => `${n + 1}. ${r.city} (${r.kind}) ${formatPL(r.value)} zł`);
const recordPlaces = RANKING_2025.map((r) => ({ label: r.city, sub: r.kind, value: r.value, display: recordMln(r.value) }));
const rekordy: InfographicSet = {
  route: '/dane/rekordy/',
  page: 'Dane: Rekordowe rozliczenia',
  filePrefix: 'zarobkilekarzy-rekordy',
  also: ['bombki-kalisz'],
  items: [
    {
      id: 'podium-rekordow',
      title: 'Podium rekordów:',
      titleAccent: 'ponad 4 mln zł dla jednego lekarza',
      titleAccentTone: 'blue',
      measure: `${RANKING_2025.length} znanych kwot powyżej 2 mln zł, po jednej ze szpitala · mln zł za 2025 r.`,
      podium: { places: recordPlaces },
      sources: 'Źródła: odpowiedzi szpitali dla Watchdog Polska, Urząd Marszałkowski w Poznaniu, Interia, WP',
      alt: `Infografika „Podium rekordów: ponad 4 mln zł dla jednego lekarza”. Najwyższe znane wynagrodzenie jednego lekarza w szpitalu za 2025 r., wszystkie znane kwoty powyżej 2 mln zł, po jednej z każdego szpitala: ${recordList.join(', ')}. Trzy pierwsze miejsca stoją na podium z pucharami, wysokość podestu odpowiada kwocie. To lista kwot ujawnionych, a nie wszystkich; część źródeł nie podaje, czy to kwoty brutto.`,
    },
    {
      id: 'jeden-lekarz-jeden-rok',
      title: 'Jeden lekarz. Jeden szpital. Jeden rok.',
      measure: 'najwyższe znane wynagrodzenie · szpital wojewódzki w Kaliszu, 2025 r.',
      poster: {
        display: recordMln(recordTop.value),
        unit: 'mln zł',
        facts: [
          { display: `${formatPL(recordTop.value / 12)} zł`, label: `średnio na miesiąc; najwyższy jawny kontrakt za jeden miesiąc: ${formatPL(recordMonth)} zł` },
          { display: `${formatPL(recordTop.value / 365)} zł`, label: 'średnio na dzień, z weekendami i świętami' },
          { display: `${formatPL(BASE.amount)} zł`, label: 'przeciętna płaca w Polsce, brutto — za cały miesiąc' },
        ],
        next: { heading: 'Kolejne szpitale · mln zł za 2025 r.', places: recordPlaces.slice(1) },
      },
      sources: 'Źródła: Urząd Marszałkowski w Poznaniu, szpitale dla Watchdog Polska, Interia, WP, Rynek Zdrowia, GUS · Kalisz: etat i kontrakt razem, bez informacji, czy brutto; średnie: nasze obliczenia',
      alt: `Infografika „Jeden lekarz. Jeden szpital. Jeden rok.” z jedną dużą liczbą: ${recordMln(recordTop.value)} mln zł. To najwyższe znane wynagrodzenie lekarza za 2025 r., szpital wojewódzki w Kaliszu, dokładnie ${formatPL(recordTop.value, 2)} zł z umowy o pracę i kontraktu razem; źródło nie podaje, czy to brutto. Średnio ${formatPL(recordTop.value / 12)} zł na miesiąc — więcej niż najwyższy jawny kontrakt za jeden miesiąc (${formatPL(recordMonth)} zł) — i ${formatPL(recordTop.value / 365)} zł na dzień, z weekendami i świętami. Przeciętna płaca w Polsce w 2025 r. to ${formatPL(BASE.amount, 2)} zł brutto za miesiąc. Pod spodem kolejne znane kwoty powyżej 2 mln zł za 2025 r., po jednej ze szpitala: ${recordList.slice(1).join(', ')}.`,
    },
  ],
};

// grafika świąteczna do tej samej strony; osobny zestaw, bo user nie chce jej na liście na /media/ (decyzja 25.12.2026)
const KALISZ_WARDS = [['neurochirurgia'], ['kardiologia'], ['neurochirurgia'], ['położnictwo', 'i ginekologia']];
const kaliszSum = KALISZ_2025.amounts.reduce((a, b) => a + b, 0);
const kaliszCount = KALISZ_2025.amounts.length;
const kaliszFirst = KALISZ_2025.amounts.filter((v) => v > KALISZ_2025.regionNext).length;
const bombkiKalisz: InfographicSet = {
  route: '/dane/rekordy/',
  page: 'Dane: Rekordowe rozliczenia',
  filePrefix: 'zarobkilekarzy-rekordy',
  items: [
    {
      id: 'bombki-z-kalisza',
      single: true,
      formats: ['pion'],
      title: 'Bombki z Kalisza.',
      titleAccent: 'Każda za ponad milion złotych.',
      titleAccentTone: 'blue',
      measure: `Szpital wojewódzki · ${kaliszCount} lekarzy · wynagrodzenie za 2025 r.`,
      baubles: {
        items: KALISZ_2025.amounts.map((value, k) => ({
          value,
          display: recordMln(value),
          ward: KALISZ_WARDS[k],
          note: [['najwyższa ujawniona', 'roczna kwota w Polsce'], ['druga najwyższa', 'ujawniona w Polsce']][k],
        })),
        unit: 'mln zł',
        wish: 'Przejrzystych świąt.',
        records: [
          { display: `${formatPL(kaliszSum / 1e6, 1)} mln zł`, text: `razem dla ${kaliszCount} lekarzy w ciągu jednego roku` },
          { display: `${kaliszCount} z ${KALISZ_2025.regionOverMillion}`, text: `lekarzy z ponad milionem w ${KALISZ_2025.regionUnits}\u00a0placówkach samorządu Wielkopolski` },
          { display: `Miejsca 1–${kaliszFirst}`, text: `cztery najwyższe kwoty w tych ${KALISZ_2025.regionUnits}\u00a0placówkach` },
        ],
      },
      sources: 'Źródła: Urząd Marszałkowski Woj. Wielkopolskiego, odpowiedź z 9.07.2026 dla radnego; Latarnik Kaliski, 24.12.2026; miejsca w kraju: ujawnione kwoty za 2025 r., stan na 22.12.2026 · kontrakt albo etat i kontrakt razem; dokument nie podaje, czy brutto · pole bombki odpowiada kwocie',
      alt: `Świąteczna infografika „Bombki z Kalisza. Każda za ponad milion złotych.” Na gałęzi świerku wisi ${kaliszCount} bombek, po jednej na lekarza szpitala wojewódzkiego w Kaliszu z wynagrodzeniem powyżej 1 mln zł za 2025 r.; pole bombki odpowiada kwocie. Cztery najwyższe: ${KALISZ_2025.amounts.slice(0, 4).map((v, k) => `${formatPL(v, 2)} zł (${KALISZ_WARDS[k].join(' ')})`).join(', ')}. Dwie pierwsze to najwyższe ujawnione roczne kwoty w Polsce za 2025 r. Pozostałe: ${KALISZ_2025.amounts.slice(4).map((v) => recordMln(v)).join('; ')} mln zł. Razem ${formatPL(kaliszSum / 1e6, 1)} mln zł. W ${KALISZ_2025.regionUnits} placówkach samorządu Wielkopolski ponad milion złotych miało ${KALISZ_2025.regionOverMillion} lekarzy, z tego ${kaliszCount} w Kaliszu, w tym cztery najwyższe kwoty. Część lekarzy ma sam kontrakt, część etat i kontrakt razem; dokument nie podaje, czy to kwoty brutto.`,
    },
  ],
};

/* ---------- Listy z Hawany: Polska, Kuba i USA ---------- */

const trioText = (d: cuba.Trio, digits = 1, unit = '') => ['Polska', 'Kuba', 'USA'].map((name, k) => `${name} ${formatPL(d.v[k], digits)}${unit}${d.year ? ` (${d.year[k]})` : ''}`).join(', ');
const cubaDoctors = (year: number) => cuba.CUBA_DOCTORS.find(([y]) => y === year)![1];
const cubaLastYear = cuba.CUBA_DOCTORS[cuba.CUBA_DOCTORS.length - 1][0];
const L = cuba.CUBA_LINKS;

const kuba: InfographicSet = {
  route: '/analizy/kuba-ochrona-zdrowia/',
  page: 'Jak działa kubańska ochrona zdrowia',
  filePrefix: 'zarobkilekarzy-kuba',
  items: [
    {
      id: 'wydatki',
      single: true,
      letter: 'wydatki',
      title: 'Polska: najmniej\nPKB na zdrowie\ni najmniej\nzgonów niemowląt',
      measure: 'Polska, Kuba, USA · 2024',
      sources: 'Źródła: WHO (wydatki), ONZ (zgony niemowląt, szacunek),\nrocznik zdrowia Kuby 2025.',
      alt: `Infografika w formie listu lotniczego z Hawany. Wydatki na zdrowie w 2024 r., procent PKB: ${trioText(cuba.SPENDING)}. Zgony niemowląt na 1000 żywych urodzeń w 2024 r.: ${trioText(cuba.INFANT_DEATHS)}. Na Kubie w 2025 r. ${formatPL(cuba.INFANT_DEATHS_CUBA_2025, 1)} według jej ministerstwa zdrowia.`,
      links: [L.spending, L.infants, L.yearbook],
    },
    {
      id: 'lekarze',
      single: true,
      letter: 'lekarze',
      title: 'Kubie ubył\nco trzeci lekarz.\nNa głowę wciąż ma\nich więcej niż Polska',
      measure: `Lekarze na Kubie ${cuba.CUBA_DOCTORS[0][0]}–${cubaLastYear}`,
      sources: 'Źródła: rocznik zdrowia Kuby 2025, Eurostat, OECD.\nDane Kuby obejmują też część lekarzy na misjach za granicą.',
      alt: `Infografika w formie listu lotniczego z Hawany. Lekarze na Kubie rok po roku, w tysiącach: ${cuba.CUBA_DOCTORS.map(([y, d]) => `${y}: ${formatPL(d / 1000, 1)}`).join(', ')}. Od ${cuba.CUBA_DOCTORS_PEAK} r. ubyło ${formatPL((1 - cubaDoctors(cubaLastYear) / cubaDoctors(cuba.CUBA_DOCTORS_PEAK)) * 100, 1)}%. Lekarze na 1000 mieszkańców: ${trioText(cuba.DOCTORS)}. Dane Kuby obejmują też część lekarzy na misjach za granicą.`,
      links: [L.yearbook, L.eurostatDoctors, L.oecdDoctors],
    },
    {
      id: 'mocne-strony',
      single: true,
      letter: 'mocne-strony',
      title: 'W szczepieniach\ni podstawowej\nopiece Kuba\nwyprzedza Polskę',
      measure: 'Szczepienia i dostęp do podstawowej opieki',
      sources: 'Źródła: WHO i UNICEF (szacunki szczepień),\nWHO (wskaźnik, HIV), Diario de Cuba (leki).',
      alt: `Infografika w formie listu lotniczego z Hawany. Dzieci po drugiej dawce szczepionki przeciw odrze w 2025 r.: ${trioText(cuba.MEASLES, 0, '%')}. Dostęp do podstawowej opieki, wskaźnik WHO od 0 do 100, 2023 r.: ${trioText(cuba.ACCESS, 0)}. W 2015 r. Kuba była pierwszym krajem, w którym WHO potwierdziła wyeliminowanie przenoszenia HIV i kiły z matki na dziecko. W 2025 r. minister zdrowia Kuby przyznał, że dostępnych jest tylko 30% podstawowych leków.`,
      links: [L.measles, L.access, L.hiv, L.drugs],
    },
    {
      id: 'lekarz-rodzinny',
      single: true,
      letter: 'lekarz-rodzinny',
      title: 'Na Kubie\nlekarz rodzinny\nprzychodzi\ndo domu',
      measure: 'Wizyty u lekarza i lekarz rodzinny na Kubie',
      sources: 'Źródła: rocznik zdrowia Kuby 2025, OECD.\nKuba bez pomocy doraźnej, Polska z teleporadami, USA bez teleporad.',
      alt: `Infografika w formie listu lotniczego z Hawany. Wizyty u lekarza na mieszkańca w roku: ${trioText(cuba.VISITS)}. Kuba w 2025 r.: ${formatPL(Math.round(cuba.FAMILY_DOCTOR.peoplePerDoctor))} mieszkańców na jednego lekarza rodzinnego, ${formatPL(cuba.FAMILY_DOCTOR.fieldVisits / 1e6, 1)} mln wizyt lekarzy rodzinnych poza gabinetem, ${formatPL(Math.round(cuba.FAMILY_DOCTOR.homeAdmissions / 1000))} tys. przyjęć na leczenie we własnym domu. Kuba bez pomocy doraźnej, Polska z teleporadami, USA bez teleporad.`,
      links: [L.yearbook, L.oecdVisits],
    },
    {
      id: 'sor',
      single: true,
      letter: 'sor',
      title: 'Na Kubie ponad\npołowa nagłych\nwizyt odbywa się\npoza szpitalem',
      measure: 'SOR i izby przyjęć',
      sources: 'Źródła: GUS, CDC, rocznik zdrowia Kuby 2025 (obliczenie własne).\nKuba: dyżury w szpitalach. Polska: bez nocnej i świątecznej opieki.',
      alt: `Infografika w formie listu lotniczego z Hawany. Wizyty na SOR i izbach przyjęć w roku na 1000 mieszkańców: ${trioText(cuba.EMERGENCY, 0)}. Kuba w 2025 r.: ${cuba.EMERGENCY_CUBA.outsideHospitals}% nagłych wizyt przyjmują przychodnie, ${formatPL(cuba.EMERGENCY_CUBA.visits, 1)} mln nagłych wizyt w roku (w 2012 r. ${formatPL(cuba.EMERGENCY_CUBA.visits2012, 1)} mln), ${cuba.EMERGENCY_CUBA.intensiveUnits} punktów intensywnej opieki poza szpitalami. Dane Polski bez nocnej i świątecznej opieki.`,
      links: [L.gusEmergency, L.cdcEmergency, L.yearbook],
    },
    {
      id: 'specjalisci',
      single: true,
      letter: 'specjalisci',
      title: 'Polska ma więcej\nspecjalistów,\nKuba więcej lekarzy\nrodzinnych',
      measure: 'Lekarze na 1000 mieszkańców',
      sources: 'Źródła: OECD (Polska, USA), rocznik zdrowia Kuby 2025 (obliczenie własne).\nDane Kuby obejmują też część lekarzy na misjach za granicą.',
      alt: `Infografika w formie listu lotniczego z Hawany. Specjaliści, np. kardiolodzy, chirurdzy i pediatrzy, na 1000 mieszkańców: ${trioText(cuba.SPECIALISTS)}. Lekarze rodzinni, liczeni osobno: ${trioText(cuba.FAMILY_DOCTORS)}. W polskiej podstawowej opiece pracują też interniści i pediatrzy, tu liczeni jako specjaliści. Dane Kuby obejmują też część lekarzy na misjach za granicą.`,
      links: [L.oecdSpecialists, L.yearbook],
    },
  ],
};

/* ---------- Szpital w Suchej Beskidzkiej: wycieczki, najwyższe wynagrodzenie i zobowiązania w jednej skali ---------- */

const suchaMln = (v: number, d = 1) => formatPL(v / 1e6, d);
const suchaTys = (v: number) => `${formatPL(v / 1e3, 1)} tys. zł`;
const suchaTrip = (year: number) => suchaTys(SUCHA_TRIPS.find((t) => t.year === year)!.value);
const suchaLast = SUCHA_DEBT[SUCHA_DEBT.length - 1];
const suchaPlateau = suchaDebtRange(2021, 2024);

const sucha: InfographicSet = {
  route: '/media/',
  slug: 'sucha-beskidzka',
  page: 'Materiały medialne: grafika ze źródłami',
  filePrefix: 'zarobkilekarzy-sucha-beskidzka',
  items: [
    {
      id: 'wycieczki',
      single: true,
      title: 'Nad wodą wycieczki.',
      titleAccent: 'Pod wodą dług.',
      titleAccentTone: 'blue',
      measure: `Szpital w Suchej Beskidzkiej · stan na ${SUCHA_AS_OF}`,
      depth: {
        palms: [
          {
            value: TRIPS_TOTAL,
            pre: 'ok.',
            display: suchaMln(TRIPS_TOTAL),
            unit: 'mln zł',
            label: 'na wycieczki pracowników',
            detail: `2021 r.: ${suchaTrip(2021)}, 2026 r.: ${suchaTrip(2026)}, na\u00a02027 r. na razie ${suchaTrip(2027)}`,
          },
          {
            value: SUCHA_PAY.max,
            display: suchaMln(SUCHA_PAY.max, 2),
            unit: 'mln zł',
            label: 'dla jednego lekarza w 2025 r.',
            detail: `na kontrakcie; mediana ${formatPL(SUCHA_PAY.median / 1e3)} tys. zł, powyżej 500 tys. zł: ${SUCHA_PAY.over500k} z ${SUCHA_PAY.doctors} lekarzy`,
          },
        ],
        mark: { value: SUCHA_OVERDUE.jul2026, display: suchaMln(SUCHA_OVERDUE.jul2026), unit: 'mln zł', text: `zaległości w lipcu 2026 r.; w grudniu 2025 r. było ${suchaMln(SUCHA_OVERDUE.dec2025)} mln zł` },
        total: { display: suchaMln(suchaLast.value), unit: 'mln zł', text: `zobowiązań szpitala na koniec ${suchaLast.year} r.` },
        levels: [
          { value: suchaDebt(2018), label: 'zobowiązania na koniec 2018 r.', display: `${suchaMln(suchaDebt(2018))} mln zł` },
          { value: suchaDebt(2019), label: 'koniec 2019 r.', display: `${suchaMln(suchaDebt(2019))} mln zł` },
          { value: suchaDebt(2020), label: 'koniec 2020 r.', display: `${suchaMln(suchaDebt(2020))} mln zł` },
          { value: suchaPlateau[1], label: 'koniec lat 2021–2024', display: `${suchaMln(suchaPlateau[0])}–${suchaMln(suchaPlateau[1])} mln zł` },
          { value: suchaLast.value, label: `koniec ${suchaLast.year} r.`, display: `${suchaMln(suchaLast.value)} mln zł` },
        ],
        notes: [
          { q: 'Kto płaci?', a: `Szpital: fundusz socjalny (ok.\u00a0${formatPL(SOCIAL_FUND_2026 / 1e3)} tys. zł w 2026 r.) i uczestnicy. Starosta: długów z funduszu spłacać nie\u00a0wolno.` },
          { q: 'Kto pojechał?', a: `Szpital: zapisać się może każdy z ok.\u00a0${SUCHA_EMPLOYEES} zatrudnionych na\u00a0etacie. **Ilu lekarzy pojechało, nie podał.**` },
        ],
        scale: 'Pnie palm i głębokość wody w jednej skali. Wycieczki: wartość umów z wpłatami uczestników, wstępne zestawienie Konrada Krajewskiego (Nowa\u00a0Nadzieja).',
      },
      sources: 'Źródła: BIP szpitala, Watchdog Polska, medonet.pl, radiokrakow.pl, wp.pl, se.pl, beskidzka24.pl',
      links: SUCHA_SOURCES.map(({ label, href }) => ({ label, href })),
      alt: `Infografika „Nad wodą wycieczki. Pod wodą dług.” o szpitalu w Suchej Beskidzkiej, stan na ${SUCHA_AS_OF}. Nad wodą dwie wyspy z palmami, pod wodą kolejne poziomy zobowiązań — wszystko w jednej skali. Wycieczki pracowników: umowy na ok. ${suchaMln(TRIPS_TOTAL)} mln zł, rok po roku: ${SUCHA_TRIPS.map((t) => `${t.year}: ${formatPL(t.value)} zł`).join(', ')} (na 2027 r. na razie jedna umowa); to wartość umów razem z wpłatami uczestników, według wstępnego zestawienia Konrada Krajewskiego z Nowej Nadziei. Najwyższe wynagrodzenie jednego lekarza w 2025 r.: ${formatPL(SUCHA_PAY.max)} zł na kontrakcie; mediana ${formatPL(SUCHA_PAY.median)} zł, powyżej 500 tys. zł ${SUCHA_PAY.over500k} z ${SUCHA_PAY.doctors} lekarzy. Zaległości, czyli zobowiązania po terminie płatności: ${suchaMln(SUCHA_OVERDUE.jul2026)} mln zł w lipcu 2026 r., ${suchaMln(SUCHA_OVERDUE.dec2025)} mln zł w grudniu 2025 r. Zobowiązania na koniec roku: ${SUCHA_DEBT.map((x) => `${x.year}: ${suchaMln(x.value)} mln zł`).join(', ')}. Szpital podaje, że wyjazdy opłacają fundusz socjalny (ok. ${formatPL(SOCIAL_FUND_2026 / 1e3)} tys. zł w 2026 r.) i uczestnicy, a zapisać się może każdy z ok. ${SUCHA_EMPLOYEES} zatrudnionych na etacie; nie podał, ilu lekarzy pojechało. Starosta: pieniędzy funduszu nie wolno wydać na spłatę długów.`,
    },
  ],
};

export const infographicSets: Record<string, InfographicSet> = {
  'sucha-beskidzka': sucha,
  'dochody-w-pit': dochodyWPit,
  'zarobki-pielegniarek': zarobkiPielegniarek,
  'ustawa-podwyzkowa': ustawaPodwyzkowa,
  kraje,
  konstelacja,
  'studia-lekarskie': studiaLekarskie,
  'specjalizacja-lekarska': specjalizacja,
  'film-doba': filmDoba,
  'nil-a-kontrakty-lekarskie': nil,
  egzamin,
  'odpowiedzialnosc-zawodowa-lekarzy': odpowiedzialnosc,
  'english-division': englishDivision,
  'ciecie-limitow-na-medycyne': ciecieLimitow,
  'lekarze-ze-wschodu': lekarzeZeWschodu,
  'symulator-podazy-lekarzy': symulator,
  'budzet-nfz': kolejki,
  'zadluzenie-szpitali': zadluzenie,
  'pielegniarstwo-w-polsce': pielegniarstwo,
  'odsiew-na-medycynie': odsiew,
  'monitoring-watchdog': monitoringMaps,
  'wizyty-prywatne-kolejka-cena': wizytyPrywatne,
  'ai-w-medycynie-2026': ai,
  'reglamentacja-dostepu': reglamentacja,
  'dlaczego-brakuje-lekarzy': brakujeLekarzy,
  'puste-miejsca-specjalizacyjne': pusteMiejsca,
  'zadowolenie-z-ochrony-zdrowia': zadowolenie,
  'rozklad-wynagrodzen': rozklad,
  wieloetatowosc,
  rekordy,
  'bombki-kalisz': bombkiKalisz,
  'kuba-ochrona-zdrowia': kuba,
};
