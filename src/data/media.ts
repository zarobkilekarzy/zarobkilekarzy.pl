/**
 * /media/ — materiały medialne: indeks filmów (src/data/film.ts; każdy film ma stronę /media/filmy/<slug>/),
 * infografiki do pobrania ze wszystkich zestawów (lib/infografiki/zestawy.ts) z filtrem tematów (`topics`)
 * i pakiet logo (lib/media/logo.ts). Pliki CSV (lib/media/dane.ts) mają własną stronę w dziale Dane (`data.href`),
 * na /media/ jest tylko zapowiedź. Kolejność infografik na stronie = kolejność kluczy w `sets`.
 */
export const mediaPage = {
  href: '/media/',
  title: 'Materiały medialne',
  docTitle: 'Materiały medialne: filmy, infografiki, dane i logo do pobrania',
  /** <title> — docTitle jest za długi dla wyszukiwarki; docTitle zostaje w udostępnianiu */
  seoTitle: 'Materiały medialne: filmy i infografiki',
  lead: 'Filmy, infografiki, dane i logo do artykułu, posta albo prezentacji. Liczby pochodzą z tych samych danych co teksty w serwisie, a źródła, adres strony i kod QR do niej są na każdej grafice.',
  description: 'Filmy zarobkilekarzy.pl, infografiki w formatach pionowym i poziomym, dane w plikach CSV i logo do pobrania, ze źródłami. Licencja CC BY 4.0.',
  updated: '22.12.2026',
  /**
   * „Historia zmian” pod przeglądarką infografik: poprawki w grafikach, które już były do pobrania
   * (nie nowe grafiki). Zapis wpisu: lib/inline.
   */
  infographicsChangelog: [
    {
      date: new Date('2026-12-14'),
      text: 'Grafika [„Polska na tle krajów Unii”](/kraje/#infografiki) obejmuje teraz wszystkie kraje UE, dla których źródło ma dane, a nie tylko 11 krajów opisanych w serwisie: Polska jest 21. na 27 przy zgonach do uniknięcia leczeniem, długości życia i rezygnacji z wizyty przez kolejkę, 19. na 26 przy lekarzach i 19. na 22 przy zadowoleniu z opieki. Dopisek w tytule zmieniony z „W ogonie stawki” na „W dolnej części stawki”.',
    },
    {
      date: new Date('2026-12-09'),
      text: 'Grafika [„Ilu lekarzom odebrano prawo do zawodu”](/analizy/odpowiedzialnosc-zawodowa-lekarzy/) z porównaniem krajów: dodane Niemcy (2020–2024) — ok. 7 odebrań rocznie na 100 tys. lekarzy według ankiety „Spiegla” w ministerstwach zdrowia landów. Pozostałe liczby bez zmian.',
    },
    {
      date: new Date('2026-12-08'),
      text: 'Grafika [„Pieniądze rosną. Kolejka nie maleje.”](/dane/budzet-nfz/#pieniadze-a-kolejka): niebieska linia to teraz wszystkie publiczne nakłady na ochronę zdrowia według art. 131c ustawy o świadczeniach (wykonanie do 2024 r., potem plan), a nie same koszty w planie NFZ — od 2022 r. +39%. Zniknął dopisek o szacunku Rady Fiskalnej, bo dotyczył tylko NFZ. W wersji jasnej linie mają żywsze kolory.',
    },
    {
      date: new Date('2026-10-27'),
      text: 'Grafiki [„Pieniądze rosną. Kolejka nie maleje.”](/dane/budzet-nfz/#pieniadze-a-kolejka) i kolejki do specjalistów: zestawienie „Pieniądze a kolejka” jest teraz częścią [Budżetu NFZ i kolejek](/dane/budzet-nfz/), więc kod QR i podpis strony prowadzą tam. Pliki mają nowy adres, stare przekierowują. Liczby bez zmian.',
    },
    {
      date: new Date('2026-10-21'),
      text: 'Tabela [„Ilu lekarzom odebrano prawo do zawodu”](/analizy/odpowiedzialnosc-zawodowa-lekarzy/) rok po roku: bez małych pasków przy liczbach — zostały same liczby. Porównanie skali pokazuje druga grafika z tego zestawu.',
    },
    {
      date: new Date('2026-10-21'),
      text: 'Tabela [„Ilu lekarzom odebrano prawo do zawodu”](/analizy/odpowiedzialnosc-zawodowa-lekarzy/) rok po roku: wiersz „Na 100 tys.” ma pełny podpis „Na 100 tys. lekarzy” — wskaźnik jest liczony na 100 tys. lekarzy w danym kraju, nie mieszkańców. Liczby bez zmian.',
    },
  ],
  /**
   * Tematy filtra infografik na /media/ (blocks/InfographicBrowser). Zestaw należy do jednego tematu;
   * nowy zestaw dopisz w `sets` i w jednym z tematów.
   */
  topics: [
    { key: 'zarobki', label: 'Zarobki', sets: ['rekordy', 'dochody-w-pit', 'ustawa-podwyzkowa', 'zarobki-pielegniarek', 'rozklad-wynagrodzen', 'film-doba'] },
    { key: 'kadry', label: 'Kadry i studia', sets: ['lekarze-ze-wschodu', 'ciecie-limitow-na-medycyne', 'dlaczego-brakuje-lekarzy', 'studia-lekarskie', 'reglamentacja-dostepu', 'odsiew-na-medycynie', 'pielegniarstwo-w-polsce', 'english-division', 'symulator-podazy-lekarzy', 'egzamin'] },
    { key: 'nfz', label: 'NFZ i szpitale', sets: ['sucha-beskidzka', 'wieloetatowosc', 'kraje', 'kuba-ochrona-zdrowia', 'budzet-nfz', 'zadluzenie-szpitali', 'zadowolenie-z-ochrony-zdrowia'] },
    { key: 'nadzor', label: 'Samorząd i nadzór', sets: ['odpowiedzialnosc-zawodowa-lekarzy', 'nil-a-kontrakty-lekarskie', 'konstelacja'] },
  ],
  /** klucze zestawów infografik, od najnowszego */
  sets: ['kuba-ochrona-zdrowia', 'sucha-beskidzka', 'rekordy', 'wieloetatowosc', 'dochody-w-pit', 'ustawa-podwyzkowa', 'zarobki-pielegniarek', 'kraje', 'lekarze-ze-wschodu', 'ciecie-limitow-na-medycyne', 'rozklad-wynagrodzen', 'konstelacja', 'zadowolenie-z-ochrony-zdrowia', 'dlaczego-brakuje-lekarzy', 'studia-lekarskie', 'film-doba', 'reglamentacja-dostepu', 'nil-a-kontrakty-lekarskie', 'odsiew-na-medycynie', 'pielegniarstwo-w-polsce', 'zadluzenie-szpitali', 'budzet-nfz', 'english-division', 'symulator-podazy-lekarzy', 'egzamin', 'odpowiedzialnosc-zawodowa-lekarzy'],
  film: {
    /** opis obok nagłówka „Filmy” na /media/ */
    lead: 'Filmy z lektorem, w formacie 16:9, część także w pionie. Źródło każdej liczby jest w stopce kadru i w napisach na stronie filmu.',
  },
  data: {
    href: '/dane/do-pobrania/',
    title: 'Dane do pobrania',
    /** zapowiedź na /media/ — same pliki są na osobnej stronie w dziale Dane */
    teaser: 'Pliki CSV z tych samych danych co teksty i infografiki — na osobnej stronie w dziale Dane.',
    lead: 'Pliki CSV z tych samych modułów danych co teksty i infografiki, każdy w paczce ZIP z opisem kolumn i źródeł (README). Separator to średnik, liczby mają przecinek dziesiętny, kodowanie UTF-8 — po rozpakowaniu plik otwiera się od razu w polskim Excelu.',
  },
  logo: {
    title: 'Logo',
    lead: 'Logo na jasne i na ciemne tło oraz sam znak. W SVG tekst jest zamieniony na krzywe, więc plik nie wymaga fontów; PNG ma przezroczyste tło.',
    /** lista pod nagłówkiem „Przy używaniu logo prosimy:” */
    rules: [
      'nie zmieniać kolorów, proporcji ani kroju liter;',
      'zostawić wokół logo pusty margines co najmniej połowy wysokości znaku;',
      'używać go jako oznaczenia źródła — nie tak, by sugerowało, że serwis współtworzył lub popiera Twój materiał.',
    ],
  },
};
