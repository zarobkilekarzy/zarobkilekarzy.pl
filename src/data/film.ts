/**
 * Filmy serwisu. „Brak odczytu” (49 s) — strona główna (components/home/Film.astro) i /media/;
 * „Doba” (2 min 37 s), „Licytacja” (4 min 46 s) i „Szpital, duma powiatu” (14 min 47 s) — /media/ i wpisy w aktualnościach. Każdy film ma stronę
 * /media/filmy/<slug>/ (pages/media/filmy/[slug].astro), a /media/ — indeks kart (components/media/FilmCard);
 * lista `films` = kolejność w indeksie. Nowy film: wpis w `films`, `slug`, `topic`, a w `links` tekst i aktualność.
 * Pliki leżą w public/film/ („Doba” w public/film/doba/, także pion do pobrania, „Licytacja” w public/film/licytacja/): MP4 (Chrome, Firefox, pobieranie), ten sam film pocięty na HLS
 * w hls/ (Safari, także na iOS) i okładka. HLS jest potrzebny, bo statyczne pliki Workera
 * ignorują nagłówek Range, a Safari bez odpowiedzi 206 nie odtwarza MP4 — kawałki HLS pobiera
 * w całości. Odtwarzacz podaje HLS jako pierwsze źródło; przeglądarki bez HLS biorą MP4.
 * `transcript` to słowa lektora (liczby cyframi) pogrupowane po tematach, ze źródłami, a `note` —
 * zastrzeżenia, które w filmie stoją w stopce kadru: opis dla czytników ekranu i miejsce, gdzie
 * każda liczba ma link (stopki w kadrze są za drobne, żeby je przeczytać na telefonie). Tekst
 * trzyma stan z filmu (monitoring: 12.10.2026), więc nie liczy się z bieżących danych — po zmianie
 * filmu albo lektora (social/film-brak-odczytu/lektor.mjs) poprawić go ręcznie.
 */
import { LINKS as REKORDY } from '@/data/rekordy';
import { LINKS as ROZKLAD } from '@/data/rozklad-wynagrodzen';
import { LINKS as BRAKI } from '@/data/dlaczego-brakuje-lekarzy';
import { monitoring } from '@/lib/monitoring';

export interface FilmSource {
  label: string;
  href: string;
}

export interface FilmData {
  title: string;
  /** adres strony filmu: /media/filmy/<slug>/ */
  slug: string;
  /** temat w kilku słowach — podpis karty w indeksie filmów na /media/ */
  topic: string;
  /** teksty i wpisy, które omawiają film albo jego temat — pod odtwarzaczem na stronie filmu */
  links?: FilmSource[];
  /** opis pod tytułem na stronie filmu (/media/filmy/<slug>/); przeszukiwany w wyszukiwarce serwisu */
  lead: string;
  src: string;
  /** lista odtwarzania HLS (kawałki po 4 s, fMP4) */
  hls: string;
  /** id filmu na kanale YouTube serwisu: link pod odtwarzaczem */
  youtube: string;
  /** pierwsza klatka filmu */
  poster: string;
  /** nazwa pliku przy pobieraniu */
  download: string;
  width: number;
  height: number;
  seconds: number;
  size: string;
  /** ta sama treść w pionie 9:16 (TikTok, Shorts, relacje) — tylko do pobrania, bez odtwarzacza i HLS */
  vertical?: { src: string; download: string; width: number; height: number; size: string };
  transcript: FilmBeat[];
}

export interface FilmBeat {
  /** słowa lektora */
  text: string;
  /** zastrzeżenie albo doprecyzowanie spoza lektora (w filmie: stopka kadru) */
  note?: string;
  sources: FilmSource[];
  /** strona serwisu, na której temat jest opisany szerzej */
  more?: FilmSource;
}

/** Sprawa warszawskiego rezydenta — te same źródła co w /mechanizmy/wieloetatowosc/ */
const REZYDENT: FilmSource[] = [
  { label: 'TVN Warszawa', href: 'https://tvn24.pl/tvnwarszawa/ursynow/warszawa-lekarz-radny-zarobil-1-6-miliona-kontrola-w-szpitalu-i-interwencja-naczelnej-izby-lekarskiej-st9096506' },
  { label: 'Rynek Zdrowia', href: 'https://www.rynekzdrowia.pl/Finanse-i-zarzadzanie/28-letni-lekarz-milioner-na-celowniku-Izby-Lekarskiej-Mial-pracowac-srednio-331-godzin-miesiecznie,285455,1.html' },
  { label: 'Polsat News', href: 'https://www.polsatnews.pl/wiadomosc/2026-06-15/16-mln-zl-w-rok-dla-lekarza-bez-specjalizacji-warszawa-zapowiada-kontrole/' },
];

export const film: FilmData = {
  title: 'Brak odczytu',
  slug: 'brak-odczytu',
  youtube: 'QiurT-p0elU',
  topic: 'Jeden rezydent, cztery szpitale',
  links: [{ label: 'Wieloetatowość i równoległe kontrakty', href: '/mechanizmy/wieloetatowosc/' }],
  lead: '49 sekund, z lektorem i dźwiękiem monitora pracy serca. Jeden rezydent, cztery szpitale i suma, której żaden rejestr nie zsumował.',
  src: '/film/brak-odczytu.mp4',
  /** lista odtwarzania HLS (kawałki po 4 s, fMP4) */
  hls: '/film/hls/brak-odczytu.m3u8',
  /** pierwsza klatka filmu */
  poster: '/film/brak-odczytu.webp',
  /** nazwa pliku przy pobieraniu */
  download: 'zarobkilekarzy-brak-odczytu.mp4',
  width: 1920,
  height: 1080,
  seconds: 49,
  size: '5,7 MB',
  transcript: [
    {
      text: '1,6 mln zł w jeden rok. Tyle zarobił rezydent bez specjalizacji. W czterech szpitalach naraz. W jednym z nich rozliczał ponad 300 godzin miesięcznie.',
      note: 'Dane za 2025 r. W tym jednym szpitalu średnio 331 godzin w miesiącu; pełny etat to ok. 168. Sprawę badają prokuratura i izba lekarska.',
      sources: REZYDENT,
      more: { label: 'Cała sprawa: wieloetatowość', href: '/mechanizmy/wieloetatowosc/' },
    },
    {
      text: 'I żaden rejestr tego nie zsumował.',
      note: 'AOTMiT nie ma danych łączonych dla jednej osoby między placówkami.',
      sources: [{ label: 'Rynek Zdrowia, wywiad z prezesem AOTMiT', href: ROZKLAD.wywiad }],
    },
    {
      text: 'Najwyższy kontrakt w szpitalach wojewódzkich Mazowsza: 316 tys. zł miesięcznie. Ponad trzy razy więcej niż najwyższa pensja na etacie.',
      note: 'Dane za 2025 r.: kontrakt 316 079 zł (umowa została rozwiązana), najwyższa pensja na etacie 101 384 zł.',
      sources: [{ label: 'Rynek Zdrowia', href: REKORDY.rzMazowsze }],
    },
    {
      text: 'Ilu lekarzy zarabia ponad 100 tys. zł miesięcznie? Licząc każdy szpital osobno, około 560. Po zsumowaniu: szacunkowo od 7 do 14 tys. Dokładnej liczby nie zna nikt.',
      note: 'Szacunek prezesa AOTMiT: 5–10% lekarzy; liczbę osób wyliczył Rynek Zdrowia przy 140 tys. aktywnych lekarzy.',
      sources: [
        { label: 'Rynek Zdrowia, wywiad z prezesem AOTMiT', href: ROZKLAD.wywiad },
        { label: 'Rynek Zdrowia, przeliczenie na osoby', href: ROZKLAD.milion },
      ],
      more: { label: 'Rozkład wynagrodzeń', href: '/dane/rozklad-wynagrodzen/' },
    },
    {
      text: 'O płace zapytano ponad 1300 placówek. Dane ujawniło 175.',
      note: 'Pytała Sieć Obywatelska Watchdog Polska, o płace lekarzy za 2025 r.: 1358 placówek, 359 odmówiło, 469 nie odpowiedziało (stan na 12.10.2026).',
      sources: [{ label: 'Watchdog Polska, monitoring „Ile zarabiają lekarze?”', href: monitoring.source.url }],
      more: { label: 'Przeglądarka monitoringu', href: '/dane/monitoring-watchdog/' },
    },
    {
      text: 'Tymczasem państwo co roku łączy dane lekarzy z kilku rejestrów. Brakuje tylko kwoty.',
      note: 'GUS łączy rejestr lekarzy z danymi ZUS i umowami NFZ — wie, kto i gdzie pracuje, ale nie zbiera kwot.',
      sources: [{ label: 'GUS, zasoby kadrowe w zawodach medycznych', href: BRAKI.gus2024 }],
    },
    {
      text: 'Jawne kwoty. Chronione nazwiska.',
      sources: [],
      more: { label: 'Postulat', href: '/postulat/' },
    },
  ],
};

/** Pozostałe źródła „Doby” — te same adresy co w tekstach serwisu */
const DOBA = {
  druk3157: 'https://api.sejm.gov.pl/sejm/term10/processes/3157',
  dlug: 'https://www.rp.pl/ochrona-zdrowia/art44638431-rosnie-zadluzenie-publicznych-szpitali-to-juz-34-mld-zlotych',
  udl: 'https://api.sejm.gov.pl/eli/acts/DU/2026/156/text.pdf',
  /** 73,16% podaje tekst z 27.05.2026 (por. kontrakt-vs-etat.mdx) */
  aotmit73: 'https://www.rp.pl/ochrona-zdrowia/art44466691-625-lekarzy-w-polsce-zarabia-powyzej-100-tys-zl-dotarlismy-do-wyliczen',
  ustawa972: 'https://api.sejm.gov.pl/eli/acts/DU/2026/972/text.pdf',
};

/**
 * Model z „Doby”: roczne kwoty brutto trzech umów jednego lekarza (procent od procedur liczony od razu
 * za rok — średnio ok. 33 tys. zł miesięcznie) i godziny, które każda umowa rozlicza w tej samej dobie.
 * Te same liczby mówi lektor; infografika filmu (lib/infografiki/zestawy.ts) liczy z tego obiektu.
 */
export const DOBA_MODEL = { etat: 240_000, kontrakt: 399_999, ucp: 360_000, hours: 24 } as const;

/**
 * Film „Doba” (2 min 37 s): jeden lekarz z trzema umowami — 999 999 zł w roku i 72 godziny w jednej
 * dobie. Lekarz jest przykładem modelowym; mechanizmy ilustrują prawdziwe sprawy. Kod filmu, lektor
 * i scenariusz: social/film-doba/ (poza repo) — po zmianie lektora poprawić `transcript` ręcznie.
 */
export const filmDoba: FilmData = {
  title: 'Doba',
  slug: 'doba',
  youtube: '98b9TvNPHCY',
  topic: 'Jeden lekarz, trzy umowy',
  links: [
    { label: 'Nowy film: jeden lekarz, trzy umowy', href: '/aktualnosci/film-doba/' },
    { label: 'Kontrakt czy etat', href: '/mechanizmy/kontrakt-vs-etat/' },
  ],
  lead: '2 min 37 s, z lektorem. Jeden lekarz, trzy umowy: 999 999 zł w roku i 72 godziny w jednej dobie. Lekarz jest przykładem modelowym, a każdy mechanizm ilustruje prawdziwa sprawa.',
  src: '/film/doba/doba.mp4',
  hls: '/film/doba/hls/doba.m3u8',
  poster: '/film/doba/doba.webp',
  download: 'zarobkilekarzy-doba.mp4',
  width: 1920,
  height: 1080,
  seconds: 157,
  size: '25,4 MB',
  vertical: { src: '/film/doba/doba-pion.mp4', download: 'zarobkilekarzy-doba-pion.mp4', width: 1080, height: 1920, size: '22,5 MB' },
  transcript: [
    {
      text: 'Ten lekarz ma etat za 20 tys. zł miesięcznie. Tyle widać na pasku. Ale to tylko jedna z trzech umów.',
      note: 'Lekarz z filmu to przykład modelowy: nie istnieje, ale każda z jego umów jest zgodna z obowiązującymi przepisami. Wszystkie kwoty brutto.',
      sources: [],
    },
    {
      text: 'W drugim szpitalu ma kontrakt. Dostaje procent od każdej wykonanej procedury. Przez rok to prawie 400 tys. zł. Do tego umowa cywilnoprawna: 30 tys. zł miesięcznie.',
      note: 'Płaca liczona jako procent od procedur rozliczanych z NFZ jest dziś dozwolona. Sejm uchwalił jej zakaz 22.10.2026 r.; ustawa czeka na Senat i prezydenta.',
      sources: [{ label: 'Sejm, druk nr 3157 — przebieg prac', href: DOBA.druk3157 }],
      more: { label: 'Limity płac medyków', href: '/analizy/limity-wynagrodzen-medykow/' },
    },
    {
      text: 'Policzmy cały rok. Etat: 240 tys. Kontrakt: prawie 400. Umowa cywilnoprawna: 360. Razem: 999 999 zł. Do miliona brakuje złotówki. Formalnie nie jest „milionerem”.',
      note: '240 000 + 399 999 + 360 000 zł. Procent od procedur zmienia się co miesiąc — średnio ok. 33 tys. zł.',
      sources: [],
    },
    {
      text: 'A tej sumy nie widzi nikt. Każde z trzech miejsc zna tylko swoją umowę.',
      sources: [],
    },
    {
      text: 'To był przykład modelowy. W prawdziwej sprawie z Białegostoku lekarz dostał za jeden rok prawie 3 mln zł. Szpital tłumaczył to procentem od procedur.',
      note: 'Wynagrodzenie za 2024 r. w Białostockim Centrum Onkologii; kwotę ujawnił audyt urzędu marszałkowskiego.',
      sources: [{ label: 'Kurier Poranny', href: REKORDY.poranny }],
      more: { label: 'Rekordy wynagrodzeń', href: '/dane/rekordy/' },
    },
    {
      text: 'Wszystko to jest legalne. I płaci za to ta sama kasa, z której leczy się pacjentów. Szpitale publiczne mają już 34 mld zł długu. System, który nie widzi własnych kosztów, nie wie, ile jeszcze udźwignie.',
      note: 'Zobowiązania 562 publicznych szpitali na koniec 2025 r.: SPZOZ 27 mld, spółki 4,1 mld, instytuty 2,9 mld zł.',
      sources: [{ label: 'Rzeczpospolita', href: DOBA.dlug }],
      more: { label: 'Zadłużenie szpitali', href: '/dane/zadluzenie-szpitali/' },
    },
    {
      text: 'Teraz czas. Dzień na etacie i dyżur po nim to pełna doba. W tej samej dobie: dyżur na kontrakcie i dyżur w karetce. Na każdej umowie rozlicza 24 godziny. Razem 72. W jednej dobie. Trzecia w nocy. Według grafików jest w trzech miejscach naraz. A gdzie znajdzie go pacjent?',
      note: 'Etat 7 h 35 min i dyżur medyczny 16 h 25 min; czas dyżuru wlicza się do czasu pracy (art. 95 ustawy o działalności leczniczej).',
      sources: [{ label: 'Ustawa o działalności leczniczej, t.j. Dz.U. 2026 poz. 156', href: DOBA.udl }],
    },
    {
      text: 'Według doniesień w Braniewie lekarz rozliczał właśnie takie doby.',
      note: 'W 2024 r. 11 577 godzin, przy 8784 godzinach w roku. Prokuratura bada działania byłego prezesa spółki prowadzącej szpital i działanie lekarza; śledztwo zawieszone, bez zarzutów.',
      sources: [
        { label: 'Interia', href: REKORDY.interiaBraniewo },
        { label: 'Dziennik Elbląski', href: REKORDY.deBraniewo },
        { label: 'Prokuratura Rejonowa w Elblągu', href: REKORDY.prokElblag },
        { label: 'Radio Gdańsk', href: REKORDY.rgBraniewo },
      ],
      more: { label: 'Rekordy wynagrodzeń', href: '/dane/rekordy/' },
    },
    {
      text: 'Każde z tych miejsc widzi tylko swoje godziny. Całości nie widzi nikt. Na umowach cywilnoprawnych pracuje 73% lekarzy specjalistów. Ich godzin nie sumuje żaden rejestr.',
      note: 'Dokładnie 73,16% specjalistów rozlicza się na kontrakcie B2B albo zleceniu (dane AOTMiT).',
      sources: [{ label: 'Rzeczpospolita, dane AOTMiT', href: DOBA.aotmit73 }],
      more: { label: 'Kontrakt czy etat', href: '/mechanizmy/kontrakt-vs-etat/' },
    },
    {
      text: 'Państwo już wie, gdzie kto pracuje. GUS co roku łączy rejestr lekarzy z danymi ZUS i umowami NFZ. Kwot jednej osoby nikt nie sumuje.',
      sources: [{ label: 'GUS, zasoby kadrowe w zawodach medycznych', href: BRAKI.gus2024 }],
    },
    {
      text: 'Ustawa z czerwca pozwala ministrowi o te kwoty zapytać. Nie każe ich publikować ani zbierać regularnie. Dlatego potrzebna jest nowelizacja.',
      note: 'Ustawa z 19 czerwca 2026 r.: dane przekazuje się „na wniosek ministra”, „w terminie i w sposób przez niego wskazany”. O publikacji nie ma w niej ani słowa.',
      sources: [{ label: 'Dz.U. 2026 poz. 972', href: DOBA.ustawa972 }],
      more: { label: 'Projekt nowelizacji', href: '/postulat/projekt-ustawy/' },
    },
    {
      text: 'Wystarczy, żeby kwoty jednej osoby sumowały się w jednym miejscu. Pod stałym identyfikatorem, bez nazwiska. Jedna osoba. Jedna suma. Anonimowo. zarobkilekarzy.pl',
      sources: [],
      more: { label: 'Postulat', href: '/postulat/' },
    },
  ],
};

/** Źródła „Licytacji” — te same adresy co w stopkach kadrów filmu */
const LICYTACJA = {
  /** NIK P/22/046: umowa na dyżury z 30.07.2021 r., 150 zł/h */
  nikStawka: 'https://www.nik.gov.pl/plik/id,28541,vp,31371.pdf',
  ilza: 'https://www.rynekzdrowia.pl/Finanse-i-zarzadzanie/500-zl-za-godzine-pracy-lekarza-w-Ilzy-Kwoty-nie-sa-wysokie-one-sa-zabojcze,281306,1.html',
  /** wypowiedź dyrektora od ok. 19:38 */
  polsat: 'https://www.youtube.com/watch?v=kEn5lP2wX2M&t=1178s',
  ostrzeszow: 'https://tvn24.pl/poznan/ostrzeszow-lekarze-przechodza-do-innego-szpitala-oddzialy-zawieszone-st8797075',
  choroszcz: 'https://www.money.pl/finanse/szpital-tonie-w-dlugach-lekarze-zarabiaja-do-43-tys-zl-oto-plan-nowego-dyrektora-7353755653425184a.html',
  ministra106: 'https://www.rynekzdrowia.pl/Polityka-zdrowotna/Ministra-zdrowia-w-niektorych-szpitalach-pensje-pochlaniaja-106-proc-budzetu-Resort-chce-limitu,284133,14.html',
  spzoz: 'https://www.gov.pl/web/zdrowie/zadluzenie-spzoz',
  bilokacjaRp: 'https://www.rp.pl/ochrona-zdrowia/art44853151-rzad-chce-ukrocic-zjawisko-bilokacji-lekarzy-szpitale-beda-raportowac-grafiki-do-nfz',
  mz1925: 'https://legislacja.gov.pl/projekt/12412553',
  rezydenci: 'https://rezydenci.org.pl/2026/07/06/bilokacja-nie-istnieje-zgadzamy-sie-panie-ministrze/',
  nikKadry: 'https://nik.gov.pl/kontrole/wyniki-kontroli-nik/pobierz,lka~p_22_047_202206131523571655126637~id3~01,typ,kj.pdf',
  rmfNrl: 'https://www.rmf24.pl/fakty/news-czy-lekarze-popieraja-jawnosc-zarobkow-prezes-naczelnej-izby,nIdn,1007717',
  limity2019: 'https://www.rynekzdrowia.pl/Nauka/Limity-przyjec-na-medycyne-wyraznie-rosna-Czy-odbudujemy-lekarskie-kadry,198210,9.html',
  politykaZdrowotna: 'https://politykazdrowotna.com/artykul/na-studia-medyczne-brac-wszystkich-chetnych-i-kompetentnych/826147',
  crl: 'https://nil.org.pl/uploaded_files/1768208069_31122025-zestawienie-nr-3.pdf',
  limit2026: 'https://api.sejm.gov.pl/eli/acts/DU/2026/1167/text.pdf',
};

/**
 * Film „Licytacja” (4 min 46 s): popyt i podaż lekarzy na planszy — gdy miejsc jest więcej niż lekarzy, szpitale
 * licytują stawki. Plansza jest modelem, liczby obok niej pochodzą z prawdziwych spraw i danych. Kod filmu, lektor
 * i scenariusz: ../zarobkilekarzy-filmoteka/filmy/licytacja/ (poza repo) — po zmianie lektora poprawić `transcript` ręcznie.
 */
export const filmLicytacja: FilmData = {
  title: 'Licytacja',
  slug: 'licytacja',
  youtube: 'e0K90pX_GtA',
  topic: 'Dlaczego stawki lekarzy rosną',
  links: [
    { label: 'Nowy film: licytacja o lekarzy', href: '/aktualnosci/film-licytacja/' },
    { label: 'Dlaczego brakuje lekarzy', href: '/analizy/dlaczego-brakuje-lekarzy/' },
  ],
  lead: '4 min 46 s, z lektorem. Popyt i podaż lekarzy na planszy: gdy miejsc w szpitalach jest więcej niż lekarzy, szpitale zaczynają się licytować, a stawka rośnie, choć lekarzy nie przybywa. Plansza jest modelem, a liczby obok niej pochodzą z prawdziwych spraw i danych.',
  src: '/film/licytacja/licytacja.mp4',
  hls: '/film/licytacja/hls/licytacja.m3u8',
  poster: '/film/licytacja/licytacja.webp',
  download: 'zarobkilekarzy-licytacja.mp4',
  width: 1920,
  height: 1080,
  seconds: 286,
  size: '21,6 MB',
  vertical: { src: '/film/licytacja/licytacja-pion.mp4', download: 'zarobkilekarzy-licytacja-pion.mp4', width: 1080, height: 1920, size: '22,6 MB' },
  transcript: [
    {
      text: 'Na planszy jest 100 lekarzy. Jaśniejsze pionki mają więcej doświadczenia. Jest jeden szpital. Szuka 50 lekarzy. Chętnych jest dwa razy więcej niż miejsc. Lekarze starają się o pracę, a szpital wybiera najlepszych. Stawka zależy od tego, co lekarz umie. A gdy ktoś pracuje słabiej, szpital ma kim go zastąpić.',
      note: 'Plansza to przykład modelowy: szpitale, lekarze i stawki są uproszczone. Stawki brutto za godzinę.',
      sources: [],
    },
    {
      text: 'Teraz ci sami lekarze, ale szpitale są trzy. Każdy szuka 50. 50 miejsc nie obsadzi nikt. Na rynku nie ma ani jednego wolnego lekarza. Teraz to szpitale zabiegają o lekarzy. A płaci 150 zł za godzinę. B daje 200 i lekarze przechodzą. C daje więcej. A przebija oba. I tak w kółko. Szpital nie pyta już, kto lepszy, tylko kto przyjdzie. Stawka wzrosła ponad trzy razy, a lekarzy jest tylu samo.',
      note: 'Przykład modelowy. Skrajne stawki wzięte z dokumentów: 150 zł za godzinę to umowa na dyżury z 2021 r. w szpitalu skontrolowanym przez NIK, 500 zł — żądania kandydatów w Iłży w 2026 r.',
      sources: [
        { label: 'NIK, zlecanie usług medycznych przez szpitale publiczne (P/22/046)', href: LICYTACJA.nikStawka },
        { label: 'Rynek Zdrowia, 20.02.2026', href: LICYTACJA.ilza },
      ],
    },
    {
      text: 'Licytacja nie kończy się, gdy kończą się pieniądze. Szpital bez lekarzy zamyka oddział. Żeby go utrzymać, płaci więcej, niż ma, a różnicę pożycza.',
      note: 'Przykład modelowy.',
      sources: [],
    },
    {
      text: 'Jest też drugi sposób na brak lekarzy. Ten sam lekarz trafia do grafików kilku szpitali naraz. Na papierze każdy szpital ma komplet. Ale lekarz może być tylko w jednym miejscu. W pozostałych pacjenci mają opiekę tylko na papierze.',
      note: 'Przykład modelowy. Dokumenty o tym zjawisku są niżej, w ujęciu o grafikach.',
      sources: [],
      more: { label: 'Wieloetatowość i równoległe kontrakty', href: '/mechanizmy/wieloetatowosc/' },
    },
    {
      text: 'To model, ale liczby są prawdziwe. W Iłży kandydaci na oddział wewnętrzny żądali do 500 zł za godzinę.',
      note: 'Nabór lekarzy na oddział wewnętrzny szpitala w Iłży: kandydaci żądali od 350 do 500 zł za godzinę.',
      sources: [{ label: 'Rynek Zdrowia, 20.02.2026', href: LICYTACJA.ilza }],
    },
    {
      text: 'Dyrektor jednego ze szpitali mówił Polsat News o młodych lekarzach: albo 400 zł za godzinę, albo nie przyjdą. 200 to za mało, minimum to 300, 350. Nawet — jak mówi — chłopak, który nie umie trzymać długopisu. Stawka mówi, ilu brakuje.',
      note: 'Wypowiedź dyrektora szpitala w materiale Polsat News z 25.10.2026 r., cytaty według napisów materiału. To relacja jednej strony.',
      sources: [{ label: 'Polsat News, „Lekarze milionerzy, ujawniamy szokujące zarobki”', href: LICYTACJA.polsat }],
    },
    {
      text: 'W Ostrzeszowie 5 ginekologów przeszło do sąsiedniego Kępna, a oddział zawieszono. Ostrzeszów mówi o wyższych stawkach, Kępno zaprzecza.',
      note: 'Według doniesień; szpitale różnie opisują powody odejścia lekarzy.',
      sources: [{ label: 'TVN24, 11.12.2025', href: LICYTACJA.ostrzeszow }],
    },
    {
      text: 'W szpitalu w Choroszczy koszty zatrudnienia przekroczyły przychody. Ministra zdrowia mówiła o szpitalach, w których na pensje idzie nawet 106% budżetu. Dług publicznych szpitali na koniec roku to według naszego szacunku blisko 46 mld zł. Ile z tego to licytacja, a ile ustawowe podwyżki dla wszystkich, tego dane nie rozdzielają.',
      note: 'Choroszcz: koszty zatrudnienia całego personelu 130,1 mln zł przy przychodach 127,2 mln zł w okresie styczeń–sierpień 2026 r. Dług na koniec 2026 r. to szacunek, nie pomiar: 45,8 mld zł według danych MZ o SPZOZ do II kwartału 2026 r. plus spółki i instytuty, w tempie z ostatnich 12 miesięcy (przy średnim tempie z lat 2020–2025: 43,1 mld zł).',
      sources: [
        { label: 'money.pl za „Gazetą Wyborczą”, 22.11.2026', href: LICYTACJA.choroszcz },
        { label: 'Rynek Zdrowia, 05.2026', href: LICYTACJA.ministra106 },
        { label: 'Ministerstwo Zdrowia, zobowiązania SPZOZ', href: LICYTACJA.spzoz },
      ],
      more: { label: 'Zadłużenie szpitali — licznik i metoda szacunku', href: '/dane/zadluzenie-szpitali/' },
    },
    {
      text: 'Lekarz w kilku grafikach naraz to też nie tylko model. Ministerstwo Zdrowia pisało w lipcu o tej samej osobie wykazywanej w różnych miejscach w tym samym czasie. W ankiecie młodych psychiatrów tylko 3% opiekuje się na dyżurze jednym oddziałem. Co piąty ma pod opieką ponad 300 pacjentów naraz.',
      note: 'Uzasadnienie projektu rozporządzenia Ministerstwa Zdrowia (MZ1925), lipiec 2026 r. Ankieta Porozumienia Rezydentów OZZL wśród lekarzy w trakcie specjalizacji z psychiatrii i do 5 lat po niej.',
      sources: [
        { label: 'Rzeczpospolita/PAP, 20.07.2026', href: LICYTACJA.bilokacjaRp },
        { label: 'Rządowe Centrum Legislacji, projekt MZ1925', href: LICYTACJA.mz1925 },
        { label: 'Porozumienie Rezydentów OZZL, 6.07.2026', href: LICYTACJA.rezydenci },
      ],
      more: { label: 'Wieloetatowość i równoległe kontrakty', href: '/mechanizmy/wieloetatowosc/' },
    },
    {
      text: 'Najwyższa Izba Kontroli pisała po kontroli jednego ze szpitali: niedobór kadr „wzmocnił pozycję negocjacyjną lekarzy”.',
      sources: [{ label: 'NIK, wystąpienie pokontrolne LKA.410.018.04.2022', href: LICYTACJA.nikKadry }],
    },
    {
      text: 'To nie kwestia charakteru. Każdy na tym miejscu grałby tak samo. Reguły ustala plansza: ilu jest lekarzy, a ile miejsc. I jeszcze jedno. Słabszego lekarza nie ma już kim zastąpić. Ławka rezerwowych jest pusta.',
      note: 'Przykład modelowy.',
      sources: [],
    },
    {
      text: 'W Polsce sądy lekarskie prawomocnie odbierają prawo wykonywania zawodu mniej więcej jednemu lekarzowi na 100 tys. rocznie. W Norwegii i Szwecji około 110. Czy to przez braki, tego dane nie rozstrzygną.',
      note: 'Średnio rocznie w latach 2020–2025, na 100 tys. lekarzy: Norwegia 110,4, Szwecja 110,3, Wielka Brytania 19,1, Polska 1,2. Systemy nie są wprost porównywalne. W kadrze cytat prezesa Naczelnej Rady Lekarskiej: odebranie uprawnień to „opcja atomowa”, „śmierć zawodowa całkowita”.',
      sources: [{ label: 'RMF FM, 26.06.2026', href: LICYTACJA.rmfNrl }],
      more: { label: 'Najwyższa kara, której prawie się nie orzeka', href: '/analizy/odpowiedzialnosc-zawodowa-lekarzy/' },
    },
    {
      text: 'Skąd ten brak? Pod koniec lat osiemdziesiątych na medycynę przyjmowano ponad 6 000 osób rocznie. Jak wyjaśniano po latach, politycy uznali, że absolwentów jest za dużo. Od połowy lat dziewięćdziesiątych przyjmowano niewiele ponad 2 000.',
      note: 'Ponad 6 000 przyjęć w 1987 r., ok. 3 300 w 1990 r., od połowy lat 90. „niewiele ponad 2 000” rocznie, 2 090 w 2003 r. Liczby z lat 1987–2003 znane są tylko z prasy, a z lat 1994–2000 — bez danych dla poszczególnych lat.',
      sources: [
        { label: 'Rynek Zdrowia, 16.09.2019', href: LICYTACJA.limity2019 },
        { label: 'Polityka Zdrowotna', href: LICYTACJA.politykaZdrowotna },
      ],
      more: { label: 'Cięcie limitów na medycynę', href: '/analizy/ciecie-limitow-na-medycyne/' },
    },
    {
      text: 'Ślad widać do dziś. Lekarzy w wieku od 46 do 50 lat jest o 27% mniej niż o dekadę starszych. Część to emigracja, ale te roczniki zaczynały studia przy najniższym naborze.',
      note: 'Lekarze w wieku 46–50 lat: 11 607, w wieku 56–60 lat: 15 963 (stan na 31.12.2025).',
      sources: [{ label: 'NIL, Centralny Rejestr Lekarzy, zestawienie nr 3', href: LICYTACJA.crl }],
    },
    {
      text: 'Dziś limity znów są wysokie. Ale od przyjęcia na studia do tytułu specjalisty mija 12, 13 lat.',
      note: 'Limit przyjęć na kierunek lekarski na rok akademicki 2026/27: 7 158 miejsc.',
      sources: [{ label: 'Dz.U. 2026 poz. 1167', href: LICYTACJA.limit2026 }],
      more: { label: 'Dlaczego brakuje lekarzy', href: '/analizy/dlaczego-brakuje-lekarzy/' },
    },
    {
      text: 'Plansza zepnie się tylko na dwa sposoby: więcej lekarzy albo mniej miejsc do obsadzenia. Mniej miejsc to mniej oddziałów i dalsza droga do szpitala. Trzeciego sposobu nie ma: wyższa stawka nie dodaje ani jednego lekarza.',
      note: 'Przykład modelowy.',
      sources: [],
    },
    {
      text: 'Gdy lekarzy jest więcej niż miejsc, wraca pierwsza plansza. Szpital znów wybiera, a stawka znów mówi, co lekarz umie. Spada dopłata za brak, nie płaca za pracę. A lekarze mają zmienników.',
      note: 'Przykład modelowy.',
      sources: [],
    },
    {
      text: 'Żeby kształcić tylu lekarzy, ilu potrzebują pacjenci, trzeba widzieć, ile kosztuje licytacja. Dziś stawek kontraktowych nie publikuje żaden urząd.',
      sources: [],
      more: { label: 'Dyżur w szpitalu powiatowym — kto płaci i ile', href: '/analizy/dyzur-w-szpitalu-powiatowym/' },
    },
    {
      text: 'Więcej lekarzy. Mniej licytacji. Jawne kwoty. zarobkilekarzy.pl',
      sources: [],
      more: { label: 'Postulat', href: '/postulat/' },
    },
  ],
};

/**
 * Film „Szpital, duma powiatu” (14 min 47 s): ile kosztuje sieć małych szpitali i kto ma w nich leczyć. Rachunki te same co w artykule
 * /analizy/szpitale-powiatowe/ (src/data/szpitale-powiatowe.ts). Opinie redakcji są w filmie oznaczone „naszym zdaniem”. Kod filmu i lektor:
 * ../zarobkilekarzy-filmoteka/filmy/szpital-co-dwadziescia-kilometrow/ (poza repo) — po zmianie lektora poprawić `transcript` ręcznie.
 * MP4 jest lżejszy niż HLS, bo plik Workera może mieć najwyżej 25 MiB, a kawałki HLS tego limitu nie dotykają.
 */
export const filmSzpital: FilmData = {
  title: 'Szpital, duma powiatu',
  slug: 'szpital-duma-powiatu',
  youtube: 'I6NT270Z3As',
  topic: 'Ile kosztuje i kto w nim leczy',
  links: [
    { label: 'Szpital, duma powiatu: tekst z mapami', href: '/analizy/szpitale-powiatowe/' },
    { label: 'Nowy film i tekst: szpital, duma powiatu', href: '/aktualnosci/szpital-duma-powiatu/' },
    { label: 'Dyżur w szpitalu powiatowym', href: '/analizy/dyzur-w-szpitalu-powiatowym/' },
  ],
  lead: '14 min 47 s, z lektorem. Ponad połowa najmniejszych szpitali z sieci NFZ ma następny szpital najwyżej 20 km dalej, a każdy musi obsadzić własny dyżur przez całą dobę. Film pokazuje, co z tego wynika dla pacjentów, lekarzy i wspólnej składki. Opinie redakcji są w nim oznaczone.',
  src: '/film/szpital-duma-powiatu/szpital-duma-powiatu.mp4',
  hls: '/film/szpital-duma-powiatu/hls/szpital-duma-powiatu.m3u8',
  poster: '/film/szpital-duma-powiatu/szpital-duma-powiatu.webp',
  download: 'zarobkilekarzy-szpital-duma-powiatu.mp4',
  width: 1920,
  height: 1080,
  seconds: 887,
  size: '25,3 MB',
  transcript: [
    {
      text: '59 godzin. Zapamiętajcie tę liczbę, bo będziemy do niej wracać. Tyle czekała porodówka w Lesku na jeden poród. Pierwsza połowa 2025 roku, 74 porody. Średnio jeden na dwie i pół doby. A dyżur trzeba trzymać cały czas: w dzień, w nocy i w Boże Narodzenie. Od razu powiedzmy jedno: to nie jest film o tym, że ktoś tam źle pracował. To film o tym, jak to wszystko poukładaliśmy. I o tym, czy da się lepiej.',
      note: '74 porody od stycznia do czerwca 2025 r.; od 1 lipca oddział był zawieszony. 4344 godziny podzielone przez 74 to średnio 59. Oddział prowadził też ginekologię.',
      sources: [
        { label: 'NFZ, komunikat o oddziale w Lesku, 21.03.2026', href: 'https://www.nfz.gov.pl/aktualnosci/aktualnosci-centrali/informacja-dotyczaca-statusu-oddzialu-ginekologiczno-polozniczego-w-lesku,8910.html' },
      ],
    },
    {
      text: 'Jest takie słowo, które zna chyba każdy, kto wychował się w małym mieście. Umieralnia. Nie chodzi o to, że ktoś tam źle leczy. Chodzi o to, że z zawałem albo poważną operacją i tak pojedziesz do większego miasta. A na miejscu zostają ci, których już nigdzie się nie wozi. Starsi, bardzo chorzy. Leżą na internie, a na całym piętrze jest jeden lekarz i za mało pielęgniarek. I to „za mało” nie jest nasze. Najwyższa Izba Kontroli sprawdziła 22 szpitale powiatowe. W 18 personelu było mniej, niż wymagają przepisy. Najczęściej brakowało pielęgniarek.',
      note: '„Umieralnia” to określenie potoczne, a nie teza o śmiertelności w tych szpitalach. NIK sprawdziła 22 szpitale powiatowe.',
      sources: [
        { label: 'NIK, „Funkcjonowanie szpitali powiatowych” (P/22/048)', href: 'https://www.nik.gov.pl/plik/id,28082,vp,30905.pdf' },
      ],
    },
    {
      text: 'Zobaczmy, ile ich właściwie jest. Bierzemy najniższy poziom sieci szpitali NFZ, czyli te najmniejsze. 265. I teraz pytanie: jak daleko jest z takiego szpitala do następnego? Dla ponad połowy najwyżej 20 kilometrów. Pół godziny jazdy, i to za traktorem. Uczciwie: szpital nie leczy samego miasteczka, tylko całą okolicę. Tylko że w okolicy jest następne miasteczko i następny szpital. A czasem dwa w tym samym powiecie: Iłża i Pionki, Sokółka i Dąbrowa Białostocka, Czarnków i Trzcianka.',
      note: '143 z 265 szpitali I stopnia ma następny szpital z sieci do 20 km. Linia prosta między środkami gmin, obliczenia własne.',
      sources: [
        { label: 'Wykazy szpitali w sieci, oddziały NFZ, 12.2026', href: 'https://www.nfz.gov.pl/biuletyn-informacji-publicznej-podkarpackiego-ow-nfz/wykaz-szpitali-zakwalifikowanych-do-psz' },
      ],
    },
    {
      text: 'Zjedźmy na Podkarpacie. Szpitali z podstawowej sieci NFZ jest tu 26. Popatrzcie, jak gęsto stoją. Przybliżmy sam dół mapy. Trzy miasta, trzy powiaty, trzy szpitale. Z Leska do Sanoka 16 kilometrów. Z Leska do Ustrzyk 26. Spójrzmy na Lesko z trzech stron.',
      note: 'Punkt na mapie to środek gminy, a odległości liczone są po drogach.',
      sources: [
        { label: 'Wykazy szpitali w sieci, oddziały NFZ, 12.2026', href: 'https://www.nfz.gov.pl/biuletyn-informacji-publicznej-podkarpackiego-ow-nfz/wykaz-szpitali-zakwalifikowanych-do-psz' },
        { label: 'Trasy: OSRM na danych OpenStreetMap', href: 'https://project-osrm.org/' },
      ],
    },
    {
      text: 'Po pierwsze, dług. Ponad 130 mln zł. To jest szpital w miasteczku, które ma jakieś 5 tysięcy mieszkańców. Komornicy zajęli mu konta. Po drugie, on i tak się zamyka. Tylko po kawałku. Najpierw porodówka. W grudniu przyjęcia planowe. Potem oddział ratunkowy, bo wycofała się firma, która go obsadzała. I to jest dla nas sedno tej historii. Ludzie boją się łączenia szpitali. A ono już trwa. Tylko bez planu, oddział po oddziale, w takiej kolejności, w jakiej kończą się pieniądze.',
      note: 'Stan z doniesień z grudnia 2026 r. Szpital obsługuje cały powiat i okolice, nie tylko miasto. Drugie zdanie o łączeniu to nasza opinia.',
      sources: [
        { label: '„Super Express”, 12.2026', href: 'https://www.se.pl/rzeszow/wstrzymano-przyjecia-na-wszystkie-oddzialy-szpital-w-lesku-w-tarapatach-aa-6PwL-nCE6-cvQF.html' },
        { label: 'TVN24, 29.06.2026', href: 'https://tvn24.pl/rzeszow/lesko-zamiast-porodowki-zaklad-opiekunczo-leczniczy-st9118966' },
        { label: 'Sejm, interpelacja nr 10572', href: 'https://api.sejm.gov.pl/sejm/term10/interpellations/10572/body' },
      ],
    },
    {
      text: 'Po trzecie, nasze 59 godzin. W tych trzech miastach były kiedyś trzy porodówki. Sanok stracił swoją w 2017. Ustrzyki w 2020. Lesko z końcem 2025. Każde miasto miało własną. Zostało zero. I to się nie mogło zbilansować. Porodówka w Lesku kosztowała pół miliona złotych miesięcznie. Za jeden poród fundusz płaci niecałe 5 tysięcy. Żeby wyjść na zero z samych porodów, trzeba by ich około 100 miesięcznie. Było 12.',
      note: '500 000 zł to kwota podana przez wicestarostę, 4900 zł za poród — przez ordynatora. Rachunek pomija wpływy z ginekologii.',
      sources: [
        { label: 'Sejm, interpelacja nr 10572', href: 'https://api.sejm.gov.pl/sejm/term10/interpellations/10572/body' },
        { label: 'TVN24, 29.06.2026', href: 'https://tvn24.pl/rzeszow/lesko-zamiast-porodowki-zaklad-opiekunczo-leczniczy-st9118966' },
        { label: 'RMF24, 18.09.2025', href: 'https://www.rmf24.pl/regiony/rzeszow/news-co-dalej-z-porodowka-w-lesku-radni-podjeli-decyzje,nId,8022138' },
        { label: 'TVN24, 17.04.2026', href: 'https://tvn24.pl/zdrowie/za-porod-4-900-zlotych-za-usuniecie-polipa-6-tysiecy-resort-zapowiada-nowa-wycene-procedur-polozniczych-st9001920' },
      ],
    },
    {
      text: 'Policzmy, co by było, gdyby kiedyś umówili się na jedną, w Lesku, bo leży pośrodku. W 2025 roku mieszkankom tych trzech powiatów urodziło się 614 dzieci. Gdyby wszystkie rodziły tam, na poród czekałoby się 14 godzin zamiast 59. Pewnie by na siebie nie zarobiła. Ale by była. A dojazd? Dziś z Ustrzyk do porodu w Brzozowie jedzie się godzinę i kwadrans. Do Leska byłoby 35 minut. Z Sanoka też byłoby bliżej niż dziś. Jedna wspólna porodówka byłaby bliżej dla wszystkich trzech miast niż to, co zostało po trzech osobnych.',
      note: 'Przykład: 614 urodzeń to górna granica, bo część kobiet wybrałaby inny szpital. Czasy przejazdu bez korków i zimy; z południa Bieszczadów jest dużo dalej.',
      sources: [
        { label: 'GUS, Bank Danych Lokalnych', href: 'https://bdl.stat.gov.pl' },
        { label: 'Trasy: OSRM na danych OpenStreetMap', href: 'https://project-osrm.org/' },
      ],
    },
    {
      text: 'Weźmy wioskę pomiędzy szpitalami. Załuż, między Sanokiem a Leskiem. Do szpitala w Lesku jedzie się stąd 11 minut, do Sanoka 14. Zamykamy szpital w Sanoku. Ile jedzie się teraz do najbliższego? 11. Tyle samo co wczoraj. I Załuż nie jest wyjątkiem. Dla 223 miejscowości w tych trzech powiatach policzyliśmy, ile jedzie się do najbliższego szpitala dziś, a ile by się jechało, gdyby został tylko ten w Lesku. W 106 nie zmienia się nic, bo do Leska już dziś mają najbliżej. Najwięcej straciłyby okolice Ustrzyk, trochę ponad pół godziny.',
      note: 'Przykład rachunku, nie propozycja zamknięcia. Liczone są miejscowości, nie mieszkańcy; czasy przejazdu bez korków i zimy.',
      sources: [
        { label: 'Trasy: OSRM na danych OpenStreetMap', href: 'https://project-osrm.org/' },
      ],
      more: { label: 'Mapa: sprawdź każdy wariant', href: '/analizy/szpitale-powiatowe/' },
    },
    {
      text: 'I tu zawsze pada to pytanie. A jak nie zdążę? To dobre pytanie, więc zatrzymajmy się przy nim. Poród rzadko spada z nieba. Termin znasz od miesięcy, a od pierwszych skurczów do dziecka mija zwykle kilka godzin, przy pierwszym często kilkanaście. 5 minut do szpitala czy 20, w większości przypadków to po prostu nie ma znaczenia. W większości, nie zawsze. Holendrzy sprawdzili ponad 700 tysięcy porodów. Śmierć albo bardzo ciężki stan noworodka zdarzały się 6 razy na 1000. Przy dojeździe od 20 minut wzwyż ryzyko było większe mniej więcej o jedną czwartą. Małe, ale jest.',
      note: '751 926 porodów w Holandii w latach 2000–2006. Iloraz szans 1,27 (95% CI 1,17–1,38) dla dojazdu od 20 minut; dla samej umieralności 1,17.',
      sources: [
        { label: 'WHO, zalecenia opieki okołoporodowej, 2018', href: 'https://www.who.int/publications/i/item/9789241550215' },
        { label: 'Ravelli i in., BJOG 2011', href: 'https://europepmc.org/article/MED/21138515' },
      ],
    },
    {
      text: 'Dlatego naszym zdaniem karetka ma stać w każdym z tych miast. Szpital może być jeden, karetki muszą być wszędzie. Bo jak coś dzieje się nagle, to pierwszą pomocą nie jest budynek. Jest zespół, który przyjeżdża pod dom i zaczyna działać od razu. I tu państwo ma co robić. NIK sprawdziła pięć województw. W każdym znalazła okolice, gdzie ponad połowa karetek przyjeżdżała po maksymalnym czasie. Więc kolejność jest taka: najpierw karetki, potem łączenie. Nie odwrotnie.',
      note: 'Karetka w każdym mieście to nasza opinia. Wynik NIK dotyczy części rejonów w każdym z pięciu skontrolowanych województw.',
      sources: [
        { label: 'NIK, kontrola P/25/042', href: 'https://www.nik.gov.pl/kontrole/wyniki-kontroli-nik/pobierz,kzd~p_25_042_202505211032541747816374~01,typ,kk.pdf' },
      ],
    },
    {
      text: 'Zostawmy porody. Najciekawsze dzieje się w zwykłej poradni. Weźmy trzy małe szpitale i 12 specjalistów, po czterech w każdym. To przykład, ale liczby są zwyczajne. Rok ma 8760 godzin i przez cały ten czas ktoś musi być na dyżurze. A czterech lekarzy, po 48 godzin w tygodniu, z urlopami, przepracuje 8832. Odejmijcie. Zostają 72 godziny. Na cały rok. Na wszystkich pacjentów w poradni.',
      note: 'Przykład modelowy: 4 lekarzy × 48 godzin × 46 tygodni = 8832 godziny; jeden dyżur całą dobę przez rok = 8760.',
      sources: [],
    },
    {
      text: 'W życiu oczywiście wygląda to inaczej, bo lekarze biorą więcej godzin, a szpital dokupuje dyżury z zewnątrz. Policzmy więc ostrożniej. Niech każdy pracuje 60 godzin w tygodniu. Trzy osobne szpitale mają wtedy czas na 13 700 wizyt rocznie. A teraz ci sami ludzie w jednym szpitalu. Dajmy tam nawet dwóch lekarzy na dyżur zamiast jednego, żeby było bezpieczniej. Wychodzi 31 tysięcy. Ci sami ludzie, te same godziny. Ponad dwa razy więcej wizyt. Bo zamiast trzech osób, które pilnują trzech oddziałów, macie dwie, które pilnują jednego. Reszta może leczyć.',
      note: 'Przykład modelowy: 12 lekarzy × 60 godzin × 46 tygodni minus dyżury, wizyta 30 minut. Dokładnie 13 680 i 31 200 wizyt.',
      sources: [],
    },
    {
      text: 'Jest jeszcze druga rzecz i znacie ją z poczty. Trzy okienka i trzy kolejki. Stoicie w jednej, ktoś przed wami wysyła 12 paczek do Australii, a obok pani w okienku się nudzi. Ktoś mądry wymyślił więc jedną kolejkę do wszystkich okienek. Nie przybyło ani jednej pani, nie ubyło ani jednej paczki. A wszyscy czekają krócej. Policzyliśmy to dla trzech lekarzy zajętych przez 90 procent czasu. Jedna wspólna kolejka jest ponad trzy razy krótsza niż trzy osobne. Pod warunkiem, że lekarzy zostaje tylu, ilu było. Jeszcze do tego wrócimy.',
      note: 'Model kolejkowy M/M/3 wobec trzech M/M/1 przy obciążeniu 90%: średnie czekanie 2,7 zamiast 9 długości wizyty.',
      sources: [],
    },
    {
      text: 'Wróćmy do naszych czterech lekarzy. Co się dzieje, kiedy jeden odejdzie? Zostaje trzech i nagle nie ma komu dyżurować. Szpital musi kogoś znaleźć, i to na wczoraj. A 20 kilometrów dalej inny szpital szuka dokładnie tej samej osoby. No i zaczyna się licytacja. Z Ostrzeszowa do sąsiedniego Kępna przeszło pięciu ginekologów. Oddział w Ostrzeszowie zawieszono. Ostrzeszów mówi o wyższych stawkach, Kępno zaprzecza, że kogoś podkradło. Tak czy inaczej, lekarzy nie przybyło. Zmienili adres.',
      note: 'Szpital w Kępnie zaprzecza, że podkupił lekarzy: według niego sami zgłosili się na ogłoszenia.',
      sources: [
        { label: 'TVN24, 12.2025', href: 'https://tvn24.pl/poznan/ostrzeszow-lekarze-przechodza-do-innego-szpitala-oddzialy-zawieszone-st8797075' },
      ],
      more: { label: 'Film „Licytacja”', href: '/media/filmy/licytacja/' },
    },
    {
      text: 'A jak nikogo nie da się zatrudnić na stałe, przyjeżdża lekarz z walizką. To nie my wymyśliliśmy, tak nazwał to NFZ. W poniedziałek operuje w jednym mieście, we wtorek w drugim. Zrobi swoje, wystawi rachunek, jedzie dalej. I naszym zdaniem to jest patologia. Bo pacjent zostaje ze szwami i z pytaniem, do kogo zadzwonić, jak w środę zacznie gorączkować. Chirurg jest już dwa powiaty dalej. Dużej sieci szpitali nie da się utrzymać bez kadry. Naszym zdaniem pieniądze powinny iść w szkolenie specjalistów, a idą w łatanie grafiku. I powiedzmy wprost: lekarzom taki układ się opłaca. Im więcej szpitali szuka tej samej osoby, tym wyższa jej stawka. To nie zarzut, tak działa rynek.',
      note: 'Określenie „lekarze walizkowi” pochodzi z komunikatu NFZ. Tydzień na ekranie to przykład, a ocena („patologia”) i zdanie o szkoleniu to nasza opinia.',
      sources: [
        { label: 'NFZ, komunikat z 24.09.2026', href: 'https://www.nfz.gov.pl/aktualnosci/aktualnosci-centrali/nfz-zmiany-w-chirurgii-i-rozszerzenie-modelu-placenia-za-jakosc-od-2027-r-,9018.html' },
      ],
    },
    {
      text: 'I tu pada kolejny zarzut. To gdzie będą się szkolić specjaliści? Tylko że te szpitale stoją od lat, czasu było mnóstwo, a specjalistów dalej brakuje. Młodzi wybierają gdzie indziej. Ten sam nabór, ta sama interna: na Mazowszu zajęto 51 z 60 rezydentur, w Świętokrzyskiem 10. Naszym zdaniem powód jest prosty: warunki. Przyszły chirurg musi sam wykonać co najmniej 500 operacji. Tam, gdzie pacjentów jest mało, nie ma się na czym uczyć. Więc, paradoksalnie, większy szpital to miejsce, w którym wreszcie warto się szkolić.',
      note: 'Choroby wewnętrzne, nabór jesienny 2026 r., obliczenia własne. To dane o województwach, bo wyników dla szpitali CMKP nie podaje. Wyjaśnienie („warunki”) to nasza opinia.',
      sources: [
        { label: 'CMKP, liczba miejsc, jesień 2026', href: 'https://www.cmkp.edu.pl/wp-content/uploads/2026/08/LICZBA-miejsc-na-postepowanie-jesien-2026.pdf' },
        { label: 'CMKP, lista zakwalifikowanych, jesień 2026', href: 'https://www.cmkp.edu.pl/wp-content/uploads/2026/11/Lista-lekarzy-zakwalikowanych-wyniki-ostateczne-jesien-2026.pdf' },
        { label: 'CMKP, program specjalizacji z chirurgii ogólnej, 2023', href: 'https://www.cmkp.edu.pl/wp-content/uploads/2023/04/0703-program-1-2.pdf' },
      ],
      more: { label: 'Dlaczego miejsca na specjalizacjach zostają puste', href: '/analizy/puste-miejsca-specjalizacyjne/' },
    },
    {
      text: 'Skoro mowa o pieniądzach. Jeden lekarz na dyżurze, przez cały rok, po 200 zł za godzinę, to ponad 1 750 000 zł. Czy pacjent przyjdzie, czy nie. W trzech szpitalach płacimy za to trzy razy, czyli ponad 5 mln zł. W jednym raz. A to dopiero jeden oddział. Związek Powiatów Polskich zebrał dane z 207 szpitali. W 2025 roku straciły razem ponad 1 mld 260 mln zł. Na samym leczeniu zarobiło 19. Nie wszystko przez to, że jest ich za dużo. Są ustawowe podwyżki, są źle wycenione świadczenia. Ale kiedy szpital płaci za pustą salę, żadna wycena go nie uratuje.',
      note: 'Stawka 200 zł za godzinę to przykład: 8760 × 200 = 1 752 000 zł. Z dwoma lekarzami na dyżurze połączony szpital zapłaciłby dwa razy tyle, czyli 3 504 000 zł. „Zarobiło” oznacza zysk na sprzedaży.',
      sources: [
        { label: 'Związek Powiatów Polskich, raport nr 26', href: 'https://www.zpp.pl/storage/files/2026-04//08462406e31e01f9efb3252bc7e4b9c91626.pdf' },
      ],
      more: { label: 'Zadłużenie szpitali', href: '/dane/zadluzenie-szpitali/' },
    },
    {
      text: 'To skoro wszyscy to widzą, dlaczego nikt tego nie rusza? I tu dochodzimy do polityki. Tej najbliższej, powiatowej. Wracamy do Leska. Wrzesień 2025. Wicestarosta mówi, że oddział z porodówką kosztuje pół miliona złotych miesięcznie. Rada powiatu głosuje, czy go zlikwidować. Pięć głosów za, sześć przeciw, trzy wstrzymujące się. Porodówka obroniona. Co prawda od lipca nie przyjmowała już porodów, ale obroniona. Z końcem roku zamknięto ją na dobre. Naszym zdaniem obrona szpitala to najtańszy punkt wyborczy w powiecie. Nic nie kosztuje tego, kto broni. Zdjęcie przed wejściem, „nie oddamy szpitala”, brawa. A rachunek przychodzi później i płacą go wszyscy, z jednej składki. A co traci mieszkaniec, kiedy do szpitala ma 20 minut zamiast 5? Pod warunkiem, że karetka stoi na miejscu, głównie prestiż. Że miasto ma swój szpital. Rozumiemy to. Tylko że prestiż nikogo nie zbada.',
      note: 'Film nie wspomina o drugim głosowaniu: 25 listopada 2025 r. rada przyjęła zmianę, którą we wrześniu odrzuciła. Zdania od „naszym zdaniem” to opinia redakcji.',
      sources: [
        { label: 'RMF24, 18.09.2025', href: 'https://www.rmf24.pl/regiony/rzeszow/news-co-dalej-z-porodowka-w-lesku-radni-podjeli-decyzje,nId,8022138' },
        { label: 'TVN24, 18.09.2025 — treść i uzasadnienie projektu uchwały', href: 'https://tvn24.pl/rzeszow/lesko-chcieli-ginekologii-zamiast-porodowki-dla-oszczednosci-radni-zaglosowali-st8653941' },
        { label: 'Rzeczpospolita, 21.03.2026', href: 'https://www.rp.pl/ochrona-zdrowia/art44006491-ministerstwo-zdrowia-reaguje-na-doniesienia-o-porodowce-w-lesku' },
      ],
    },
    {
      text: 'Jest jeszcze sprawa stołków. NIK nie znalazła ani jednego szpitala, z 22, w którym całe kierownictwo wybrano w konkursach. Szpitale tłumaczą, że brakuje chętnych. Pewnie czasem to prawda. Naszym zdaniem trzy szpitale to trzy dyrekcje, trzy kadry, trzy księgowości i trzy komplety stołków, na które łatwo wziąć znajomego. Nie mówimy, że tak jest wszędzie. Mówimy, że trudno znaleźć kogoś, komu by się opłacało to zmienić.',
      note: 'Dotyczy stanowisk z obowiązkiem konkursu, także ordynatorów i pielęgniarek oddziałowych. Zdanie o stołkach to opinia redakcji, a nie zarzut wobec konkretnego szpitala.',
      sources: [
        { label: 'NIK, „Funkcjonowanie szpitali powiatowych” (P/22/048)', href: 'https://www.nik.gov.pl/plik/id,28082,vp,30905.pdf' },
      ],
    },
    {
      text: 'No to spróbujmy na mapie. 429 szpitali z trzech podstawowych poziomów sieci. Zdejmujemy po kolei te z najniższego poziomu, zaczynając od tych, które mają wokół najmniej ludzi. Warunek: nikt nie może mieć dalej niż 30 kilometrów, a kto już dziś ma dalej, nie może mieć gorzej. Komputer zdejmuje jeden, sprawdza całą Polskę i idzie dalej. Zatrzymuje się na 329. 100 szpitali mniej. A średnia droga do szpitala? Dłuższa o jakiś kilometr. To nie jest lista do zamknięcia i nie pokażemy wam, które to szpitale. Komputer nie wie, gdzie jest nowy blok operacyjny, a gdzie cieknie dach. Pokazuje tylko, że jest o czym rozmawiać. I jeszcze jedno. Zdjąć z mapy ostry dyżur to nie znaczy zburzyć budynek. Tam mogą być poradnie, rehabilitacja, łóżka dla tych starszych ludzi z początku filmu, z opieką, jakiej naprawdę potrzebują. I karetka przed wejściem.',
      note: 'Model na wykazach NFZ. Średnia droga rośnie z 7,8 do 9,0 km, do 30 km ma 97,6% mieszkańców przed i po, a do 15 km — 73,4% przed i 68,2% po. Droga to linia prosta × 1,3, więc wynik jest szacunkiem.',
      sources: [
        { label: 'Wykazy szpitali w sieci, oddziały NFZ, 12.2026', href: 'https://www.nfz.gov.pl/biuletyn-informacji-publicznej-podkarpackiego-ow-nfz/wykaz-szpitali-zakwalifikowanych-do-psz' },
      ],
    },
    {
      text: 'Obiecaliśmy wrócić do tego warunku. Anglia. Między 1997 a 2006 rokiem połączono tam mnóstwo szpitali. I kolejki wcale nie zmalały. Są sygnały, że urosły, a długi były większe. Dlaczego? Bo przy okazji ubyło i łóżek, i ludzi. A nasz rachunek działa tylko wtedy, gdy ci sami lekarze zostają. Połączyć szyldy i zwolnić połowę zespołu to nie jest reforma. To jest wyprzedaż. Więc jeśli to robić, to po kolei. Najpierw karetki w każdym mieście. Potem jeden wspólny zespół lekarzy. A tabliczkę na drzwiach można zmienić na końcu.',
      note: 'Badacze nie znaleźli prawie żadnych korzyści z połączeń poza mniejszą skalą działania. Kolejność zmian na końcu to nasza opinia.',
      sources: [
        { label: 'Gaynor, Laudicella, Propper, CMPO, Bristol 2012', href: 'https://www.bristol.ac.uk/media-library/sites/cmpo/migrated/documents/wp281.pdf' },
      ],
    },
    {
      text: '59 godzin czekania na jeden poród. 72 godziny w roku na poradnię. To ten sam problem. Mamy ludzi, tylko porozstawialiśmy ich tak, że głównie czekają. Można mieć szpital pod domem. Można mieć w nim lekarza, który ma dla ciebie czas. Naszym zdaniem na jedno i drugie, co 20 kilometrów, po prostu nie ma ludzi. A jeśli myślicie inaczej, napiszcie w komentarzu. Zwłaszcza jeśli mieszkacie tam, gdzie do szpitala jest daleko. zarobkilekarzy.pl',
      note: 'Liczba 59 dotyczy Leska w pierwszej połowie 2025 r., a 72 to przykład z czterema lekarzami.',
      sources: [],
      more: { label: 'Szpital, duma powiatu — tekst z mapami', href: '/analizy/szpitale-powiatowe/' },
    },
  ],
};

/** kolejność na /media/: od najnowszego */
export const films: FilmData[] = [filmSzpital, filmLicytacja, filmDoba, film];

/** długość filmu jak na odtwarzaczu: 4:46 */
export const filmDuration = (f: FilmData) => `${Math.floor(f.seconds / 60)}:${String(f.seconds % 60).padStart(2, '0')}`;
export const filmHref = (f: FilmData) => `/media/filmy/${f.slug}/`;
