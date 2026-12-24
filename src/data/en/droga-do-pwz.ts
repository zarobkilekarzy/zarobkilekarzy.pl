/**
 * Wersja angielska modułu src/data/droga-do-pwz.ts (narzędzie `droga-do-zawodu/LicenseRoutes`): te same drogi i liczby
 * (importowane), tylko teksty po angielsku. Opłaty i płace dotyczą 2026 r., więc euro po kursie 2026 r. (getRatesFor).
 * `more.id` to kotwice nagłówków w src/content/en/articles/work-as-a-doctor-in-poland.mdx.
 */
import { FEES, type Citizenship, type Diploma, type Fact, type LicenseRoute, type Question, type RouteStep, type RouteTexts, type Specialist } from '@/data/droga-do-pwz';
import { INTERN_FLOOR, MEDIANS, NON_SPECIALIST_FLOOR, SPECIALIST_FLOOR } from '@/data/rozklad-wynagrodzen';
import { eurFirst, eurOnly, money } from '@/i18n/money';
import { getRatesFor } from '@/i18n/rates';

const rates = await getRatesFor(2026);

/** „PLN 8,458” — dopisek; dużą kwotą na karcie jest euro (narzędzie jest dla lekarzy spoza Polski) */
const pln = (n: number, to?: number) => money(Math.round(n), 'PLN', { to });
const eur = (n: number, to?: number) => eurOnly(n, 'PLN', rates, to);
/** „€1,990 (PLN 8,458)” — kwota w zdaniu */
const both = (n: number) => eurFirst(Math.round(n), 'PLN', rates);

export const QUESTIONS: Question[] = [
  { name: 'dyplom', legend: 'Where is your diploma from?', options: [['pl', 'Poland'], ['ue', 'Another EU country'], ['non', 'Outside the EU']] },
  { name: 'obywatelstwo', legend: 'What is your citizenship?', options: [['ue', 'An EU country'], ['non', 'A non-EU country']] },
  { name: 'specjalista', legend: 'Are you a specialist?', options: [['nie', 'No'], ['tak', 'Yes, for at least 3 years']] },
];

const FROM_DIPLOMA = { pl: 'Polish diploma', ue: 'diploma from another EU country', non: 'non-EU diploma' };
const FROM_CITIZENSHIP = { ue: 'EU citizenship', non: 'non-EU citizenship' };
export const TEXTS: RouteTexts = {
  yourRoute: (r) => `Your route: ${FROM_DIPLOMA[r.diploma]}, ${FROM_CITIZENSHIP[r.citizenship]}`,
  documents: 'Documents to prepare',
  more: 'Details and sources:',
  note: 'Pay is gross. Euro amounts are approximate. The time does not include learning Polish.',
};

const languageStep = (eu: boolean): RouteStep =>
  eu
    ? {
        title: 'Prove your knowledge of Polish',
        text: 'A document from the minister’s list, medical studies in Polish or the examination at the Supreme Medical Council.',
        meta: `Free or ${eur(FEES.language)}`,
        metaNote: pln(FEES.language),
      }
    : {
        title: 'Pass the Polish language examination',
        text: 'Before the Supreme Medical Council. You do not need it if you completed medical studies in Polish.',
        meta: eur(FEES.language),
        metaNote: pln(FEES.language),
      };

const internship = (diploma: Diploma): RouteStep => ({
  title: 'Complete the internship',
  text: `It starts on 1 March or 1 October. The chamber issues a separate licence for this period.${diploma === 'pl' ? '' : ' The minister may recognise an internship or practice completed outside Poland.'}`,
  meta: '13 months',
  metaNote: `monthly pay: ${both(INTERN_FLOOR.monthly)}`,
});

const FINAL_EXAM: RouteStep = {
  title: 'Pass the Medical Final Examination (LEK)',
  text: '200 questions, pass mark 56%. Held twice a year.',
  meta: 'Free',
  metaNote: 'first attempt in Polish',
};
const FULL_LICENSE: RouteStep = {
  title: 'Receive the full licence (PWZ)',
  text: 'It does not tie you to one facility or to selected activities.',
};
const SPECIALTY: RouteStep = {
  title: 'Have your specialist title recognised',
  text: 'For an EU citizen, a title on the EU list is recognised as equivalent. In other cases the minister of health decides.',
  meta: 'application via CMKP',
};

const HEALTH = 'Document on your state of health';
const CAPACITY = 'Declaration of full legal capacity';
const ETHICS = 'Document on your ethical conduct';

const facts = (time: [string, string], cost: [string, string], pay: [string, string]): Fact[] => [
  { label: 'Time', value: time[0], note: time[1] },
  { label: 'Exams and fees', value: cost[0], note: cost[1] },
  { label: 'First salary', value: pay[0], note: pay[1] },
];
const LANGUAGE_COST: [string, string] = [eur(0, FEES.language), `${pln(0, FEES.language)}, depending on whether you sit the Polish examination`];
const INTERN_PAY: [string, string] = [eur(INTERN_FLOOR.monthly), `${pln(INTERN_FLOOR.monthly)} a month during the internship; then from ${both(NON_SPECIALIST_FLOOR.monthly)}`];

function route(diploma: Diploma, citizenship: Citizenship, specialist: Specialist): LicenseRoute {
  const eu = citizenship === 'ue';
  const isSpecialist = specialist === 'tak';
  const key = { diploma, citizenship, specialist };
  const language = languageStep(eu);
  const languageDoc = eu ? 'Proof of knowledge of Polish' : 'Certificate of passing the Polish language examination';
  const stay = eu ? [] : ['Visa or residence permit that allows you to work'];
  const specialty = isSpecialist ? [SPECIALTY] : [];

  if (diploma === 'ue' && eu) {
    return {
      ...key,
      title: 'No internship and no final examination',
      facts: facts(
        ['up to 1 month', 'from submitting a complete set of documents'],
        LANGUAGE_COST,
        isSpecialist
          ? [`from ${eur(SPECIALIST_FLOOR.monthly)}`, `${pln(SPECIALIST_FLOOR.monthly)}, minimum for a salaried specialist; hospital median ${both(MEDIANS.specEtat)}`]
          : [`from ${eur(NON_SPECIALIST_FLOOR.monthly)}`, `${pln(NON_SPECIALIST_FLOOR.monthly)}, minimum for a salaried doctor`],
      ),
      steps: [
        { title: 'Check your diploma on the minister’s list', text: 'If its name is missing, you need a certificate from the country that issued it.' },
        language,
        { title: 'Submit the documents to the medical chamber', text: 'In the region where you want to work. The chamber grants the full licence (PWZ).', meta: 'up to 1 month' },
        ...specialty,
      ],
      documents: [
        'Diploma and accompanying certificate, if the list requires one',
        'Certificate of no criminal record and ethical conduct, no more than 3 months old',
        HEALTH,
        CAPACITY,
        languageDoc,
      ],
      more: { id: 'diploma-from-another-eu-country-and-eu-citizenship', label: 'Diploma from another EU country and EU citizenship' },
    };
  }

  if (diploma !== 'non') {
    return {
      ...key,
      title: 'No nostrification, then an internship and an examination',
      facts: facts(['over 13 months', 'the internship and the wait for it to start'], LANGUAGE_COST, INTERN_PAY),
      steps: [language, internship(diploma), FINAL_EXAM, FULL_LICENSE, ...specialty],
      documents: ['Medical diploma', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
      more: { id: 'no-nostrification-but-an-internship', label: 'No nostrification, but an internship' },
    };
  }

  if (isSpecialist) {
    return {
      ...key,
      title: 'Work with the minister’s consent, without the internship and the LEK',
      facts: facts(
        ['up to the minister', 'after consent, up to 30 days for the licence from the chamber'],
        ['Free', 'application; translations and the B1 document are extra'],
        [`from ${eur(NON_SPECIALIST_FLOOR.monthly)}`, `${pln(NON_SPECIALIST_FLOOR.monthly)}, minimum for a salaried doctor; you agree the rate with the facility`],
      ),
      steps: [
        { title: 'Find a facility that will employ you', text: 'The hospital or clinic issues a certificate stating the scope of your work.' },
        { title: 'Obtain a document proving Polish at B1 level', text: 'On this route it is enough, instead of the examination at the Supreme Medical Council.' },
        { title: 'Apply to the minister of health', text: 'You need 3 years of work as a specialist in the last 5 years.', meta: 'free' },
        { title: 'Receive a limited licence (PWZ)', text: 'One facility, an employment contract, the first year under a mentor’s supervision.', meta: '5 years at most', metaNote: 'no extension' },
      ],
      warning: {
        title: 'This route may close.',
        text: 'A draft act provides for an end to applications. As of 24 December 2026 it is at the consultation stage and the current rules apply. The full licence is obtained separately: nostrification or the LEW, the Polish language examination and the LEK. Instead of the internship, the minister may recognise 2 years of work in Poland.',
      },
      documents: [
        'Medical diploma with an apostille or legalisation',
        'Specialist diploma with an apostille or legalisation',
        'Proof of 3 years of work as a specialist',
        'Certificate from the facility in Poland',
        'Document proving Polish at B1 level',
        ...stay,
      ],
      more: { id: 'ministerial-consent-for-specialists', label: 'Ministerial consent for specialists' },
    };
  }

  const from = FEES.lew + (eu ? 0 : FEES.language);
  const to = FEES.recognition + FEES.language;
  return {
    ...key,
    title: 'First recognition of the diploma, then the internship and examinations',
    facts: facts(
      ['about 1.5 years', 'at least; our estimate'],
      [eur(from, to), `${pln(from, to)}, the LEW or nostrification and the Polish language examination`],
      INTERN_PAY,
    ),
    steps: [
      {
        title: 'Verify your diploma: LEW or nostrification',
        text: 'The LEW is a test in Polish, held twice a year. Nostrification is carried out by a university, in up to 90 days, or longer if it orders examinations.',
        meta: `LEW: ${both(FEES.lew)}`,
        metaNote: `nostrification: up to ${both(FEES.recognition)}`,
      },
      language,
      internship(diploma),
      FINAL_EXAM,
      FULL_LICENSE,
    ],
    documents: ['Diploma with an apostille or legalisation', 'Sworn translations', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
    more: { id: 'non-eu-diploma-step-by-step', label: 'Non-EU diploma step by step' },
  };
}

export const ROUTES: LicenseRoute[] = (['pl', 'ue', 'non'] as const).flatMap((d) =>
  (['ue', 'non'] as const).flatMap((c) => (['nie', 'tak'] as const).map((s) => route(d, c, s))),
);
