/**
 * Treści strony głównej (copy). Kształty danych pochodzą z src/types.ts,
 * więc te same bloki można wypełnić innymi danymi na podstronach.
 * Treści współdzielone (artykuły, słowniczek) żyją w kolekcjach — src/content.
 */
import type { BarRow, PathCard, Stat, TextItem, Tool, Topic } from '@/types';
import { LINKS as QUEUE_LINKS } from '@/data/kolejki';
import { DEBT, LINKS as DEBT_LINKS } from '@/data/zadluzenie';
import { GUS_MAY_2026, LINKS as PAY_LINKS, MEDIANS } from '@/data/rozklad-wynagrodzen';
import { CURRENT, CURRENT_PLAN, formatMld } from '@/data/budzet-nfz';
import { OVERALL_MEDIAN, PEOPLE, SOURCE as PIT } from '@/data/dochody-w-pit';
import { monitoring } from '@/lib/monitoring';
import { HEADLINE } from '@/data/zarobki-ujawnione-listy';
import { formatDate, formatPL, plural } from '@/lib/format';

import imgKontrakty from '@/assets/img/temat-kontrakty.jpg';
import imgDyzury from '@/assets/img/mechanizm-zatrudnienie.jpg';
import imgKolejki from '@/assets/img/temat-kolejki.jpg';
import imgKsztalcenie from '@/assets/img/temat-ksztalcenie.jpg';

/** Odsetek placówek z pełną listą płac w monitoringu, %. */
const LISTS_SHARE = Math.round((HEADLINE.lists / monitoring.facilities.length) * 100);

export const keyNumbers: Stat[] = [
  {
    value: LISTS_SHARE,
    unit: '%',
    desc: `publicznych placówek przysłało pełną listę płac lekarzy za ${monitoring.year} r. (${formatPL(HEADLINE.lists)} z ${formatPL(monitoring.facilities.length)})`,
    accuracy: 'exact',
    source: 'Watchdog Polska',
    href: monitoring.source.url,
  },
  {
    prefix: '~',
    value: 73,
    unit: '%',
    desc: 'specjalistów pracuje na kontrakcie albo zleceniu — łącznej kwoty dla jednej osoby nikt nie publikuje',
    accuracy: 'est',
    source: 'AOTMiT za: Rzeczpospolita',
    href: PAY_LINKS.aotmit,
  },
  {
    value: 4.2,
    decimals: 1,
    unit: 'mies.',
    desc: 'średni czas oczekiwania na specjalistę, choć budżet NFZ od 2015 r. realnie się podwoił',
    accuracy: 'exact',
    source: 'Barometr WHC 2025',
    href: QUEUE_LINKS.whc2025,
  },
  {
    prefix: '~',
    value: DEBT.last.total / 1e9,
    decimals: 1,
    unit: 'mld zł',
    desc: `długu publicznych szpitali na ${formatDate(new Date(DEBT.last.end))}`,
    accuracy: 'est',
    source: 'MZ, Rynek Zdrowia',
    href: DEBT_LINKS.mz,
  },
];

export const paths: PathCard[] = [
  {
    kicker: 'Jestem pacjentem',
    title: 'Prawa, kolejki i Twoje konto',
    desc: 'Co Ci przysługuje u lekarza, jak działa kolejka na SOR, jak sprawdzić w IKP rozliczone wizyty i dokąd iść, gdy coś poszło nie tak.',
    tags: ['Prawa pacjenta', 'SOR', 'IKP'],
    href: '/dla-pacjenta/',
    pictogram: 'serce',
  },
  {
    kicker: 'Chcę zrozumieć zarobki',
    title: 'Ile i za co płacimy lekarzom',
    desc: 'Od Twojej składki do wypłaty lekarza, w czterech przystankach. Sumy widać na każdym z nich, a łącznej kwoty dla jednej osoby na żadnym.',
    tags: ['Składka', 'Plan NFZ', 'Kontrakty'],
    href: '/ile-placimy/',
    featured: true,
    pictogram: 'pieniadze',
  },
  {
    kicker: 'Idę na medycynę',
    title: 'Kształcenie lekarzy krok po kroku',
    desc: 'Rekrutacja, studia, LEK ze stażem i specjalizacja: co Cię czeka na każdym etapie i ile to trwa.',
    tags: ['Progi', 'LEK', 'Specjalizacja'],
    href: '/droga-do-zawodu/',
    pictogram: 'torba',
  },
];

export const topics: Topic[] = [
  { title: 'Kontrakty i etaty', desc: '~73% specjalistów rozlicza się jako firma. Co to zmienia?', href: '/mechanizmy/kontrakt-vs-etat/', image: imgKontrakty, position: '42% 50%' },
  { title: 'Dyżury i wieloetatowość', desc: 'Kilka placówek, kilka umów — i nikt nie widzi sumy.', href: '/mechanizmy/wieloetatowosc/', image: imgDyzury, position: '40% 45%' },
  { title: 'Pieniądze a kolejki', desc: 'Budżet NFZ rośnie, czas oczekiwania nie maleje. Dlaczego?', href: '/dane/budzet-nfz/#pieniadze-a-kolejka', image: imgKolejki, position: '32% 50%' },
  { title: 'Dostęp do zawodu', desc: 'Limity miejsc i puste rezydentury. Skąd biorą się braki?', href: '/mechanizmy/reglamentacja-dostepu/', image: imgKsztalcenie, position: '50% 50%' },
];

export const waitingTimes: { rows: BarRow[]; max: number; average: number } = {
  max: 14,
  average: 4.2,
  rows: [
    { label: 'Neurochirurg', value: 13.1, display: '13,1', highlight: true },
    { label: 'Endokrynolog', value: 12.9, display: '12,9' },
    { label: 'Gastroenterolog', value: 9.9, display: '9,9' },
    { label: 'Kardiolog', value: 4.6, display: '4,6' },
    { label: 'Okulista', value: 3.0, display: '3,0' },
  ],
};

export const steps: TextItem[] = [
  {
    title: 'Płacimy wszyscy.',
    text: `Z naszych składek i dotacji z budżetu NFZ planuje wydać w 2026 r. ok. ${formatMld(CURRENT.costs)} mld zł. Duża część trafia do szpitali i przychodni, a stamtąd — na wynagrodzenia.`,
  },
  {
    title: 'Nikt nie widzi sumy.',
    text: 'Lekarz może pracować w kilku placówkach naraz — na etacie, kontrakcie i dyżurach. Każda płaci osobno, a łącznej kwoty nie publikuje nikt.',
  },
  {
    title: 'Rozwiązanie jest proste.',
    text: 'Co kwartał jawne dane o łącznych wynagrodzeniach z placówek z umową z NFZ — pod stałym identyfikatorem, bez nazwisk.',
  },
];

export const rights: TextItem[] = [
  { title: 'Informacja o stanie zdrowia', text: 'Zrozumiała, pełna — także o rokowaniu i alternatywnych metodach leczenia.' },
  { title: 'Druga opinia', text: 'Możesz poprosić lekarza o konsultację z innym lekarzem.' },
  { title: 'Leczenie bólu', text: 'Placówka ma obowiązek ocenić ból i go łagodzić.' },
  { title: 'Dokumentacja medyczna', text: 'Pierwsza kopia w żądanym zakresie jest bezpłatna.' },
];

/** Przeglądarka monitoringu — w „Sprawdź sam” na głównej i w kaflach hubów (data/narzedzia.ts). */
export const monitoringTool: Tool = {
  icon: 'pin',
  label: 'Przeglądarka',
  title: 'Monitoring płac lekarzy',
  desc: `${formatPL(monitoring.facilities.length)} ${plural(monitoring.facilities.length, ['placówka publiczna', 'placówki publiczne', 'placówek publicznych'])}. Kto ujawnił dane o wynagrodzeniach, kto odmówił, kto milczy.`,
  href: '/dane/monitoring-watchdog/',
  pictogram: 'szpital',
};

export const tools: Tool[] = [
  monitoringTool,
  {
    icon: 'chart',
    label: 'Symulatory',
    title: 'Podaż lekarzy i pielęgniarek',
    desc: 'Zmieniaj nabór, wyjazdy i odejścia z zawodu — zobacz, ilu lekarzy i pielęgniarek będzie pracować za 10, 20 i 30 lat.',
    href: '/analizy/symulator-podazy-lekarzy/',
    links: [
      { label: 'Lekarzy', href: '/analizy/symulator-podazy-lekarzy/' },
      { label: 'Pielęgniarek', href: '/analizy/symulator-podazy-pielegniarek/' },
    ],
  },
];

export const principles: TextItem[] = [
  { title: 'Źródło przy każdej liczbie', text: 'Linkujemy wyłącznie do ogólnodostępnych dokumentów, danych i odpowiedzi na wnioski o informację publiczną.' },
  { title: 'Szacunek to nie fakt', text: 'Każdą daną oznaczamy jako dokładną lub szacunkową. Puste pola zostawiamy puste — nie zgadujemy.' },
  { title: 'Mechanizmy, nie nazwiska', text: 'Opisujemy, jak działa system. Nie wskazujemy konkretnych lekarzy i nie publikujemy danych osobowych.' },
  { title: 'Prawo do sprostowania', text: 'Widzisz błąd? Napisz do nas. Poprawiamy tekst i zmieniamy datę aktualizacji.' },
];

/** Najwyższy udokumentowany kontrakt, zł miesięcznie (/dane/rekordy/) — wykres w hero (`PAY_SCALE`). */
export const RECORD = 316079;
/** Godziny pracy wykazane w 2024 r. przez jednego lekarza (szpital powiatowy) — karta „Rekord czasu”; źródło w /dane/rekordy/. */
export const RECORD_HOURS = 11577;

/** Słupki w hero: kwoty miesięczne brutto, zł, w jednej skali (home/PayScale); ostatni to rekord. */
export const PAY_SCALE = {
  poland: GUS_MAY_2026.deciles[4],
  contract: MEDIANS.specKontrakt,
  /** szacunek: suma roczna z PIT ze wszystkich badanych źródeł ÷ 12 */
  pit: OVERALL_MEDIAN / 12,
  record: RECORD,
} as const;
/** Ile median płac w Polsce mieści się w rekordzie. */
export const RECORD_TIMES = Math.round(PAY_SCALE.record / PAY_SCALE.poland);

/** Koszty z planu NFZ na rok w toku rozłożone równo na sekundy roku, zł (home/NfzCounter). */
export const NFZ_PER_DAY = (CURRENT.costs * 1e9) / (CURRENT.year % 4 ? 365 : 366);
export const NFZ_PER_SECOND = NFZ_PER_DAY / 86_400;

/** Napisy, kotwice i adresy sekcji (components/home/); wersja angielska: homeText w src/data/en/home.ts. */
export const homeText = {
  hero: {
    eyebrow: 'Przewodnik po pracy i zarobkach lekarzy',
    title: ['Zarobki lekarzy.', 'Bez emocji, ze\u00a0źródłami'],
    lead: 'Wyjaśniamy, jak publiczne pieniądze płyną od składki zdrowotnej do gabinetu — i co z tego wynika dla pacjentów. Przy każdej liczbie podajemy źródło i zaznaczamy, czy to dana dokładna, czy szacunek.',
    primary: 'Zacznij od przewodnika',
    secondary: 'Najważniejsze dane',
    stats: 'Cztery liczby na start',
    chart: {
      bars: [
        { value: `${formatPL(PAY_SCALE.poland)} zł`, label: 'typowa pensja w Polsce' },
        { value: `${formatPL(PAY_SCALE.contract)} zł`, label: 'typowy kontrakt specjalisty w jednym szpitalu' },
        { value: `ok. ${formatPL(PAY_SCALE.pit / 1000)} tys. zł`, label: 'typowy lekarz łącznie, według PIT' },
      ],
      record: { value: `${formatPL(PAY_SCALE.record)} zł`, label: 'rekord: jeden lekarz, jeden szpital, jeden miesiąc', times: `${RECORD_TIMES} typowe pensje` },
      note: [
        'Miesięcznie, brutto, w jednej skali; „typowy” = mediana. Kontrakt to przychód firmy lekarza, nie pensja.',
        `PIT to nasz szacunek z danych MF za ${PIT.year} r. o ${formatPL(PEOPLE)} lekarzach i dentystach: suma roczna ÷ 12, przy ryczałcie przed odjęciem kosztów.`,
      ],
      sources: [
        { label: 'GUS, maj 2026', href: GUS_MAY_2026.href },
        { label: 'AOTMiT, luty 2026', href: PAY_LINKS.aotmit },
        { label: 'PIT: MF, oprac. KR Consulting, CC BY-NC-SA 4.0', href: '/dane/dochody-w-pit/' },
        { label: 'Rekordy', href: '/dane/rekordy/' },
      ],
    },
  },
  counter: {
    id: 'licznik',
    title: 'Dziś, od północy do tej chwili, NFZ wydał ok.',
    unit: 'zł',
    cells: [
      { value: `${formatPL(NFZ_PER_SECOND)} zł`, text: 'co sekundę — prawie cała typowa miesięczna pensja brutto w Polsce' },
      { value: `${formatPL(NFZ_PER_DAY / 1e6)} mln zł`, text: 'średnio każdego dnia, także w święta' },
      { value: 'Nie wiadomo', text: 'ile z tego dostaje jeden lekarz ze wszystkich szpitali razem. Tej kwoty nikt nie publikuje', accent: true },
    ],
    note: `Szacunek: ${formatPL(CURRENT.costs, 2)} mld zł kosztów z planu NFZ na ${CURRENT.year} r. (stan na ${CURRENT_PLAN.dateShort}) podzielone równo na sekundy roku.`,
    link: { label: 'Budżet NFZ', href: '/dane/budzet-nfz/' },
  },
  start: {
    eyebrow: 'Od czego zacząć',
    title: 'Trzy ścieżki przez temat',
    aside: 'Nie musisz czytać wszystkiego. Wybierz punkt wyjścia, który pasuje do Ciebie — każda ścieżka prowadzi od podstaw do szczegółowych danych.',
  },
  latest: {
    id: 'nowe',
    eyebrow: 'Nowe i zaktualizowane',
    title: 'Co nowego w przewodniku',
    all: { label: 'Wszystkie analizy', href: '/analizy/' },
    news: { label: 'Aktualności projektu', href: '/aktualnosci/' },
  },
  perspectives: {
    id: 'perspektywy',
    title: ['Jeden temat.', 'Wiele perspektyw'],
    text: 'Pacjent, lekarz, dyrektor szpitala, płatnik. Pokazujemy, jak decyzja w jednym miejscu systemu odbija się w pozostałych — opisujemy mechanizmy, a nie konkretne osoby.',
    button: { label: 'Jak działa system', href: '/mechanizmy/' },
  },
  data: {
    id: 'dane',
    eyebrow: 'Dane',
    title: 'Liczby, które warto znać',
    aside: 'Wybrane wskaźniki z naszych działów danych. Każdy wykres prowadzi do pełnego zestawienia z metodologią i linkami do źródeł.',
    chart: {
      title: 'Ile miesięcy czeka pacjent na wizytę u specjalisty',
      /** jednostka przy wielkiej liczbie i skrót przy wykresie */
      unit: 'miesiąca',
      unitShort: 'mies.',
      text: `Tyle średnio czeka się na wizytę u neurochirurga w ramach NFZ. Średnia dla wszystkich specjalistów to ${formatPL(waitingTimes.average, 1)} miesiąca.`,
      caption: `Średni czas oczekiwania na poradę specjalisty w ramach NFZ: ${waitingTimes.rows
        .map((row, i) => `${row.label.toLowerCase()} ${row.display}${i === 0 ? ' miesiąca' : ''}`)
        .join(', ')}. Średnia dla wszystkich specjalności: ${formatPL(waitingTimes.average, 1)} miesiąca.`,
      source: 'Źródło: Barometr Fundacji Watch Health Care 2025',
      link: { label: 'Budżet NFZ i kolejki', href: '/dane/budzet-nfz/#pieniadze-a-kolejka' },
    },
    lists: {
      label: `Jawne listy płac · ${HEADLINE.listsLabel}`,
      title: `${HEADLINE.over500kPct}% rozliczeń przekracza 500 tys. zł rocznie`,
      positions: 'Rozliczeń',
      over500k: 'Ponad 500 tys. zł',
      over1m: 'Ponad 1 mln zł',
    },
    record: {
      label: 'Rekord czasu',
      unit: 'godzin w rok',
      text: 'Tyle pracy wykazał w 2024 r. jeden lekarz na kontrakcie w szpitalu powiatowym, choć cały rok miał 8784 godziny. Według dokumentów te same godziny liczono w kilku tytułach naraz. Śledztwo zawieszono, zarzutów nikomu nie przedstawiono (stan na 15.09.2026).',
      link: { label: 'Skąd ta liczba', href: '/dane/rekordy/#rekord-czasu-wiecej-godzin-niz-ma-rok' },
    },
    sections: 'Działy danych',
    all: { label: 'Wszystkie zestawienia danych', href: '/dane/' },
  },
  explainer: { eyebrow: 'Temat w 30 sekund', title: 'Skąd ten cały spór', glossaryHref: '/slownik/' },
  patient: {
    id: 'pacjent',
    eyebrow: 'Dla pacjenta',
    title: 'Znaj swoje prawa u\u00a0lekarza',
    lead: 'Krótko i konkretnie: co Ci przysługuje, na jakiej podstawie i gdzie się zwrócić, gdy coś pójdzie nie tak.',
    photoAlt: 'Lekarz omawia z pacjentem wydruk dokumentacji medycznej',
    badge: { value: '0 zł', label: 'pierwsza kopia dokumentacji medycznej', note: 'art. 28 ustawy o prawach pacjenta' },
    primary: { label: 'Poznaj prawa pacjenta', href: '/prawa-pacjenta/' },
    secondary: { label: 'Karta do druku', href: '/prawa-pacjenta/druk/' },
  },
  principles: { id: 'zasady', eyebrow: 'Jak pracujemy', title: 'Zasady, którym możesz zaufać', link: { label: 'Metodologia', href: '/o-projekcie/#zasady' } },
};
/** `counter.rate` — ile na sekundę, gdy licznik nie idzie w złotych (strona angielska: euro) */
export type HomeText = Omit<typeof homeText, 'counter'> & { counter: (typeof homeText)['counter'] & { rate?: number } };
