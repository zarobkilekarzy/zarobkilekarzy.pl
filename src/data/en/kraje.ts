/**
 * Wersja angielska modułu src/data/kraje.ts (hub /en/countries/ i teksty o krajach): te same liczby, źródła i reguły
 * (importowane), tu tylko angielskie napisy — nazwy krajów, etykiety i zastrzeżenia miar, opisy `model` i `openness`,
 * noty krajów spoza Eurostatu i teksty porównawcze. Brak napisu dla nowego kraju albo miary to błąd typecheck
 * (rekordy po `CountryCode` / `MetricKey`); kraj, który w module polskim dostał opis, a tutaj go nie ma, wywraca build.
 */
import {
  COUNTRIES, METRICS, OECD_NOTE_PL, TOPIC_TEXTS, cellNote, country, metricValue,
  type Country, type CountryCode, type Metric, type MetricKey,
} from '@/data/kraje';
import { transparencyEn } from '@/data/en/swiat/jawnosc';
import { formatEN } from '@/lib/format';
import type { CompareTable } from '@/types';

export { OECD_NOTE_PL, metricValue, type CountryCode, type MetricKey } from '@/data/kraje';

/** Adres angielskiego hubu (okruszki tłumaczeń — src/lib/hubs.ts). */
export const COUNTRIES_HUB_EN = { label: 'Countries', href: '/en/countries/' };

const METRIC_TEXT: Record<MetricKey, { label: string; short: string; guardrail?: string; source?: string }> = {
  healthGdp: { label: 'Health spending as % of GDP', short: '% of GDP' },
  perCapitaPps: { label: 'Per inhabitant, adjusted for price differences (PPS)', short: 'Per inhabitant (PPS)', guardrail: 'PPS is an artificial unit with the same purchasing power everywhere, not the euro.' },
  perCapitaEur: { label: 'Per inhabitant, in euro', short: 'Per inhabitant (euro)' },
  publicShare: { label: 'Share of public money and compulsory contributions', short: 'Public' },
  oopShare: { label: 'Share of out-of-pocket spending by patients', short: 'Out of pocket', guardrail: 'Excludes premiums for voluntary insurance (a separate item, HF2).' },
  doctors: { label: 'Practising doctors per 100,000 inhabitants', short: 'Doctors per 100,000', guardrail: 'People, not full-time equivalents: doctors working with patients, not everyone licensed to practise.' },
  unmet: { label: 'Went without a medical examination because of cost, distance or waiting list', short: 'Unmet need', guardrail: 'Self-reported in the EU-SILC survey (aged 16+), not a measurement of waiting lists.' },
  unmetCost: { label: 'Went without a medical examination because of cost', short: '…because of cost' },
  unmetWait: { label: 'Went without a medical examination because of waiting list', short: '…because of waiting list' },
  lifeExp: { label: 'Life expectancy at birth, in years (Eurostat, 2024)', short: 'Life expectancy', guardrail: 'Depends on lifestyle and wealth, not only on healthcare.' },
  treatable: { label: 'Deaths from treatable causes per 100,000 inhabitants', short: 'Treatable mortality', guardrail: 'Deaths before the age of 75 that timely, good treatment could have prevented; age-standardised rate. The lower, the better.' },
  paySpecialistSalaried: { label: 'Salaried specialist relative to the average wage', short: 'Specialist, salaried', guardrail: 'Pay under an employment contract, without income from civil-law contracts or private practice.' },
  paySpecialistSelf: { label: 'Self-employed specialist relative to the average wage', short: 'Specialist, self-employed', guardrail: 'Income from practice, not a salary. The OECD has no data for Poland.' },
  payGpSelf: { label: 'Self-employed family doctor relative to the average wage', short: 'Family doctor, self-employed' },
  satOecd: { label: 'Satisfied with the availability of quality healthcare where they live (OECD / Gallup, 2024)', short: 'Satisfied with availability' },
  satStada: { label: 'Satisfied with the public healthcare system (STADA, 2026)', short: 'Satisfied with the system' },
  satIpsos: { label: 'Quality of care index from five questions (Ipsos, 2026)', short: 'Quality index' },
};

/** Miary z angielskimi napisami; liczby, skale i adresy źródeł z modułu polskiego. */
export const METRICS_EN = Object.fromEntries(
  (Object.keys(METRICS) as MetricKey[]).map((key) => {
    const { guardrail: _pl, ...metric } = METRICS[key];
    const text = METRIC_TEXT[key];
    return [key, { ...metric, label: text.label, short: text.short, ...(text.guardrail && { guardrail: text.guardrail }) }];
  }),
) as Record<MetricKey, Metric>;

interface CountryText {
  name: string;
  model?: string;
  openness?: string;
  /** nota kraju spoza Eurostatu (`alt.note`) */
  note?: string;
  /** nazwy źródeł `alt.sources` po angielsku, w tej samej kolejności */
  sources?: string[];
  /** zdanie `alt.scope` (kraj częściowo spoza Eurostatu) */
  scope?: string;
  /** kraj poza statystykami (`outsideStats` w data/kraje.ts): te same dwie liczby na kafel i nota pod kaflami */
  outsideStats?: Country['outsideStats'];
}

const OECD_SHA_EN = 'OECD, System of Health Accounts (2024)';

const COUNTRY_TEXT: Record<CountryCode, CountryText> = {
  PL: {
    name: 'Poland',
    model: 'A single public payer (the NFZ) and an income-based contribution; services are contracted with facilities.',
  },
  BE: {
    name: 'Belgium',
    model: 'Compulsory insurance through seven sickness funds; doctors are paid for each service according to a public fee schedule.',
    openness: 'The tariff status of every doctor and average payments by specialty are public. We found no publication of the total for an individual doctor.',
  },
  FR: {
    name: 'France',
    model: 'A single public fund with a budget voted by parliament; complementary insurance covers the rest of the cost.',
    openness: 'The tariff sector of every doctor and doctors’ incomes by specialty are public. We found no publication of the total for an individual doctor.',
  },
  CZ: {
    name: 'Czechia',
    model: 'Seven funds and a 13.5% contribution; the state pays for more than half of the insured, and rates are negotiated every year.',
    openness: 'Contracts between funds and facilities must be published or they do not take effect. An office will give the pay of an individual doctor only where an overriding public interest is shown.',
  },
  DE: {
    name: 'Germany',
    model: '93 statutory funds and separate private insurance; the funds’ money is divided among doctors by their own self-governing body.',
    openness: 'Pay scales, fee schedules and the remuneration of fund boards are public. The earnings of an individual doctor are not published.',
  },
  AT: {
    name: 'Austria',
    model: 'An assigned fund, contracted doctors and a growing group of doctors without a contract, whom the patient pays directly.',
    openness: 'Doctors’ incomes were calculated from tax data without names, and hospital pay scales are public. The state does not know the prices charged in non-contracted practices.',
  },
  SE: {
    name: 'Sweden',
    model: 'No funds: 21 regions pay for treatment from their own tax, and doctors are salaried.',
    openness: 'The pay of every regional employee is a public document on request, and waiting times are published every month. Pay in private companies paid by the region is not visible.',
  },
  DK: {
    name: 'Denmark',
    model: 'Treatment paid from taxes and free for the patient; regions run the hospitals, family doctors have their own practices.',
    openness: 'An agency publishes doctors’ ties to industry by name with the annual amount, and the pay of a public employee can be obtained on request. Payments to individual practices are not visible.',
  },
  NL: {
    name: 'Netherlands',
    model: 'A compulsory policy with private insurers, who must accept everyone; the state defines the benefits package.',
    openness: 'The remuneration of hospital boards is published by name by law, and hospitals report waiting times every two weeks. The cap and the publication do not cover self-employed specialists.',
  },
  HU: {
    name: 'Hungary',
    model: 'A single public payer and state hospitals; hospital doctors’ pay is set by a table in an act.',
    openness: 'A patient can check their place on the waiting list for surgery, and the doctors’ pay table is in an act. The earnings of individual doctors and permissions for additional work are not visible.',
  },
  IT: {
    name: 'Italy',
    model: 'A national health service financed from taxes and run by the regions.',
    openness: 'Every year the government reports to parliament on doctors’ private practice in public hospitals, and the remuneration of heads of department is published — without the amounts from private practice. A doctor’s total income is not visible.',
  },
  ES: {
    name: 'Spain',
    model: 'A national health system financed from taxes and run by 17 autonomous communities.',
    openness: 'Permissions to combine public and private work are public by law, and waiting lists are published every six months for each region. Doctors’ earnings remain protected.',
  },
  // pozostałe kraje Unii: tylko liczby, bez opisu systemu
  BG: { name: 'Bulgaria' },
  HR: { name: 'Croatia' },
  CY: { name: 'Cyprus' },
  EE: { name: 'Estonia' },
  FI: { name: 'Finland' },
  GR: { name: 'Greece' },
  IE: { name: 'Ireland' },
  LT: { name: 'Lithuania' },
  LU: { name: 'Luxembourg' },
  LV: { name: 'Latvia' },
  MT: { name: 'Malta' },
  PT: { name: 'Portugal' },
  RO: { name: 'Romania' },
  SK: { name: 'Slovakia' },
  SI: { name: 'Slovenia' },
  GB: {
    name: 'United Kingdom',
    model: 'Treatment paid from taxes and free for the patient; hospital doctors are on national pay scales.',
    openness: 'Waiting lists in every hospital are published every month, and every practice gives the average earnings of its doctors. The earnings of an individual hospital doctor are not visible.',
    sources: [OECD_SHA_EN, 'OECD, country note: United Kingdom'],
    note: 'United Kingdom: spending according to the OECD health accounts for 2024; doctors, unmet need, life expectancy and deaths from treatable causes from the OECD country note.',
  },
  CH: {
    name: 'Switzerland',
    model: 'A compulsory policy with one of 34 insurers; the premium is per person, not per income, and the cantons subsidise premiums and cover at least 55% of the cost of inpatient treatment.',
    openness: 'The register shows the licences of every doctor, and the costs and outcomes of every hospital are published by law. The incomes of individual doctors and the reasons for disciplinary penalties are not visible.',
  },
  NO: {
    name: 'Norway',
    model: 'No funds: the state owns hospitals through four regional health authorities, and municipalities and national insurance pay GPs; patients pay per visit up to an annual cap.',
    openness: 'Every taxpayer’s net income, doctors included, is public on the tax list, and waiting times and the share treated after the deadline are published for the country, the regions and the hospital trusts. How much of a doctor’s income is public money is not visible.',
    sources: [OECD_SHA_EN, 'Statistics Norway (SSB), health accounts, table 10812'],
    note: 'Norway: doctors, unmet need, life expectancy and deaths from treatable causes from Eurostat, as for EU countries. Eurostat has Norway’s spending only up to 2022, so the % of GDP and the share of public sources come from the OECD health accounts for 2024 (an OECD estimate), and the share of out-of-pocket spending from Statistics Norway’s health accounts for 2023.',
    scope: 'Norway: spending according to the OECD and Statistics Norway, because Eurostat has it only up to 2022.',
  },
  CA: {
    name: 'Canada',
    model: 'Thirteen public plans of the provinces and territories; a visit to a doctor and hospital care are free of charge, and doctors are paid per service.',
    openness: 'British Columbia publishes payments from its plan by name, and the whole country measures waiting times for surgery to one definition. Nobody adds up the totals from different public sources.',
    sources: [OECD_SHA_EN, 'OECD, country note: Canada'],
    note: 'Canada: spending according to the OECD health accounts for 2024; the other measures from the OECD country note.',
  },
  US: {
    name: 'USA',
    model: 'Many payers: insurers chosen by employers and the public programmes Medicare and Medicaid; 7.9% of residents have no insurance.',
    openness: 'Medicare payments to every doctor and industry payments are published by name. Payments by private insurers and total income are not visible.',
    sources: [OECD_SHA_EN, 'OECD, country note: United States'],
    note: 'USA: spending according to the OECD health accounts for 2024. The share of public sources is an estimate: the sum of government schemes (27.4%) and compulsory public insurance (23.1%). The OECD gives 83.1% for the USA because it adds compulsory private insurance (32.6%), that is, employer-sponsored policies — a category that hardly exists in Europe. There is no comparable measurement of unmet need for the USA.',
  },
  TW: {
    name: 'Taiwan',
    model: 'A single public payer, a global budget and point-based pricing of services.',
    openness: 'The patient receives a bill for every visit, and hospital reports are public. Taiwan does not publish the earnings of individual doctors.',
    sources: [
      'Ministry of Health and Welfare of Taiwan, National Health Expenditure 2024',
      'Ministry of Health and Welfare of Taiwan, medical personnel statistics',
      'Ministry of the Interior of Taiwan, life tables',
    ],
    note: 'Taiwan: data from Taiwanese government bodies — current expenditure for 2024 (excluding investment), licensed doctors of Western medicine in 2024, life expectancy in 2025. Out-of-pocket spending is counted more broadly than in Europe (including over-the-counter medicines and supplements), so the 39.9% share is overstated relative to the other countries. Taiwan does not publish deaths from treatable causes.',
  },
  JP: {
    name: 'Japan',
    model: 'Universal insurance through more than 3,200 insurers — municipal, employer-based and a scheme for people aged 75 and over; a single national fee schedule and a 30% co-payment at every visit.',
    openness: 'The ministry publishes the average pay of doctors and hospital directors by type of hospital, and the prefecture makes the financial statements of a hospital run by a medical corporation available to anyone. The pay of individual doctors is not visible.',
    sources: [OECD_SHA_EN, 'OECD Health Statistics: practising doctors', 'OECD Health Statistics: life expectancy', 'OECD Health Statistics: deaths from treatable causes'],
    note: 'Japan: spending according to the OECD health accounts for 2024; doctors (2024), life expectancy (2024, OECD estimate for both sexes combined) and deaths from treatable causes (2023) from the OECD Health Statistics database. There is no comparable measurement of unmet need for Japan.',
  },
  SG: {
    name: 'Singapore',
    model: 'The state subsidises treatment in public hospitals, and residents pay the rest of the bill from a compulsory savings account, compulsory insurance against large bills or out of pocket.',
    openness: 'The ministry publishes typical bills for procedures in public and private hospitals and the waiting time for admission from the emergency departments of public hospitals. The financial statements of the public hospital groups are not published — they are only in the companies register.',
    sources: [
      'WHO, Global Health Expenditure Database',
      'Singapore Medical Council, Annual Report 2025',
      'Singapore Department of Statistics, life tables 2024–2025',
    ],
    note: 'Singapore: spending according to the WHO database for 2024, compiled with the same health accounts method (SHA) as Eurostat and the OECD. The share of public sources is an estimate: spending by the government and compulsory insurance (58.6%) plus the compulsory MediSave savings accounts (3.9% in 2023, December 2025 edition of the database). Doctors with a valid practising certificate at the end of 2025; life expectancy of citizens and permanent residents in 2025 (preliminary data). There are no data on deaths from treatable causes and no comparable measurement of unmet need for Singapore.',
  },
  CU: {
    name: 'Cuba',
    model: 'The state owns the facilities, employs the doctors and pays for care; treatment of residents is free by law and private medical practice is banned.',
    openness: 'The ministry publishes an extensive statistical yearbook, and doctors’ pay scales are in the official gazette. There are no regular data on waiting lists, the availability of medicines or how money from missions abroad is divided.',
    outsideStats: {
      tile: [{ value: '10.03%', label: 'of GDP on health' }, { value: '19.9%', label: 'out of pocket' }],
      note: 'The figures for Cuba (WHO, 2024) are given as a curiosity, not for comparison. Cuba is not in the chart, the tables or the comparison tool: it is not covered by Eurostat or the OECD, and most of the data come from its ministry of health, without independent confirmation.',
    },
  },
  EU: { name: 'EU-27' },
};

// kraj, który w module polskim ma opis albo notę, musi mieć je także tutaj — inaczej strona EN pokazałaby pustą komórkę
for (const c of COUNTRIES) {
  const text = COUNTRY_TEXT[c.code];
  const missing = [c.model && !text.model && 'model', c.openness && !text.openness && 'openness', c.alt && !text.note && 'alt.note', c.alt && text.sources?.length !== c.alt.sources.length && 'alt.sources'].filter(Boolean);
  if (missing.length) throw new Error(`[kraje EN] ${c.code}: brak tłumaczenia (${missing.join(', ')}) — src/data/en/kraje.ts`);
}

export const countryEn = (code: CountryCode) => COUNTRY_TEXT[code];
export const countryNameEn = (code: CountryCode) => (code === 'EU' ? 'EU-27, average' : COUNTRY_TEXT[code].name);

/** Źródła kraju spoza Eurostatu z angielskimi nazwami. */
export const altSourcesEn = (code: CountryCode) => (country(code).alt?.sources ?? []).map((s, i) => ({ href: s.href, label: COUNTRY_TEXT[code].sources![i]! }));

/** Co jest jawne: własny opis kraju albo opis z globu płac. */
export const opennessOfEn = (code: CountryCode): string | undefined => {
  const iso = country(code).iso;
  return COUNTRY_TEXT[code].openness ?? (iso ? transparencyEn[iso]?.text : undefined);
};

/**
 * Teksty, które nie są opisem całego systemu — osobna lista na stronie hubu. Klucz = adres polskiego oryginału
 * (TOPIC_TEXTS); tytuł i lead bierze strona z tłumaczenia artykułu, tu tylko etykieta kolumny.
 */
const TOPIC_NAME: Record<string, string> = { Porównanie: 'Comparison', Kanada: 'Canada' };
export const TOPIC_TEXTS_EN = TOPIC_TEXTS.map((t) => {
  const name = TOPIC_NAME[t.name];
  if (!name) throw new Error(`[kraje EN] brak tłumaczenia etykiety „${t.name}” — src/data/en/kraje.ts`);
  return { href: t.href, flag: t.flag, name };
});

/** Tekst komórki: „11.07%”, „5.32× (2024)”, „11.08%*” (gwiazdka = inne źródło niż Eurostat), „approx. 50.5%*”, „no data”. */
export function formatMetricEn(code: CountryCode, key: MetricKey, withYear = true): string {
  const m = METRICS[key];
  const v = metricValue(code, key);
  if (!v) return 'no data';
  const text = `${v.estimate ? 'approx. ' : ''}${formatEN(v.value, v.decimals ?? m.decimals)}${m.unit}${v.alt ? '*' : ''}`;
  return withYear && v.year ? `${text} (${v.year})` : text;
}

/** Uwagi do pojedynczych liczb — angielskie odpowiedniki `CELL_NOTES` z modułu polskiego (te same klucze). */
const CELL_NOTES_EN: Partial<Record<`${CountryCode}:${MetricKey}`, string>> = {
  'LU:satOecd': 'Luxembourg: 2023 result; other countries: 2024.',
  'BE:doctors': 'Doctors working with patients. Belgium has 660 licensed doctors per 100,000 inhabitants, almost twice as many.',
  'AT:doctors': 'Austria includes doctors in training in this figure.',
  'PL:paySpecialistSalaried': 'Salaried specialists only — without the civil-law contracts on which most Polish specialists work.',
  'US:publicShare': 'Estimate: the sum of government schemes (27.4%) and compulsory public insurance (23.1%) according to the OECD health accounts for 2024. The OECD gives 83.1% for the USA because it adds compulsory private insurance (32.6%), that is, employer-sponsored policies.',
  'TW:healthGdp': 'Data from Taiwan’s Ministry of Health and Welfare for 2024: current expenditure, excluding investment. Taiwan is covered by neither Eurostat nor the OECD.',
  'TW:publicShare': 'Data from Taiwan’s Ministry of Health and Welfare for 2024: the state budget and compulsory health insurance.',
  'TW:oopShare': 'Data from Taiwan’s Ministry of Health and Welfare for 2024. Counted more broadly than in Europe — including over-the-counter medicines and supplements — so the share is overstated relative to the other countries.',
  'TW:doctors': 'Data from Taiwan’s Ministry of Health and Welfare for 2024: licensed doctors of Western medicine.',
  'TW:lifeExp': 'Data from Taiwan’s Ministry of the Interior for 2025 — one year more recent than for the other countries.',
  'CH:unmet': 'Eurostat does not yet have Switzerland’s result for 2025. In 2024, 1.4% of Swiss residents went without an examination for these reasons (3.8% in Poland).',
  'NO:healthGdp': 'According to the OECD health accounts for 2024 — an OECD estimate, compiled with the same method as Eurostat’s, which has Norway’s spending only up to 2022. The share of GDP is held down by Norway’s large GDP: per inhabitant, Norway spent more on health in 2023 than any other European country (OECD and European Observatory country profile).',
  'NO:publicShare': 'According to the OECD health accounts for 2024 — an OECD estimate, compiled with the same method as Eurostat’s, which has Norway’s spending only up to 2022.',
  'NO:oopShare': 'According to the health accounts of Statistics Norway (SSB) for 2023 — one year earlier than for the other countries; neither SSB nor the OECD gives more recent data. Same method as Eurostat’s.',
  'JP:doctors': 'According to the OECD Health Statistics database for 2024: 2.70 practising doctors per 1,000 inhabitants. Poland has 3.86 in that database — the same as in Eurostat.',
  'JP:lifeExp': 'OECD estimate for 2024 for both sexes combined. Poland has 78.5 years in that database — the same as in Eurostat.',
  'JP:treatable': 'According to the OECD Health Statistics database for 2023. The OECD calculates this measure on a different standard population from Eurostat: Poland has 108 there and 132.71 in Eurostat.',
  'SG:healthGdp': 'According to the WHO Global Health Expenditure Database for 2024, compiled with the health accounts method (SHA) used by Eurostat and the OECD. Singapore is in neither of those databases.',
  'SG:publicShare': 'Estimate: spending by the government and the compulsory MediShield Life insurance (58.6% in 2024 according to WHO) plus the compulsory MediSave savings accounts (3.9% in 2023 according to the December 2025 edition of the database, the latest with a breakdown by financing scheme). In the health accounts, compulsory savings accounts belong to the same group as compulsory insurance.',
  'SG:oopShare': 'According to the WHO database for 2024. Payments from the compulsory MediSave accounts are not included — in the health accounts they are a separate scheme, not out-of-pocket spending.',
  'SG:doctors': 'Data from the Singapore Medical Council (SMC): 19,292 doctors with a valid practising certificate at the end of 2025, including 757 with provisional registration, for 6.11 million inhabitants — one year later than for the other countries. These are doctors licensed to practise, not only those working with patients.',
  'SG:lifeExp': 'Preliminary data from Singapore’s Department of Statistics for 2025, for citizens and permanent residents — one year more recent than for the other countries.',
};
const SHA_KEYS: MetricKey[] = ['healthGdp', 'publicShare', 'oopShare'];
/** dokładność not OECD — jak ALT_DECIMALS w module polskim */
const NOTE_DECIMALS: Partial<Record<MetricKey, number>> = { healthGdp: 2, publicShare: 1, oopShare: 1, doctors: 0, unmet: 1, lifeExp: 1, treatable: 0 };

/** Objaśnienie pojedynczej liczby w tabeli hubu — jak `cellNote` w module polskim: jest tam, gdzie polska strona ma swoje. */
export function cellNoteEn(code: CountryCode, key: MetricKey): string | undefined {
  if (!cellNote(code, key)) return undefined;
  const own = CELL_NOTES_EN[`${code}:${key}`];
  if (own) return own;
  if (!metricValue(code, key)?.alt) throw new Error(`[kraje EN] brak tłumaczenia uwagi do liczby ${code}:${key} — src/data/en/kraje.ts`);
  if (SHA_KEYS.includes(key)) return 'According to the OECD health accounts for 2024 — compiled with the same method as Eurostat’s, which does not cover this country.';
  const pl = OECD_NOTE_PL[key as keyof typeof OECD_NOTE_PL];
  const m = METRICS[key];
  return `According to the OECD country note (Health at a Glance 2025), which counts this measure slightly differently from Eurostat${typeof pl === 'number' ? `: there Poland has ${formatEN(pl, NOTE_DECIMALS[key] ?? m.decimals)}${m.unit}, against ${formatMetricEn('PL', key)} in Eurostat` : ''}.`;
}

/** Tabela „kraje w wierszach, miary w kolumnach” — na stronę hubu. */
export function countryTableEn(caption: string, codes: CountryCode[], keys: MetricKey[], marked: CountryCode[] = ['PL']): CompareTable {
  return {
    caption,
    columns: ['', ...keys.map((key) => METRICS_EN[key].short)],
    // dymek przy nagłówku: pełna nazwa miary, rok, zastrzeżenie i źródło; przy kraju spoza Eurostatu — skąd liczby
    hints: [undefined, ...keys.map((key) => { const m = METRICS_EN[key]; return `${m.label}${m.year && !m.label.includes(String(m.year)) ? ` (${m.year})` : ''}. ${m.guardrail ? `${m.guardrail} ` : ''}Source: ${m.source.label}.`; })],
    rows: codes.map((c) => ({ cells: [COUNTRY_TEXT[c].name, ...keys.map((key) => formatMetricEn(c, key))], marked: marked.includes(c), cellHints: [undefined, ...keys.map((key) => cellNoteEn(c, key))] })),
  };
}

/** Wiersz wykresu rozrzutu (`blocks/SpreadRows`) — jak `spreadRow` w module polskim, z angielskimi nazwami. */
export function spreadRowEn(key: MetricKey, max: number, subject: CountryCode = 'PL') {
  const m = METRICS_EN[key];
  const others = COUNTRIES.filter((c) => c.code !== subject && c.code !== 'EU')
    .map((c) => {
      const v = metricValue(c.code, key);
      // wartość z innego źródła niż Eurostat pokazujemy tak jak w tabeli: z gwiazdką, szacunek z „approx.”
      return { label: COUNTRY_TEXT[c.code].name, value: v?.value, display: v?.alt ? formatMetricEn(c.code, key, false) : undefined, code: c.code };
    })
    .filter((d): d is { label: string; value: number; display: string | undefined; code: CountryCode } => d.value !== undefined);
  return {
    label: m.label,
    note: m.year ? String(m.year) : undefined,
    value: metricValue(subject, key)!.value,
    average: metricValue('EU', key)?.value,
    dots: others,
    max: Math.max(max, metricValue(subject, key)!.value, ...others.map((d) => d.value)),
    unit: m.unit,
    decimals: m.decimals,
  };
}
