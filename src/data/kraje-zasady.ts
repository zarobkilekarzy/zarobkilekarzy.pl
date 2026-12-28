/**
 * Porównywarka krajów (/kraje/porownaj/, od 17.12.2026): wiersze tabeli (COMPARE_GROUPS) i zasady systemów ochrony zdrowia.
 * Każda komórka zasady: krótka wartość z zamkniętej listy, jedno zdanie szczegółu, źródło pierwotne (z przypisu tekstu
 * serwisu albo akt prawny) i tekst serwisu, z którego pochodzi. Kraje z opisem systemu mają wszystkie komórki;
 * kraj bez opisu w serwisie (pozostałe kraje Unii) ma same liczby. Dowody do komórek: research/kraje/.
 */
import { COUNTRIES, METRICS, type Country, type CountryCode, type MetricKey } from '@/data/kraje';
import cells from '@/data/kraje-zasady.json';

export type RuleKey =
  | 'payer' | 'funding' | 'copayGp' | 'referral' | 'balanceBilling'
  | 'dualPractice' | 'privateInsurance' | 'privateProvidersPublicMoney'
  | 'waitMeasured' | 'payTransparency' | 'noFault';

export interface Rule {
  label: string;
  /** co dokładnie porównujemy — dymek przy nazwie wiersza */
  hint: string;
}

export interface RuleCell {
  value: string;
  detail?: string;
  source: { label: string; href: string };
  /** tekst serwisu, z którego pochodzi wartość */
  text?: string;
}

export const RULES: Record<RuleKey, Rule> = {
  payer: { label: 'Kto zbiera i wydaje pieniądze', hint: 'Jeden publiczny płatnik, płatnicy regionalni, kilka kas, kasy konkurujące o ubezpieczonych albo kilka programów dla różnych grup.' },
  funding: { label: 'Skąd pieniądze publiczne', hint: 'Główne źródło: składka liczona od dochodu, podatki, składka od osoby (ta sama bez względu na dochód) albo kilka źródeł naraz.' },
  copayGp: { label: 'Dopłata za wizytę u lekarza rodzinnego', hint: 'Czy pacjent płaci przy wizycie u lekarza pierwszego kontaktu i w jakiej formie.' },
  referral: { label: 'Specjalista bez skierowania', hint: 'Czy do specjalisty trzeba skierowania od lekarza pierwszego kontaktu, żeby wizytę opłacił publiczny płatnik.' },
  balanceBilling: { label: 'Opłata ponad urzędowy cennik', hint: 'Czy lekarz z umową z publicznym płatnikiem może wziąć od pacjenta więcej, niż przewiduje cennik.' },
  dualPractice: { label: 'Lekarz szpitala publicznego leczy prywatnie', hint: 'Czy i na jakich zasadach lekarz zatrudniony w publicznym szpitalu może równolegle przyjmować pacjentów prywatnie.' },
  privateInsurance: { label: 'Rola prywatnych polis', hint: 'Zastępcza — zamiast publicznej; uzupełniająca — pokrywa dopłaty pacjenta; dodatkowa — za szybszy termin lub wygodę.' },
  privateProvidersPublicMoney: { label: 'Prywatne placówki za publiczne pieniądze', hint: 'Czy prywatne gabinety i szpitale leczą na koszt publicznego płatnika.' },
  waitMeasured: { label: 'Pomiar czasu oczekiwania', hint: 'Czy państwo mierzy i publikuje czas oczekiwania na leczenie według jednej definicji.' },
  payTransparency: { label: 'Jawność płac lekarzy', hint: 'Czy wiadomo, ile publicznych pieniędzy dostaje lekarz: imiennie, jako średnie albo wcale.' },
  noFault: { label: 'Odszkodowanie bez dowodu winy', hint: 'Czy pacjent może dostać odszkodowanie za szkodę przy leczeniu bez udowadniania winy lekarza (system no-fault).' },
};

/** Wiersze porównywarki: miary liczbowe z src/data/kraje.ts, zasady stąd i dwa opisy z huba (model, jawność). */
export type CompareRow = { kind: 'metric'; key: MetricKey } | { kind: 'rule'; key: RuleKey } | { kind: 'text'; key: 'model' | 'openness' };
const m = (key: MetricKey): CompareRow => ({ kind: 'metric', key });
const r = (key: RuleKey): CompareRow => ({ kind: 'rule', key });

export const COMPARE_GROUPS: { id: string; title: string; rows: CompareRow[] }[] = [
  { id: 'system', title: 'Jak działa system', rows: [{ kind: 'text', key: 'model' }, r('payer'), r('funding')] },
  { id: 'pieniadze', title: 'Pieniądze', rows: [m('healthGdp'), m('perCapitaEur'), m('perCapitaPps'), m('publicShare'), m('oopShare')] },
  { id: 'pacjent', title: 'Pacjent', rows: [r('copayGp'), r('referral'), r('balanceBilling'), m('unmet'), m('unmetCost'), m('unmetWait')] },
  { id: 'lekarze', title: 'Lekarze i sektor prywatny', rows: [m('doctors'), m('paySpecialistSalaried'), m('paySpecialistSelf'), m('payGpSelf'), r('dualPractice'), r('privateInsurance'), r('privateProvidersPublicMoney')] },
  { id: 'wyniki', title: 'Wyniki i opinie', rows: [m('lifeExp'), m('treatable'), m('satOecd'), m('satStada'), m('satIpsos')] },
  { id: 'jawnosc', title: 'Jawność i nadzór', rows: [{ kind: 'text', key: 'openness' }, r('payTransparency'), r('waitMeasured'), r('noFault')] },
];

/** liczba wierszy porównywarki — „w 30 punktach” w hubie i pod wykresami w tekstach o krajach */
export const COMPARE_POINTS = COMPARE_GROUPS.reduce((n, g) => n + g.rows.length, 0);

/**
 * Stały jednoznakowy identyfikator punktu (liczby albo zasady) w adresie porównania: `?kraje=pl,de&punkty=39s`.
 * Kod QR na grafice z porównywarki prowadzi do wybranych punktów, a krótki adres to rzadszy kod, który da się
 * zeskanować z pomniejszonego obrazka. Znaków nie zmieniamy ani nie używamy ponownie (adresy z grafik są w obiegu):
 * nowy punkt dostaje nowy znak z [0-9a-z] (bez „l” i „o” — mylą się z 1 i 0), usunięty zostawia lukę.
 */
export const POINT_IDS: Partial<Record<MetricKey | RuleKey, string>> = {
  payer: '1', funding: '2',
  healthGdp: '3', perCapitaEur: '4', perCapitaPps: '5', publicShare: '6', oopShare: '7',
  copayGp: '8', referral: '9', balanceBilling: 'a', unmet: 'b', unmetCost: 'c', unmetWait: 'd',
  doctors: 'e', paySpecialistSalaried: 'f', paySpecialistSelf: 'g', payGpSelf: 'h', dualPractice: 'i', privateInsurance: 'j', privateProvidersPublicMoney: 'k',
  lifeExp: 'm', treatable: 'n', satOecd: 'p', satStada: 'q', satIpsos: 'r',
  payTransparency: 's', waitMeasured: 't', noFault: 'u',
};
{
  const ids = Object.values(POINT_IDS);
  if (new Set(ids).size !== ids.length || ids.some((id) => !/^[0-9a-km-np-z]$/.test(id))) throw new Error('POINT_IDS: znak powtórzony albo spoza [0-9a-z] bez „l” i „o”');
}

/** Identyfikator punktu w adresie; punkt bez znaku w POINT_IDS przerywa build (wiersz, którego nie da się dać na grafikę). */
export function pointId(key: MetricKey | RuleKey): string {
  const id = POINT_IDS[key];
  if (!id) throw new Error(`POINT_IDS: brak znaku dla punktu „${key}” — dopisz nowy (nie używany wcześniej)`);
  return id;
}

/**
 * Kraje w porównywarce w kolejności listy wyboru: Polska, kraje z opisem systemu (mają też zasady), pozostałe kraje Unii
 * alfabetycznie (same liczby) i na końcu średnia Unii. Kraj poza statystykami (`outsideStats`: Kuba) nie wchodzi wcale.
 */
const plCountry = COUNTRIES.find((c) => c.code === 'PL')!;
const euAverage = COUNTRIES.find((c) => c.code === 'EU')!;
export const COMPARE_COUNTRY_GROUPS = {
  pl: plCountry,
  described: COUNTRIES.filter((c) => c.text && !c.outsideStats && c.code !== 'EU' && c.code !== 'PL'),
  others: COUNTRIES.filter((c) => !c.text && c.code !== 'EU' && c.code !== 'PL').sort((a, b) => a.name.localeCompare(b.name, 'pl')),
  eu: euAverage,
};
export const COMPARE_COUNTRIES: Country[] = [plCountry, ...COMPARE_COUNTRY_GROUPS.described, ...COMPARE_COUNTRY_GROUPS.others, euAverage];

/** Nazwa kraju w nagłówku kolumny, w podpisie komórki na telefonie i na grafice; średnia Unii — „Średnia UE-27”. */
export const compareName = (c: Country) => (c.code === 'EU' ? 'Średnia UE-27' : c.name);

/** Nazwa miary w porównywarce: bez dopisku o źródle w nawiasie (źródło stoi pod nazwą). */
export const compareMetricLabel = (key: MetricKey) => METRICS[key].label.replace(/ \((OECD|STADA|Ipsos|Eurostat)[^)]*\)$/, '');

/** adres porównania wybranych krajów (kody jak w src/data/kraje.ts; w adresie małymi literami) */
export const compareHref = (codes: CountryCode[]) => `/kraje/porownaj/?kraje=${codes.map((c) => c.toLowerCase()).join(',')}`;

export const RULE_CELLS = cells as Partial<Record<CountryCode, Partial<Record<RuleKey, RuleCell | null>>>>;

export const ruleCell = (code: CountryCode, key: RuleKey): RuleCell | undefined => RULE_CELLS[code]?.[key] ?? undefined;

/** Tekst pustej komórki zasady: średnia Unii nie ma zasad systemu, kraje Unii bez opisu — tylko liczby. */
export const ruleGap = (code: CountryCode) => (code === 'EU' ? 'nie dotyczy' : RULE_CELLS[code] ? 'nie opisaliśmy' : 'brak opisu kraju');

/**
 * Luki w miarach liczbowych, które da się wyjaśnić: zamiast „brak danych” komórka mówi, dlaczego liczby nie ma.
 * Klucz `KRAJ:miara`. Polska nie może mieć gołego „brak danych” (decyzja usera 17.12.2026).
 */
export interface MetricGap {
  label: string;
  note: string;
  text?: string;
}

export const METRIC_GAPS: Partial<Record<`${CountryCode}:${MetricKey}`, MetricGap>> = {
  'PL:paySpecialistSelf': {
    label: 'nikt nie publikuje',
    note: 'Dochodów lekarzy z własnej praktyki i z kontraktów Polska do OECD nie przekazuje, a w kraju nikt ich nie publikuje. Od 5.08.2026 r. minister zdrowia może żądać od placówek danych o wynagrodzeniach, ale ustawa nie przewiduje ich publikacji.',
    text: '/mechanizmy/brak-jawnosci/',
  },
  'PL:payGpSelf': {
    label: 'nikt nie publikuje',
    note: 'Dochodów lekarzy rodzinnych prowadzących własną praktykę Polska do OECD nie przekazuje, a w kraju nikt ich nie publikuje. Od 5.08.2026 r. minister zdrowia może żądać od placówek danych o wynagrodzeniach, ale ustawa nie przewiduje ich publikacji.',
    text: '/mechanizmy/brak-jawnosci/',
  },
};

export const metricGap = (code: CountryCode, key: MetricKey): MetricGap | undefined => METRIC_GAPS[`${code}:${key}`];
