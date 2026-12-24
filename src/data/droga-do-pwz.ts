/**
 * Drogi do prawa wykonywania zawodu (PWZ) lekarza w Polsce według dyplomu, obywatelstwa i specjalizacji —
 * dane narzędzia `droga-do-zawodu/LicenseRoutes` w przewodniku „Jak zostać lekarzem w Polsce”.
 * Wersja angielska: `src/data/en/droga-do-pwz.ts` (ta sama budowa, liczby stąd) — zmiana tutaj = ta sama zmiana tam.
 * Podstawa: ustawa o zawodach lekarza i lekarza dentysty (Dz.U. 2026 poz. 37), art. 5, 6, 7 i 7 ust. 2a–2k;
 * przypisy do każdego kroku stoją w sekcjach artykułu, do których prowadzi `more`.
 */
import { INTERN_FLOOR, MEDIANS, NON_SPECIALIST_FLOOR, SPECIALIST_FLOOR } from '@/data/rozklad-wynagrodzen';
import { formatPL } from '@/lib/format';

export type Diploma = 'pl' | 'ue' | 'non';
export type Citizenship = 'ue' | 'non';
export type Specialist = 'nie' | 'tak';

export interface Fact {
  label: string;
  value: string;
  note: string;
}

export interface RouteStep {
  title: string;
  text: string;
  /** czas albo koszt kroku; pusty, gdy nie ma czego podać */
  meta?: string;
  metaNote?: string;
}

export interface LicenseRoute {
  diploma: Diploma;
  citizenship: Citizenship;
  specialist: Specialist;
  title: string;
  facts: Fact[];
  steps: RouteStep[];
  warning?: { title: string; text: string };
  documents: string[];
  /** sekcja artykułu ze szczegółami i źródłami */
  more: { id: string; label: string };
}

/** Wynik widoczny od razu: najdłuższa droga. */
export const DEFAULT = { dyplom: 'non', obywatelstwo: 'non', specjalista: 'nie' } as const;

export interface Question {
  name: keyof typeof DEFAULT;
  legend: string;
  options: [value: string, label: string][];
}

/** Napisy narzędzia poza pytaniami i drogami. */
export interface RouteTexts {
  /** etykieta wyniku mówi, dla kogo jest droga — także w eksporcie do Markdownu, gdzie pytań nie ma */
  yourRoute: (r: Pick<LicenseRoute, 'diploma' | 'citizenship'>) => string;
  documents: string;
  more: string;
  note: string;
}

export const QUESTIONS: Question[] = [
  { name: 'dyplom', legend: 'Skąd masz dyplom?', options: [['pl', 'Z Polski'], ['ue', 'Z innego kraju UE'], ['non', 'Spoza UE']] },
  { name: 'obywatelstwo', legend: 'Jakie masz obywatelstwo?', options: [['ue', 'Kraju UE'], ['non', 'Kraju spoza UE']] },
  { name: 'specjalista', legend: 'Jesteś specjalistą?', options: [['nie', 'Nie'], ['tak', 'Tak, od co najmniej 3 lat']] },
];

const FROM_DIPLOMA = { pl: 'z Polski', ue: 'z innego kraju UE', non: 'spoza UE' };
const FROM_CITIZENSHIP = { ue: 'kraju UE', non: 'spoza UE' };
export const TEXTS: RouteTexts = {
  yourRoute: (r) => `Twoja droga: dyplom ${FROM_DIPLOMA[r.diploma]}, obywatelstwo ${FROM_CITIZENSHIP[r.citizenship]}`,
  documents: 'Przygotuj dokumenty',
  more: 'Szczegóły i źródła:',
  note: 'Kwoty brutto. Czas nie obejmuje nauki polskiego.',
};

/** Opłaty, zł: egzamin z polskiego w NRL, zgłoszenie na LEW, najwyższa opłata za nostryfikację. */
export const FEES = { language: 500, lew: 700, recognition: 4825 } as const;

const zl = (n: number) => `${formatPL(Math.round(n))} zł`;
const range = (from: number, to: number) => `${formatPL(from)}–${formatPL(to)} zł`;

const languageStep = (eu: boolean): RouteStep =>
  eu
    ? {
        title: 'Potwierdź znajomość polskiego',
        text: 'Dokument z wykazu ministra, studia medyczne po polsku albo egzamin w Naczelnej Radzie Lekarskiej.',
        meta: `0 lub ${zl(FEES.language)}`,
      }
    : {
        title: 'Zdaj egzamin z polskiego',
        text: 'Przed Naczelną Radą Lekarską. Nie musisz, jeśli masz za sobą studia medyczne po polsku.',
        meta: zl(FEES.language),
      };

const internship = (diploma: Diploma): RouteStep => ({
  title: 'Odbądź staż',
  text: `Zaczyna się 1 marca albo 1 października. Izba wydaje na ten czas osobne PWZ.${diploma === 'pl' ? '' : ' Staż lub praktykę spoza Polski może uznać minister.'}`,
  meta: '13 miesięcy',
  metaNote: `zarabiasz ${zl(INTERN_FLOOR.monthly)}/mies.`,
});

const FINAL_EXAM: RouteStep = {
  title: 'Zdaj Lekarski Egzamin Końcowy (LEK)',
  text: '200 pytań, próg 56%. Odbywa się dwa razy w roku.',
  meta: '0 zł',
  metaNote: 'pierwsze podejście po polsku',
};
const FULL_LICENSE: RouteStep = {
  title: 'Odbierz pełne PWZ',
  text: 'Nie ogranicza cię do jednej placówki ani do wybranych czynności.',
};
const SPECIALTY: RouteStep = {
  title: 'Uznaj tytuł specjalisty',
  text: 'Tytuł z wykazu UE jest obywatelowi UE uznawany za równoważny. W innych przypadkach decyduje minister zdrowia.',
  meta: 'wniosek przez CMKP',
};

const HEALTH = 'Dokument o stanie zdrowia';
const CAPACITY = 'Oświadczenie o pełnej zdolności do czynności prawnych';
const ETHICS = 'Dokument o postawie etycznej';

const facts = (time: [string, string], cost: [string, string], pay: [string, string]): Fact[] => [
  { label: 'Czas', value: time[0], note: time[1] },
  { label: 'Egzaminy i opłaty', value: cost[0], note: cost[1] },
  { label: 'Pierwsza pensja', value: pay[0], note: pay[1] },
];
const LANGUAGE_COST: [string, string] = [range(0, FEES.language), 'zależy, czy zdajesz egzamin z polskiego'];
const INTERN_PAY: [string, string] = [zl(INTERN_FLOOR.monthly), `miesięcznie na stażu; potem od ${zl(NON_SPECIALIST_FLOOR.monthly)}`];

function route(diploma: Diploma, citizenship: Citizenship, specialist: Specialist): LicenseRoute {
  const eu = citizenship === 'ue';
  const isSpecialist = specialist === 'tak';
  const key = { diploma, citizenship, specialist };
  const language = languageStep(eu);
  const languageDoc = eu ? 'Potwierdzenie znajomości polskiego' : 'Zaświadczenie o zdanym egzaminie z polskiego';
  const stay = eu ? [] : ['Wiza lub zezwolenie na pobyt, które pozwala pracować'];
  const specialty = isSpecialist ? [SPECIALTY] : [];

  if (diploma === 'ue' && eu) {
    return {
      ...key,
      title: 'Bez stażu i bez egzaminu końcowego',
      facts: facts(
        ['do 1 miesiąca', 'od złożenia kompletu dokumentów'],
        LANGUAGE_COST,
        isSpecialist
          ? [`od ${zl(SPECIALIST_FLOOR.monthly)}`, `minimum specjalisty na etacie; mediana w szpitalach ${zl(MEDIANS.specEtat)}`]
          : [`od ${zl(NON_SPECIALIST_FLOOR.monthly)}`, 'minimum lekarza na etacie'],
      ),
      steps: [
        { title: 'Sprawdź dyplom w wykazie ministra', text: 'Gdy brakuje nazwy, potrzebne jest zaświadczenie z kraju, który go wydał.' },
        language,
        { title: 'Złóż dokumenty w izbie lekarskiej', text: 'W regionie, w którym chcesz pracować. Izba przyznaje pełne PWZ.', meta: 'do 1 miesiąca' },
        ...specialty,
      ],
      documents: [
        'Dyplom i świadectwo towarzyszące, jeśli wymaga go wykaz',
        'Zaświadczenie o niekaralności i postawie etycznej, najwyżej sprzed 3 miesięcy',
        HEALTH,
        CAPACITY,
        languageDoc,
      ],
      more: { id: 'dyplom-z-innego-kraju-ue-i-obywatelstwo-ue', label: 'Dyplom z innego kraju UE i obywatelstwo UE' },
    };
  }

  if (diploma !== 'non') {
    return {
      ...key,
      title: 'Dyplom bez nostryfikacji, potem staż i egzamin',
      facts: facts(['ponad 13 miesięcy', 'staż i czekanie na jego początek'], LANGUAGE_COST, INTERN_PAY),
      steps: [language, internship(diploma), FINAL_EXAM, FULL_LICENSE, ...specialty],
      documents: ['Dyplom lekarza', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
      more: { id: 'dyplom-bez-nostryfikacji-ale-ze-stazem', label: 'Dyplom bez nostryfikacji, ale ze stażem' },
    };
  }

  if (isSpecialist) {
    return {
      ...key,
      title: 'Praca za zgodą ministra, bez stażu i LEK',
      facts: facts(
        ['zależy od ministra', 'po zgodzie do 30 dni na PWZ w izbie'],
        ['0 zł', 'za wniosek; osobno tłumaczenia i dokument B1'],
        [`od ${zl(NON_SPECIALIST_FLOOR.monthly)}`, 'minimum lekarza na etacie; stawkę ustalasz z placówką'],
      ),
      steps: [
        { title: 'Znajdź placówkę, która cię zatrudni', text: 'Szpital lub przychodnia wystawia zaświadczenie z zakresem pracy.' },
        { title: 'Zdobądź dokument z polskiego na poziomie B1', text: 'Na tej drodze wystarcza zamiast egzaminu w Naczelnej Radzie Lekarskiej.' },
        { title: 'Złóż wniosek do ministra zdrowia', text: 'Potrzebujesz 3 lat pracy jako specjalista w ostatnich 5 latach.', meta: 'bezpłatnie' },
        { title: 'Odbierz ograniczone PWZ', text: 'Jedna placówka, umowa o pracę, pierwszy rok pod nadzorem opiekuna.', meta: 'najwyżej 5 lat', metaNote: 'bez przedłużenia' },
      ],
      warning: {
        title: 'Ta droga może się zamknąć.',
        text: 'Projekt ustawy przewiduje koniec przyjmowania wniosków. Stan na 24 grudnia 2026 r.: konsultacje, obowiązują dotychczasowe zasady. Pełne PWZ zdobywa się osobno: nostryfikacja albo LEW, egzamin z polskiego i LEK. Zamiast stażu minister może uznać 2 lata pracy w Polsce.',
      },
      documents: [
        'Dyplom lekarza z apostille lub legalizacją',
        'Dyplom specjalisty z apostille lub legalizacją',
        'Potwierdzenie 3 lat pracy jako specjalista',
        'Zaświadczenie z placówki w Polsce',
        'Dokument z polskiego na poziomie B1',
        ...stay,
      ],
      more: { id: 'zgoda-ministra-dla-specjalistow', label: 'Zgoda ministra dla specjalistów' },
    };
  }

  return {
    ...key,
    title: 'Najpierw uznanie dyplomu, potem staż i egzaminy',
    facts: facts(
      ['ok. 1,5 roku', 'co najmniej; nasz szacunek'],
      [range(FEES.lew + (eu ? 0 : FEES.language), FEES.recognition + FEES.language), 'LEW albo nostryfikacja i egzamin z polskiego'],
      INTERN_PAY,
    ),
    steps: [
      {
        title: 'Potwierdź dyplom: LEW albo nostryfikacja',
        text: 'LEW to test po polsku, dwa razy w roku. Nostryfikację prowadzi uczelnia, do 90 dni i dłużej, gdy zleci egzaminy.',
        meta: `${zl(FEES.lew)} LEW`,
        metaNote: `do ${zl(FEES.recognition)} nostryfikacja`,
      },
      language,
      internship(diploma),
      FINAL_EXAM,
      FULL_LICENSE,
    ],
    documents: ['Dyplom z apostille lub legalizacją', 'Tłumaczenia przysięgłe', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
    more: { id: 'dyplom-spoza-ue-krok-po-kroku', label: 'Dyplom spoza UE krok po kroku' },
  };
}

export const ROUTES: LicenseRoute[] = (['pl', 'ue', 'non'] as const).flatMap((d) =>
  (['ue', 'non'] as const).flatMap((c) => (['nie', 'tak'] as const).map((s) => route(d, c, s))),
);
