/**
 * Pliki z danymi do pobrania (spis: /dane/do-pobrania/; adresy: /media/dane/<slug>.csv i paczka
 * /media/dane/<slug>.zip z plikiem README.txt — endpointy w pages/media/dane/). Każdy plik powstaje
 * w buildzie z tego samego modułu danych co strona, z której pochodzi, więc aktualizacja danych
 * zmienia też plik.
 *
 * Format jak w plikach GUS: separator średnik, przecinek dziesiętny, UTF-8 z BOM i wiersze CRLF —
 * polski Excel otwiera plik bez kreatora importu, a pandas czy R czytają go z `sep=';'`, `decimal=','`.
 * Liczby bez zaokrągleń (wyjątek opisuje pole `rounding`) i bez spacji tysięcy; pusta komórka = brak danej.
 *
 * Nowy plik: wpis w DATASETS z historią zmian (`changelog`, ostatni wpis = publikacja). Zmiana danych w pliku
 * (nowe wiersze, poprawka, nowa kolumna) = nowy wpis na początku `changelog` — z niego bierze się data
 * „stan danych”. Objaśnienia kolumn (`glossary`) i granice danych (`caveats`) trafiają do README w paczce.
 */
import { EARLY_LIMITS, LIMITS } from '@/data/english-division';
import { BUDGET, CURRENT, CURRENT_PLAN, DRAFT_2027 } from '@/data/budzet-nfz';
import { LINKS as WHC, WHC_EARLY, WHC_EDITIONS } from '@/data/kolejki';
import { LINKS as DEBT, SPZOZ_EARLY, SPZOZ_QUARTERS } from '@/data/zadluzenie';
import { LINKS as OZ, PUBLIC_HEALTH } from '@/data/naklady-oz';
import { LINKS as SPEC, PAY_ACT, RESIDENT_PAY, SPECIALTIES } from '@/data/wedlug-specjalizacji';
import { FIRST_INSTANCE_2000_2009, FIRST_INSTANCE_YEARS, LINKS as COURTS, PENALTY_YEARS, REVOCATIONS } from '@/data/odpowiedzialnosc-zawodowa-lekarzy';
import { FIRST_YEAR, LEK, LINKS as DROPOUT, rate } from '@/data/odsiew-na-medycynie';
import { grid, RESPONSE } from '@/components/monitoring/grid';
import { grid as sorGrid } from '@/components/sor/grid';
import { sorArchive } from '@/lib/sor/history';
import { archiveCoverage, archiveMonths, monthsBetween, type SorArchive } from '@/lib/sor/archive';
import { monitoring } from '@/lib/monitoring';
import { contact } from '@/data/o-serwisie';
import { identity } from '@/data/seo/identity';
import { formatDate, formatPL, plural } from '@/lib/format';
import { zip } from '@/lib/media/zip';

type Cell = string | number | null;

/** Działy spisu plików na /dane/do-pobrania/ (kolejność = kolejność na stronie). */
export const DATASET_GROUPS = {
  zarobki: 'Zarobki',
  finanse: 'Pieniądze: NFZ i szpitale',
  kolejki: 'Kolejki',
  ksztalcenie: 'Studia i specjalizacja',
  nadzor: 'Odpowiedzialność zawodowa',
} as const;
export type DatasetGroup = keyof typeof DATASET_GROUPS;

export interface DatasetChange {
  date: Date;
  /** jedno, dwa zdania, zwykły tekst (trafia na stronę i do README) */
  text: string;
}

export interface Dataset {
  /** nazwa pliku bez rozszerzenia */
  slug: string;
  title: string;
  /** co jest w pliku: zakres i miary */
  desc: string;
  /** strona serwisu, z której pochodzą dane, i jej nazwa w linku */
  route: string;
  page: string;
  /** inne strony, które opisują te same dane — plik trafia też do ich schema.org/Dataset */
  alsoOn?: string[];
  /** źródło pierwotne, jednym zdaniem */
  source: string;
  group: DatasetGroup;
  columns: string[];
  rows: Cell[][];
  /** objaśnienia kolumn do README: [kolumna, definicja]; kolumny oczywiste można pominąć */
  glossary?: [string, string][];
  /** granice danych — czego z tymi liczbami nie robić (README) */
  caveats?: string[];
  /** zaokrąglenia, gdy plik je ma — README podaje je zamiast „bez zaokrągleń” */
  rounding?: string;
  /** historia zmian pliku, od najnowszego; ostatni wpis = publikacja */
  changelog: DatasetChange[];
}

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);
const PUBLISHED = 'Plik opublikowany.';
const NEW_FILES = d('2026-12-12');

/* ---------- Limity przyjęć ---------- */

const limits = [...EARLY_LIMITS, ...LIMITS];
const first = limits[0];
const last = limits.at(-1)!;

/* ---------- Zobowiązania SPZOZ: szereg od III kw. 2003 (wcześniejsze kwartały osobno, licznik długu ich nie używa) ---------- */

const spzoz = [...SPZOZ_EARLY, ...SPZOZ_QUARTERS];

/* ---------- Barometr WHC ---------- */

const whc = [...WHC_EARLY, ...WHC_EDITIONS.map((e) => ({ ...e, href: WHC.whcRaporty }))];
const quarter = (label: string) => label.replace(' ', ' kw. ');

/* ---------- Programy lekowe: archiwum list oczekujących (tools/programy-lekowe), nowe miesiące dochodzą same ---------- */

interface ListyNfz {
  okres: string;
  /** dzień zapisania miesiąca w archiwum */
  wersja: string;
  programy: { kod: string; nazwa: string }[];
  podmioty: { kod: string; nazwa: string; woj: string; ukryty?: boolean }[];
  komorki: { nazwa: string; miasto: string }[];
  /** [program, podmiot, komórka | null, pilny 0/1, czeka, przyjęci, dni | null] */
  wiersze: [number, number, number | null, number, number, number, number | null][];
  flagi: { podmiot: string }[];
}
const LISTY = Object.values(import.meta.glob<ListyNfz>('../../data/programy-lekowe/20??-??.json', { eager: true, import: 'default' })).sort((a, b) =>
  a.okres.localeCompare(b.okres),
);
const LISTY_PUBLISHED = d('2026-11-09');
// kody oddziałów NFZ 01–16 idą alfabetycznie (to nie TERYT)
const WOJ_NFZ = ['dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie'];
const MIESIACE = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const miesiac = (okres: string) => `${MIESIACE[Number(okres.slice(5)) - 1]} ${okres.slice(0, 4)}`;
const listyWiersze = (m: ListyNfz): Cell[][] => {
  const doWyjasnienia = new Set(m.flagi.map((f) => f.podmiot));
  return m.wiersze
    .filter(([, , , , czeka, przyjeci]) => czeka > 0 || przyjeci > 0)
    .map(([program, podmiot, komorka, pilny, czeka, przyjeci, dni]) => {
      const p = m.podmioty[podmiot];
      const k = komorka === null ? null : m.komorki[komorka];
      return [
        m.okres,
        WOJ_NFZ[Number(p.woj) - 1],
        m.programy[program].kod,
        m.programy[program].nazwa,
        p.ukryty ? null : p.kod,
        p.nazwa,
        k?.nazwa ?? null,
        k?.miasto ?? null,
        pilny ? 'pilny' : 'stabilny',
        czeka,
        przyjeci,
        dni,
        doWyjasnienia.has(p.kod) ? 'dane szpitala do wyjaśnienia' : null,
      ];
    });
};
/** miesiące dopisane do archiwum po publikacji pliku — każdy to wpis w historii zmian */
const listyChanges: DatasetChange[] = LISTY.filter((m) => d(m.wersja) > LISTY_PUBLISHED)
  .map((m) => ({ date: d(m.wersja), text: `Dopisany miesiąc: ${miesiac(m.okres)}.` }))
  .reverse();

/* ---------- Monitoring płac (Sieć Obywatelska Watchdog Polska) — te same kolumny co przycisk CSV w przeglądarce ---------- */

const mon = grid.load(monitoring);
const monColumns = grid.csv!.columns(mon.data);
const monLists = monitoring.facilities.filter((f) => f.payroll).length;
const MON_PUBLISHED = NEW_FILES;
/** objaśnienia z dymków przeglądarki (jedno źródło tekstu): etykieta kolumny lub filtra → treść */
const hint = (label: string) => {
  const text = [...grid.columns, ...grid.facets].find((c) => c.label === label)?.hint;
  if (!text) throw new Error(`Brak objaśnienia „${label}” w components/monitoring/grid.ts`);
  return text;
};
/** przedziały rozkładu — etykiety kolumn „Lekarzy: …” */
const histogram = mon.data.labels;

/* ---------- Kolejki na SOR: archiwum miesięcy (lib/sor/archive) — nowe dni dopisuje sam nocny build ---------- */

/** null = build bez archiwum (SOR_HISTORIA=0, lokalnie bez pliku na produkcji) — pliku wtedy nie ma w spisie */
const SOR = await sorArchive();
/** dzień wypchnięcia pliku na produkcję (wpis „Plik opublikowany”) */
const SOR_PUBLISHED = d('2026-12-12');
const dayAfter = (iso: string) => new Date(d(iso).getTime() + 86_400_000);
/** objaśnienia z legendy tabeli wszystkich SOR (jedno źródło tekstu) */
const sorHint = (label: string) => {
  const text = sorGrid.columns.find((c) => c.label === label)?.hint;
  if (!text) throw new Error(`Brak objaśnienia „${label}” w components/sor/grid.ts`);
  return text;
};
const SOR_COLORS = [
  { label: 'żółta', of: 'żółtej', grid: 'Żółta', norm: 60, hours: 2 },
  { label: 'zielona', of: 'zielonej', grid: 'Zielona', norm: 120, hours: 4 },
  { label: 'niebieska', of: 'niebieskiej', grid: 'Niebieska', norm: 240, hours: 6 },
];
/**
 * Historia zmian sama z archiwum: miesiąc zamknięty po publikacji (data = noc, w której doszedł pierwszy dzień
 * z dalszego miesiąca) i dopisane dni bieżącego miesiąca (data = noc po ostatnim dniu w archiwum). Zamknięty
 * nie znaczy kompletny — wpis podaje, ile dni miał pomiary, i miesiące bez żadnego pomiaru.
 */
function sorChanges(a: SorArchive): DatasetChange[] {
  const months = archiveCoverage(a);
  const closed = months.slice(1).map((next, i) => {
    const m = months[i];
    const days = m.days === m.of ? `wszystkie ${m.of} dni z pomiarami` : `pomiary w ${m.days} z ${m.of} dni`;
    const gaps = monthsBetween(m.month, next.month).map((g) => ` Bez pomiarów: ${miesiac(g)}.`);
    return { date: dayAfter(next.first), text: `Zamknięty miesiąc: ${miesiac(m.month)}, ${days}.${gaps.join('')}` };
  });
  const latest = { date: dayAfter(a.days.at(-1)!), text: `Dopisane dni do ${formatDate(d(a.days.at(-1)!))}.` };
  // tej samej nocy, w której miesiąc się zamyka, zostaje sam wpis o miesiącu
  return [...closed, latest]
    .filter((c, i, all) => c.date > SOR_PUBLISHED && all.findIndex((x) => x.date.getTime() === c.date.getTime()) === i)
    .sort((x, y) => y.date.getTime() - x.date.getTime());
}

function sorDataset(a: SorArchive): Dataset {
  const first = a.days[0];
  const last = a.days.at(-1)!;
  return {
    slug: 'kolejki-sor-miesiecznie',
    title: 'Kolejki na SOR miesiąc po miesiącu',
    desc: `Kolejki na szpitalnych oddziałach ratunkowych miesiąc po miesiącu od początku pomiarów (${formatDate(d(first))} – ${formatDate(d(last))}), osobno dla każdego numeru TOPSOR: liczba pomiarów, osoby czekające przed kontaktem z lekarzem (średnio i najwięcej), odsetek odczytów ponad normą i odsetek odczytów „powyżej…” (bez liczby) w kategoriach żółtej, zielonej i niebieskiej, braki danych ze źródła. Bieżący miesiąc dochodzi z każdym dniem.`,
    route: '/prawa-pacjenta/sor/',
    page: 'Prawa pacjenta: Kolejki na SOR',
    source: 'pacjent.gov.pl, system TOPSOR — stan kolejki, który zgłaszają szpitale, zapisywany przez redakcję co 10 minut; obliczenia własne',
    group: 'kolejki',
    columns: [
      'miesiąc', 'numer TOPSOR', 'SOR', 'miasto', 'województwo', 'wspólna kolejka z SOR w',
      'dni z pomiarami', 'pomiary', 'pomiary bez danych ze źródła, %',
      'osoby przed lekarzem, średnio', 'osoby przed lekarzem, najwięcej', 'ponad normą, %',
      ...SOR_COLORS.flatMap((c) => [`odczyty: ${c.label}`, `ponad normą: ${c.label}, %`, `„powyżej…”: ${c.label}, %`]),
    ],
    rows: archiveMonths(a).map((m) => [
      m.month, m.key, m.title, m.city, m.region, m.twin,
      m.days, m.requests, m.missing,
      m.waitingAvg, m.waitingMax, m.over,
      ...m.byColor.flatMap((c) => [c.n, c.over, c.capped]),
    ]),
    glossary: [
      ['miesiąc', `Miesiąc czasu polskiego (RRRR-MM). Pierwszy zaczyna się ${formatDate(d(first))} (początek pomiarów), bieżący kończy na dniu z daty stanu danych.`],
      ['numer TOPSOR', 'Numer oddziału w systemie TOPSOR na pacjent.gov.pl — wiersz to jedna kolejka.'],
      ['SOR', sorHint('SOR')],
      ['wspólna kolejka z SOR w', 'Miasto drugiego SOR z tym samym numerem TOPSOR; puste, gdy numer ma jeden SOR.'],
      ['dni z pomiarami', 'Dni miesiąca, w których pytaliśmy portal o ten SOR.'],
      ['pomiary', `Zapytania o ten SOR: co 10 minut, czyli 144 na pełną dobę, a w dni zmiany czasu 138 (marzec) albo 150 (październik). Mniej, niż wynika z liczby dni, oznacza przerwę w pomiarach; pierwszy dzień (${formatDate(d(first))}) jest niepełny.`],
      ['pomiary bez danych ze źródła, %', `${sorHint('Braki danych')} Mianownik: wszystkie pomiary z kolumny „pomiary”.`],
      ['osoby przed lekarzem, średnio', `${sorHint('Czeka średnio')} Tu: średnio ze wszystkich pomiarów miesiąca, w których portal podał kolejkę.`],
      ['osoby przed lekarzem, najwięcej', 'Najwięcej osób przed kontaktem z lekarzem w jednym pomiarze w miesiącu.'],
      ['ponad normą, %', sorHint('Ponad normą')],
      ...SOR_COLORS.flatMap((c): [string, string][] => [
        [`odczyty: ${c.label}`, `Pomiary, w których w kategorii ${c.of} ktoś czekał i portal podał czas — z nich liczone są dwa następne odsetki.`],
        [`ponad normą: ${c.label}, %`, sorHint(c.grid)],
        [`„powyżej…”: ${c.label}, %`, `Odsetek odczytów, w których portal zamiast czasu podaje tylko „powyżej ${c.norm} minut” (do połowy grudnia 2026 r. dopiero „powyżej ${c.hours} godzin”).`],
      ]),
    ],
    rounding: 'odsetki i średnia (obliczenia własne z liczby pomiarów) zaokrąglone do 0,1, pozostałe liczby bez zaokrągleń',
    caveats: [
      'TOPSOR pokazuje to, co zgłaszają szpitale: liczbę osób na kolejnych etapach i przybliżony czas oczekiwania. To deklaracje szpitali, nie niezależny pomiar.',
      '„Powyżej…” to reguła portalu, ta sama dla wszystkich SOR: ponad próg portal nie podaje liczby, więc wiadomo tylko, że czas go przekroczył — o ile, nie wiadomo.',
      'W połowie grudnia 2026 r. portal obniżył ten próg z 2, 4 i 6 godzin do normy: 60, 120 i 240 minut. Odsetków „powyżej…” sprzed zmiany i po niej nie da się więc porównać, a w grudniu są wymieszane. W tym samym momencie skokowo wzrósł odsetek ponad normą, choć liczba czekających nie wzrosła. Przyczyny nie znamy, więc także tych odsetków nie należy porównywać z okresem sprzed zmiany.',
      'Luki w pomiarach widać w kolumnach „dni z pomiarami” i „pomiary”. Miesiące z różną liczbą dni (pierwszy i bieżący są niepełne) porównuj odsetkami i średnimi, nie sumami.',
    ],
    changelog: [
      ...sorChanges(a),
      { date: d('2026-12-30'), text: 'Poprawka: od połowy grudnia 2026 r. brakowało odczytów z nowym zapisem portalu („powyżej 60 minut”), więc odsetki ponad normą były zaniżone. Cały plik jest przeliczony z zapisanych pomiarów; kolumny „powyżej 2/4/6 godzin” nazywają się teraz „powyżej…”.' },
      { date: SOR_PUBLISHED, text: PUBLISHED },
    ],
  };
}

/* ---------- Specjalizacje ---------- */

const pay = (priority: boolean) => (priority ? RESIDENT_PAY.priority : RESIDENT_PAY.other);

/* ---------- Pliki ---------- */

export const DATASETS: Dataset[] = [
  {
    slug: 'monitoring-watchdog',
    title: 'Płace lekarzy w szpitalach: monitoring „Ile zarabiają lekarze?”',
    desc: `${formatPL(monitoring.facilities.length)} publicznych placówek zapytanych o roczne wynagrodzenia lekarzy za ${monitoring.year} r.: jak odpowiedziały, a dla ${monLists} placówek z pełną listą płac — liczba lekarzy, fundusz płac, mediana, kwartyle, najwyższa kwota i rozkład w przedziałach. Te same kolumny co eksport z przeglądarki monitoringu.`,
    route: '/dane/monitoring-watchdog/',
    page: 'Dane: Przeglądarka monitoringu płac lekarzy',
    alsoOn: ['/dane/zarobki-ujawnione-listy/'],
    source: `${monitoring.source.name}, monitoring „${monitoring.source.monitoring}” (wnioski o informację publiczną i odpowiedzi placówek); ludność — GUS, Bank Danych Lokalnych; listy płac zestawione przez redakcję`,
    group: 'zarobki',
    columns: monColumns.map((c) => c.label),
    rows: mon.rows.map((r) => monColumns.map((c) => c.value(r))),
    glossary: [
      ['Nr sprawy', 'Numer sprawy na platformie fedrowanie Sieci Obywatelskiej Watchdog Polska; pod adresem z ostatniej kolumny są wniosek i odpowiedź placówki.'],
      ['Ludność', hint('Miejscowość')],
      ['Ludność dotyczy', '„miasta” albo „gminy” — czego dotyczy liczba w kolumnie „Ludność”.'],
      ['Sieć szpitali (PSZ)', hint('Sieć szpitali')],
      ['Odpowiedź', `${hint('Odpowiedź')} Kategorie: ${Object.values(RESPONSE).map((r) => r.label).join(', ')}.`],
      ['Lekarzy na liście', hint('Lekarzy')],
      ['Fundusz płac (zł)', hint('Fundusz płac')],
      ['Mediana (zł)', hint('Mediana')],
      ['Kwartyl dolny (zł)', 'Kwota, poniżej której jest jedna czwarta lekarzy z listy.'],
      ['Kwartyl górny (zł)', 'Kwota, poniżej której są trzy czwarte lekarzy z listy.'],
      ['Najwyższa (zł)', hint('Najwyższa')],
      ['Ponad 500 tys. zł', hint('>500 tys.')],
      ['Ponad 1 mln zł', hint('>1 mln')],
      ['Udział top 10 (%)', hint('Top 10')],
      ['Dane zbiorcze (opis)', 'Gdy placówka zamiast imiennej listy kwot przysłała zestawienie zbiorcze (np. liczbę lekarzy w przedziałach kwot) — co w nim jest.'],
      [`Lekarzy: ${histogram[0]}`, `Ta i ${histogram.length - 1} kolejnych kolumn „Lekarzy: …”: ilu lekarzy z listy dostało od placówki roczne brutto w danym przedziale (przedziały wspólne dla wszystkich placówek, do ${histogram.at(-1)}).`],
    ],
    caveats: [
      `Każda kwota to wypłata jednej placówki za ${monitoring.year} r., brutto. Lekarz pracujący w kilku miejscach dostaje pieniądze z kilku placówek — ile zarobił łącznie, z tych danych nie wynika.`,
      `Listy przysłała część placówek (${monLists} z ${formatPL(monitoring.facilities.length)}). To nie jest próba losowa — nie uogólniaj median i rozkładów na wszystkie szpitale.`,
      'W pliku są nazwy placówek, bez nazwisk lekarzy.',
    ],
    changelog: [
      ...(d(monitoring.updated) > MON_PUBLISHED ? [{ date: d(monitoring.updated), text: `Dane odświeżone ze źródła (stan na ${formatDate(d(monitoring.updated))}).` }] : []),
      { date: MON_PUBLISHED, text: `${PUBLISHED} Dane z monitoringu w stanie na ${formatDate(d(monitoring.updated))}.` },
    ],
  },
  {
    slug: 'limity-przyjec-kierunek-lekarski',
    title: 'Limity przyjęć na kierunek lekarski',
    desc: `Miejsca w limicie przyjęć w latach ${first.year}–${last.year}: ogółem, w języku obcym i po polsku. Wersja końcowa, z nowelizacjami wydanymi w tym samym naborze.`,
    route: '/analizy/english-division/',
    page: 'Analiza: English Division',
    alsoOn: ['/analizy/ciecie-limitow-na-medycyne/'],
    source: 'Rozporządzenia ministra zdrowia w sprawie limitu przyjęć (do 2011/12 — w sprawie limitów przyjęć na studia medyczne, załącznik nr 7; od 2012/13 — załącznik nr 1); sumy po uczelniach — obliczenia własne',
    group: 'ksztalcenie',
    columns: ['rok akademicki', 'limit ogółem', 'w języku obcym', 'po polsku', 'rozporządzenie', 'rozporządzenia zmieniające', 'tekst rozporządzenia'],
    rows: limits.map((r) => [
      r.year,
      r.total,
      r.foreign,
      r.total - r.foreign,
      `Dz.U. ${r.act.label}`,
      r.amendments?.map((a) => `Dz.U. ${a.label}`).join(', ') ?? null,
      r.act.href,
    ]),
    glossary: [
      ['limit ogółem', 'Suma czterech kolumn załącznika dla kierunku lekarskiego we wszystkich uczelniach: studia stacjonarne po polsku, miejsca dla cudzoziemców na stacjonarnych po polsku, niestacjonarne po polsku i studia w języku innym niż polski.'],
      ['w języku obcym', 'Miejsca na studiach stacjonarnych lub niestacjonarnych w języku innym niż polski (English Division).'],
      ['po polsku', 'Limit ogółem minus miejsca w języku obcym.'],
      ['rozporządzenia zmieniające', 'Nowelizacje wydane w tym samym naborze; liczby w pliku są w brzmieniu po tych zmianach.'],
    ],
    caveats: [
      'Limit to liczba miejsc, nie liczba przyjętych ani absolwentów.',
      'Akty sprzed 2009/10 nie mają osobnej kolumny studiów w języku obcym, więc ich sum nie dopisujemy — nie są porównywalne.',
      'Akty z lat 2009–2011 to skany: liczby odczytane z obrazu stron, dwukrotnie.',
    ],
    changelog: [
      { date: d('2026-12-12'), text: `Dopisane lata ${first.year}–2011/12 z rozporządzeń w sprawie limitów przyjęć na studia medyczne.` },
      { date: d('2026-10-16'), text: PUBLISHED },
    ],
  },
  {
    slug: 'budzet-nfz-plany-finansowe',
    title: 'Budżet NFZ: plany finansowe',
    desc: `Koszty i przychody w planach finansowych NFZ ${BUDGET[0].year}–2027, mld zł: plan ostateczny, wykonanie i dotacja z budżetu państwa. ${CURRENT.year} r. — plan w toku, 2027 r. — projekt planu.`,
    route: '/dane/budzet-nfz/',
    page: 'Dane: Budżet NFZ i kolejki rok po roku',
    source: 'Plany finansowe i łączne sprawozdania finansowe NFZ (BIP NFZ); projekt planu na 2027 r. — stenogram sejmowej Komisji Zdrowia z 2.07.2026',
    group: 'finanse',
    columns: ['rok', 'etap planu', 'koszty ogółem, mld zł', 'przychody ogółem, mld zł', 'koszty świadczeń, mld zł', 'wykonanie: koszty, mld zł', 'dotacja z budżetu państwa, mld zł', 'źródło'],
    rows: [
      ...BUDGET.map((r) => [
        r.year,
        r.status === 'final' ? 'plan ostateczny' : `plan w toku, stan na ${CURRENT_PLAN.dateShort}`,
        r.costs,
        r.revenue,
        r.benefits,
        r.executed,
        r.subsidy,
        r.href,
      ]),
      // projekt planu jest zrównoważony: przychody = koszty; w stenogramie kwoty w tys. zł — tu do 3 miejsc jak w planach
      [2027, 'projekt planu', Math.round(DRAFT_2027.total * 1000) / 1000, Math.round(DRAFT_2027.total * 1000) / 1000, Math.round(DRAFT_2027.benefits * 1000) / 1000, null, DRAFT_2027.subsidy, DRAFT_2027.href],
    ],
    glossary: [
      ['etap planu', 'Plan ostateczny — po wszystkich zmianach w ciągu roku; plan w toku — wersja po ostatnim zarządzeniu prezesa NFZ zmieniającym plan; projekt planu — przed zatwierdzeniem.'],
      ['koszty ogółem, mld zł', 'Pozycja „koszty ogółem” planu finansowego NFZ — ile Fundusz mógł wydać.'],
      ['przychody ogółem, mld zł', 'Pozycja „przychody ogółem” tego samego planu.'],
      ['koszty świadczeń, mld zł', 'Koszty świadczeń opieki zdrowotnej w planie — część kosztów ogółem.'],
      ['wykonanie: koszty, mld zł', 'Pozycja „B. Koszty działalności operacyjnej” łącznego rachunku zysków i strat w sprawozdaniu finansowym NFZ za dany rok. Inny układ pozycji niż plan — punkt kontrolny, nie ta sama seria.'],
      ['dotacja z budżetu państwa, mld zł', 'Dotacja podmiotowa z budżetu państwa w planie (art. 97 ust. 8a ustawy o świadczeniach). Przed 2020 r. plan nie miał tej pozycji; bez dotacji celowych, np. na ratownictwo.'],
      ['źródło', 'Plik planu finansowego w BIP NFZ (dla 2026 r. — zarządzenie zmieniające plan, dla 2027 r. — stenogram Komisji Zdrowia). Sprawozdania finansowe — na stronie zestawienia.'],
    ],
    caveats: [
      'Kwoty nominalne, bez uwzględnienia inflacji.',
      'Nie łącz planu z wykonaniem ani przychodów z kosztami w jednej serii; zmiany rok do roku licz w obrębie jednej kolumny.',
    ],
    changelog: [
      { date: d('2026-12-12'), text: 'Dopisane wykonanie za lata 2015–2019 (koszty działalności operacyjnej z łącznych sprawozdań finansowych NFZ).' },
      { date: d('2026-10-16'), text: PUBLISHED },
    ],
  },
  {
    slug: 'naklady-na-ochrone-zdrowia-art-131c',
    title: 'Publiczne nakłady na ochronę zdrowia (art. 131c)',
    desc: `Nakłady na ochronę zdrowia w rozumieniu art. 131c ustawy o świadczeniach, ${PUBLIC_HEALTH[0].year}–${PUBLIC_HEALTH.at(-1)!.year}, mld zł: próg ustawowy jako % PKB sprzed dwóch lat, plan i wykonanie.`,
    route: '/dane/budzet-nfz/',
    page: 'Dane: Budżet NFZ i kolejki rok po roku',
    source: 'GUS i Ministerstwo Zdrowia, „Wydatki na ochronę zdrowia w latach …”, tabl. 2 i 3; 2025–2027 — wystąpienia ministra zdrowia na Komisji Zdrowia i uzasadnienia projektów ustaw budżetowych',
    group: 'finanse',
    columns: ['rok', 'próg z art. 131c, % PKB sprzed dwóch lat', 'plan, mld zł', 'rodzaj planu', 'wykonanie, mld zł', 'wykonanie, % PKB sprzed dwóch lat', 'źródło'],
    rows: PUBLIC_HEALTH.map((r) => [
      r.year,
      r.threshold,
      r.plan,
      { budget: 'ustawa budżetowa', derived: 'wyliczony z wystąpień MZ', draft: 'projekt ustawy budżetowej' }[r.planStatus],
      r.executed ?? null,
      r.executedGdp ?? null,
      r.href,
    ]),
    glossary: [
      ['próg z art. 131c, % PKB sprzed dwóch lat', `Minimum, które rząd musi zaplanować na zdrowie: odsetek PKB z roku n−2 (art. 131c ust. 1; tekst ustawy: ${OZ.act}).`],
      ['plan, mld zł', 'Kwota z ustawy budżetowej z początku roku; 2025 — wyliczona z wystąpień ministra zdrowia; 2027 — projekt ustawy budżetowej.'],
      ['wykonanie, mld zł', 'Nakłady faktycznie poniesione według GUS i MZ (tabl. 3). Obejmują wydatki budżetu w części 46, dział 851 w innych częściach budżetu i koszty NFZ po odjęciu pieniędzy z budżetu państwa i Funduszu Medycznego.'],
    ],
    caveats: [
      'To nie są „wydatki na zdrowie jako % PKB” z porównań międzynarodowych (Eurostat, OECD): te obejmują też wydatki prywatne i liczą się od PKB z tego samego roku.',
      'Nie dodawaj do tych kwot kosztów z planu NFZ — NFZ już tu jest, netto.',
      'Plan i wykonanie to różne wielkości: w latach 2019–2024 wykonanie było co roku wyższe od planu.',
    ],
    changelog: [{ date: NEW_FILES, text: PUBLISHED }],
  },
  {
    slug: 'zobowiazania-spzoz-kwartalnie',
    title: 'Zobowiązania SPZOZ kwartał po kwartale',
    desc: `Zobowiązania wszystkich samodzielnych publicznych zakładów opieki zdrowotnej na koniec kwartału, ${quarter(spzoz[0][0])} – ${quarter(spzoz.at(-1)![0])}, mln zł: ogółem i wymagalne (po terminie płatności).`,
    route: '/dane/zadluzenie-szpitali/',
    page: 'Dane: Zadłużenie szpitali',
    source: 'Ministerstwo Zdrowia, zobowiązania ogółem i wymagalne SPZOZ (dane ankietowe, kwartalne)',
    group: 'finanse',
    columns: ['kwartał', 'zobowiązania ogółem, mln zł', 'w tym wymagalne, mln zł', 'źródło'],
    rows: spzoz.map(([label, total, overdue]) => [quarter(label), total, overdue, DEBT.mz]),
    glossary: [
      ['zobowiązania ogółem, mln zł', 'Wszystkie zobowiązania SPZOZ na koniec kwartału, także te, których termin zapłaty jeszcze nie minął.'],
      ['w tym wymagalne, mln zł', 'Część zobowiązań po terminie płatności.'],
    ],
    caveats: [
      'Tylko samodzielne publiczne zakłady opieki zdrowotnej — bez szpitali działających jako spółki i bez instytutów badawczych.',
      'Kwoty nominalne. Zobowiązania to nie strata: część to bieżące faktury z terminem płatności w przyszłości.',
      'MZ nie opisuje w pliku zmian w zbiorze placówek ani przyczyn skoków w szeregu (np. spadku zobowiązań wymagalnych pod koniec 2005 r.).',
    ],
    changelog: [
      { date: d('2026-12-12'), text: 'Dopisane kwartały od III kw. 2003 do IV kw. 2019 z tego samego pliku MZ.' },
      { date: d('2026-10-16'), text: PUBLISHED },
    ],
  },
  {
    slug: 'barometr-whc-czas-oczekiwania',
    title: 'Czas oczekiwania na świadczenie',
    desc: `Średni czas oczekiwania w kolejnych edycjach Barometru WHC, ${whc[0].label} – ${whc.at(-1)!.label}, w miesiącach: na pojedyncze świadczenie i na poradę specjalisty. W 2020 r. badania nie było.`,
    route: '/dane/budzet-nfz/',
    page: 'Dane: Budżet NFZ i kolejki rok po roku',
    source: 'Fundacja Watch Health Care, Barometr WHC — raporty z kolejnych edycji; pojedyncze świadczenie — szereg z raportu IX/X 2025 (rys. 2)',
    group: 'kolejki',
    columns: ['edycja badania', 'rok', 'pojedyncze świadczenie, mies.', 'porada specjalisty, mies.', 'źródło'],
    rows: whc.map((e) => [e.label, e.year, e.single, e.specialist, e.href]),
    glossary: [
      ['edycja badania', 'Miesiące, w których fundacja zbierała dane.'],
      ['pojedyncze świadczenie, mies.', `Średni czas oczekiwania na pojedyncze świadczenie — szereg z raportu IX/X 2025, rys. 2 (${WHC.whc2025}).`],
      ['porada specjalisty, mies.', 'Średni czas oczekiwania na poradę u lekarza specjalisty, z tekstu raportu danej edycji. Pusta komórka — raport edycji nie podaje średniej. X/XI 2013: raport podaje słownie „średnio 2 miesiące”.'],
      ['źródło', 'Raport edycji (2012–2014) albo spis raportów fundacji.'],
    ],
    caveats: [
      'Barometr to badanie fundacji (deklaracje placówek o terminach), nie rejestr NFZ.',
      'Dwie miary to dwie różne serie — w latach 2013–2014 porada specjalisty wychodziła krócej niż średnia wszystkich świadczeń. Nie łącz ich w jednej linii.',
    ],
    changelog: [
      { date: d('2026-12-12'), text: 'Dopisane edycje 2012–2014 (porada specjalisty od X/XI 2013) z linkami do raportów tych edycji.' },
      { date: d('2026-10-16'), text: PUBLISHED },
    ],
  },
  {
    slug: 'programy-lekowe-listy-oczekujacych',
    title: 'Programy lekowe: listy oczekujących',
    desc: `Osoby na listach oczekujących do programów lekowych na koniec miesiąca (${LISTY.map((m) => miesiac(m.okres)).join(', ')}) według programu, szpitala i komórki: kategoria (pilny, stabilny), czekający, przyjęci w miesiącu i średni czas oczekiwania w dniach. Tylko komórki, w których ktoś czekał albo został przyjęty. Miesięcy, których NFZ już nie udostępnia, w pliku nie ma.`,
    route: '/analizy/programy-lekowe-kolejki/',
    page: 'Analiza: Kolejki do programów lekowych',
    source: 'NFZ, Gdzie się leczyć — pliki z danymi o listach oczekujących, zapisywane co miesiąc przez redakcję; praktyki, których nazwa może zawierać imię i nazwisko, połączone w jedną pozycję na województwo',
    group: 'kolejki',
    columns: ['miesiąc', 'województwo', 'kod programu', 'program', 'kod świadczeniodawcy', 'świadczeniodawca', 'komórka', 'miejscowość', 'kategoria', 'czekający', 'przyjęci w miesiącu', 'średni czas oczekiwania, dni', 'uwagi'],
    rows: LISTY.flatMap(listyWiersze),
    glossary: [
      ['województwo', 'Oddział wojewódzki NFZ, z którym placówka ma umowę.'],
      ['kod świadczeniodawcy', 'Kod placówki w NFZ. Pusty przy praktykach połączonych w jedną pozycję na województwo (nazwa może zawierać imię i nazwisko).'],
      ['kategoria', 'Kategoria medyczna z listy oczekujących: pilny albo stabilny.'],
      ['czekający', 'Osoby na liście na koniec miesiąca.'],
      ['średni czas oczekiwania, dni', 'Jak podaje NFZ dla tej komórki i kategorii.'],
      ['uwagi', '„dane szpitala do wyjaśnienia” — szpital zgłosił w programie więcej czekających, niż NFZ podaje leczonych w tym programie w całym kraju w poprzednim roku; opis na stronie analizy.'],
    ],
    caveats: [
      'NFZ udostępnia tylko bieżące pliki — miesiące, których nie zdążyliśmy zapisać, przepadły. Brak miesiąca w pliku to brak archiwum, nie brak kolejki.',
      'Listy oczekujących prowadzą i zgłaszają do NFZ szpitale — to ich zapis, nie pomiar NFZ.',
    ],
    changelog: [...listyChanges, { date: LISTY_PUBLISHED, text: PUBLISHED }],
  },
  ...(SOR ? [sorDataset(SOR)] : []),
  {
    slug: 'specjalizacje-29-dziedzin',
    title: 'Specjalizacje: pensje rezydentów, miejsca i egzaminy',
    desc: `${SPECIALTIES.length} dziedzin z zestawienia na stronie: pensja zasadnicza rezydenta (od ${PAY_ACT.from}), stawka godzinowa z ogłoszeń (2023), miejsca szkoleniowe w sesji jesiennej 2025, kandydaci na miejsce i część testowa PES w sesjach 2023–2025.`,
    route: '/dane/wedlug-specjalizacji/',
    page: 'Dane: Według specjalizacji: pensje rezydentów i miejsca szkoleniowe',
    source: `Rozporządzenie MZ o wynagrodzeniu rezydentów (Dz.U. ${PAY_ACT.label.replace('Dz.U. ', '')}); CMKP — liczba miejsc i wyniki rekrutacji, jesień 2025; raport „Lekarze – oferty pracy” za 2023 r.; CEM — wyniki części testowej PES; kandydaci na miejsce — zestawienie dyrektora CMKP za portalem Beauty Razem (10.12.2025)`,
    group: 'ksztalcenie',
    columns: [
      'dziedzina',
      'dziedzina priorytetowa',
      'pensja zasadnicza rezydenta, pierwsze 2 lata, zł/mies.',
      'pensja zasadnicza rezydenta, po 2 latach, zł/mies.',
      'stawka z ogłoszeń 2023, zł/h',
      'miejsca rezydenckie, jesień 2025',
      'miejsca pozarezydenckie, jesień 2025',
      'kandydaci na miejsce',
      'więcej miejsc niż kandydatów',
      'zajęte miejsca rezydenckie',
      'zajęte miejsca pozarezydenckie',
      'PES (test): podejścia 2023–2025',
      'PES (test): wynik co najmniej 60%',
    ],
    rows: SPECIALTIES.map((s) => [
      s.name,
      s.priority ? 'tak' : 'nie',
      pay(s.priority).first,
      pay(s.priority).later,
      s.rate ?? null,
      s.rez,
      s.nonRez,
      typeof s.candidates === 'number' ? s.candidates : null,
      s.candidates === 'below-1' ? 'tak' : null,
      s.takenRez ?? null,
      s.takenNonRez ?? null,
      s.pes?.n ?? null,
      s.pes?.passed ?? null,
    ]),
    glossary: [
      ['dziedzina priorytetowa', 'Na liście priorytetowych dziedzin medycyny (rozporządzenie MZ, Dz.U. 2022 poz. 2814, z neurologią od 1.07.2023) — wyższa pensja rezydenta.'],
      ['pensja zasadnicza rezydenta, pierwsze 2 lata, zł/mies.', `Wynagrodzenie zasadnicze brutto z rozporządzenia (${PAY_ACT.label}, od ${PAY_ACT.from}), bez dodatków i bez zwiększenia za zobowiązanie do pracy w Polsce (+700 zł w dziedzinie priorytetowej, +600 zł w pozostałych).`],
      ['stawka z ogłoszeń 2023, zł/h', `Średnia stawka godzinowa brutto z ogłoszeń o pracę w 2023 r. (${SPEC.offers2023}). Pusta — dziedziny nie ma w raporcie. To oferty, nie wypłaty.`],
      ['miejsca rezydenckie, jesień 2025', 'Miejsca w trybie rezydenckim (w tym doktoranckie), suma 16 województw.'],
      ['kandydaci na miejsce', `Kandydaci, którzy wybrali dziedzinę jako pierwszą we wniosku, na jedno miejsce — zestawienie dyrektora CMKP po trzecim etapie, tylko dziedziny z ponad 10 miejscami (${SPEC.candidates}). Pusta — nie opublikowano.`],
      ['więcej miejsc niż kandydatów', '„tak” — chętnych było mniej niż miejsc.'],
      ['zajęte miejsca rezydenckie', 'Miejsca zajęte po dwóch etapach jesieni 2025; CMKP podało je tylko dla dziesięciu dziedzin w każdym trybie.'],
      ['PES (test): podejścia 2023–2025', 'Podejścia do części testowej Państwowego Egzaminu Specjalizacyjnego w sześciu sesjach (wiosna 2023 – jesień 2025), z list wyników CEM. Pusta — CEM nie publikuje wyników testu w tej dziedzinie.'],
      ['PES (test): wynik co najmniej 60%', 'Podejścia z wynikiem co najmniej 60% (próg zaliczenia testu). Części ustnej CEM nie publikuje — to nie jest zdawalność całego egzaminu.'],
    ],
    caveats: [
      'Pensja rezydenta to wynagrodzenie zasadnicze, nie cały dochód: bez dyżurów, dodatków i pracy poza rezydenturą.',
      'Stawki z ogłoszeń pochodzą z 2023 r. i dotyczą ofert, a miejsca i kandydaci — jednej sesji (jesień 2025). Nie porównuj ich jako jednego rocznika.',
    ],
    changelog: [{ date: NEW_FILES, text: PUBLISHED }],
  },
  {
    slug: 'lek-wyniki-uczelni',
    title: 'Wyniki LEK według uczelni',
    desc: `Lekarski Egzamin Końcowy, pierwsze podejście, egzamin po polsku, sześć sesji od wiosny 2024 do jesieni 2026: ${LEK.length} ${plural(LEK.length, ['uczelnia', 'uczelnie', 'uczelni'])} — liczba zdających, średni wynik względem średniej sesji i odsetek zdanych.`,
    route: '/analizy/odsiew-na-medycynie/',
    page: 'Analiza: Kto odpada z medycyny, a kto wyjeżdża',
    source: `Centrum Egzaminów Medycznych, statystyka LEK — wyniki lekarzy zdających po raz pierwszy według uczelni (${DROPOUT.cem}); obliczenia własne`,
    group: 'ksztalcenie',
    columns: ['uczelnia', 'typ uczelni', 'zdający po raz pierwszy, wiosna 2024 – jesień 2026', 'wynik względem średniej sesji, pkt', 'zdało, %'],
    rows: LEK.map((r) => [r.school, r.type, r.takers, r.diff, r.passed]),
    glossary: [
      ['typ uczelni', '„stara” — o długiej tradycji kształcenia lekarzy, „nowa” — pozostałe. Podział z raportu NIL „Barometr 25” (19 uczelni); uczelnie spoza raportu redakcja przypisała według tego samego kryterium (UJ Collegium Medicum, UM w Lublinie i CM UMK — „stare”). Lista na stronie analizy.'],
      ['zdający po raz pierwszy, wiosna 2024 – jesień 2026', 'Absolwenci uczelni zdający LEK po polsku po raz pierwszy, suma sesji, w których uczelnia była w statystykach CEM.'],
      ['wynik względem średniej sesji, pkt', 'Średni wynik absolwentów uczelni minus średni wynik sesji (punkty na 200), ważony liczbą zdających w każdej sesji. Zero — tak jak średnia.'],
      ['zdało, %', 'Odsetek zdających po raz pierwszy, którzy zdali.'],
    ],
    caveats: [
      'Tylko uczelnie, których absolwenci doszli już do egzaminu końcowego — najmłodszych kierunków tu nie ma.',
      'Nie każda uczelnia była we wszystkich sześciu sesjach (np. Uczelnia Medyczna im. Marii Skłodowskiej-Curie — od jesieni 2025 r.). Przy małej liczbie zdających jedna sesja mocno zmienia średnią.',
    ],
    changelog: [{ date: NEW_FILES, text: PUBLISHED }],
  },
  {
    slug: 'odsiew-i-rok-lekarski',
    title: 'Skreśleni na pierwszym roku medycyny',
    desc: `Kierunek lekarski, cała Polska, ${FIRST_YEAR[0].year}–${FIRST_YEAR.at(-1)!.year}: studenci pierwszego semestru i skreśleni w semestrach 1–2, osobno studenci narodowości polskiej i innej.`,
    route: '/analizy/odsiew-na-medycynie/',
    page: 'Analiza: Kto odpada z medycyny, a kto wyjeżdża',
    source: `Ministerstwo Zdrowia, aplikacja BASiW „Studenci i absolwenci kierunków medycznych” (dane POL-on, ${DROPOUT.mz})`,
    group: 'ksztalcenie',
    columns: ['rok akademicki', 'Polacy: studenci 1. semestru', 'Polacy: skreśleni w semestrach 1–2', 'Polacy: skreśleni, %', 'cudzoziemcy: studenci 1. semestru', 'cudzoziemcy: skreśleni w semestrach 1–2', 'cudzoziemcy: skreśleni, %'],
    rows: FIRST_YEAR.map(({ year, pl, foreign }) => [
      year,
      pl.first,
      pl.removed,
      Math.round(rate(pl) * 10) / 10,
      foreign.first,
      foreign.removed,
      Math.round(rate(foreign) * 10) / 10,
    ]),
    glossary: [
      ['Polacy: studenci 1. semestru', 'Studenci narodowości polskiej na pierwszym semestrze w danym roku akademickim.'],
      ['Polacy: skreśleni, %', 'Skreśleni w semestrach 1–2 jako odsetek studentów 1. semestru — obliczenie własne, zaokrąglone do 0,1.'],
    ],
    caveats: [
      'Skreślenie to nie zawsze rezygnacja z medycyny: część osób wraca na studia albo przenosi się na inną uczelnię. POL-on nie podaje przyczyn skreśleń.',
    ],
    changelog: [{ date: NEW_FILES, text: PUBLISHED }],
  },
  {
    slug: 'sady-lekarskie-kary',
    title: 'Sądy lekarskie: kary i odebrania prawa do zawodu',
    desc: `Kary orzeczone przez okręgowe sądy lekarskie (I instancja) rok po roku: wszystkie rodzaje kar w latach ${Object.keys(PENALTY_YEARS)[0]}–${Object.keys(PENALTY_YEARS).at(-1)}, pozbawienie prawa wykonywania zawodu od ${Object.keys(FIRST_INSTANCE_YEARS)[0]} r. oraz prawomocne odebrania prawa do zawodu w Polsce, Norwegii, Szwecji i Wielkiej Brytanii.`,
    route: '/analizy/odpowiedzialnosc-zawodowa-lekarzy/',
    page: 'Analiza: Najwyższa kara, której prawie się nie orzeka',
    source: `Naczelna Izba Lekarska — sprawozdania okręgowych sądów lekarskich i Naczelnego Sądu Lekarskiego (${COURTS.nilCourts}), sumy kolumn izb — obliczenia własne; Norwegia — Helsetilsynet; Szwecja — HSAN; Wielka Brytania — GMC, statystyki fitness to practise`,
    group: 'nadzor',
    columns: [
      'rok',
      'upomnienie',
      'nagana',
      'kara pieniężna',
      'zakaz pełnienia funkcji kierowniczych',
      'ograniczenie zakresu czynności',
      'zawieszenie prawa wykonywania zawodu',
      'pozbawienie prawa wykonywania zawodu (I instancja)',
      'Polska: prawomocne pozbawienia',
      'Norwegia: odebrania',
      'Szwecja: odebrania',
      'Wielka Brytania: skreślenia przez trybunał',
    ],
    rows: REVOCATIONS.map((r) => {
      const penalties = PENALTY_YEARS[r.year];
      return [r.year, ...(penalties ? penalties.slice(0, 6) : [null, null, null, null, null, null]), FIRST_INSTANCE_YEARS[r.year] ?? null, r.pl, r.no, r.se, r.uk];
    }),
    glossary: [
      ['upomnienie', `Kolumny od „upomnienie” do „pozbawienie…” to liczby kar z art. 83 ust. 1 ustawy o izbach lekarskich orzeczonych w I instancji (sprawozdania OSL, wiersze 7.5–7.11, suma 24 izb). Pełny podział kar — od ${Object.keys(PENALTY_YEARS)[0]} r.; wcześniej tylko pozbawienia.`],
      ['pozbawienie prawa wykonywania zawodu (I instancja)', `Orzeczenia nieprawomocne. W latach 2000–2009 łącznie ${FIRST_INSTANCE_2000_2009} (zestawienie orzeczeń OSL i NSL 2000–2014), bez podziału na lata.`],
      ['Polska: prawomocne pozbawienia', 'Pozbawienia prawa wykonywania zawodu w roku uprawomocnienia: orzeczenia OSL niezaskarżone i utrzymane albo orzeczone przez NSL w apelacji.'],
      ['Norwegia: odebrania', 'Tilbakekall av autorisasjon eller lisens — lekarze (Helsetilsynet).'],
      ['Szwecja: odebrania', 'Återkallelse av legitimation — lekarze (HSAN).'],
      ['Wielka Brytania: skreślenia przez trybunał', 'Erasure orzeczone przez Medical Practitioners Tribunal, w roku decyzji (GMC); bez skreśleń dobrowolnych i po review tribunals.'],
    ],
    caveats: [
      'To liczby kar, nie spraw ani ukaranych lekarzy: zakaz pełnienia funkcji kierowniczych może dołączyć do innej kary.',
      '2025: bez Koszalina (pusta kolumna w sprawozdaniu NIL). Orzeczenia I instancji z 2025 r. mogą się uprawomocnić później.',
      'Wielka Brytania: lata 2020–2021 zaburzone pandemią (mniej rozpraw); orzeczenia trybunału można zaskarżyć do sądu.',
      'Kraje mają różne procedury i liczby lekarzy — porównuj wskaźniki na 100 tys. lekarzy (opis i liczby lekarzy na stronie analizy), nie same liczby.',
    ],
    changelog: [{ date: NEW_FILES, text: PUBLISHED }],
  },
];

/* ---------- kontrola przy buildzie: kolumny, wiersze, objaśnienia ---------- */

for (const ds of DATASETS) {
  const bad = ds.rows.findIndex((row) => row.length !== ds.columns.length);
  if (bad >= 0) throw new Error(`Plik ${ds.slug}: wiersz ${bad + 1} ma ${ds.rows[bad].length} komórek, kolumn jest ${ds.columns.length}`);
  for (const [column] of ds.glossary ?? []) {
    if (!ds.columns.includes(column)) throw new Error(`Plik ${ds.slug}: objaśnienie do nieistniejącej kolumny „${column}”`);
  }
  if (!ds.changelog.length) throw new Error(`Plik ${ds.slug}: brak historii zmian (co najmniej wpis o publikacji)`);
}

/* ---------- CSV ---------- */

const cell = (c: Cell) => {
  if (c === null) return '';
  const text = typeof c === 'number' ? String(c).replace('.', ',') : c;
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Treść pliku: BOM, nagłówek, wiersze rozdzielone CRLF. */
export const toCsv = (ds: Dataset) => `﻿${[ds.columns, ...ds.rows].map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;

/** Adres pliku: /media/dane/<slug>.csv */
export const datasetUrl = (ds: Dataset) => `/media/dane/${ds.slug}.csv`;

/** Rozmiar pliku do opisu linku, np. „2 KB” */
const kb = (bytes: number) => `${formatPL(Math.max(1, Math.round(bytes / 1024)))} KB`;

/** Stan danych: data najnowszego wpisu historii zmian. */
export const datasetUpdated = (ds: Dataset) => ds.changelog.reduce((a, b) => (b.date > a ? b.date : a), ds.changelog[0].date);

/* ---------- Paczka ZIP: CSV + README.txt (endpoint pages/media/dane/[plik].zip.ts) ----------
 * Na /dane/do-pobrania/ jest tylko paczka. Sam CSV (/media/dane/<slug>.csv) zostaje pod stałym adresem: linkują
 * do niego strony serwisu i schema.org/Dataset (`datasetFiles`), a pliki są pod tymi adresami od 16.10.2026. */

/** Adres paczki: /media/dane/<slug>.zip */
export const datasetZipUrl = (ds: Dataset) => `/media/dane/${ds.slug}.zip`;


/** README.txt w paczce: co jest w pliku, źródło, format, kolumny, granice danych, historia zmian, licencja. */
export function datasetReadme(ds: Dataset, site: URL): string {
  const page = new URL(ds.route, site).href;
  const updated = formatDate(datasetUpdated(ds));
  const lines = [
    ds.title,
    '='.repeat(ds.title.length),
    '',
    ds.desc,
    '',
    `Stan danych: ${updated}`,
    `Źródło: ${ds.source}.`,
    `Opis, wykresy i przypisy: ${ds.page.replace(/^[^:]+: /, '')} — ${page}`,
    '',
    'PLIK',
    `${ds.slug}.csv — ${formatPL(ds.rows.length)} wierszy, ${ds.columns.length} kolumn.`,
    `Separator: średnik. Liczby: przecinek dziesiętny, bez spacji tysięcy, ${ds.rounding ?? 'bez zaokrągleń'}. Kodowanie: UTF-8 z BOM, wiersze CRLF.`,
    'Polski Excel otwiera plik bez kreatora importu. pandas: pd.read_csv(plik, sep=";", decimal=","); R: read.csv2(plik, fileEncoding="UTF-8-BOM").',
    'Pusta komórka oznacza brak danej, nie zero.',
    '',
    'KOLUMNY',
    ...ds.columns.map((column) => {
      const def = ds.glossary?.find(([c]) => c === column)?.[1];
      return def ? `- ${column}: ${def}` : `- ${column}`;
    }),
    ...(ds.caveats?.length ? ['', 'GRANICE DANYCH', ...ds.caveats.map((c) => `- ${c}`)] : []),
    '',
    'HISTORIA ZMIAN',
    ...ds.changelog.map((c) => `- ${formatDate(c.date)}: ${c.text}`),
    '',
    'LICENCJA I CYTOWANIE',
    `Licencja CC BY 4.0 (${identity.license}): możesz kopiować, przetwarzać i publikować dane, także komercyjnie, jeśli podasz źródło. Jeśli coś zmieniasz, zaznacz to.`,
    `Przykład: zarobkilekarzy.pl, ${ds.title}, stan danych na ${updated}, ${page}`,
    `Najnowsza wersja: ${new URL(datasetZipUrl(ds), site).href} (wszystkie pliki: ${new URL('/dane/do-pobrania/', site).href})`,
    '',
    `Błąd w danych? Napisz: ${contact.email}`,
    '',
  ];
  return lines.join('\r\n');
}

/**
 * Paczka: folder zarobkilekarzy-<slug>/ (żeby README z kilku paczek nie nadpisywały się po rozpakowaniu)
 * z plikiem CSV i README.txt; data plików w archiwum = stan danych, więc ten sam stan daje ten sam plik.
 */
export function datasetZip(ds: Dataset, site: URL) {
  const folder = `zarobkilekarzy-${ds.slug}`;
  return zip(
    [
      { name: `${folder}/${ds.slug}.csv`, data: toCsv(ds) },
      { name: `${folder}/README.txt`, data: datasetReadme(ds, site) },
    ],
    datasetUpdated(ds),
  );
}
export const datasetZipSize = (ds: Dataset, site: URL) => kb(datasetZip(ds, site).byteLength);

/**
 * Pliki CSV zestawione z danej strony — `distribution` w jej schema.org/Dataset (ArticleLayout, strona monitoringu),
 * żeby zbiór z plikiem do pobrania znalazły też wyszukiwarki zbiorów danych. Jeden wpis na plik (ArticleLayout
 * bierze nazwę zbioru z pliku, gdy strona ma dokładnie jeden), paczki ZIP tu nie ma.
 */
export const datasetFiles = (route: string, site: URL) =>
  DATASETS.filter((ds) => ds.route === route || ds.alsoOn?.includes(route)).map((ds) => ({
    name: ds.title,
    description: ds.desc,
    contentUrl: new URL(datasetUrl(ds), site).href,
    encodingFormat: 'text/csv',
  }));
