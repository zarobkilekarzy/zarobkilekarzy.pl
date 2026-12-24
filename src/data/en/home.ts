/**
 * Wersja angielska modułu src/data/home.ts (strona /en/; oryginał: src/pages/index.astro i src/components/home/*):
 * te same kształty danych, liczby i zdjęcia importowane z modułu polskiego, teksty po angielsku — plus napisy
 * sekcji, które w PL stoją w komponentach strony głównej (`homeText`).
 * Listy zgodne z PL pozycja po pozycji (`aligned`): gdy PL doda albo usunie pozycję, EN pokazuje część wspólną
 * i ostrzega w buildzie — polskiej publikacji to nie blokuje.
 * Pominięte na /en/ (strony i materiały tylko po polsku): aktualności, mapa monitoringu, film z lektorem,
 * blok „Sprawdź sam” (egzamin LEK, symulatory, przeglądarka monitoringu).
 */
import type { BarRow, PathCard, Stat, TextItem, Topic } from '@/types';
import {
  keyNumbers as keyNumbersPl,
  paths as pathsPl,
  principles as principlesPl,
  rights as rightsPl,
  steps as stepsPl,
  topics as topicsPl,
  NFZ_PER_DAY,
  NFZ_PER_SECOND,
  PAY_SCALE,
  RECORD_TIMES,
  type HomeText,
  waitingTimes as waitingTimesPl,
} from '@/data/home';
import { CURRENT } from '@/data/budzet-nfz';
import { bn, f1 } from '@/data/en/budzet-nfz';
import { PEOPLE, SOURCE as PIT } from '@/data/dochody-w-pit';
import { GUS_MAY_2026, LINKS as PAY_LINKS } from '@/data/rozklad-wynagrodzen';
import { DEBT } from '@/data/zadluzenie';
import { HEADLINE } from '@/data/zarobki-ujawnione-listy';
import { facilities } from '@/data/en/zarobki-ujawnione-listy';
import { getRates, toEur } from '@/i18n/rates';
import { chartRates, eurOnly, eurStat, money } from '@/i18n/money';
import { dateEN, formatDate, formatEN } from '@/lib/format';
import { monitoring } from '@/lib/monitoring';

/** „€41,000” — kwoty na stronie głównej po kursie z buildu (spis, bez noty o kursach przy każdej kwocie) */
const dayRates = await getRates();
const eur = (amount: number) => eurOnly(amount, 'PLN', dayRates);

/** Dzień tłumaczenia stron /en/, /en/data/, /en/mechanisms/, /en/analysis/ (nota o tłumaczeniu). */
export const translatedOn = new Date('2026-10-27');

/** Pozycje PL i EN pod tymi samymi indeksami: pola EN nadpisują tekst, reszta (liczby, zdjęcia) z PL. */
function aligned<P extends object, E extends Partial<P>>(name: string, pl: P[], en: E[]): (P & E)[] {
  if (pl.length !== en.length) {
    console.warn(`[i18n] /en/: „${name}” ma ${pl.length} pozycji w PL i ${en.length} w EN — popraw src/data/en/home.ts`);
  }
  return pl.slice(0, en.length).map((p, i) => ({ ...p, ...en[i]! }));
}

export const keyNumbers: Stat[] = aligned('keyNumbers', keyNumbersPl, [
  { unit: '%', desc: `of public facilities sent a full list of doctors’ pay for ${monitoring.year} (${formatEN(HEADLINE.lists)} of ${formatEN(monitoring.facilities.length)})`, source: 'Watchdog Polska' },
  { unit: '%', desc: 'of specialists work under a B2B or other civil-law contract — nobody publishes the combined amount for one person', source: 'AOTMiT via Rzeczpospolita' },
  { unit: 'months', desc: 'average wait for a specialist, although the NFZ budget has doubled in real terms since 2015', source: 'WHC Barometer 2025' },
  { ...eurStat({ ...keyNumbersPl[3]!, desc: `of public hospitals’ debt on ${dateEN(formatDate(new Date(DEBT.last.end)))}` }, { rates: dayRates, scale: 'billion' }), source: 'Ministry of Health, Rynek Zdrowia' },
]);

export const paths: PathCard[] = aligned('paths', pathsPl, [
  {
    kicker: 'I am a patient',
    title: 'Rights, queues and your account',
    desc: 'What you are entitled to at the doctor’s, how the emergency department queue works, how to check the visits billed in your Internet Patient Account (IKP) and where to go when something goes wrong.',
    tags: ['Patient rights', 'Emergency', 'IKP'],
    href: '/en/for-patients/',
  },
  {
    kicker: 'I want to understand pay',
    title: 'How much we pay doctors, and for what',
    desc: 'From your contribution to a doctor’s pay, in four stops. Totals are visible at each of them, but the total for one person is public at none.',
    tags: ['Contribution', 'NFZ plan', 'Contracts'],
    href: '/en/how-much-we-pay/',
  },
  {
    kicker: 'I am going to study medicine',
    title: 'Medical education, step by step',
    desc: 'Admissions, studies, the LEK with the internship, and specialist training: what awaits you at each stage and how long it takes.',
    tags: ['Thresholds', 'LEK', 'Specialist training'],
    href: '/en/road-to-the-profession/',
  },
]);

export const topics: Topic[] = aligned('topics', topicsPl, [
  { title: 'Contracts and employment', desc: '~73% of specialists bill as a business. What does that change?', href: '/en/mechanisms/contract-vs-employment/' },
  { title: 'On-call duty and multiple jobs', desc: 'Several facilities, several contracts — and nobody sees the total.', href: '/en/mechanisms/multiple-jobs-parallel-contracts/' },
  { title: 'Money and queues', desc: 'The NFZ budget is growing, waiting times are not shrinking. Why?', href: '/en/data/nfz-budget/#money-and-the-waiting-list' },
  { title: 'Access to the profession', desc: 'Limits on places and empty residencies. Where do the shortages come from?', href: '/en/mechanisms/restricted-access-to-the-profession/' },
]);

const SPECIALISTS: Record<string, string> = {
  Neurochirurg: 'Neurosurgeon',
  Endokrynolog: 'Endocrinologist',
  Gastroenterolog: 'Gastroenterologist',
  Kardiolog: 'Cardiologist',
  Okulista: 'Ophthalmologist',
};

export const waitingTimes: { rows: BarRow[]; max: number; average: number } = {
  ...waitingTimesPl,
  rows: waitingTimesPl.rows.flatMap((row) => {
    const label = SPECIALISTS[row.label];
    if (!label) {
      console.warn(`[i18n] /en/: specjalność „${row.label}” (waitingTimes) nie ma nazwy EN — popraw src/data/en/home.ts`);
      return [];
    }
    return [{ ...row, label, display: formatEN(row.value, 1) }];
  }),
};

/** Opis wykresu czasu oczekiwania dla czytników ekranu. */
const waitingCaption = `Average wait for a specialist appointment under the NFZ: ${waitingTimes.rows
  .map((row, i) => `${row.label.toLowerCase()} ${row.display}${i === 0 ? ' months' : ''}`)
  .join(', ')}. Average for all specialties: ${formatEN(waitingTimes.average, 1)} months.`;

export const steps: TextItem[] = aligned('steps', stepsPl, [
  {
    title: 'We all pay.',
    text: `From our contributions and subsidies from the state budget, the NFZ plans to spend about ${eur(bn(CURRENT.costs))} (PLN ${f1(CURRENT.costs)} billion) in 2026. A large part goes to hospitals and clinics, and from there — to pay.`,
  },
  {
    title: 'Nobody sees the total.',
    text: 'A doctor can work in several facilities at once — on an employment contract, a civil-law contract and on-call duty. Each pays separately, and nobody publishes the combined amount.',
  },
  {
    title: 'The solution is simple.',
    text: 'Every quarter, public data on total pay from facilities with an NFZ contract — under a permanent identifier, without names.',
  },
]);

export const rights: TextItem[] = aligned('rights', rightsPl, [
  { title: 'Information about your health', text: 'Clear and complete — including the prognosis and alternative treatments.' },
  { title: 'A second opinion', text: 'You can ask the doctor to consult another doctor.' },
  { title: 'Pain relief', text: 'The facility must assess your pain and relieve it.' },
  { title: 'Medical records', text: 'The first copy in the requested scope is free of charge.' },
]);

export const principles: TextItem[] = aligned('principles', principlesPl, [
  { title: 'A source for every figure', text: 'We link only to publicly available documents, data and replies to freedom-of-information requests.' },
  { title: 'An estimate is not a fact', text: 'We label every figure as exact or estimated. We leave empty fields empty — we do not guess.' },
  { title: 'Mechanisms, not names', text: 'We describe how the system works. We do not point to individual doctors and do not publish personal data.' },
  { title: 'The right to a correction', text: 'Spotted an error? Write to us. We correct the text and change the update date.' },
]);

/** Napisy, kotwice i adresy sekcji — kształt i komponenty wspólne z polską stroną główną. */
export const homeText = {
  hero: {
    eyebrow: 'A guide to doctors’ work and pay in Poland',
    title: ['Doctors’ pay.', 'Calmly, with sources'],
    lead: 'We explain how public money flows from the health contribution to the doctor’s office — and what follows for patients. For every figure we give a source and say whether it is exact or an estimate.',
    primary: 'Start with the guide',
    secondary: 'Key data',
    stats: 'Four figures to start with',
    chart: {
      bars: [
        { value: eur(PAY_SCALE.poland), label: `typical pay in Poland (${money(PAY_SCALE.poland, 'PLN', { decimals: 0 })})` },
        { value: eur(PAY_SCALE.contract), label: `typical specialist contract in one hospital (${money(PAY_SCALE.contract, 'PLN', { decimals: 0 })})` },
        { value: `~${eur(PAY_SCALE.pit)}`, label: `typical doctor in total, from tax returns (${money(PAY_SCALE.pit, 'PLN', { decimals: 0 })})` },
      ],
      record: { value: eur(PAY_SCALE.record), label: `record: one doctor, one hospital, one month (${money(PAY_SCALE.record, 'PLN', { decimals: 0 })})`, times: `${RECORD_TIMES} typical salaries` },
      note: [
        'Monthly, gross, on one scale; “typical” = median. A contract is the revenue of the doctor’s business, not a salary.',
        `Tax returns: our estimate from Ministry of Finance data for ${PIT.year} on ${formatEN(PEOPLE)} doctors and dentists: annual total ÷ 12, before costs for those on flat-rate tax. ${chartRates([dayRates])}`,
      ],
      sources: [
        { label: 'GUS, May 2026', href: GUS_MAY_2026.href },
        { label: 'AOTMiT, February 2026', href: PAY_LINKS.aotmit },
        { label: 'Tax returns: Ministry of Finance, compiled by KR Consulting, CC BY-NC-SA 4.0', href: '/en/data/doctor-income-tax-returns/' },
        { label: 'Records', href: '/en/data/record-doctor-payments/' },
      ],
    },
  },
  counter: {
    id: 'counter',
    title: 'Today, from midnight until now, the NFZ has spent about',
    unit: 'EUR',
    rate: toEur(NFZ_PER_SECOND, 'PLN', dayRates),
    cells: [
      { value: eur(NFZ_PER_SECOND), text: `every second (${money(NFZ_PER_SECOND, 'PLN', { decimals: 0 })}) — almost a whole typical gross monthly salary in Poland` },
      { value: eur(NFZ_PER_DAY), text: `on average every day (PLN ${formatEN(NFZ_PER_DAY / 1e6)} million), holidays included` },
      { value: 'Unknown', text: 'how much of it one doctor receives from all hospitals combined. Nobody publishes that amount', accent: true },
    ],
    note: `Estimate: ${eur(bn(CURRENT.costs))} (PLN ${formatEN(CURRENT.costs, 2)} billion) of costs in the NFZ plan for ${CURRENT.year}, as amended on 5 October 2026, divided evenly over the seconds of the year.`,
    link: { label: 'NFZ budget', href: '/en/data/nfz-budget/' },
  },
  /** nota pod liczbami; tylko w wersji angielskiej */
  note: {
    text: 'The English section is new. Each text is translated from Polish and checked against the original, which remains authoritative. Guides, tools and our demand are on the main site in Polish.',
    link: 'Main site (in Polish)',
  },
  start: {
    eyebrow: 'Where to start',
    title: 'Three paths through the subject',
    aside: 'You do not have to read everything. Choose the starting point that suits you — each path leads from the basics to detailed data.',
  },
  latest: {
    id: 'latest',
    eyebrow: 'New and updated',
    title: 'What’s new in the guide',
    all: { label: 'All analysis', href: '/en/analysis/' },
    news: { label: 'Project news', href: '/en/news/' },
  },
  perspectives: {
    id: 'perspectives',
    title: ['One subject.', 'Many perspectives'],
    text: 'Patient, doctor, hospital director, payer. We show how a decision in one part of the system is felt in the others — we describe mechanisms, not individuals.',
    button: { label: 'How the system works', href: '/en/mechanisms/' },
  },
  data: {
    id: 'data',
    eyebrow: 'Data',
    title: 'Figures worth knowing',
    aside: 'Selected indicators from our data sections. Each chart leads to the full dataset with its method and links to sources.',
    chart: {
      title: 'How many months a patient waits for a specialist',
      unit: 'months',
      unitShort: 'months',
      text: `The average wait for a neurosurgeon under the NFZ. The average for all specialists is ${formatEN(waitingTimes.average, 1)} months.`,
      caption: waitingCaption,
      source: 'Source: Watch Health Care Foundation Barometer 2025',
      link: { label: 'NFZ budget and queues', href: '/en/data/nfz-budget/#money-and-the-waiting-list' },
    },
    lists: {
      label: `Public pay lists · ${facilities(HEADLINE.lists)}`,
      title: `${HEADLINE.over500kPct}% of payroll entries exceed PLN 500,000 a year`,
      positions: 'Payroll entries',
      over500k: 'Over PLN 500,000',
      over1m: 'Over PLN 1 million',
    },
    record: {
      label: 'A record in time',
      unit: 'hours in a year',
      text: 'The work one contract doctor reported at a county hospital in 2024, although the whole year had 8,784 hours. According to documents, the same hours were counted under several headings at once. The investigation has been suspended and nobody has been charged (as of 15 September 2026).',
      link: { label: 'Where this figure comes from', href: '/en/data/record-doctor-payments/#a-record-in-time-more-hours-than-there-are-in-a-year' },
    },
    sections: 'Data sections',
    all: { label: 'All datasets', href: '/en/data/' },
  },
  explainer: { eyebrow: 'The subject in 30 seconds', title: 'Where does the whole dispute come from', glossaryHref: '/en/glossary/' },
  patient: {
    id: 'patient',
    eyebrow: 'For patients',
    title: 'Know your rights at the doctor’s',
    lead: 'Short and to the point: what you are entitled to, on what basis and where to turn when something goes wrong.',
    photoAlt: 'A doctor goes over a printout of medical records with a patient',
    badge: { value: 'PLN 0', label: 'the first copy of your medical records', note: 'Article 28 of the Act on Patient Rights' },
    primary: { label: 'Your rights as a patient', href: '/en/patient-rights/' },
    secondary: { label: 'Printable card', href: '/en/patient-rights/print/' },
  },
  principles: { id: 'principles', eyebrow: 'How we work', title: 'Principles you can trust', link: { label: 'Methodology', href: '/en/about/#principles' } },
} satisfies HomeText & { note: object };

/** Etykiety w spisie „Data sections” krótsze niż tytuł tłumaczenia (PL: `label` w dataSections, src/data/navigation.ts). */
export const dataSectionLabels: Record<string, string> = {
  'wedlug-specjalizacji': 'By specialty',
  'zarobki-lekarzy-polska-sasiedzi': 'Poland and its neighbours',
};
