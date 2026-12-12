/**
 * Filmy serwisu. „Brak odczytu” (49 s) — strona główna (components/home/Film.astro) i /media/;
 * „Doba” (2 min 37 s) i „Licytacja” (4 min 46 s) — /media/ i wpisy w aktualnościach. Każdy film ma stronę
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
      note: 'W 2024 r. 11 577 godzin, przy 8760 godzinach w roku. Śledztwo dotyczy byłego prezesa spółki prowadzącej szpital, nie lekarza; zawieszone, bez zarzutów.',
      sources: [
        { label: 'Interia', href: REKORDY.interiaBraniewo },
        { label: 'Dziennik Elbląski', href: REKORDY.deBraniewo },
        { label: 'Prokuratura Rejonowa w Elblągu', href: REKORDY.prokElblag },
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

/** kolejność na /media/: od najnowszego */
export const films: FilmData[] = [filmLicytacja, filmDoba, film];

/** długość filmu jak na odtwarzaczu: 4:46 */
export const filmDuration = (f: FilmData) => `${Math.floor(f.seconds / 60)}:${String(f.seconds % 60).padStart(2, '0')}`;
export const filmHref = (f: FilmData) => `/media/filmy/${f.slug}/`;
