/** Konfiguracja serwisu: nawigacja i elementy wspólne dla wszystkich stron. */
import type { IndexRef, Link, NavGroup, SearchDoc } from '@/types';
import { rightsGroups } from '@/data/prawa-pacjenta';
import { programGroups, programPage } from '@/data/program';
import { dzialajPage, writeToolOn } from '@/data/dzialaj';
import { episodeHref, episodes, podcastPage } from '@/data/podcasty';
import { filmHref, films } from '@/data/film';
import { barometrOthers, barometrPage, barometrParties } from '@/data/barometr-polityczny';
import { konstelacjaPage } from '@/data/konstelacja';
import { KRAJE_PUBLISHED } from '@/data/kraje';

export const site = {
  name: 'zarobkilekarzy.pl',
  /** konto w serwisie X — twitter:site w podglądach linków */
  twitter: '@ZarobkiLekarzy',
  announcement: { text: 'Nowe: dlaczego miejsca na specjalizacjach zostają puste', href: '/analizy/puste-miejsca-specjalizacyjne/' },
};

const x: Link = { label: 'X @ZarobkiLekarzy', href: 'https://x.com/ZarobkiLekarzy' };
const youtube: Link = { label: 'YouTube @ZarobkiLekarzy', href: 'https://www.youtube.com/@ZarobkiLekarzy' };
const tiktok: Link = { label: 'TikTok @zarobkilekarzy.pl', href: 'https://www.tiktok.com/@zarobkilekarzy.pl' };

const support: Link = { label: 'Wesprzyj', href: 'https://suppi.pl/zarobkilekarzy', tip: 'Dobrowolna wpłata przez Suppi: BLIK, karta lub przelew, bez zakładania konta, także anonimowo.' };
const postulat: Link = { label: 'Postulat', href: '/postulat/', match: '/postulat/' };

/** Pozycje sekcji: okruszki artykułów i menu na stronach angielskich. Polski nagłówek pokazuje jumbo menu (site/MegaNav). */
export const mainNav: Link[] = [
  { label: 'Dane', href: '/dane/', match: '/dane/' },
  { label: 'Mechanizmy', href: '/mechanizmy/', match: '/mechanizmy/' },
  { label: 'Analizy', href: '/analizy/', match: '/analizy/' },
  { label: 'Kraje', href: '/kraje/', match: '/kraje/' },
  { label: 'Dla pacjenta', href: '/dla-pacjenta/', match: '/dla-pacjenta/', also: '/prawa-pacjenta/' },
  support,
  postulat,
];

/** Zwykłe linki jumbo menu za pozycjami z panelami — te same obiekty co w mainNav (adres, dymek). Postulat ma w jumbo menu własny panel. */
export const megaLinks: Link[] = [support];

/** Wybrane zestawienia danych (spis na stronie głównej) — adresy i tytuły z kolekcji artykułów. */
export const dataSections: IndexRef[] = [
  { ref: 'rozklad-wynagrodzen' },
  { ref: 'wedlug-specjalizacji', badge: '29', label: 'Według specjalizacji' },
  { ref: 'zarobki-ujawnione-listy' },
  { ref: 'budzet-nfz' },
  { ref: 'zadluzenie-szpitali' },
  { ref: 'personel-medyczny' },
  { ref: 'zarobki-lekarzy-polska-sasiedzi', label: 'Polska na tle sąsiadów' },
];

/** Dodatkowe pozycje tylko w menu mobilnym. */
export const mobileExtras: Link[] = [];

export const topbarLinks: Link[] = [
  { label: 'Aktualności', href: '/aktualnosci/' },
  { label: 'Metodologia', href: '/o-projekcie/#zasady' },
  { label: 'Sprostowania', href: '/o-projekcie/#sprostowania' },
  x,
];

export const footerNav: NavGroup[] = [
  {
    title: 'Serwis',
    links: [
      { label: 'Mechanizmy', href: '/mechanizmy/' },
      { label: 'Dane', href: '/dane/' },
      { label: 'Analizy', href: '/analizy/' },
      { label: 'Dla pacjenta', href: '/dla-pacjenta/' },
      { label: 'Ile i za co płacimy', href: '/ile-placimy/' },
      { label: 'Kształcenie lekarzy', href: '/droga-do-zawodu/' },
      { label: 'Inne kraje', href: '/kraje/' },
      { label: 'Słownik pojęć', href: '/slownik/' },
    ],
  },
  {
    title: 'Inicjatywa',
    links: [
      { label: 'O projekcie', href: '/o-projekcie/' },
      { label: 'Aktualności', href: '/aktualnosci/' },
      { label: 'Postulat', href: '/postulat/' },
      { label: 'Barometr polityczny', href: '/barometr-polityczny/' },
      { label: 'Najczęstsze zarzuty', href: '/faq/' },
      { label: 'Materiały medialne', href: '/media/' },
      { label: 'Podcasty', href: podcastPage.href },
      { label: 'Metodologia', href: '/o-projekcie/#zasady' },
      { label: 'Sprostowania', href: '/o-projekcie/#sprostowania' },
      { label: 'Jak możesz pomóc', href: '/dzialaj/' },
    ],
  },
  {
    title: 'Społeczność',
    links: [
      x,
      youtube,
      tiktok,
      // te same adresy co w stopce dotychczasowej strony (konta serwisu)
      { label: 'Wykop', href: 'https://wykop.pl/ludzie/zarobkilekarzy' },
      { label: 'Kod źródłowy (GitHub)', href: 'https://github.com/zarobkilekarzy/zarobkilekarzy.pl' },
      { label: 'Wesprzyj projekt na Suppi', href: 'https://suppi.pl/zarobkilekarzy' },
      { label: 'Grafiki do druku', href: '/sklep/' },
    ],
  },
];

/** Cele wyszukiwania, których nie ma w kolekcjach ani danych (sekcje stron). */
export const searchExtras: SearchDoc[] = [
  // strony-ścieżki: przystanki jako sekcje, „ryczałt” albo „LEK” prowadzi prosto do właściwego miejsca
  {
    id: 'dla-pacjenta',
    title: 'Dla pacjenta: prawa, kolejki, konto i skargi',
    category: 'Przewodnik',
    href: '/dla-pacjenta/',
    summary: 'Sześć sytuacji pacjenta: prawa, kolejka na SOR, konto w IKP, czas oczekiwania, bezpłatne badania profilaktyczne i dokąd iść, gdy coś poszło nie tak.',
    keywords: ['pacjent', 'skarga', 'gdzie zgłosić', 'triaż', 'IKP', 'czas oczekiwania', 'infolinia'],
    sections: [
      { title: 'Co mi przysługuje?', anchor: 'prawa' },
      { title: 'Jak działa kolejka na SOR?', anchor: 'pilnie' },
      { title: 'Czy na moim koncie wszystko się zgadza?', anchor: 'konto' },
      { title: 'Dlaczego tak długo czekam?', anchor: 'kolejka' },
      { title: 'Jakie bezpłatne badania mi przysługują?', anchor: 'profilaktyka' },
      { title: 'Dokąd z tym iść?', anchor: 'skarga' },
    ],
  },
  {
    id: 'ile-placimy',
    title: 'Ile i za co płacimy lekarzom: od składki do wypłaty',
    category: 'Przewodnik',
    href: '/ile-placimy/',
    summary: 'Od składki zdrowotnej do wypłaty lekarza w czterech przystankach. Sumy widać na każdym z nich, a łącznej kwoty dla jednej osoby publicznie na żadnym.',
    keywords: ['składka zdrowotna', 'kalkulator składki', 'budżet NFZ', 'ryczałt', 'kontrakt', 'kto widzi sumę'],
    sections: [
      { title: 'Skąd są te pieniądze?', anchor: 'skladka' },
      { title: 'Co się z nimi dzieje w NFZ?', anchor: 'plan' },
      { title: 'Za co NFZ płaci szpitalowi?', anchor: 'rozliczenie' },
      { title: 'Ile z tego dostaje lekarz?', anchor: 'wyplata' },
    ],
  },
  {
    id: 'droga-do-zawodu',
    title: 'Kształcenie lekarzy: od matury do specjalisty',
    category: 'Przewodnik',
    href: '/droga-do-zawodu/',
    summary: 'Od przyjęcia na studia do tytułu specjalisty mija od 11 do 13 lat. Rekrutacja, studia, LEK ze stażem i specjalizacja.',
    keywords: ['medycyna', 'progi', 'rekrutacja', 'matura', 'staż', 'rezydentura', 'ile trwa specjalizacja', 'PES', 'droga do zawodu'],
    sections: [
      { title: 'Jak się dostać?', anchor: 'rekrutacja' },
      { title: 'Co czeka na studiach?', anchor: 'studia' },
      { title: 'Co po dyplomie?', anchor: 'staz' },
      { title: 'Kim zostać i jak długo to trwa?', anchor: 'specjalizacja' },
    ],
  },
  { id: 'postulat', title: 'Postulat: jawne kwoty, chronione nazwiska', category: 'Postulat', href: '/postulat/', keywords: ['jawny rejestr', 'jawność wynagrodzeń', 'pseudonimizacja'] },
  {
    id: 'dzialaj',
    title: writeToolOn ? 'Jak możesz pomóc: udostępnij, napisz do polityka' : 'Jak możesz pomóc: udostępnij, poleć projekt, przyślij dane',
    category: 'Postulat',
    href: dzialajPage.href,
    summary: dzialajPage.lead,
    keywords: ['działaj', 'poparcie projektu', 'udostępnij', 'infografiki', ...(writeToolOn ? ['napisz do posła', 'napisz do polityka', 'list do posła', 'senator'] : [])],
    sections: [{ title: 'Infografiki do wpisu', anchor: 'infografiki' }, ...(writeToolOn ? [{ title: 'Napisz do polityka', anchor: 'napisz' }] : [])],
  },
  { id: 'aktualnosci', title: 'Aktualności: co nowego w projekcie', category: 'O serwisie', href: '/aktualnosci/', keywords: ['aktualności', 'komunikaty', 'nowości', 'zmiany na stronie', 'nowa wersja strony'] },
  { id: 'petycja', title: 'Petycja o jawny rejestr wynagrodzeń (archiwum)', category: 'Postulat', href: '/postulat/petycja/', keywords: ['petycja', 'PWZ'] },
  // kierunki z /program/ jako sekcje: „ewidencja czasu pracy” prowadzi prosto do kierunku
  {
    id: 'program',
    title: programPage.docTitle,
    category: 'Program',
    href: programPage.href,
    summary: programPage.lead,
    keywords: ['szerszy program', 'postulaty', 'reforma'],
    sections: programGroups.flatMap((g) => g.items).map((i) => ({ title: i.title, anchor: i.id })),
  },
  // nazwy partii i klubów z tej samej listy co karty — „Prawo i Sprawiedliwość” albo „Trzecia Droga” trafia w barometr
  {
    id: 'barometr-polityczny',
    title: barometrPage.docTitle,
    category: 'Barometr',
    href: barometrPage.href,
    summary: barometrPage.lead,
    keywords: [
      'partie', 'programy partii', 'polityka zdrowotna', 'stanowiska partii', 'pytania do partii', 'wybory', 'kluby poselskie', 'Sejm', 'politycy', 'posłowie',
      ...[...barometrParties, ...barometrOthers].flatMap((p) => [p.name, p.club]),
      // powszechne skróty, których nie ma w nazwach
      'KO', 'PiS', 'PSL', 'NIL',
    ],
    sections: [
      { title: 'Partie', anchor: 'partie' },
      { title: 'Politycy pod własnym nazwiskiem', anchor: 'politycy' },
      { title: 'O co pytamy partie', anchor: 'obszary' },
      { title: 'Zasady barometru', anchor: 'zasady' },
      { title: 'Zaproszenie dla partii', anchor: 'zaproszenie' },
    ],
  },
  {
    id: 'konstelacja',
    title: konstelacjaPage.seoTitle,
    category: 'Narzędzie',
    href: '/konstelacja/',
    summary: konstelacjaPage.lead,
    keywords: ['graf', 'powiązania', 'graf powiązań', 'kto decyduje', 'kto jest kim', 'osoby publiczne', 'instytucje', 'ustawy', 'Ministerstwo Zdrowia', 'NFZ', 'NIL'],
    sections: [
      { title: 'Jak czytać graf', anchor: 'kst-read' },
      { title: 'Metoda: każdy fakt ma źródło', anchor: 'kst-method' },
      { title: 'Czego graf nie mówi', anchor: 'kst-limits' },
    ],
  },
  ...(KRAJE_PUBLISHED ? [{
    id: 'kraje',
    title: 'Ochrona zdrowia w innych krajach',
    category: 'Analiza',
    href: '/kraje/',
    summary: 'Jak inne kraje płacą za leczenie, ile to kosztuje, ile zarabiają lekarze i co o tych pieniądzach wiadomo publicznie. Każdy kraj tymi samymi miarami, obok Polski.',
    keywords: ['kraje', 'inne kraje', 'zagranica', 'porównanie międzynarodowe', 'systemy ochrony zdrowia', 'OECD', 'Unia Europejska'],
    sections: [
      { title: 'Wybierz kraj', anchor: 'kraje' },
      { title: 'Polska na tle innych krajów', anchor: 'porownanie' },
      { title: 'Liczby w tabeli', anchor: 'tabela' },
      { title: 'Co wiadomo o pieniądzach', anchor: 'jawnosc' },
    ],
  }, {
    id: 'kraje-porownaj',
    title: 'Porównaj kraje: systemy ochrony zdrowia obok siebie',
    category: 'Analiza',
    href: '/kraje/porownaj/',
    summary: 'Do czterech krajów obok siebie w tych samych miarach i zasadach: koszt, dopłaty pacjenta, skierowania, praca lekarzy w sektorze prywatnym, wyniki leczenia i jawność.',
    keywords: ['porównywarka', 'porównaj kraje', 'porównanie krajów', 'zestawienie', 'skierowanie', 'dopłata', 'prywatne ubezpieczenie', 'no-fault', 'Niemcy', 'Czechy', 'Szwajcaria'],
  }] : []),
  { id: 'o-projekcie', title: 'O projekcie: cel, zasady, sprostowania', category: 'O serwisie', href: '/o-projekcie/', keywords: ['kontakt', 'sprostowanie', 'metodologia', 'zasady', 'kto prowadzi'] },
  {
    id: 'media',
    title: 'Materiały medialne: filmy, infografiki i logo',
    category: 'O serwisie',
    href: '/media/',
    keywords: ['infografika', 'grafiki', 'film', 'filmy', 'wideo', 'logo', 'do pobrania', 'dla mediów', 'press kit', 'dziennikarze', 'licencja'],
    sections: [
      { title: 'Filmy', anchor: 'film' },
      { title: 'Infografiki', anchor: 'infografiki' },
      { title: 'Logo', anchor: 'logo' },
      { title: 'Zasady wykorzystania', anchor: 'zasady' },
    ],
  },
  ...films.map((f) => ({ id: `film-${f.slug}`, title: `Film „${f.title}”: ${f.topic.toLowerCase()}`, category: 'O serwisie', href: filmHref(f), keywords: ['film', 'wideo', 'MP4', 'do pobrania'], summary: f.lead })),
  { id: 'dane-do-pobrania', title: 'Dane do pobrania: pliki CSV', category: 'Dane', href: '/dane/do-pobrania/', keywords: ['CSV', 'Excel', 'dane', 'pliki', 'do pobrania', 'arkusz', 'otwarte dane'] },
  { id: 'podcasty', title: 'Podcasty: rozmowy o pieniądzach w ochronie zdrowia', category: 'O serwisie', href: podcastPage.href, keywords: ['podcast', 'odcinki', 'rozmowa', 'YouTube'] },
  ...episodes.map((ep) => ({ id: `podcast-${ep.slug}`, title: `Podcast: ${ep.title}`, category: 'O serwisie', href: episodeHref(ep), keywords: ['podcast', 'odcinek'], summary: ep.summary })),
  { id: 'sklep', title: 'Grafiki do druku: koszulka, kubek, torba', category: 'O serwisie', href: '/sklep/', keywords: ['sklep', 'koszulka', 'kubek', 'torba', 'body', 'podkładka pod mysz', 'gadżety', 'do druku', 'grafiki'] },
  { id: 'znajdz-lekarza', title: 'Znajdź lekarza: skill dla asystenta AI', category: 'Przewodnik', href: '/znajdz-lekarza/', keywords: ['znajdź lekarza', 'dobry lekarz', 'specjalista', 'asystent AI', 'skill', 'Claude', 'Codex', 'terminy NFZ', 'kolejka do specjalisty', 'lekarz rodzinny', 'przychodnia POZ', 'SOR'] },
  { id: 'prywatnosc', title: 'Polityka prywatności', category: 'O serwisie', href: '/prywatnosc/', keywords: ['RODO', 'dane osobowe', 'ciasteczka', 'cookies', 'prywatność'] },
  { id: 'sad-lekarski', title: 'Czy orzekasz jak sąd lekarski? Gra na orzeczeniach', category: 'Przewodnik', href: '/sad-lekarski/', keywords: ['gra', 'quiz', 'sąd lekarski', 'kary', 'odpowiedzialność zawodowa', 'NSL'] },
  { id: 'gra-nastepny-prosze', title: 'Następny, proszę: gra medyczna 3D', category: 'Przewodnik', href: '/nastepny-prosze/', keywords: ['gra', 'gra medyczna', 'symulator operacji', 'operacja', 'USG', 'EKG', 'nocny dyżur', 'chirurg', '3D'] },
  { id: 'orzeczenia-sadow-lekarskich', title: 'Katalog orzeczeń sądów lekarskich', category: 'Przewodnik', href: '/sad-lekarski/orzeczenia/', keywords: ['orzeczenia', 'wyroki', 'rejestr', 'sąd lekarski', 'kary', 'pozbawienie prawa do zawodu', 'upomnienie', 'nagana'] },
  { id: 'slownik', title: 'Słownik pojęć: kontrakt, kapitacja, ryczałt, gotowość', category: 'Słownik', href: '/slownik/', keywords: ['słowniczek', 'pojęcia', 'definicje', 'skróty', 'co to jest'] },
  { id: 'faq', title: 'Najczęstsze zarzuty wobec jawności płac', category: 'O serwisie', href: '/faq/', keywords: ['FAQ', 'zarzuty', 'pytania', 'populizm', 'RODO', 'OECD'] },
  { id: 'karta-praw-pacjenta', title: 'Karta praw pacjenta do druku (PDF)', category: 'Przewodnik', href: '/prawa-pacjenta/druk/', keywords: ['karta kieszonkowa', 'duży druk', 'wydruk', 'pdf'] },
  { id: 'kolejki-sor', title: 'Kolejki na SOR na żywo: mapa i normy czasu', category: 'Przewodnik', href: '/prawa-pacjenta/sor/', keywords: ['SOR', 'szpitalny oddział ratunkowy', 'kolejka', 'czas oczekiwania', 'triaż', 'TOPSOR', 'norma czasu'] },
  // pytania z /prawa-pacjenta/ jako sekcje: „kopia dokumentacji” prowadzi prosto do odpowiedzi
  {
    id: 'prawa-pacjenta-pytania',
    title: 'Prawa pacjenta: pytania i odpowiedzi',
    category: 'Przewodnik',
    href: '/prawa-pacjenta/',
    keywords: ['skarga', 'Rzecznik Praw Pacjenta', 'NFZ', 'odszkodowanie', 'błąd medyczny'],
    sections: [
      ...rightsGroups.flatMap((g) => g.items).map((i) => ({ title: i.q, anchor: i.id })),
      { title: 'Gdzie zgłosić naruszenie praw pacjenta', anchor: 'co-sie-stalo' },
      { title: 'Terminy: sprzeciw, wniosek, pozew', anchor: 'terminy' },
      { title: 'Świadczenie kompensacyjne: Fundusz czy sąd', anchor: 'fundusz' },
    ],
  },
  { id: 'metodologia', title: 'Metodologia i sprostowania', category: 'O serwisie', href: '/o-projekcie/#zasady' },
];

/** Pozycje pokazywane, zanim użytkownik coś wpisze (id celów wyszukiwania, zob. lib/search/build.ts). */
export const popularSearchIds = [
  'egzamin-lek',
  'wedlug-specjalizacji',
  'zarobki-ujawnione-listy',
  'prawa-pacjenta',
  'kontrakt-vs-etat',
  'postulat',
];
