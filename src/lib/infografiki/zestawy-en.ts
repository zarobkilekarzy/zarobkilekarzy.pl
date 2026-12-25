/**
 * Infografiki po angielsku (spec wersji EN, §8): te same zestawy co w ./zestawy.ts, z tekstami EN, zapisem liczb EN
 * i kodem QR do strony EN. Klucz = klucz polskiego zestawu (id polskiego artykułu); tylko strony z tłumaczeniem
 * (egzamin, symulator i monitoring są tylko po polsku). Liczby z tych samych modułów danych co wersja polska,
 * nazwy z angielskich modułów stron (src/data/en/); kwoty tylko w PLN — grafika krąży jako plik, bez kursu euro.
 * Zmiana zestawu polskiego (nowa grafika, inny podział) = ta sama zmiana tutaj.
 */
import { pearson } from '@/lib/stats';
import { COUNTRIES, DE_RATE, DE_SURVEY, FIRST_YEAR, LAST_YEAR, REVOCATIONS, WINDOW, ratePer100k, total, type CountryKey } from '@/data/odpowiedzialnosc-zawodowa-lekarzy';
import { COUNTRY_EN } from '@/data/en/odpowiedzialnosc-zawodowa-lekarzy';
import { EARLY_LIMITS, LATEST, LIMITS } from '@/data/english-division';
import { uwQueueRows as uwQueueRowsEn } from '@/data/en/studia-lekarskie';
import { BEFORE, BOTTOM, dayRows } from '@/data/ciecie-limitow-na-medycyne';
import { dayRows as dayRowsEn } from '@/data/en/ciecie-limitow-na-medycyne';
import { EXAM_RULES, LEK_POLISH, LEW_TOTAL } from '@/data/lekarze-ze-wschodu';
import { ORIGIN_TABLE } from '@/data/egzamin';
import { MEDIAN_WAGES, MIN_WAGE, OUT_OF_POCKET, SPECIALISTS_2025, WHC_EDITIONS, WHC_LATEST, contribution } from '@/data/kolejki';
import { LAST_EXECUTED, LAST_PLANNED, PUBLIC_HEALTH, publicHealth } from '@/data/naklady-oz';
import { SPECIALIST_ROWS } from '@/data/en/budzet-nfz';
import { SPZOZ_QUARTERS } from '@/data/zadluzenie';
import { AGE_LADDER } from '@/data/pielegniarstwo-w-polsce';
import { AGE_BASE } from '@/data/en/pielegniarstwo-w-polsce';
import { FIRST_YEAR as STUDENTS_FIRST_YEAR, LINKS as ODSIEW_LINKS, PES_2025, PES_2025_ALL, PES_LINK, pesYear } from '@/data/odsiew-na-medycynie';
import { funnelRows } from '@/data/en/odsiew-na-medycynie';
import { AOS_FIRST, AOS_LAST, LINKS as WIZYTA_LINKS, NIL_N, NO_CLINICAL, WHC_2022, WHC_2024, WORK_MODEL, combined, pct as change } from '@/data/wizyty-prywatne-kolejka-cena';
import { BEAN, NORI } from '@/data/ai-w-medycynie-2026';
import { SELF_GOVERNMENT_STANCES, SURPLUS_YEAR } from '@/data/reglamentacja-dostepu';
import { DOBA_MODEL } from '@/data/film';
import { OVER_60_GROUPS, REGISTER_BY_AGE, over60Share } from '@/data/dlaczego-brakuje-lekarzy';
import { STUDIES_EN } from '@/data/en/zadowolenie-z-ochrony-zdrowia';
import { GUS_MAY_2026, INTERN_FLOOR, MODEL_RATIO, PAY_MODEL, POLES_MEDIAN_YEARLY, doctorsModelDensity, polesDensity } from '@/data/rozklad-wynagrodzen';
import { BASE } from '@/data/personel-medyczny';
import { RESIDENT_PAY } from '@/data/wedlug-specjalizacji';
import { METRICS as KRAJE_METRICS, hubRanking, type MetricKey } from '@/data/kraje';
import { countryNameEn } from '@/data/en/kraje';
import { COUNTRIES as NURSE_COUNTRIES, EU23 as NURSE_EU, POLAND as NURSE_PL, YEAR as NURSE_YEAR, rank as nurseRank, type Measure as NurseMeasure } from '@/data/zarobki-pielegniarek';
import { countryName as nurseCountryName } from '@/data/en/zarobki-pielegniarek';
import { RAISES } from '@/data/ustawa-podwyzkowa';
import { KALISZ_2025, MAZOWSZE } from '@/data/rekordy';
import { DAYS_2024, FULL_TIME_2024, HOURS_2024, HOURS_RECORDS, type HoursRecord } from '@/data/rekordy-godzin';
import { RANKING_EN } from '@/data/en/rekordy';
import { wospFinal } from '@/data/wosp';
import { ROWS as PIT_ROWS, SOURCE as PIT_SOURCE, nameEn as pitNameEn } from '@/data/en/dochody-w-pit';
import { MONTH_POINTS, MONTH_VALUE, NOTICE_DATE, ORDER as JGP_ORDER, PER_VISIT, POINT_PRICE, PROCEDURES, VISITS, WEEKS, visitValue, type Visit } from '@/data/lekarze-walizkowi';
import { SESSIONS as SPEC_SESSIONS, RES_TOTAL as SPEC_RES_TOTAL } from '@/data/puste-miejsca-specjalizacyjne';
import { sessionEn } from '@/data/en/puste-miejsca-specjalizacyjne';
import { AS_OF as SUCHA_AS_OF, EMPLOYEES as SUCHA_EMPLOYEES, LIABILITIES as SUCHA_DEBT, OVERDUE as SUCHA_OVERDUE, PAYROLL as SUCHA_PAY, SOCIAL_FUND_2026, SOURCES as SUCHA_SOURCES, TRIPS as SUCHA_TRIPS, TRIPS_TOTAL, suchaDebt, suchaDebtRange } from '@/data/sucha-beskidzka';
import { dateEN, formatEN } from '@/lib/format';
import type { CalendarCell, ComparisonRow, DataTable, InfographicSet, SplitBar, SplitSegment, SpreadRow, TableSeries, ViewPart } from './render';

/** Tłumaczenie z polskiej etykiety z modułu danych; brak tłumaczenia wywraca build (nowy wiersz po polsku = tłumaczenie tutaj). */
const translate = (map: Record<string, string>, pl: string, what: string) => {
  const en = map[pl];
  if (!en) throw new Error(`[infografiki EN] brak tłumaczenia (${what}): „${pl}”`);
  return en;
};
const f1 = (n: number) => formatEN(n, 1);
/** „2026, poz. 864” → „2026 item 864” (Dziennik Ustaw po angielsku: Journal of Laws) */
const journal = (label: string) => `Journal of Laws ${label.replace(', poz. ', ' item ')}`;

/* ---------- Odpowiedzialność zawodowa: odebrania prawa do zawodu ---------- */

const span = `${WINDOW.from}–${WINDOW.to}`;
const years = `${FIRST_YEAR}–${LAST_YEAR}`;
const SOURCES_REVOCATIONS = 'Sources: Helsetilsynet, HSAN, GMC, NIL · definitions differ between countries';
const SOURCES_RATES = 'Sources: Helsetilsynet, HSAN, GMC, Der Spiegel survey of the Länder, BÄK, NIL · definitions differ between countries';

// jak w wersji polskiej: liczby całkowite, bo to porównanie rzędu wielkości
const country = (key: CountryKey): ComparisonRow => {
  const value = ratePer100k(key);
  return { label: COUNTRY_EN[key].name, sub: COUNTRY_EN[key].body, value, display: formatEN(value), highlight: key === 'pl', flag: COUNTRIES.find((c) => c.key === key)!.flag };
};
// Niemcy jak w wersji polskiej: jedna liczba z lat 2020–2024, lata przy nazwie kraju, tylko na tej grafice
const germany: ComparisonRow = { label: `Germany (${DE_SURVEY.from}–${DE_SURVEY.to})`, sub: 'Land authority', value: DE_RATE, display: formatEN(DE_RATE), flag: 'de' };
const rows = [country('no'), country('se'), country('uk'), germany, country('pl')];

const tableCountries = [...COUNTRIES.filter((c) => c.key !== 'pl'), ...COUNTRIES.filter((c) => c.key === 'pl')];
const revocationTable: DataTable = {
  periods: REVOCATIONS.map((r) => String(r.year)),
  series: tableCountries.map((c) => ({ label: COUNTRY_EN[c.key].name, sub: COUNTRY_EN[c.key].body, values: REVOCATIONS.map((r) => r[c.key]), highlight: c.key === 'pl', flag: c.flag })),
  summary: [
    { label: 'Total', sub: years, values: tableCountries.map((c) => formatEN(total(c.key))) },
    { label: 'Per 100,000 doctors', sub: `a year, ${span}`, values: tableCountries.map((c) => formatEN(ratePer100k(c.key))) },
  ],
};

const odpowiedzialnosc: InfographicSet = {
  route: '/en/analysis/doctor-discipline-licence-revocation/',
  page: 'Analysis: Poland’s harshest penalty for doctors is almost never imposed',
  filePrefix: 'zarobkilekarzy-en-licence-revocations',
  locale: 'en',
  items: [
    {
      id: 'country-comparison',
      title: 'How many doctors lost their licence to practise',
      measure: `per 100,000 doctors a year · ${span}`,
      rows,
      sources: SOURCES_RATES,
      alt: `Infographic: revocations of doctors’ licences to practise per 100,000 doctors, annual average ${span}: ${rows.map((r) => `${r.label} ${r.display}`).join(', ')}. Germany: ${DE_SURVEY.from}–${DE_SURVEY.to}, ${DE_SURVEY.total} revocations according to a Der Spiegel survey of the health ministries of the German states. Definitions differ between countries. Sources: Helsetilsynet, HSAN, GMC, Der Spiegel, German Medical Association (BÄK), NIL.`,
    },
    {
      id: 'year-by-year',
      title: 'How many doctors lost their licence to practise',
      measure: `revocations year by year · ${years}`,
      table: revocationTable,
      sources: SOURCES_REVOCATIONS,
      alt: `Infographic: revocations of doctors’ licences to practise year by year, ${years}. Total: ${tableCountries.map((c) => `${COUNTRY_EN[c.key].name} ${total(c.key)}`).join(', ')}. Annual average per 100,000 doctors, ${span}: ${tableCountries.map((c) => `${COUNTRY_EN[c.key].name} ${formatEN(ratePer100k(c.key))}`).join(', ')}. ${REVOCATIONS.map((r) => `${r.year}: ${tableCountries.map((c) => `${COUNTRY_EN[c.key].name} ${r[c.key]}`).join(', ')}`).join('; ')}. Definitions differ between countries. Sources: Helsetilsynet, HSAN, GMC, NIL.`,
    },
  ],
};

/* ---------- English Division: miejsca na medycynie ---------- */

const stationaryRow = dayRows.find((r) => r.label === LATEST.year);
if (!stationaryRow) throw new Error(`[infografiki EN] brak miejsc stacjonarnych ${LATEST.year} w ciecie-limitow-na-medycyne`);
const stationary = stationaryRow.value;
const extramural = LATEST.total - LATEST.foreign - stationary;
const act = journal(LATEST.act.label);
const shareOf = (n: number) => `${f1((100 * n) / LATEST.total)}%`;
const seatSegments: SplitSegment[] = [
  { label: 'Full-time', sub: 'in Polish', value: stationary, display: formatEN(stationary), share: shareOf(stationary), tone: 'slate' },
  { label: 'Part-time', sub: 'in Polish, fee-paying', value: extramural, display: formatEN(extramural), share: shareOf(extramural), tone: 'soft' },
  { label: 'In a foreign language', sub: 'English Division, fee-paying', value: LATEST.foreign, display: formatEN(LATEST.foreign), share: shareOf(LATEST.foreign), tone: 'blue' },
];
const foreignShare = (100 * LATEST.foreign) / LATEST.total;
const edBars: SplitBar[] = [
  {
    label: `First-year places, ${LATEST.year}`,
    segments: [
      { label: 'in English', sub: 'English Division', value: foreignShare, display: f1(foreignShare), tone: 'blue' },
      { label: 'in Polish', value: 100 - foreignShare, display: f1(100 - foreignShare), tone: 'slate' },
    ],
  },
  {
    // ELA: < 1% — segment rysowany jako 1% (górna granica), jak w wersji polskiej
    label: 'Foreign graduates a year after the diploma',
    segments: [
      { label: 'work in Poland', value: 1, display: '<1', tone: 'blue' },
      { label: 'do not work in Poland', value: 99, display: '>99', tone: 'slate' },
    ],
  },
];

const englishDivision: InfographicSet = {
  route: '/en/analysis/english-division-medical-studies/',
  page: 'Analysis: English Division medical studies',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'places-in-medicine',
      title: 'How many places in medicine, and on which programmes',
      measure: `admission limit for medicine · ${LATEST.year} · ${formatEN(LATEST.total)} in total`,
      split: { bars: [{ segments: seatSegments }] },
      sources: `Source: Ministry of Health regulation, ${act} · places in the limit, not the number admitted`,
      alt: `Infographic: the admission limit for medicine in ${LATEST.year} — ${formatEN(LATEST.total)} places in total: full-time programmes in Polish ${formatEN(stationary)}, part-time programmes in Polish (fee-paying) ${formatEN(extramural)}, programmes in a foreign language (English Division, fee-paying) ${formatEN(LATEST.foreign)}. Source: regulation of the Minister of Health, ${act}.`,
    },
    {
      id: 'english-division',
      title: 'One in six places in medicine is taught in English',
      measure: `share of the ${LATEST.year} admission limit · working in Poland a year after graduation`,
      split: { unit: '%', bars: edBars },
      sources: `Sources: ${act}, ELA (2021 graduates) · separate admission, full tuition fees`,
      alt: `Infographic: programmes in a foreign language (English Division) make up ${f1(foreignShare)}% of places in the admission limit for medicine in ${LATEST.year} (${formatEN(LATEST.foreign)} of ${formatEN(LATEST.total)}). A year after graduation, fewer than 1% of foreign graduates in medical sciences work in Poland (ELA, 2021 graduates). This is a separate admission with tuition fees. Sources: regulation of the Minister of Health, ${act}; Economic Fates of Graduates (ELA).`,
    },
    {
      id: 'for-export',
      title: 'We train doctors',
      titleAccent: 'for export',
      measure: `admission limit ${LATEST.year} · working in Poland a year after graduation`,
      unit: '%',
      dots: {
        panels: [
          { display: f1(foreignShare), label: 'of places in medicine are programmes taught in English', sub: `English Division · ${LATEST.year}`, blue: Math.round(foreignShare), blueCell: 'on', rest: 'on', from: 'end' },
          { display: '<1', label: 'of foreign graduates work in Poland a year after graduation', sub: 'ELA · 2021 graduates', blue: 1, blueCell: 'mid', rest: 'off', from: 'start' },
        ],
      },
      sources: `Sources: ${act}; ELA, 2021 graduates · separate admission, full tuition fees`,
      alt: `Infographic “We train doctors for export”: two boards of 100 squares. On the first, ${Math.round(foreignShare)} squares in cobalt — programmes in a foreign language (English Division) make up ${f1(foreignShare)}% of places in the admission limit for medicine in ${LATEST.year} (${formatEN(LATEST.foreign)} of ${formatEN(LATEST.total)}). On the second, one smaller square: a year after graduation, fewer than 1% of foreign graduates in medical sciences work in Poland (ELA, 2021 graduates). This is a separate admission with tuition fees. Sources: regulation of the Minister of Health, ${act}; Economic Fates of Graduates (ELA).`,
    },
  ],
};

/* ---------- Cutting medical school places: places in medicine since 1987 ---------- */

// jak w wersji polskiej (zestawy.ts → ciecieLimitow): stacjonarne po polsku i limit łączny, bez przedziału „1994–2000”;
// liczby z modułu polskiego, słowne zapisy („over 6,000”) z angielskiego
const academicX = (label: string) => Number(label.slice(0, 4));
const dayPoints = dayRowsEn.filter((r) => !r.label.includes('–'));
const dayLast = dayPoints.at(-1)!;
if (dayLast.label !== LATEST.year) throw new Error(`[infografiki EN] miejsca stacjonarne kończą się na ${dayLast.label}, limit łączny na ${LATEST.year}`);
const recovered = dayPoints.find((r, k) => k > 0 && r.value > BEFORE)!;
const cutRatio = f1(dayLast.value / BOTTOM);
const totalRows = [...EARLY_LIMITS, ...LIMITS];
const totalFirst = totalRows[0];

// jak w wersji polskiej (zestawy.ts → lekarzeZeWschodu): liczby i reguły z modułu polskiego, okresy po angielsku
const freshQuestions = ORIGIN_TABLE.rows.find((r) => r.label === 'nowe');
if (!freshQuestions) throw new Error('[infografiki EN] brak wiersza „nowe” w ORIGIN_TABLE (data/egzamin.ts)');
const freshShare = `${f1(freshQuestions.share)}%`;
const passPct = (p: { passed: number; attempts: number }) => `${f1((100 * p.passed) / p.attempts)}%`;
const LEK_PERIOD_EN = 'spring 2023 – spring 2026';
const LEW_PERIOD_EN = '2021 – spring 2026';
const passResult = (p: { passed: number; attempts: number }, period: string) => `${formatEN(p.passed)} of ${formatEN(p.attempts)} · ${period}`;

const doctorsOutsideEu: InfographicSet = {
  route: '/en/analysis/doctors-from-outside-the-eu/',
  page: 'Analysis: Doctors from the East — three routes into the profession with a non-EU diploma',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'lek-lew-rules',
      title: 'Same examiner, different rules',
      measure: 'LEK and LEW · rules in the Act and pass rates, 2026',
      rules: {
        columns: [{ label: 'LEK', sub: 'Polish university diploma' }, { label: 'LEW', sub: 'non-EU diploma', highlight: true }],
        rows: [
          { label: 'Questions known before the exam', values: [`${EXAM_RULES.lek.fromBank}%`, `${EXAM_RULES.lew.fromBank}%`], big: true },
          { label: 'Questions published after the exam', values: [`after ${EXAM_RULES.lek.publishedAfterDays} days`, `after ${EXAM_RULES.lew.publishedAfterYears} years`] },
          { label: 'Pass mark', values: [`${EXAM_RULES.lek.passMark}%`, `${EXAM_RULES.lew.passMark}%`], big: true },
          { label: 'Language of the test', values: ['Polish or foreign', 'Polish only'] },
          { label: 'Fee per attempt', values: ['first one free', `PLN ${formatEN(EXAM_RULES.lew.fee)} each`] },
          { label: 'Exams on the way to the profession', values: ['one: LEK', 'two: LEW, then LEK'] },
        ],
        result: {
          label: 'Passed',
          sub: 'of candidates, resits included',
          values: [passPct(LEK_POLISH), passPct(LEW_TOTAL)],
          subs: [passResult(LEK_POLISH, LEK_PERIOD_EN), passResult(LEW_TOTAL, LEW_PERIOD_EN)],
        },
        note: { text: `On new LEK questions, unknown before the exam like all LEW questions, candidates answered ${freshShare} correctly on average — just above the LEW pass mark.`, strong: [freshShare] },
      },
      sources: 'Sources: Act on the professions of doctor and dentist (Art. 5, 6c–6g, 14a–14e), MoH regulation Dz.U. 2021 item 341, CEM (LEK statistics), CEM data on the LEW via Rzeczpospolita',
      alt: `Infographic, table: rules of the Medical Final Examination (LEK, Polish university diploma) and the Medical Verification Examination (LEW, non-EU diploma). Questions known before the exam: LEK ${EXAM_RULES.lek.fromBank}% (from a public question bank), LEW ${EXAM_RULES.lew.fromBank}%. Questions published after the exam: LEK after ${EXAM_RULES.lek.publishedAfterDays} days, LEW after ${EXAM_RULES.lew.publishedAfterYears} years. Pass mark: ${EXAM_RULES.lek.passMark}% and ${EXAM_RULES.lew.passMark}%. Language of the test: LEK in Polish or a foreign language, LEW in Polish only. Fee: the first LEK attempt is free, the LEW costs PLN ${formatEN(EXAM_RULES.lew.fee)} per attempt. Exams on the way to the profession: one with a Polish diploma (LEK), two with a non-EU diploma (LEW, then LEK). Passed, counting all attempts: LEK ${passPct(LEK_POLISH)} (${formatEN(LEK_POLISH.passed)} of ${formatEN(LEK_POLISH.attempts)}, sessions ${LEK_PERIOD_EN}), LEW ${passPct(LEW_TOTAL)} (${formatEN(LEW_TOTAL.passed)} of ${formatEN(LEW_TOTAL.attempts)}, ${LEW_PERIOD_EN}). On new LEK questions candidates answered ${freshShare} correctly on average. Sources: Act on the professions of doctor and dentist, Minister of Health regulation on the LEW, Medical Examinations Centre (CEM), Rzeczpospolita.`,
    },
  ],
};

const cuttingPlaces: InfographicSet = {
  route: '/en/analysis/cutting-medical-school-places/',
  page: 'Analysis: Cutting medical school places — Poland has done it before',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'places-since-1987',
      title: `Places in medicine: ${cutRatio} times as many as at the 2003 low`,
      measure: `admission limit for medicine, thousands of places · 1987 – ${LATEST.year}`,
      chart: {
        xMin: 1986,
        xMax: 2028.5,
        yMin: 0,
        yMax: 12,
        yTicks: [0, 3, 6, 9, 12],
        xTicks: [1987, 1995, 2003, 2011, 2019, academicX(LATEST.year)].map((y) => ({ x: y, label: String(y) })),
        markers: 'all',
        baseline: { v: BEFORE / 1000, label: '' },
        series: [
          {
            label: 'Full-time in Polish',
            tone: 'blue',
            points: dayPoints.map((r) => ({ x: academicX(r.label), v: r.value / 1000, ...(r.label === '2003' ? { gapBefore: true } : {}) })),
            value: formatEN(dayLast.value),
            detail: `full-time in Polish, ${dayLast.label}; over ${formatEN(BEFORE)} in 1987 (dashed line)`,
          },
          {
            label: 'Total limit',
            tone: 'slate',
            points: totalRows.map((r) => ({ x: academicX(r.year), v: r.total / 1000 })),
            value: formatEN(LATEST.total),
            detail: `all places, ${LATEST.year}; incl. fee-paying and in English`,
          },
        ],
        note: { x: 2004.5, v: 0.2, lines: [`low: ${formatEN(BOTTOM)} places in 2003`] },
      },
      sources: 'Sources: press (until 2010), Ministry of Health regulations · figures until 2003 without a primary source',
      alt: `Infographic, chart: places in medicine since 1987. Full-time programmes in Polish: ${dayPoints.map((r) => `${r.label} — ${r.display}`).join(', ')}; in 1994–2000 just over 2,000, with no annual data. Today that is ${cutRatio} times as many as in 2003. Full-time programmes exceeded the 1987 level (dashed line) only in ${recovered.label}. The total limit, including part-time programmes and programmes in a foreign language: ${formatEN(totalFirst.total)} places in ${totalFirst.year}, ${formatEN(LATEST.total)} in ${LATEST.year}. The figures until 2003 come from the press, without a primary source. Sources: Rynek Zdrowia, Polityka Zdrowotna, Forum Akademickie, regulations of the Minister of Health.`,
    },
  ],
};

/* ---------- Budżet NFZ i kolejki ---------- */

// rok bazowy i serie jak w wersji polskiej (zestawy.ts → kolejki)
const BASE_YEAR = 2022;
const DRAFT_YEAR = LAST_PLANNED.year;
const SINCE = 2020;
const pct = (to: number, from: number) => `+${formatEN((to / from - 1) * 100)}%`;
const publicBase = publicHealth(BASE_YEAR).executed!;
const publicIndex = (v: number) => (v / publicBase) * 100;
const publicValue = (r: (typeof PUBLIC_HEALTH)[number]) => r.executed ?? r.plan;
const medianOf = (year: number) => MEDIAN_WAGES.find((m) => m.year === year)!.median;
const oopOf = (year: number) => OUT_OF_POCKET.find((o) => o.year === year)!.value;
const whcOf = (year: number) => WHC_EDITIONS.find((e) => e.year === year)!;
const lastMedian = MEDIAN_WAGES.at(-1)!;
const lastOop = OUT_OF_POCKET.at(-1)!;
const yearly = (n: number) => formatEN(Math.round(n));
const bnEN = (n: number) => f1(n);
const queueLatestYear = Number(WHC_LATEST.label.slice(-4));

const specialistRows: ComparisonRow[] = [
  ...SPECIALIST_ROWS.map((r) => ({ label: r.label, value: r.value, display: f1(r.value) })),
  { label: 'On average', sub: '41 types of clinic', value: SPECIALISTS_2025.average, display: f1(SPECIALISTS_2025.average), highlight: true },
];

const kolejki: InfographicSet = {
  route: '/en/data/nfz-budget/',
  page: 'Data: The NFZ budget and waiting lists',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'money-and-waiting-lists',
      title: 'The money is growing.',
      titleAccent: 'The waiting list is not getting shorter.',
      measure: `index, ${BASE_YEAR} = 100 · change since ${BASE_YEAR}`,
      chart: {
        xMin: SINCE,
        xMax: DRAFT_YEAR + 1,
        yMin: 70,
        yMax: 200,
        yTicks: [80, 100, 120, 140, 160, 180],
        xTicks: Array.from({ length: DRAFT_YEAR - SINCE + 1 }, (_, k) => ({ x: SINCE + k + 0.5, label: String(SINCE + k) })),
        series: [
          {
            label: 'Public spending',
            tone: 'blue',
            points: PUBLIC_HEALTH.filter((r) => r.year >= SINCE).map((r) => ({ x: r.year + 0.5, v: publicIndex(publicValue(r)) })),
            dashedFrom: LAST_EXECUTED.year + 1.5,
            value: pct(LAST_EXECUTED.executed!, publicBase),
            detail: `outturn: from PLN ${bnEN(publicBase)} to ${bnEN(LAST_EXECUTED.executed!)} bn (${LAST_EXECUTED.year})`,
          },
          {
            label: 'Health contribution',
            tone: 'amber',
            points: MEDIAN_WAGES.map((m) => ({ x: m.year + 0.8, v: (m.median / medianOf(BASE_YEAR)) * 100 })),
            value: pct(lastMedian.median, medianOf(BASE_YEAR)),
            detail: `from PLN ${yearly(contribution(medianOf(BASE_YEAR)))} to ${yearly(contribution(lastMedian.median))} a year (${lastMedian.year})`,
          },
          {
            label: 'Out-of-pocket spending',
            tone: 'slate',
            points: OUT_OF_POCKET.map((o) => ({ x: o.year + 0.5, v: (o.value / oopOf(BASE_YEAR)) * 100 })),
            value: pct(lastOop.value, oopOf(BASE_YEAR)),
            detail: `from PLN ${bnEN(oopOf(BASE_YEAR))} to ${bnEN(lastOop.value)} bn (${lastOop.year})`,
          },
          {
            label: 'Waiting time',
            tone: 'red',
            points: WHC_EDITIONS.filter((e) => e.x >= SINCE).map((e) => ({ x: e.x, v: (e.single / whcOf(BASE_YEAR).single) * 100 })),
            value: pct(WHC_LATEST.single, whcOf(BASE_YEAR).single),
            detail: `from ${f1(whcOf(BASE_YEAR).single)} to ${f1(WHC_LATEST.single)} months (${queueLatestYear})`,
          },
        ],
        note: {
          x: DRAFT_YEAR + 0.5,
          v: publicIndex(LAST_PLANNED.plan),
          lines: [`${DRAFT_YEAR}: PLN ${bnEN(LAST_PLANNED.plan)} bn in the draft budget`],
        },
      },
      sources: 'Sources: GUS and MoH (Art. 131c), GUS, WHC Barometer · contribution at median pay: our calculation',
      alt: `Infographic, index chart (${BASE_YEAR} = 100), ${SINCE}–${DRAFT_YEAR}. Since ${BASE_YEAR}: actual public spending on healthcare as defined in Article 131c of the Act on publicly funded healthcare services (state budget and NFZ together) ${pct(LAST_EXECUTED.executed!, publicBase)} (from PLN ${bnEN(publicBase)} to ${bnEN(LAST_EXECUTED.executed!)} billion in ${LAST_EXECUTED.year}), the health contribution at median pay ${pct(lastMedian.median, medianOf(BASE_YEAR))} (to PLN ${yearly(contribution(lastMedian.median))} a year in ${lastMedian.year}), household out-of-pocket spending on healthcare ${pct(lastOop.value, oopOf(BASE_YEAR))} (to PLN ${bnEN(lastOop.value)} billion in ${lastOop.year}), and the average waiting time for a service according to the WHC Barometer ${pct(WHC_LATEST.single, whcOf(BASE_YEAR).single)} (from ${f1(whcOf(BASE_YEAR).single)} to ${f1(WHC_LATEST.single)} months). From ${LAST_EXECUTED.year + 1} the line shows the plan: ${PUBLIC_HEALTH.filter((r) => r.year > LAST_EXECUTED.year).map((r) => `${r.year} — PLN ${bnEN(r.plan)} billion`).join(', ')} (${DRAFT_YEAR} — draft budget act).`,
    },
    {
      id: 'specialist-waiting-times',
      title: 'How many months the wait for a specialist takes',
      measure: `average waiting time for an appointment · WHC Barometer ${WHC_LATEST.label}`,
      unit: 'months',
      rows: specialistRows,
      sources: `Source: Watch Health Care Foundation, WHC Barometer ${WHC_LATEST.label}`,
      alt: `Infographic: average waiting time for a specialist appointment according to the WHC Barometer (${WHC_LATEST.label}): ${SPECIALIST_ROWS.map((r) => `${r.label.toLowerCase()} ${f1(r.value)} months`).join(', ')}; on average across 41 types of clinic ${f1(SPECIALISTS_2025.average)} months. Source: Watch Health Care Foundation.`,
    },
  ],
};

/* ---------- Zadłużenie: zobowiązania SPZOZ kwartał po kwartale ---------- */

const DEBT_FROM = 2020;
const debtQuarters = SPZOZ_QUARTERS.filter(([label]) => Number(label.split(' ')[1]) >= DEBT_FROM);
const ROMAN = ['I', 'II', 'III', 'IV'];
const quarterX = (label: string) => {
  const [q, y] = label.split(' ');
  return Number(y) + (ROMAN.indexOf(q) + 0.5) / 4;
};
/** „III 2024” → „Q3 2024” */
const quarterName = (label: string) => {
  const [q, y] = label.split(' ');
  return `Q${ROMAN.indexOf(q) + 1} ${y}`;
};
const [debtFirst, debtLast] = [debtQuarters[0], debtQuarters.at(-1)!];
const yearAgo = SPZOZ_QUARTERS[SPZOZ_QUARTERS.length - 5];
const debtGrowth = (debtLast[1] / yearAgo[1] - 1) * 100;
const bn = (mln: number) => f1(mln / 1000);

const zadluzenie: InfographicSet = {
  route: '/en/data/hospital-debt/',
  page: 'Data: Hospital debt in Poland',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'spzoz-debt',
      title: `Debts of public facilities: ${f1(debtLast[1] / debtFirst[1])} times as high as in ${DEBT_FROM}`,
      measure: `liabilities of all SPZOZ, PLN bn · ${quarterName(debtFirst[0])} – ${quarterName(debtLast[0])}`,
      chart: {
        xMin: DEBT_FROM,
        xMax: Number(debtLast[0].split(' ')[1]) + 0.5,
        yMin: 0,
        yMax: 40,
        yTicks: [0, 10, 20, 30],
        xTicks: Array.from({ length: Number(debtLast[0].split(' ')[1]) - DEBT_FROM + 1 }, (_, k) => ({ x: DEBT_FROM + k + 0.5, label: String(DEBT_FROM + k) })),
        series: [
          {
            label: 'Total liabilities',
            tone: 'blue',
            points: debtQuarters.map(([label, sum]) => ({ x: quarterX(label), v: sum / 1000 })),
            value: bn(debtLast[1]),
            unit: 'PLN bn',
            detail: `from PLN ${bn(debtFirst[1])} bn in ${quarterName(debtFirst[0])}`,
          },
          {
            label: 'Of which overdue',
            tone: 'red',
            points: debtQuarters.map(([label, , overdue]) => ({ x: quarterX(label), v: overdue / 1000 })),
            value: bn(debtLast[2]),
            unit: 'PLN bn',
            detail: `past the payment date; from PLN ${bn(debtFirst[2])} bn`,
          },
        ],
        note: { x: quarterX(debtLast[0]), v: debtLast[1] / 1000, lines: ['over the last year', `+${f1(debtGrowth)}%`] },
      },
      sources: 'Source: Ministry of Health, total and overdue liabilities of SPZOZ (quarterly data)',
      alt: `Infographic, chart: the liabilities of all independent public healthcare facilities (SPZOZ) rose from PLN ${bn(debtFirst[1])} billion in ${quarterName(debtFirst[0])} to PLN ${bn(debtLast[1])} billion in ${quarterName(debtLast[0])}, by ${f1(debtGrowth)}% over the last year. Overdue liabilities, i.e. those past the payment date, rose from PLN ${bn(debtFirst[2])} to ${bn(debtLast[2])} billion. Source: Ministry of Health.`,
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
  route: '/en/analysis/nursing-in-poland-age-ladder/',
  page: 'Analysis: Nursing in Poland — the age ladder',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'age-of-nurses',
      title: 'One in three nurses is over 60',
      measure: `registered nurses by age · ${AGE_BASE.date} · ${formatEN(AGE_BASE.nurses)} in total`,
      split: {
        unit: '%',
        bars: [
          {
            segments: [
              { label: '61 and over', sub: `including ${f1(nurses71)}% over 70`, value: nursesOld, display: f1(nursesOld), tone: 'blue' },
              { label: '41–60', value: nursesMid, display: f1(nursesMid), tone: 'slate' },
              { label: 'up to 40', value: nursesYoung, display: f1(nursesYoung), tone: 'soft' },
            ],
          },
        ],
      },
      sources: 'Source: Supreme Chamber of Nurses and Midwives, report on the state of nursing (2023)',
      alt: `Infographic: the age of nurses entered in the Central Register of Nurses and Midwives (${AGE_BASE.date}, ${formatEN(AGE_BASE.nurses)} in total): ${f1(nursesOld)}% are 61 or over (including ${f1(nurses71)}% over 70), ${f1(nursesMid)}% are 41–60, ${f1(nursesYoung)}% are up to 40. Source: Supreme Chamber of Nurses and Midwives.`,
    },
  ],
};

/* ---------- Odsiew: od studiów do NFZ i zdawalność PES ---------- */

const fy2018 = STUDENTS_FIRST_YEAR.find((r) => r.year === '2018/19')!;
const firstAll = fy2018.pl.first + fy2018.foreign.first;
const plShare = fy2018.pl.first / firstAll;
// jak w wersji polskiej: kroki z samym odsetkiem dostają dopisek, czego dotyczy
const funnelSub = (note?: string) => {
  const text = note?.replace(/^·\s*/, '');
  return text && /^[\d.]+%$/.test(text) ? `${text} of graduates after 6 years` : text;
};
const funnel: ComparisonRow[] = [
  { label: 'Start medical school', sub: `${formatEN(firstAll)} people in the first semester of 2018/19`, value: 100, display: '100' },
  {
    label: 'Of whom Poles',
    sub: `${formatEN(Math.round((1 - plShare) * 100))} in 100 are foreigners, many study in English`,
    value: plShare * 100,
    display: formatEN(Math.round(plShare * 100)),
  },
  ...funnelRows.slice(1).map((r) => ({ label: r.label, sub: funnelSub(r.note), value: r.value * plShare, display: formatEN(Math.round(r.value * plShare)) })),
].map((r, i, all) => ({ ...r, highlight: i === all.length - 1 }));
const funnelEnd = funnel.at(-1)!.display;

const PES_FIELDS: Record<string, string> = {
  'Medycyna rodzinna': 'Family medicine',
  'Choroby wewnętrzne': 'Internal medicine',
  Pediatria: 'Paediatrics',
  Psychiatria: 'Psychiatry',
  Anestezjologia: 'Anaesthesiology',
  'Położnictwo i ginekologia': 'Obstetrics and gynaecology',
  Kardiologia: 'Cardiology',
};
const pesRows: ComparisonRow[] = [
  ...PES_2025.map((d) => ({ label: translate(PES_FIELDS, d.field, 'dziedzina PES'), y: pesYear(d), highlight: false })),
  { label: 'All fields', y: pesYear(PES_2025_ALL), highlight: true },
]
  .map(({ label, y, highlight }) => ({ label, sub: `${formatEN(y.passed)} of ${formatEN(y.n)} attempts`, value: y.rate, display: f1(y.rate), highlight }))
  .sort((a, b) => b.value - a.value);

const odsiew: InfographicSet = {
  route: '/en/analysis/medical-school-dropouts-and-emigration/',
  page: 'Analysis: Who drops out of medicine, and who leaves',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'from-medical-school-to-the-nfz',
      title: `From medical school to the NFZ: about ${funnelEnd} in 100`,
      measure: 'per 100 people who start medicine',
      rows: funnel,
      sources: 'Source: Ministry of Health BASiW (POL-on, ZUS, NFZ), our calculations · proportions from several cohorts',
      alt: `Infographic: of 100 people who start medicine (first semester of 2018/19, ${formatEN(firstAll)} people), ${funnel.slice(1).map((r) => `${r.display} — ${r.label.toLowerCase()}`).join(', ')}. The others at the start are foreigners, many of whom study in English. Steps 1–3: first-semester students of 2018/19 and Polish graduates of 2023/24; further steps — what happened to the 2016/17 cohort in 2023. This combines proportions from several cohorts rather than following one group of people. Source: Ministry of Health, Base of System and Implementation Analyses (${ODSIEW_LINKS.mz}).`,
    },
    {
      id: 'pes-pass-rate',
      title: 'What share pass the test part of the specialty exam',
      measure: 'PES, test part · share of attempts scoring at least 60% · 2025',
      unit: '%',
      rows: pesRows,
      sources: 'Source: CEM, PES test results, spring and autumn 2025 sessions, our calculations · all attempts',
      alt: `Infographic: share of attempts at the test part of the State Specialisation Examination (PES) scoring at least 60% in 2025 (spring and autumn sessions, all attempts): ${pesRows.map((r) => `${r.label} ${r.display}% (${r.sub})`).join(', ')}. The seven fields with the most attempts. The infographic does not cover the oral part of the exam — the Medical Examinations Centre does not publish its results. Source: CEM, lists of PES test results (${PES_LINK}), our calculations.`,
    },
  ],
};

/* ---------- Wizyty prywatne: pieniądze, świadczenia i czekanie; lekarze w dwóch sektorach ---------- */

const aosCost = change(AOS_FIRST.cost, AOS_LAST.cost);
const aosServices = change(AOS_FIRST.services, AOS_LAST.services);
const queueGrowth = change(WHC_2022.single, WHC_2024.single);
const aosRows: ComparisonRow[] = [
  { label: 'NFZ money', sub: `from PLN ${f1(AOS_FIRST.cost / 1e6)} to ${f1(AOS_LAST.cost / 1e6)} bn`, value: aosCost, display: `+${f1(aosCost)}`, highlight: true },
  { label: 'Services', sub: `from ${f1(AOS_FIRST.services / 1e6)} to ${f1(AOS_LAST.services / 1e6)} million`, value: aosServices, display: `+${f1(aosServices)}` },
  { label: 'Waiting time', sub: `from ${f1(WHC_2022.single)} to ${f1(WHC_2024.single)} months`, value: queueGrowth, display: `+${formatEN(queueGrowth)}` },
];
const shareIn = (n: number) => `${f1(n)}%`;

const wizytyPrywatne: InfographicSet = {
  route: '/en/analysis/private-visits-queues-and-prices/',
  page: 'Analysis: Private visits — the longer the queue, the higher the price',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'money-and-services',
      title: 'Adding money does not shorten waiting lists',
      measure: `specialist clinics with an NFZ contract · change ${AOS_FIRST.year}–${AOS_LAST.year}`,
      unit: '%',
      rows: aosRows,
      sources: `Sources: NFZ, report for ${AOS_LAST.year} (tables II.19–20), WHC Barometer · services: consultations and tests`,
      alt: `Infographic: in ${AOS_FIRST.year}–${AOS_LAST.year} NFZ costs of outpatient specialist care rose by ${f1(aosCost)}% (from PLN ${f1(AOS_FIRST.cost / 1e6)} to ${f1(AOS_LAST.cost / 1e6)} billion), the number of services by ${f1(aosServices)}% (from ${f1(AOS_FIRST.services / 1e6)} to ${f1(AOS_LAST.services / 1e6)} million), and the average waiting time for a service according to the WHC Barometer by ${formatEN(queueGrowth)}% (from ${f1(WHC_2022.single)} to ${f1(WHC_2024.single)} months). Sources: NFZ, activity report for ${AOS_LAST.year} (${WIZYTA_LINKS.nfz2024}); Watch Health Care Foundation, WHC Barometer.`,
    },
    {
      id: 'doctors-in-both-sectors',
      title: 'Over half of the doctors surveyed work in both sectors',
      measure: `NIL survey “Perspektywa 27” · 2026 · ${formatEN(NIL_N)} doctors and dentists`,
      split: {
        unit: '%',
        bars: [
          {
            segments: [
              { label: 'Public only', sub: 'NFZ-funded services', value: WORK_MODEL.publicOnly, display: f1(WORK_MODEL.publicOnly), share: shareIn(WORK_MODEL.publicOnly), tone: 'slate' },
              { label: 'Public and private', sub: `including ${f1(WORK_MODEL.both)}% equally`, value: combined, display: f1(combined), share: shareIn(combined), tone: 'blue' },
              { label: 'Private only', value: WORK_MODEL.privateOnly, display: f1(WORK_MODEL.privateOnly), share: shareIn(WORK_MODEL.privateOnly), tone: 'slate' },
              { label: 'No clinical work', value: NO_CLINICAL, display: f1(NO_CLINICAL), tone: 'soft' },
            ],
          },
        ],
      },
      sources: 'Source: Supreme Medical Chamber, “Perspektywa 27” (May 2026) · online survey, non-random sample',
      alt: `Infographic: model of clinical work in the Supreme Medical Chamber’s survey “Perspektywa 27” (29 April – 4 May 2026, ${formatEN(NIL_N)} doctors and dentists, non-random sample): ${f1(WORK_MODEL.publicOnly)}% worked only in publicly funded services, ${f1(combined)}% combined public and private work (${f1(WORK_MODEL.mostlyPublic)}% mainly public, ${f1(WORK_MODEL.both)}% to a similar extent, ${f1(WORK_MODEL.mostlyPrivate)}% mainly private), ${f1(WORK_MODEL.privateOnly)}% only privately, and ${f1(NO_CLINICAL)}% did no clinical work. Source: ${WIZYTA_LINKS.nil}.`,
    },
  ],
};

/* ---------- AI w medycynie ---------- */

const ai: InfographicSet = {
  route: '/en/analysis/ai-in-medicine-2026/',
  page: 'Analysis: Artificial intelligence in medicine in 2026',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'ai-and-doctors',
      title: `In difficult cases AI got the diagnosis right ${f1(NORI.nejm.ai / NORI.nejm.doctors)} times as often as doctors`,
      measure: 'correct diagnoses in a simulation · share of cases',
      unit: '%',
      rows: [
        { label: 'AI (MAI-DxO)', sub: 'difficult NEJM cases', value: NORI.nejm.ai, display: f1(NORI.nejm.ai), highlight: true },
        { label: 'Doctors', sub: 'difficult NEJM cases', value: NORI.nejm.doctors, display: f1(NORI.nejm.doctors) },
        { label: 'AI (MAI-DxO)', sub: 'patients admitted via the ED', value: NORI.sor.ai, display: f1(NORI.sor.ai), highlight: true },
        { label: 'Doctors', sub: 'patients admitted via the ED', value: NORI.sor.doctors, display: f1(NORI.sor.doctors) },
      ],
      sources: `Source: Nori et al., Science (2026), Microsoft AI · simulation on ${formatEN(NORI.cases)} cases, no patients`,
      alt: `Infographic: in a simulation described in Science (2026), Microsoft’s AI system MAI-DxO got the diagnosis right in ${f1(NORI.nejm.ai)}% of difficult cases from the New England Journal of Medicine, and doctors in ${f1(NORI.nejm.doctors)}% — ${f1(NORI.nejm.ai / NORI.nejm.doctors)} times less often. For patients admitted via the emergency department: AI ${f1(NORI.sor.ai)}%, doctors ${f1(NORI.sor.doctors)}%. ${formatEN(NORI.cases)} cases, without patients. Source: H. Nori et al., ${NORI.href}.`,
    },
    {
      id: 'model-and-patient',
      title: 'The model alone is right more often than the person using it',
      measure: 'naming the right condition from a description of symptoms · share of cases',
      unit: '%',
      rows: [
        { label: 'The language model alone', sub: 'GPT-4o, Llama 3, Command R+', value: BEAN.modelAlone, display: f1(BEAN.modelAlone) },
        { label: 'People using the model', sub: `${formatEN(BEAN.participants)} study participants`, value: BEAN.withModelBelow, display: `<${f1(BEAN.withModelBelow)}`, highlight: true },
      ],
      sources: 'Source: Bean et al., Nature Medicine 32 (2026), University of Oxford · scenarios, not real patients',
      alt: `Infographic: in a University of Oxford study (Nature Medicine, 2026), language models alone (GPT-4o, Llama 3, Command R+) named the right condition from a description of symptoms in ${f1(BEAN.modelAlone)}% of cases, and the ${formatEN(BEAN.participants)} study participants who used them — in fewer than ${f1(BEAN.withModelBelow)}%. Source: A. M. Bean et al., ${BEAN.href}.`,
    },
  ],
};

/* ---------- Samorząd lekarski o ustawie z 19.06.2026 (cytat, tłumaczenie własne jak w artykule) ---------- */

const nil: InfographicSet = {
  route: '/en/analysis/medical-chamber-and-doctors-contracts/',
  page: 'Analysis: The medical chamber and doctors’ contracts',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'quote-tribunals',
      title: 'The medical self-government on the act of 19 June 2026',
      measure: 'The medical self-government on the act of 19 June 2026',
      quote: {
        lines: {
          poziom: ['If the President signs the act,', 'we will go to the **European Tribunals**', 'and demand that it be repealed”.'],
          pion: ['If the President', 'signs the act,', 'we will go to the', '**European Tribunals**', 'and demand that', 'it be repealed”.'],
        },
        who: 'President of the Supreme Medical Chamber',
        where: 'on RMF FM, June 2026 · our translation',
        facts: [
          { label: 'What the act does', text: 'Facilities send the minister of health, at the minister’s request, pay data with the PESEL and PWZ numbers. **The act does not provide for publishing it.**' },
          { label: 'The President', text: '**Signed the act on 17 July 2026.**\nJournal of Laws 2026 item 972' },
        ],
      },
      sources: 'Source: Gazeta Prawna, 27 June 2026 (report from RMF FM) · Journal of Laws 2026 item 972',
      alt: 'Infographic with a quote. The President of the Supreme Medical Chamber on RMF FM in June 2026: “If the President signs the act, we will go to the European Tribunals and demand that it be repealed” (our translation). What the act of 19 June 2026 does: facilities send the minister of health, at the minister’s request, pay data with the PESEL and PWZ numbers; the act does not provide for publishing it. The President signed the act on 17 July 2026 (Journal of Laws 2026 item 972). Source: Gazeta Prawna, 27 June 2026.',
    },
  ],
};

/* ---------- Reglamentacja dostępu: sprzeciwy samorządu na osi czasu ---------- */

const specialist2015 = WHC_EDITIONS.filter((e) => e.year === 2015 && e.specialist !== null);
const specialistFrom = specialist2015.reduce((sum, e) => sum + e.specialist!, 0) / specialist2015.length;
const specialistNow = WHC_LATEST.specialist!;
const stanceYears = `${SELF_GOVERNMENT_STANCES[0].year}–${SELF_GOVERNMENT_STANCES.at(-1)!.year}`;
const STANCE_WHO: Record<string, string> = { 'Prezydium NRL': 'Presidium of the NRL', 'Prezes NRL': 'President of the NRL', NRL: 'NRL' };
const STANCE_TEXT: Record<string, string> = {
  'Wniosek o mniejszy limit na stomatologii': 'Request for a smaller limit in dentistry',
  'Propozycja oceny absolwentów uczelni bez opinii PKA': 'Proposal to assess graduates of universities without a PKA opinion',
  'Krytyka 215 nowych miejsc na 4 uczelniach': 'Criticism of 215 new places at 4 universities',
  'Za uchyleniem trybów uproszczonych dla lekarzy spoza UE': 'For repealing the simplified procedures for doctors from outside the EU',
  'Przeciw limitowi 6 649 miejsc na studiach': 'Against a limit of 6,649 places at medical schools',
  'Przeciw samodzielnemu zlecaniu TK i RM przez pielęgniarki': 'Against nurses ordering CT and MRI scans on their own',
};
const stances = SELF_GOVERNMENT_STANCES.map((e) => ({ year: String(e.year), text: translate(STANCE_TEXT, e.text, 'stanowisko samorządu'), who: translate(STANCE_WHO, e.who, 'organ samorządu') }));

const reglamentacja: InfographicSet = {
  route: '/en/mechanisms/restricted-access-to-the-profession/',
  page: 'Mechanism: Restricted access to the profession',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'a-decade-of-no',
      title: 'A decade of one',
      titleAccent: '“no”',
      measure: `the medical self-government on increasing the number of doctors · ${stanceYears}`,
      timeline: {
        events: stances,
        note: 'The self-government’s reasons: the quality of education and patient safety.',
        figures: [
          { value: f1(specialistNow), unit: 'months', text: `average wait for a specialist appointment (${WHC_LATEST.year}); in 2015 — ${f1(specialistFrom)} months`, highlight: true },
          { value: String(SURPLUS_YEAR), text: 'from this year the number of doctors is to exceed demand — according to the medical chamber’s expert report' },
        ],
      },
      sources: `Sources: NIL — positions of the NRL and its Presidium ${stanceYears} (nil.org.pl, MedExpress, Puls Medycyny, Prawo.pl) · WHC Barometer ${WHC_LATEST.label}`,
      alt: `Infographic “A decade of one ‘no’”: a timeline of the medical self-government’s objections to increasing the number of doctors, ${stanceYears}. ${stances.map((e) => `${e.year} (${e.who}): ${e.text.charAt(0).toLowerCase()}${e.text.slice(1)}`).join('; ')}. The self-government justifies its positions by the quality of education and patient safety. The average wait for a specialist appointment is ${f1(specialistNow)} months (WHC Barometer ${WHC_LATEST.label}), compared with ${f1(specialistFrom)} months in 2015. According to the medical chamber’s expert report, from ${SURPLUS_YEAR} the number of doctors is to exceed demand.`,
    },
  ],
};

/* ---------- Film „Doba”: trzy umowy jednego lekarza (wpis w aktualnościach) ---------- */

// jak w wersji polskiej: 1 kropka = 10 000 zł rocznie, 24 + 40 + 36 = 100 pól
const DOT_ZL = 10_000;
const dobaParts = [
  { who: 'seen by hospital A', label: 'employment', value: DOBA_MODEL.etat },
  { who: 'seen by hospital B', label: 'contract, % of procedures', value: DOBA_MODEL.kontrakt },
  { who: 'seen by entity C', label: 'civil-law contract', value: DOBA_MODEL.ucp },
];
const dobaSum = dobaParts.reduce((n, p) => n + p.value, 0);
const dobaViews: ViewPart[] = dobaParts.reduce<ViewPart[]>((acc, p) => {
  const from = acc.reduce((n, x) => n + x.dots, 0);
  return [...acc, { who: p.who, label: p.label, display: formatEN(p.value), from, dots: Math.round(p.value / DOT_ZL) }];
}, []);
const dobaHours = DOBA_MODEL.hours * dobaParts.length;

const filmDoba: InfographicSet = {
  route: '/en/news/film-one-doctor-three-contracts/',
  page: 'News: New film — one doctor, three contracts',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'three-windows',
      title: 'Each sees their own piece. Nobody sees the total',
      measure: `model example · three contracts · one year · 1 dot = PLN ${formatEN(DOT_ZL)} gross`,
      views: {
        parts: dobaViews,
        total: { display: formatEN(dobaSum), label: 'one doctor, one year', sub: `PLN ${formatEN(1_000_000 - dobaSum)} short of a million` },
        slogan: 'One person. One sum. Anonymously.',
        brackets: { part: `${DOBA_MODEL.hours} h`, total: `${dobaHours} h in a single day` },
      },
      sources: 'Model example from the film “Doba” (“24 hours”) · gross amounts · each contract complies with the rules in force',
      alt: `Infographic “Each sees their own piece. Nobody sees the total” — a model example from the film “Doba” (“24 hours”): one doctor with three contracts, gross amounts for a year, one dot is PLN ${formatEN(DOT_ZL)}. Three small boards of 100 squares, each with only the squares of one contract lit: hospital A sees the employment contract — PLN ${formatEN(DOBA_MODEL.etat)}, hospital B sees the contract with a percentage of procedures — PLN ${formatEN(DOBA_MODEL.kontrakt)}, entity C sees the civil-law contract — PLN ${formatEN(DOBA_MODEL.ucp)}. Above each board a bracket “${DOBA_MODEL.hours} h”: each contract bills a full 24 hours. Next to them a full board in cobalt with the bracket “${dobaHours} h in a single day”: PLN ${formatEN(dobaSum)} in total, one doctor, one year, PLN ${formatEN(1_000_000 - dobaSum)} short of a million — nobody sees this total. Slogan: One person. One sum. Anonymously.`,
    },
  ],
};

/* ---------- Studia lekarskie: kolejka i próg na UW ---------- */

const studiaLekarskie: InfographicSet = {
  route: '/en/analysis/medical-studies-in-poland/',
  page: 'Analysis: Medical studies in Poland',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  // jak w wersji polskiej: z analizy o odsiewie lejek od studiów do NFZ i zdawalność PES (zestawu „egzamin” po angielsku nie ma)
  also: ['odsiew-na-medycynie'],
  items: [
    {
      id: 'queue-and-threshold',
      title: 'Medicine has the longest queue. The cut-off — about the same as law',
      measure: 'University of Warsaw · 2026/27 admissions · applications per place and cut-off in points out of 100',
      queue: { rows: uwQueueRowsEn, countLabel: 'applications per place', barLabel: 'cut-off', barMax: 100 },
      sources: 'Source: University of Warsaw 2026/27 · applications, not people · programmes count points from different matura subjects',
      alt: `Infographic “Medicine has the longest queue. The cut-off — about the same as law”: admissions to the University of Warsaw for 2026/27, applications per place and the cut-off (score of the last person admitted, points out of 100), from the highest cut-off: ${uwQueueRowsEn.map((r) => `${r.label} — ${r.countDisplay} applications per place, cut-off ${r.barDisplay}`).join('; ')}. Each application is one square: the dot is the place, the plus signs are the other applications.`,
    },
  ],
};

/* ---------- Specjalizacja lekarska: własnych grafik nie ma, zdawalność PES z analizy o odsiewie ---------- */

const specjalizacja: InfographicSet = {
  route: '/en/analysis/specialist-training-for-doctors/',
  page: 'Analysis: Specialist training for doctors in Poland',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  also: ['odsiew-na-medycynie#pes-pass-rate'],
  items: [],
};

/* ---------- Why Poland is short of doctors: age of doctors and dentists ---------- */

const AGE = REGISTER_BY_AGE;
const AGE_GROUPS_EN: Record<string, string> = { 'do 25': 'up to 25', '71+': '71+' };
const ageGroups = AGE.groups.map((g) => (/^\d+–\d+$/.test(g) ? g : translate(AGE_GROUPS_EN, g, 'grupa wieku')));
const ageSeries: TableSeries[] = [
  { label: 'Doctors', sub: 'with the right to practise', values: AGE.doctors.members },
  { label: 'Doctors', sub: 'practising', values: AGE.doctors.practising },
  { label: 'Dentists', sub: 'with the right to practise', values: AGE.dentists.members },
  { label: 'Dentists', sub: 'practising', values: AGE.dentists.practising },
];
const sumOf = (v: number[]) => v.reduce((n, x) => n + x, 0);
// data z modułu polskiego w zapisie angielskim: 31.12.2025 → 31 December 2025
const ageDate = dateEN(AGE.date);

const shortOfDoctors: InfographicSet = {
  route: '/en/analysis/why-poland-is-short-of-doctors/',
  page: 'Analysis: Why Poland is short of doctors',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'age-of-doctors',
      title: 'One in three doctors is over 60',
      measure: `doctors and dentists by age · ${ageDate}`,
      table: {
        periods: ageGroups,
        highlightPeriods: OVER_60_GROUPS,
        series: ageSeries,
        summary: [
          { label: 'Total', values: ageSeries.map((s) => formatEN(sumOf(s.values))) },
          { label: 'Over 60', values: ageSeries.map((s) => `${f1(over60Share(s.values))}%`) },
        ],
      },
      sources: `Source: Supreme Medical Chamber (NIL), register of doctors, table no. 3, as of ${ageDate}`,
      alt: `Infographic, table “One in three doctors is over 60”: doctors and dentists by age, register of the Supreme Medical Chamber (NIL), as of ${ageDate}. ${ageSeries.map((s) => `${s.label} ${s.sub}: ${formatEN(sumOf(s.values))} in total, ${f1(over60Share(s.values))}% over 60; by age ${ageGroups.map((g, k) => `${g} — ${formatEN(s.values[k])}`).join(', ')}`).join('. ')}.`,
    },
  ],
};

/* ---------- Zadowolenie z ochrony zdrowia: wynik Polski w czterech badaniach ---------- */

const satisfaction: InfographicSet = {
  route: '/en/analysis/satisfaction-with-healthcare-in-poland/',
  page: 'Analysis: Satisfaction with healthcare in Poland',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'four-surveys',
      title: 'How many Poles rate their healthcare well',
      measure: 'Poland’s result in four surveys · 2025–2026',
      unit: '%',
      max: 100,
      rows: STUDIES_EN.map((s) => ({ label: s.headline, sub: `${s.name} · ${s.when}`, value: s.poland, display: String(s.poland) })),
      sources: 'Sources: IRIS Network 2025, CBOS 86/2025, Ipsos 2026, STADA 2026 · each survey asks a different question',
      alt: `Infographic: how many Poles rate their healthcare well, Poland’s result in four surveys from 2025–2026. ${STUDIES_EN.map((s) => `${s.name}, ${s.measure} (${s.when}): ${s.poland}%${s.average !== undefined ? `, survey average ${s.average}%` : s.rank ? `, ${s.rank.place}th of ${s.rank.of} countries` : ', Poland only'}`).join('. ')}. Each survey asks a different question.`,
    },
  ],
};

/* ---------- Pay distribution: wages in Poland and a model of doctors’ earnings ---------- */

const MIN_WAGE_2025 = MIN_WAGE.find((m) => m.year === 2025)!.value;
const perMonth = (zl: number) => `PLN ${formatEN(Math.round(zl))}/month`;
const kPLN = (zl: number) => formatEN(zl / 1000, zl % 1000 ? 1 : 0);
const payNoteEn = `A standard pay distribution (log-normal), tuned to known figures. Of ${formatEN(PAY_MODEL.active / 1000)},000 active doctors: ${f1(PAY_MODEL.interns.n / 1000)} thousand interns on the statutory salary and ${f1(PAY_MODEL.trainees.n / 1000)} thousand doctors in specialist training, residents included, with a median of PLN ${f1(PAY_MODEL.trainees.monthly / 1000)} thousand a month at one facility. The others were set so that the median is PLN ${kPLN(PAY_MODEL.median)} thousand (estimate) and ${PAY_MODEL.topShare}%, or ${formatEN((PAY_MODEL.active * PAY_MODEL.topShare) / 100)} people, earn over PLN ${formatEN(PAY_MODEL.threshold / 12)} a month (upper end of the 5–10% estimate).`;

const rozklad: InfographicSet = {
  route: '/en/data/doctor-pay-distribution/',
  page: 'Data: Distribution of doctors’ pay in Poland',
  filePrefix: 'zarobkilekarzy',
  locale: 'en',
  items: [
    {
      id: 'pensje-polakow-i-zarobki-lekarzy',
      title: 'Pay in Poland and doctors’ earnings',
      measure: 'annual gross, PLN, log scale · doctors: model, not measurement',
      distribution: {
        xMin: 40_000,
        xMax: 2_600_000,
        yMax: 1.04,
        xTicks: [[50e3, '50k'], [100e3, '100k'], [200e3, '200k'], [500e3, '500k'], [1e6, '1m'], [2e6, '2m']].map(([x, label]) => ({ x: x as number, label: label as string })),
        series: [
          { label: 'Employees · GUS, May 2026', tone: 'slate', curve: 'All employees', peakRange: [50e3, 150e3], density: polesDensity, value: f1(POLES_MEDIAN_YEARLY / 1000), unit: 'PLN k', amount: POLES_MEDIAN_YEARLY, detail: `median: PLN ${formatEN(Math.round(GUS_MAY_2026.deciles[4]))}/month × 12` },
          { label: 'Doctors · model', tone: 'blue', curve: 'Doctors (model)', peakRange: [300e3, 1.5e6], density: doctorsModelDensity, value: kPLN(PAY_MODEL.median), unit: 'PLN k', amount: PAY_MODEL.median, detail: 'median: estimate' },
        ],
        ratio: { value: `${f1(MODEL_RATIO)}×`, note: 'model result' },
        markers: [
          { x: MIN_WAGE_2025 * 12, tone: 'slate', label: 'Minimum wage 2025', amount: perMonth(MIN_WAGE_2025) },
          { x: INTERN_FLOOR.monthly * 12, tone: 'blue', label: 'Intern doctor', amount: perMonth(INTERN_FLOOR.monthly) },
          { x: BASE.amount * 12, tone: 'slate', label: 'Average wage 2025', amount: perMonth(BASE.amount) },
          { x: RESIDENT_PAY.other.first * 12, tone: 'blue', label: 'Resident', amount: perMonth(RESIDENT_PAY.other.first) },
        ],
        threshold: { x: PAY_MODEL.threshold, lines: [`PLN ${f1(PAY_MODEL.threshold / 1e6)}m`, `${PAY_MODEL.topShare}% of doctors`] },
        note: { lead: 'How the doctors’ model was built.', text: payNoteEn },
      },
      sources: 'Sources: GUS (pay distribution, May 2026; average 2025) · Journal of Laws 2024 item 1362 · NIL (interns, 30.06.2026) · Ministry of Health (specialist training, 31.12.2025) · AOTMiT (median, Feb 2026) · estimate: AOTMiT president, Rynek Zdrowia',
      alt: `Infographic: distribution of annual gross wages of employees in Poland (GUS, May 2026; median PLN ${formatEN(Math.round(GUS_MAY_2026.deciles[4]))} a month, or PLN ${f1(POLES_MEDIAN_YEARLY / 1000)} thousand a year) and a model distribution of doctors’ annual earnings from all workplaces (median PLN ${kPLN(PAY_MODEL.median)} thousand — an estimate), on a log scale. The model median is ${f1(MODEL_RATIO)} times higher — a model result, not a measurement. Markers: minimum wage 2025 ${perMonth(MIN_WAGE_2025)}, intern doctor ${perMonth(INTERN_FLOOR.monthly)}, average wage 2025 ${perMonth(BASE.amount)}, resident ${perMonth(RESIDENT_PAY.other.first)}. Threshold PLN ${f1(PAY_MODEL.threshold / 1e6)} million a year: ${PAY_MODEL.topShare}% of doctors in the model. ${payNoteEn}`,
    },
  ],
};

/* ---------- Countries: Poland against the EU countries of the /en/countries/ hub (four Eurostat measures and OECD/Gallup satisfaction) ---------- */

// te same wiersze, liczby i flagi co zestaw `kraje` w zestawy.ts (src/data/kraje.ts, hubRanking); tu tylko napisy
const COUNTRIES_RANKING: { key: MetricKey; label: string; sub: string; unit?: string; lowerBetter: boolean; ends: [string, string] }[] = [
  { key: 'treatable', label: 'Deaths avoidable with treatment', sub: 'per 100,000', lowerBetter: true, ends: ['most', 'fewest'] },
  { key: 'lifeExp', label: 'Life expectancy', sub: 'years', lowerBetter: false, ends: ['shortest', 'longest'] },
  { key: 'unmetWait', label: 'Skipped a visit over the waiting list', sub: '', unit: '%', lowerBetter: true, ends: ['most often', 'least often'] },
  { key: 'doctors', label: 'Doctors working with patients', sub: 'per 100,000', lowerBetter: false, ends: ['fewest', 'most'] },
  { key: 'satOecd', label: 'Satisfied with access to care', sub: 'OECD/Gallup', unit: '%', lowerBetter: false, ends: ['fewest', 'most'] },
];
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
const countriesYears = COUNTRIES_RANKING.map((r) => KRAJE_METRICS[r.key].year!);
const countriesRows: SpreadRow[] = COUNTRIES_RANKING.map(({ key, label, sub, unit, lowerBetter, ends }) => {
  const m = KRAJE_METRICS[key];
  const fmt = (v: number) => `${formatEN(v, m.decimals)}${unit ?? ''}`;
  const r = hubRanking(key, lowerBetter);
  return {
    label, unit, lowerBetter, ends,
    sub: [sub, m.year].filter(Boolean).join(' · '),
    value: r.value,
    display: formatEN(r.value, m.decimals),
    dots: r.others.map((o) => ({ label: countryNameEn(o.code), value: o.value, display: fmt(o.value), flag: o.flag })),
    average: r.average === undefined ? undefined : { value: r.average, display: fmt(r.average) },
    place: ordinal(r.place),
    of: r.of,
  };
});
const countriesOthers = countriesRows[0].dots.length;
const countriesAlt = countriesRows.map((r, k) => {
  const { lowerBetter } = COUNTRIES_RANKING[k];
  const others = [...r.dots].sort((p, q) => (lowerBetter ? p.value - q.value : q.value - p.value));
  return `${r.label} (${r.sub}): Poland ${r.display}${r.unit ?? ''}, ${r.place} of ${r.of}${r.average ? `, EU average ${r.average.display}` : ''}; other countries from best: ${others.map((d) => `${d.label} ${d.display}`).join(', ')}`;
});

// seria „jedna miara = jedna grafika” — jak `krajeSolo` w zestawy.ts, tu tylko napisy
const COUNTRIES_SOLO: Partial<Record<MetricKey, { id: string; caption: string; note: string; source: string; extra?: string }>> = {
  treatable: { id: 'deaths-avoidable-with-treatment', caption: 'deaths per 100,000 inhabitants', note: 'Deaths before the age of 75 that timely, good treatment could have prevented. The\u00a0rate is adjusted for age.', source: 'Eurostat, hlth_cd_apr' },
  lifeExp: { id: 'life-expectancy', caption: 'years — life expectancy at birth', note: 'It depends on lifestyle and wealth, not only on healthcare.', source: 'Eurostat, demo_mlexpec' },
  unmetWait: { id: 'skipped-visit-over-waiting-list', caption: 'of people aged 16+', note: 'Share of people who in the last 12 months gave up a needed examination or treatment because of the waiting list. A declaration in the EU-SILC survey, not a measurement of waiting lists.', source: 'Eurostat, hlth_silc_08' },
  doctors: { id: 'doctors-working-with-patients', caption: 'doctors per 100,000 inhabitants', note: 'People are counted, not full-time posts: doctors working with patients, not everyone licensed to practise.', source: 'Eurostat, hlth_rs_prs2' },
  satOecd: { id: 'satisfied-with-access-to-care', caption: 'of respondents', note: 'Share satisfied with the availability of quality healthcare where they live. A survey, not a measurement of availability.', source: 'OECD/Gallup, Health at a Glance 2025', extra: 'Luxembourg: 2023' },
};
const countriesSolo = COUNTRIES_RANKING.map(({ key, lowerBetter }, k) => {
  const s = COUNTRIES_SOLO[key]!;
  const row = countriesRows[k];
  const year = KRAJE_METRICS[key].year;
  const { missing } = hubRanking(key, lowerBetter);
  const others = [...row.dots].sort((p, q) => (lowerBetter ? p.value - q.value : q.value - p.value));
  return {
    id: s.id,
    title: row.label,
    titleAccent: `${row.place} of ${row.of}.`,
    titleAccentTone: 'blue' as const,
    measure: `Poland against ${row.dots.length} EU countries · ${s.source.split(',')[0]}, ${year}`,
    solo: { row, caption: s.caption, note: s.note, subject: 'Poland', averageLabel: 'EU average', and: 'and' },
    sources: [`Source: ${s.source}`, missing.length ? `no\u00a0data:\u00a0${missing.map((c) => countryNameEn(c)).join(',\u00a0')}` : 'all EU countries', s.extra].filter(Boolean).join('\u00a0· '),
    alt: `Infographic: ${row.label}, ${year}. Poland: ${row.display}${row.unit ?? ''} ${s.caption}, ${row.place} of ${row.of} EU countries with data${row.average ? `, EU average ${row.average.display}` : ''}. Other countries from best: ${others.map((d) => `${d.label} ${d.display}`).join(', ')}. ${s.note} Source: ${s.source}${missing.length ? `; no data: ${missing.map((c) => countryNameEn(c)).join(', ')}` : ''}.`,
  };
});

const countries: InfographicSet = {
  route: '/en/countries/',
  page: 'Healthcare in other countries',
  filePrefix: 'zarobkilekarzy',
  locale: 'en',
  items: [
    {
      id: 'poland-against-the-eu',
      title: `Poland against ${countriesOthers} EU countries`,
      titleAccent: 'In the lower part.',
      titleAccentTone: 'blue',
      measure: `health, access to doctors and satisfaction · Eurostat and OECD, ${Math.min(...countriesYears)}–${Math.max(...countriesYears)}`,
      spread: { rows: countriesRows, subject: 'Poland', averageLabel: 'EU average', placeOf: 'of', and: 'and' },
      sources: 'Sources: Eurostat (hlth_cd_apr, demo_mlexpec, hlth_silc_08, hlth_rs_prs2), OECD/Gallup (Health at a Glance 2025) · all EU countries for which the source has data',
      alt: `Infographic: Poland against ${countriesOthers} European Union countries, in four Eurostat measures and the OECD/Gallup survey. ${countriesAlt.join('. ')}. Deaths avoidable with treatment are deaths before the age of 75 that timely, good treatment could have prevented, per 100,000 inhabitants. Satisfied with access to care: share of respondents satisfied with the availability of quality healthcare where they live.`,
    },
    ...countriesSolo,
  ],
};

// zarobki pielęgniarek — jak `zarobkiPielegniarek` w zestawy.ts, tu tylko napisy
const NURSE_ROWS_EN: { key: NurseMeasure; label: string; sub: string; decimals: number; unit?: string }[] = [
  { key: 'ratio', label: 'Relative to the average wage in the country', sub: 'multiple', decimals: 2, unit: '×' },
  { key: 'eurPpp', label: 'In purchasing power', sub: 'thousand PPP euros a year', decimals: 1 },
  { key: 'usd', label: 'At market exchange rates', sub: 'thousand USD a year', decimals: 1 },
];
const nurseRowsEn: SpreadRow[] = NURSE_ROWS_EN.map(({ key, label, sub, decimals, unit }) => ({
  label,
  sub,
  value: NURSE_PL[key],
  display: formatEN(NURSE_PL[key], decimals),
  unit,
  dots: NURSE_COUNTRIES.filter((c) => c !== NURSE_PL).map((c) => ({ label: c.year ? `${nurseCountryName(c)} (${c.year})` : nurseCountryName(c), value: c[key], display: `${formatEN(c[key], decimals)}${unit ?? ''}`, flag: c.flag })),
  average: { value: NURSE_EU[key], display: `${formatEN(NURSE_EU[key], decimals)}${unit ?? ''}` },
  place: ordinal(nurseRank(key)),
  of: NURSE_COUNTRIES.length,
  ends: ['least', 'most'] as [string, string],
}));

const nursesPay: InfographicSet = {
  route: '/en/analysis/nurses-pay-in-the-eu/',
  page: 'Analysis: Nurses’ pay compared with the EU',
  filePrefix: 'zarobkilekarzy-nurses',
  locale: 'en',
  items: [
    {
      id: 'three-measures',
      title: 'How much a hospital nurse earns',
      titleAccent: 'First, seventh and twelfth place.',
      titleAccentTone: 'blue',
      measure: `Poland against ${NURSE_COUNTRIES.length - 1} EU countries · OECD, ${NURSE_YEAR}`,
      spread: { rows: nurseRowsEn, subject: 'Poland', averageLabel: 'average of 23 countries', placeOf: 'of', and: 'and' },
      sources: 'Source: OECD/EC, Health at a Glance: Europe 2026 (fig. 7.19), OECD Data Explorer · France 2023, Bulgaria, Croatia, Lithuania, Latvia and Germany 2022 · average at market exchange rates: our calculation',
      alt: `Infographic: pay of a hospital nurse in Poland compared with ${NURSE_COUNTRIES.length - 1} EU countries in ${NURSE_YEAR}, three measures. ${nurseRowsEn.map((r) => `${r.label} (${r.sub}): Poland ${r.display}${r.unit ?? ''}, ${r.place} of ${r.of}, average ${r.average!.display}`).join('. ')}. Source: OECD and European Commission, Health at a Glance: Europe 2026, and OECD Data Explorer.`,
    },
  ],
};

/* ---------- Minimum pay act: the July pay rise measured in WOŚP Grand Finales (key = Polish article and news id) ---------- */

const RAISE_YEAR = 2026;
const raiseNow = RAISES.find((r) => r.year === RAISE_YEAR)!;
const wospNow = wospFinal(RAISE_YEAR);
const finalsInRaise = (raiseNow.cost * 1e9) / wospNow.amount;
const finalsRounded = Math.round(finalsInRaise);
const finales = finalsRounded === 1 ? 'Grand Finale' : 'Grand Finales';

const minimumPayAct: InfographicSet = {
  route: '/en/news/minimum-pay-act-cost/',
  page: 'News: What Poland’s minimum pay act for health workers costs',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'pay-rise-in-wosp-finales',
      title: `One July pay rise costs the NFZ ${formatEN(finalsRounded)} WOŚP ${finales}`,
      measure: `${RAISE_YEAR} · minimum pay act in healthcare · 1 block = 1 Grand Finale`,
      blocks: {
        unit: { display: formatEN(wospNow.amount / 1e6, 1), unit: 'PLN m', label: `raised by the whole ${wospNow.no}th WOŚP Grand Finale`, sub: `January ${wospNow.year} · amount raised · 1 block` },
        count: finalsInRaise,
        total: {
          display: formatEN(finalsRounded),
          label: `${finales}: the cost to the NFZ of one July pay rise`,
          sub: `PLN ${formatEN(raiseNow.cost, 2)} bn · from 1 July ${RAISE_YEAR} · over 12 months`,
        },
      },
      sources: 'Sources: AOTMiT, recommendation 84/2026 (variant with inflation; PLN 7.69 bn without it); WOŚP Foundation · the act covers employees, not only doctors',
      alt: `Infographic “One July pay rise costs the NFZ ${formatEN(finalsRounded)} WOŚP ${finales}”. One dark block is the whole ${wospNow.no}th Grand Finale of the Great Orchestra of Christmas Charity (WOŚP), held in January ${wospNow.year}: PLN ${formatEN(wospNow.amount / 1e6, 1)} million according to the foundation. Below it, ${formatEN(finalsRounded)} blue blocks of the same size: what the NFZ pays for the indexation of 1 July ${RAISE_YEAR} under the act on minimum pay in healthcare entities — PLN ${formatEN(raiseNow.cost, 2)} billion over 12 months according to AOTMiT recommendation 84/2026 (variant including inflation and changes to some tariffs; PLN 7.69 billion without inflation). The act covers employees, not only doctors. The Grand Finale amount is private donations. Sources: AOTMiT, WOŚP Foundation.`,
    },
  ],
};

/* ---------- Doctors’ income in tax returns: median and top-10% threshold in the eight largest specialties (key = Polish article id) ---------- */

// data compiled by KR Consulting under CC BY-NC-SA 4.0 — the graphics are an adaptation, so the same licence is in the footer
const pitBig = [...PIT_ROWS].sort((a, b) => b.count.total - a.count.total).slice(0, 8);
const pitPeople = (n: number) => `${formatEN(n)} ${n === 1 ? 'person' : 'people'}`;
const pitByMedian = [...pitBig].sort((a, b) => b.d[4] - a.d[4]);
const pitByD9 = [...pitBig].sort((a, b) => b.d[8] - a.d[8]);
// common names on the graphic: in landscape a two-line name runs into the next row (full names in the alt text)
const PIT_SHORT: Record<string, string> = { 'Anaesthesiology and intensive care': 'Anaesthesiology', 'Orthopaedics and traumatology': 'Orthopaedics' };
const pitLabel = (name: string) => PIT_SHORT[name] ?? name;
const pitK = (v: number) => formatEN(Math.round(v / 1000));
const pitMln = (v: number) => formatEN(v / 1e6, 2);
const pitOverMln = pitBig.filter((r) => r.d[8] > 1e6).length;
const PIT_SRC = `Source: Ministry of Finance, letter ${PIT_SOURCE.sign}, compilation © 2026 KR Consulting · graphic licensed under CC BY-NC-SA 4.0 · amount: income on the tax scale and flat tax + lump-sum revenue before costs · NIP list from the requester, mostly people with their own business`;
// three chart infographics (chosen 19.12.2026): over a million in PIT, lump sum vs tax scale, lump-sum share vs median — each with
// the median pay in Poland (GUS, May 2026 × 12) in amber for comparison; a different measure from the PIT amount (gross pay from employment)
const pitByD9All = [...PIT_ROWS].sort((a, b) => b.d[8] - a.d[8]);
const pitMillion = pitByD9All.filter((r) => r.d[8] > 1e6);
const pitRow = (pl: string) => PIT_ROWS.find((r) => r.name === pitNameEn(pl))!;
const pitIndex = (pl: string) => pitByD9All.findIndex((r) => r.name === pitNameEn(pl));
const PIT_DENTAL = new Set(['Ortodoncja', 'Chirurgia stomatologiczna', 'Periodontologia', 'Protetyka stomatologiczna', 'Stomatologia dziecięca', 'Stomatologia zachowawcza z endodoncją'].map(pitNameEn));
const pitShare = (r: (typeof PIT_ROWS)[number]) => r.count.flat / r.count.total;
const pitByShare = [...PIT_ROWS].sort((a, b) => pitShare(a) - pitShare(b));
/** Pearson correlation: share of people on the lump-sum tax vs the median annual amount */
const pitCorr = (rows: readonly (typeof PIT_ROWS)[number][]) => pearson(rows.map(pitShare), rows.map((r) => r.d[4]));
const pitFormRatio = (r: (typeof PIT_ROWS)[number]) => r.forms.flat[4] / r.forms.scale[4];
const pitByRatio = [...pitBig].sort((a, b) => pitFormRatio(b) - pitFormRatio(a));
const pitRatioRange = `${formatEN(pitFormRatio(pitByRatio[pitByRatio.length - 1]), 1)}–${formatEN(pitFormRatio(pitByRatio[0]), 1)}`;
const pitPay = `PLN ${pitK(POLES_MEDIAN_YEARLY)}k`;
const PIT_FORMS_SRC = `Sources: Ministry of Finance, letter ${PIT_SOURCE.sign}, compilation © 2026 KR Consulting; GUS, gross pay, May 2026 × 12 · graphic: CC BY-NC-SA 4.0 · median in each form among people who reported it · NIP list from the requester`;
const PIT_GUS_SRC = `Sources: Ministry of Finance, letter ${PIT_SOURCE.sign}, compilation © 2026 KR Consulting; median pay: GUS, gross, May 2026 × 12 · graphic: CC BY-NC-SA 4.0 · PIT: income on the tax scale and flat tax + lump-sum revenue before costs · NIP list from the requester, mostly people with their own business`;
const PIT_ALT_PAY = `Median pay is gross pay for May 2026 times 12. Sources: Ministry of Finance, compiled by KR Consulting; GUS.`;
type PitLabel = { text: string; side?: 'left' | 'right' | 'above' | 'below'; labelAt?: [number, number] };
// podpisy jak w wersji polskiej, klucz = nazwa angielska
const PIT_SCATTER: Record<string, PitLabel> = Object.fromEntries(
  Object.entries<PitLabel>({
    Neurochirurgia: { text: 'Neurosurgery', side: 'right' },
    'Endokrynologia ginekologiczna i rozrodczość': { text: 'Gynaecological endocrinology', side: 'left' },
    'Anestezjologia i intensywna terapia': { text: 'Anaesthesiology', labelAt: [76, 440] },
    'Medycyna rodzinna': { text: 'Family medicine', labelAt: [36, 228] },
    Pediatria: { text: 'Paediatrics', side: 'below' },
    Ortodoncja: { text: 'Orthodontics', side: 'above' },
    'Stomatologia zachowawcza z endodoncją': { text: 'Conservative dentistry', side: 'right' },
  }).map(([pl, v]) => [pitNameEn(pl), v]),
);

const doctorIncomeTax: InfographicSet = {
  route: '/en/data/doctor-income-tax-returns/',
  page: 'Data: Doctors’ income in tax returns by specialty',
  filePrefix: 'zarobkilekarzy-doctor-income-tax',
  locale: 'en',
  items: [
    {
      id: 'medians-largest-specialties',
      title: 'Median annual PIT amount',
      titleAccent: `From PLN ${pitK(pitByMedian[pitByMedian.length - 1].d[4])}k to PLN ${pitK(pitByMedian[0].d[4])}k.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · eight largest specialties · PLN thousand a year`,
      unit: 'PLN thousand',
      rows: pitByMedian.map((r, k) => ({ label: pitLabel(r.name), sub: pitPeople(r.count.total), value: r.d[4], display: pitK(r.d[4]), highlight: k === 0 })),
      sources: PIT_SRC,
      alt: `Infographic “Median annual PIT amount” for ${PIT_SOURCE.year} in the eight largest specialties: ${pitByMedian.map((r) => `${r.name.toLowerCase()} PLN ${pitK(r.d[4])}k (${pitPeople(r.count.total)})`).join(', ')}. The amount is the sum of income on the tax scale and flat tax and lump-sum revenue before costs. Source: Ministry of Finance, compiled by KR Consulting.`,
    },
    {
      id: 'top-10-percent',
      title: 'Top 10% threshold in PIT',
      titleAccent: `${pitOverMln} of 8 above PLN 1m.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · eight largest specialties · D9 · PLN m a year`,
      unit: 'PLN m',
      rows: pitByD9.map((r) => ({ label: pitLabel(r.name), sub: pitPeople(r.count.total), value: r.d[8], display: pitMln(r.d[8]), highlight: r.d[8] > 1e6 })),
      sources: PIT_SRC,
      alt: `Infographic “Top 10% threshold in PIT” for ${PIT_SOURCE.year} in the eight largest specialties — the amount above which one person in ten reported: ${pitByD9.map((r) => `${r.name.toLowerCase()} PLN ${pitMln(r.d[8])}m`).join(', ')}. The amount is the sum of income on the tax scale and flat tax and lump-sum revenue before costs. Source: Ministry of Finance, compiled by KR Consulting.`,
    },
    {
      id: 'over-a-million',
      title: 'One in ten reported over PLN 1 million',
      titleAccent: `That is the case in ${pitMillion.length} of ${PIT_ROWS.length} specialties.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · top-10% threshold (D9) of the annual PIT amount · PLN m`,
      columns: {
        bars: pitByD9All.map((r) => ({ label: r.name, value: r.d[8] / 1e6, highlight: r.d[8] > 1e6 })),
        yMax: 2.5,
        yTicks: [0, 0.5, 1, 1.5, 2, 2.5].map((v) => ({ v, label: formatEN(v, v % 1 ? 1 : 0) })),
        threshold: { v: 1, label: 'PLN 1m' },
        reference: { v: POLES_MEDIAN_YEARLY / 1e6, label: `Median pay in Poland: ${pitPay}` },
        legend: [`over PLN 1m · ${pitMillion.length} specialties`, `below · ${PIT_ROWS.length - pitMillion.length}`],
        callouts: [
          { index: 0, text: `${pitByD9All[0].name} PLN ${pitMln(pitByD9All[0].d[8])}m` },
          { index: pitIndex('Anestezjologia i intensywna terapia'), text: `Anaesthesiology ${pitMln(pitRow('Anestezjologia i intensywna terapia').d[8])}`, at: 1.45 },
          { index: pitIndex('Medycyna rodzinna'), text: `Family medicine ${pitMln(pitRow('Medycyna rodzinna').d[8])}`, at: 1.45, align: 'start' },
        ],
        list: { head: 'Over PLN 1m, from the highest threshold', items: pitMillion.map((r) => pitLabel(r.name)) },
      },
      sources: PIT_GUS_SRC,
      alt: `Infographic “One in ten reported over PLN 1 million” for ${PIT_SOURCE.year}: a bar chart of the top-10% threshold (D9) of the annual PIT amount in ${PIT_ROWS.length} specialties, from the highest. The threshold exceeds PLN 1 million in ${pitMillion.length} specialties: ${pitMillion.map((r) => `${r.name.toLowerCase()} PLN ${pitMln(r.d[8])}m`).join(', ')}. The lowest threshold is in ${pitByD9All[pitByD9All.length - 1].name.toLowerCase()}, PLN ${pitMln(pitByD9All[pitByD9All.length - 1].d[8])}m. For comparison, an amber line: the median pay in Poland, ${pitPay} a year. The PIT amount is income on the tax scale and flat tax plus lump-sum revenue before costs. ${PIT_ALT_PAY}`,
    },
    {
      id: 'lump-sum-and-tax-scale',
      title: 'Same specialty, two medians',
      titleAccent: `On the lump-sum tax ${pitRatioRange} times higher.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · 8 largest specialties · PLN thousand · lump sum: revenue, scale: income`,
      pairs: {
        legend: ['business on the lump-sum tax', 'tax scale: e.g. employment and contracts'],
        ratioHead: 'times',
        reference: { value: POLES_MEDIAN_YEARLY, label: `Median pay in Poland: ${pitPay}` },
        rows: pitByRatio.map((r) => ({
          label: pitLabel(r.name),
          sub: `${formatEN(r.count.flat)} on lump sum · ${formatEN(r.count.scale)} on scale`,
          a: r.forms.flat[4],
          aDisplay: pitK(r.forms.flat[4]),
          b: r.forms.scale[4],
          bDisplay: pitK(r.forms.scale[4]),
          ratio: `${formatEN(pitFormRatio(r), 1)}×`,
        })),
      },
      sources: PIT_FORMS_SRC,
      alt: `Infographic “Same specialty, two medians” for ${PIT_SOURCE.year} in the eight largest specialties: the median annual amount among people with a business on the lump-sum tax and among people taxed on the tax scale (e.g. employment and contracts of mandate). ${pitByRatio.map((r) => `${r.name}: lump sum PLN ${pitK(r.forms.flat[4])}k (${pitPeople(r.count.flat)}), tax scale PLN ${pitK(r.forms.scale[4])}k (${pitPeople(r.count.scale)}), ${formatEN(pitFormRatio(r), 1)} times more.`).join(' ')} An amber band reaches the median pay in Poland, ${pitPay} a year: the tax-scale medians lie just past it, the lump-sum medians far beyond it. The lump sum counts revenue before costs, the tax scale counts income; the median in each form covers the people who reported it. Sources: Ministry of Finance, compiled by KR Consulting; GUS.`,
    },
    {
      id: 'lump-sum-share-and-median',
      title: 'More lump-sum tax, higher median',
      titleAccent: `Correlation ${formatEN(pitCorr(PIT_ROWS), 2)} across ${PIT_ROWS.length} specialties.`,
      titleAccentTone: 'blue',
      measure: `${PIT_SOURCE.year} · share of people on the lump-sum tax and median annual PIT amount`,
      scatter: {
        xMin: 20,
        xMax: 90,
        yMin: 0,
        yMax: 900,
        xTicks: [20, 30, 40, 50, 60, 70, 80, 90].map((v) => ({ v, label: `${v}%` })),
        yTicks: [0, 300, 600, 900].map((v) => ({ v, label: String(v) })),
        reference: { v: POLES_MEDIAN_YEARLY / 1000, label: `Median pay in Poland: ${pitPay}` },
        xTitle: 'share on the lump-sum tax',
        yTitle: 'median in PIT, PLN thousand',
        points: PIT_ROWS.map((r) => ({ x: pitShare(r) * 100, y: r.d[4] / 1000, tone: PIT_DENTAL.has(r.name) ? ('slate' as const) : ('blue' as const), label: PIT_SCATTER[r.name]?.text, side: PIT_SCATTER[r.name]?.side, labelAt: PIT_SCATTER[r.name]?.labelAt })),
        legend: [
          { tone: 'blue', label: `medical specialties · ${PIT_ROWS.length - PIT_DENTAL.size}` },
          { tone: 'slate', label: `dental · ${PIT_DENTAL.size}` },
        ],
        trend: true,
        note: `Without the dental specialties the correlation is ${formatEN(pitCorr(PIT_ROWS.filter((r) => !PIT_DENTAL.has(r.name))), 2)}. Part of the link comes from the measure itself: for the lump-sum tax the total includes revenue before costs.`,
      },
      sources: PIT_GUS_SRC,
      alt: `Infographic “More lump-sum tax, higher median” for ${PIT_SOURCE.year}: a scatter plot of ${PIT_ROWS.length} specialties. The horizontal axis shows the share of people who paid the lump-sum tax on their business, from ${formatEN(pitShare(pitByShare[0]) * 100, 0)}% (${pitByShare[0].name.toLowerCase()}) to ${formatEN(pitShare(pitByShare[pitByShare.length - 1]) * 100, 0)}% (${pitByShare[pitByShare.length - 1].name.toLowerCase()}); the vertical axis shows the median annual PIT amount. The points follow a rising trend line: correlation ${formatEN(pitCorr(PIT_ROWS), 2)}, and ${formatEN(pitCorr(PIT_ROWS.filter((r) => !PIT_DENTAL.has(r.name))), 2)} without the ${PIT_DENTAL.size} dental specialties. All medians lie above the amber line of the median pay in Poland, ${pitPay} a year. Part of the link comes from the measure itself: for the lump-sum tax the total includes revenue before costs. ${PIT_ALT_PAY}`,
    },
  ],
};

/* ---------- Multiple jobs: the suitcase doctor's calendar ---------- */

const SUITCASE_NAMES: Record<Visit['jgp'], string> = {
  H22: 'therapeutic arthroscopy',
  H33: 'medium lower-limb procedure',
  H21: 'arthroscopic reconstruction',
  H23: 'diagnostic and therapeutic arthroscopy',
};
const suitcaseDate = dateEN(NOTICE_DATE);
const suitcaseVisit = (v: Visit) => formatEN(Math.round(visitValue(v) / 100) * 100);
const suitcaseWeeks: CalendarCell[][] = Array.from({ length: WEEKS }, (_, w) => [
  ...VISITS.map((v, k) => ({ date: String(w * 7 + k + 1), tag: `hospital ${v.hospital}`, what: `${PER_VISIT} × ${SUITCASE_NAMES[v.jgp]}`, amount: `about PLN ${suitcaseVisit(v)}` })),
  { date: `${w * 7 + VISITS.length + 1}–${w * 7 + 7}`, tag: 'no procedures' },
]);
const suitcaseTotal = Math.round(MONTH_VALUE / 1e4) * 10;
const suitcasePoint = formatEN(POINT_PRICE, 2);

const recordM = (n: number) => formatEN(n / 1e6, 2);
const recordTop = RANKING_EN[0];
const recordMonth = Math.max(...MAZOWSZE.map((r) => r.kontrakt));
const recordPlaces = RANKING_EN.map((r) => ({ label: r.city, sub: r.kind, value: r.value, display: recordM(r.value) }));
const recordList = RANKING_EN.map((r, n) => `${n + 1}. ${r.city} (${r.kind}) PLN ${formatEN(r.value)}`);
const records: InfographicSet = {
  route: '/en/data/record-doctor-payments/',
  page: 'Data: Record payments to doctors',
  filePrefix: 'zarobkilekarzy-record-payments',
  locale: 'en',
  also: ['bombki-kalisz'],
  items: [
    {
      id: 'records-podium',
      title: 'The records podium:',
      titleAccent: 'over PLN 4 million for one doctor',
      titleAccentTone: 'blue',
      measure: `${RANKING_EN.length} known amounts over PLN 2m, one per hospital · PLN million, 2025`,
      podium: { places: recordPlaces },
      sources: 'Sources: hospitals’ replies to Watchdog Polska, Marshal’s Office in Poznań, Interia, WP',
      alt: `Infographic “The records podium: over PLN 4 million for one doctor”. The highest known pay of one doctor in a hospital for 2025, all known amounts over PLN 2 million, one from each hospital: ${recordList.join(', ')}. The first three stand on a podium with trophies; the height of each step corresponds to the amount. This is a list of disclosed amounts, not of all amounts; some sources do not say whether they are gross.`,
    },
    {
      id: 'one-doctor-one-year',
      title: 'One doctor. One hospital. One year.',
      measure: 'highest known pay · regional hospital in Kalisz, 2025',
      poster: {
        display: recordM(recordTop.value),
        prefix: 'PLN',
        unit: 'million',
        facts: [
          { display: `PLN ${formatEN(recordTop.value / 12)}`, label: `a month on average; highest disclosed single-month contract: PLN\u00a0${formatEN(recordMonth)}` },
          { display: `PLN ${formatEN(recordTop.value / 365)}`, label: 'a day on average, weekends and public holidays included' },
          { display: `PLN ${formatEN(BASE.amount)}`, label: 'the average wage in Poland, gross — for a whole month' },
        ],
        next: { heading: 'Next hospitals · PLN million, 2025', places: recordPlaces.slice(1) },
      },
      sources: 'Sources: Marshal’s Office in Poznań, hospitals via Watchdog Polska, Interia, WP, Rynek Zdrowia, GUS · Kalisz: all contracts, not stated if gross; averages: our calculation',
      alt: `Infographic “One doctor. One hospital. One year.” with a single large number: PLN ${recordM(recordTop.value)} million. It is the highest known pay of a doctor for 2025, at the regional hospital in Kalisz, exactly PLN ${formatEN(recordTop.value, 2)} from an employment contract and a B2B contract combined; the source does not say whether it is gross. On average PLN ${formatEN(recordTop.value / 12)} a month — more than the highest disclosed contract for a single month (PLN ${formatEN(recordMonth)}) — and PLN ${formatEN(recordTop.value / 365)} a day, weekends and public holidays included. The average wage in Poland in 2025 was PLN ${formatEN(BASE.amount, 2)} gross a month. Below, the next known amounts over PLN 2 million for 2025, one per hospital: ${recordList.slice(1).join(', ')}.`,
    },
  ],
};

// grafika świąteczna — jak po polsku, poza listą na /en/media/
const KALISZ_WARDS = [['neurosurgery'], ['cardiology'], ['neurosurgery'], ['obstetrics and', 'gynaecology']];
const kaliszSum = KALISZ_2025.amounts.reduce((a, b) => a + b, 0);
const kaliszCount = KALISZ_2025.amounts.length;
const kaliszFirst = KALISZ_2025.amounts.filter((v) => v > KALISZ_2025.regionNext).length;
const kaliszBaubles: InfographicSet = {
  route: '/en/data/record-doctor-payments/',
  page: 'Data: Record payments to doctors',
  filePrefix: 'zarobkilekarzy-record-payments',
  locale: 'en',
  items: [
    {
      id: 'baubles-from-kalisz',
      single: true,
      formats: ['pion'],
      title: 'Baubles from Kalisz.',
      titleAccent: 'Each worth over a million zlotys.',
      titleAccentTone: 'blue',
      measure: `Regional hospital · ${kaliszCount} doctors · pay for 2025`,
      baubles: {
        items: KALISZ_2025.amounts.map((value, k) => ({
          value,
          display: recordM(value),
          ward: KALISZ_WARDS[k],
          note: [['highest disclosed', 'yearly pay in Poland'], ['second-highest', 'disclosed in Poland']][k],
        })),
        unit: 'PLN m',
        wish: 'Have a transparent Christmas.',
        records: [
          { display: `PLN ${f1(kaliszSum / 1e6)}m`, text: `in total for ${kaliszCount} doctors in one year` },
          { display: `${kaliszCount} of ${KALISZ_2025.regionOverMillion}`, text: `doctors paid over a million in ${KALISZ_2025.regionUnits}\u00a0facilities run by the Wielkopolska region` },
          { display: `Places 1–${kaliszFirst}`, text: `the four highest amounts in those ${KALISZ_2025.regionUnits}\u00a0facilities` },
        ],
      },
      sources: 'Sources: Marshal’s Office of the Wielkopolska Region, reply to a councillor, 9 July 2026; Latarnik Kaliski, 24 December 2026; places in Poland: disclosed amounts for 2025, as of 22 December 2026 · B2B contract, or employment and B2B contracts combined; not stated if gross · bauble area matches the amount',
      alt: `Christmas infographic “Baubles from Kalisz. Each worth over a million zlotys.” ${kaliszCount} baubles hang from a spruce branch, one for each doctor at the regional hospital in Kalisz paid over PLN 1 million for 2025; the area of a bauble corresponds to the amount. The four highest: ${KALISZ_2025.amounts.slice(0, 4).map((v, k) => `PLN ${formatEN(v, 2)} (${KALISZ_WARDS[k].join(' ')})`).join(', ')}. The first two are the highest disclosed yearly amounts in Poland for 2025. The others: PLN ${KALISZ_2025.amounts.slice(4).map((v) => recordM(v)).join('; ')} million. In total PLN ${f1(kaliszSum / 1e6)} million. In the ${KALISZ_2025.regionUnits} facilities run by the Wielkopolska region, ${KALISZ_2025.regionOverMillion} doctors were paid over a million zlotys, ${kaliszCount} of them in Kalisz, including the four highest amounts. Some doctors have only a B2B contract, some an employment contract and a B2B contract combined; the document does not say whether the amounts are gross.`,
    },
  ],
};

// rekordy godzin — jak po polsku
const HOURS_HOSPITAL: Record<HoursRecord['id'], [city: string, kind: string]> = {
  braniewo: ['Braniewo', 'county hospital'],
  bielsk: ['Bielsk Podlaski', 'county hospital'],
  polsat: ['Not named', 'hospital in a Polsat report'],
  sosnowiec: ['Sosnowiec', 'city hospital'],
  ostrowiec: ['Ostrowiec Św.', 'county hospital'],
  warszawa: ['Warsaw', 'city hospital'],
};
const hoursPlaces = HOURS_RECORDS.map((r) => {
  const [label, kind] = HOURS_HOSPITAL[r.id];
  return { label, sub: `${kind}${r.year ? ` · ${r.year}` : ''}`, value: r.hours, display: formatEN(r.hours) };
});
const hoursTop = HOURS_RECORDS[0];
const hoursDay = formatEN(hoursTop.hours / DAYS_2024, 1);
const hoursList = hoursPlaces.map((x, n) => `${n + 1}. ${x.label} (${x.sub.replace(' ·', ',')}) ${x.display}`);
const hoursNote = 'These are hours reported in documents, not confirmed working time: some may have been counted in several places at once, for example in Braniewo and Bielsk Podlaski. The hospital in the Polsat News report first gave 7,161 hours and corrected the figure to 5,345 after reporters asked; the source does not give the year.';

const multipleJobs: InfographicSet = {
  route: '/en/mechanisms/multiple-jobs-parallel-contracts/',
  page: 'Mechanism: Multiple jobs and parallel contracts',
  filePrefix: 'zarobkilekarzy-multiple-jobs',
  locale: 'en',
  items: [
    {
      id: 'suitcase-doctor',
      title: 'The suitcase doctor arrives, operates and leaves.',
      titleAccent: 'Aftercare stays behind.',
      titleAccentTone: 'blue',
      measure: `Model example · orthopaedic surgeon · four county hospitals · ${WEEKS} weeks`,
      calendar: {
        head: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri–Sun'],
        weeks: suitcaseWeeks,
        quote: { text: '“I wouldn’t choose a facility where the surgeon turns up once a week”', by: '— president of the Association of Polish Surgeons in an NFZ notice' },
        figures: [
          { display: String(PROCEDURES), unit: 'procedures', label: 'in four hospitals, each once a week' },
          { display: String(suitcaseTotal), unit: 'PLN thousand', label: 'roughly their value in the NFZ tariff: hospitals’ revenue, not the doctor’s pay', accent: true },
          { display: '0', unit: 'on-call shifts', label: 'aftercare and complications are left to the ward staff' },
        ],
      },
      sources: `Model: ${PER_VISIT} procedures per visit · values from the NFZ JGP catalogue (order ${JGP_ORDER}), 1 point is about PLN ${suitcasePoint} · NFZ notice of ${suitcaseDate}`,
      alt: `Infographic in the form of a calendar: “The suitcase doctor arrives, operates and leaves. Aftercare stays behind.” A model example, not a specific case: over ${WEEKS} weeks an orthopaedic surgeon tours four county hospitals, visiting each once a week and performing ${PER_VISIT} procedures: ${VISITS.map((v) => `hospital ${v.hospital} — ${SUITCASE_NAMES[v.jgp]} (group ${v.jgp}, ${formatEN(v.points)} points), about PLN ${suitcaseVisit(v)} per visit`).join('; ')}. No procedures from Friday to Sunday. In total ${PROCEDURES} procedures, ${formatEN(MONTH_POINTS)} points, or about PLN ${suitcaseTotal} thousand in the NFZ tariff — hospitals’ revenue, not the doctor’s pay. Zero on-call shifts: aftercare and complications are left to the ward staff. Quote from the president of the Association of Polish Surgeons in an NFZ notice: “I wouldn’t choose a facility where the surgeon turns up once a week”. Point values from the JGP catalogue (order of the NFZ President ${JGP_ORDER}); the conversion at about PLN ${suitcasePoint} per point is an estimate, because the point price depends on the hospital’s contract. Definition of a suitcase doctor: NFZ notice of ${suitcaseDate}.`,
    },
    {
      id: 'hours-podium',
      title: 'The hours podium:',
      titleAccent: `${formatEN(hoursTop.hours)} in a year that had ${formatEN(HOURS_2024)}`,
      titleAccentTone: 'blue',
      measure: 'One doctor’s hours in one hospital in a year · some may overlap',
      podium: {
        places: hoursPlaces.map((x, n) => (n < 3 ? x : { ...x, sub: x.sub.replace(' hospital', '') })),
        facts: [
          { display: formatEN(HOURS_2024), label: 'hours in the whole of 2024, nights included' },
          { display: formatEN(FULL_TIME_2024), label: 'hours in a full-time job in Poland in 2024' },
        ],
      },
      sources: 'Sources: Interia, Bielsk.eu, Polsat News, TVN24, naOSTRO.info, TVN Warszawa · full-time hours: our calculation under the Labour Code',
      alt: `Infographic “The hours podium: ${formatEN(hoursTop.hours)} in a year that had ${formatEN(HOURS_2024)}”. The highest known numbers of hours of one doctor in one hospital in a year: ${hoursList.join('; ')}. The first three stand on a podium with trophies; the height of each step corresponds to the number of hours. For comparison: the whole of 2024 had ${formatEN(HOURS_2024)} hours, and a full-time job in Poland that year came to ${formatEN(FULL_TIME_2024)} hours (our calculation). ${hoursNote}`,
    },
    {
      id: 'one-doctor-hours',
      title: 'One doctor. One hospital. One year.',
      measure: 'highest known number of hours · county hospital in Braniewo, 2024',
      poster: {
        display: formatEN(hoursTop.hours),
        unit: 'hours',
        facts: [
          { display: `${hoursDay} hours`, label: 'a day on average, and a day has 24. Some hours may overlap' },
          { display: `${formatEN(HOURS_2024)} hours`, label: 'in the whole of 2024, nights and holidays included' },
          { display: `${formatEN(FULL_TIME_2024)} hours`, label: 'in a full-time job in Poland in 2024' },
        ],
        next: {
          heading: 'Next hospitals · hours a year',
          places: hoursPlaces.slice(1).map((x) => ({ ...x, sub: x.sub.replace('hospital in a Polsat report', 'via Polsat News').replace(' hospital', '') })),
        },
      },
      sources: 'Sources: Interia, Bielsk.eu, Polsat News, TVN24, naOSTRO.info, TVN Warszawa · average and full-time hours: our calculations',
      alt: `Infographic “One doctor. One hospital. One year.” with a single large number: ${formatEN(hoursTop.hours)} hours. That is how many were reported for 2024 for one doctor at the county hospital in Braniewo. On average it is ${hoursDay} hours a day, and a day has 24 (our calculation). The whole of 2024 had ${formatEN(HOURS_2024)} hours, and a full-time job in Poland that year came to ${formatEN(FULL_TIME_2024)} hours (our calculation). Below, the next hospitals: ${hoursList.slice(1).join('; ')}. ${hoursNote}`,
    },
  ],
};

// puste rezydentury w sesjach jesiennych — jak po polsku: przyjęte i wszystkie, miejsca pozarezydenckie w podpisie sesji
const specPct = (a: number, b: number) => Math.round((100 * a) / b);
const specEmpty = SPEC_RES_TOTAL.offered - SPEC_RES_TOTAL.filled;
const emptyPlaces: InfographicSet = {
  route: '/en/analysis/empty-specialist-training-places/',
  page: 'Analysis: Why specialist training places remain empty',
  filePrefix: 'zarobkilekarzy-en',
  locale: 'en',
  items: [
    {
      id: 'empty-residency-places',
      title: 'One in three residency places stays empty',
      titleAccent: `In five rounds, ${formatEN(specEmpty)} of ${formatEN(SPEC_RES_TOTAL.offered)}.`,
      titleAccentTone: 'blue',
      measure: 'autumn sessions · residency places and admissions (after two stages)',
      pairs: {
        legend: ['residency places taken', 'all residency places'],
        ratioHead: 'filled',
        rows: SPEC_SESSIONS.map((x) => ({
          label: sessionEn(x.label),
          sub: `non-residency: ${formatEN(x.nonResidency.filled)} of ${formatEN(x.nonResidency.offered)} (${specPct(x.nonResidency.filled, x.nonResidency.offered)}%)`,
          a: x.residency.filled,
          aDisplay: formatEN(x.residency.filled),
          b: x.residency.offered,
          bDisplay: formatEN(x.residency.offered),
          ratio: `${specPct(x.residency.filled, x.residency.offered)}%`,
        })),
      },
      sources: 'Sources: CMKP (2025–2026), Rynek Zdrowia (2022), Puls Medycyny (2023–2024) · our calculations · without the additional stage',
      alt: `Infographic “One in three residency places stays empty”: in five autumn recruitment rounds for specialist training (2022–2026), ${formatEN(specEmpty)} of ${formatEN(SPEC_RES_TOTAL.offered)} residency places remained empty. ${SPEC_SESSIONS.map((x) => `${sessionEn(x.label)}: ${formatEN(x.residency.filled)} of ${formatEN(x.residency.offered)} residency places taken (${specPct(x.residency.filled, x.residency.offered)}%), non-residency places ${formatEN(x.nonResidency.filled)} of ${formatEN(x.nonResidency.offered)} (${specPct(x.nonResidency.filled, x.nonResidency.offered)}%).`).join(' ')} Figures after two stages of recruitment, without the additional stage. Sources: CMKP, Rynek Zdrowia, Puls Medycyny; our calculations.`,
    },
  ],
};

/* ---------- Szpital w Suchej Beskidzkiej — jak po polsku ---------- */

const suchaM = (v: number, d = 1) => formatEN(v / 1e6, d);
const suchaTrip = (year: number) => `PLN\u00a0${formatEN(SUCHA_TRIPS.find((t) => t.year === year)!.value)}`;
const suchaLast = SUCHA_DEBT[SUCHA_DEBT.length - 1];
const suchaPlateau = suchaDebtRange(2021, 2024);

const sucha: InfographicSet = {
  route: '/en/media/',
  slug: 'sucha-beskidzka',
  page: 'Media resources: graphic with sources',
  filePrefix: 'zarobkilekarzy-sucha-beskidzka',
  locale: 'en',
  items: [
    {
      id: 'trips',
      single: true,
      title: 'Trips above water.',
      titleAccent: 'Debt below.',
      titleAccentTone: 'blue',
      measure: `Hospital in Sucha Beskidzka · ${dateEN(SUCHA_AS_OF)}`,
      depth: {
        palms: [
          {
            value: TRIPS_TOTAL,
            pre: 'about PLN',
            display: suchaM(TRIPS_TOTAL),
            unit: 'm',
            label: 'for staff trips',
            detail: `2021: ${suchaTrip(2021)}, 2026: ${suchaTrip(2026)}, for\u00a02027 so far ${suchaTrip(2027)}`,
          },
          {
            value: SUCHA_PAY.max,
            pre: 'PLN',
            display: suchaM(SUCHA_PAY.max, 2),
            unit: 'm',
            label: 'for one doctor in 2025',
            detail: `B2B contract; median PLN\u00a0${formatEN(SUCHA_PAY.median)}, over PLN\u00a0500,000: ${SUCHA_PAY.over500k} of ${SUCHA_PAY.doctors} doctors`,
          },
        ],
        mark: { value: SUCHA_OVERDUE.jul2026, pre: 'PLN', display: suchaM(SUCHA_OVERDUE.jul2026), unit: 'm', text: `overdue in July 2026; in December 2025 it was PLN ${suchaM(SUCHA_OVERDUE.dec2025)}m` },
        total: { pre: 'PLN', display: suchaM(suchaLast.value), unit: 'm', text: `hospital liabilities at\u00a0the\u00a0end of ${suchaLast.year}` },
        levels: [
          { value: suchaDebt(2018), label: 'liabilities at the end of 2018', display: `PLN ${suchaM(suchaDebt(2018))}m` },
          { value: suchaDebt(2019), label: 'end of 2019', display: `PLN ${suchaM(suchaDebt(2019))}m` },
          { value: suchaDebt(2020), label: 'end of 2020', display: `PLN ${suchaM(suchaDebt(2020))}m` },
          { value: suchaPlateau[1], label: 'end of each year 2021–2024', display: `PLN ${suchaM(suchaPlateau[0])}–${suchaM(suchaPlateau[1])}m` },
          { value: suchaLast.value, label: `end of ${suchaLast.year}`, display: `PLN ${suchaM(suchaLast.value)}m` },
        ],
        notes: [
          { q: 'Who pays?', a: `Hospital: the staff social fund (about PLN\u00a0${formatEN(SOCIAL_FUND_2026)} in 2026) and participants. County head: the fund cannot repay debts.` },
          { q: 'Who went?', a: `Hospital: any of the approx.\u00a0${SUCHA_EMPLOYEES} staff on employment contracts can sign up. **It did not say how many doctors went.**` },
        ],
        scale: 'Palm trunks and water depth share one scale. Trips: contract value with participants’ payments, preliminary list by Konrad Krajewski (Nowa\u00a0Nadzieja party).',
      },
      sources: 'Sources: hospital, Watchdog Polska, medonet.pl, radiokrakow.pl, wp.pl, se.pl, beskidzka24.pl',
      links: SUCHA_SOURCES.map(({ labelEn, href }) => ({ label: `${labelEn} (in Polish)`, href })),
      alt: `Infographic “Trips above water. Debt below.” about the hospital in Sucha Beskidzka, as of ${dateEN(SUCHA_AS_OF)}. Two islands with palm trees above the water and successive levels of liabilities below it, all on one scale. Staff trips: contracts worth about PLN ${suchaM(TRIPS_TOTAL)} million, year by year: ${SUCHA_TRIPS.map((t) => `${t.year}: PLN ${formatEN(t.value)}`).join(', ')} (for 2027 one contract so far); this is the value of contracts including participants’ payments, according to a preliminary list by Konrad Krajewski of the Nowa Nadzieja party. The highest pay of one doctor in 2025: PLN ${formatEN(SUCHA_PAY.max)} on a B2B contract; the median was PLN ${formatEN(SUCHA_PAY.median)}, and ${SUCHA_PAY.over500k} of ${SUCHA_PAY.doctors} doctors received more than PLN 500,000. Overdue liabilities: PLN ${suchaM(SUCHA_OVERDUE.jul2026)} million in July 2026, PLN ${suchaM(SUCHA_OVERDUE.dec2025)} million in December 2025. Liabilities at the end of the year: ${SUCHA_DEBT.map((x) => `${x.year}: PLN ${suchaM(x.value)} million`).join(', ')}. The hospital says the trips are paid for by the staff social fund (about PLN ${formatEN(SOCIAL_FUND_2026)} in 2026) and by participants, and that any of its approx. ${SUCHA_EMPLOYEES} staff on employment contracts can sign up; it did not say how many doctors went. The county head says the fund must not be used to repay debt.`,
    },
  ],
};

export const infographicSetsEn: Record<string, InfographicSet> = {
  'sucha-beskidzka': sucha,
  'puste-miejsca-specjalizacyjne': emptyPlaces,
  'dochody-w-pit': doctorIncomeTax,
  'zarobki-pielegniarek': nursesPay,
  'ustawa-podwyzkowa': minimumPayAct,
  kraje: countries,
  'studia-lekarskie': studiaLekarskie,
  'specjalizacja-lekarska': specjalizacja,
  'film-doba': filmDoba,
  'nil-a-kontrakty-lekarskie': nil,
  'odpowiedzialnosc-zawodowa-lekarzy': odpowiedzialnosc,
  'english-division': englishDivision,
  'ciecie-limitow-na-medycyne': cuttingPlaces,
  'lekarze-ze-wschodu': doctorsOutsideEu,
  'budzet-nfz': kolejki,
  'zadluzenie-szpitali': zadluzenie,
  'pielegniarstwo-w-polsce': pielegniarstwo,
  'odsiew-na-medycynie': odsiew,
  'wizyty-prywatne-kolejka-cena': wizytyPrywatne,
  'ai-w-medycynie-2026': ai,
  'reglamentacja-dostepu': reglamentacja,
  'dlaczego-brakuje-lekarzy': shortOfDoctors,
  'zadowolenie-z-ochrony-zdrowia': satisfaction,
  'rozklad-wynagrodzen': rozklad,
  wieloetatowosc: multipleJobs,
  rekordy: records,
  'bombki-kalisz': kaliszBaubles,
};
