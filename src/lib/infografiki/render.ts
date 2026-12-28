/**
 * Szablon infografik do pobrania: PORÓWNANIE LICZB jako główny element. Wiersz = podmiot
 * (nazwa + kto decyduje), duża liczba i pasek we wspólnej skali od zera; wyróżniony wiersz
 * (zwykle Polska) w kobalcie, reszta w łupku — jak blocks/BarChart. Kontekstu minimum: tytuł,
 * jedna linia miary i okresu, w stopce adres strony, „Obserwuj na X”, źródła w jednej linii i kod QR do strony.
 *
 * Język wizualny z obrazków OG (lib/og/render.ts: fonty, logo, kolory z tokens.css): Inter Tight,
 * linie 1 px. Dwa formaty z jednej treści: pion 1080×1350 (Instagram, Facebook, X) i poziom
 * 1200×675 (X, LinkedIn, prezentacje), każdy w dwóch motywach: jasnym (białe tło, jak obrazki OG)
 * i ciemnym (nocne wartości tych samych tokenów, jak strona w trybie nocnym).
 * Wymiary to układ; plik PNG ma SCALE (2) razy więcej pikseli w każdym wymiarze, żeby tekst był ostry.
 * Do 4 wierszy układ luźny; przy 5–8 wiersze gęstnieją (zob. G i GD). Liczby wyłącznie z modułów
 * danych stron (zob. ./zestawy.ts).
 *
 * Drugi styl, „wykres” (pole `chart`): gdy liczy się kierunek zmian w czasie — linie na jednej osi
 * (indeksy albo liczby), nad wykresem duże liczby (zob. chartLayout). Trzeci, „proporcje” (pole
 * `split`): części całości — gruby pasek podzielony na segmenty albo kolumny 100% obok siebie
 * (zob. splitLayout). Czwarty, „tabela” (pole `table`): liczby rok po roku dla kilku podmiotów,
 * same liczby, bez pasków (zob. tableLayout); z polem `highlightPeriods` — tabela rejestru z wyróżnionymi
 * kategoriami, np. grupami wieku (zob. highlightTableLayout). Piąty, „mapa” (pole `map`):
 * warstwa z zestawu map (lib/mapa) — ten sam renderer co mapa na stronie, obok legenda (zob. mapLayout).
 * Szósty, „cytat” (pole `quote`): wypowiedź dosłownie, pod nią podpis funkcją i krótkie fakty (zob. quoteLayout).
 * Siódmy, „kropki” (pole `dots`): dwie plansze po 100 pól z siatki strony (lib/siatka) — część całości
 * po lewej, a po prawej, co dzieje się z tą częścią (zob. dotsLayout).
 * Ósmy, „oś czasu” (pole `timeline`): kolejne sprzeciwy jednego podmiotu jako znaczniki z krzyżykiem
 * na osi, pod osią dwie liczby ze zdaniem (zob. timelineLayout).
 * Dziewiąty, „trzy okna” (pole `views`): część całości z perspektywy każdego, kto ją widzi — małe plansze
 * po 100 pól, na każdej zapalone tylko pola jednej części; obok pełna plansza w kobalcie z sumą (zob. viewsLayout).
 * Dziesiąty, „kolejka” (pole `queue`): ile osób przypada na jedno miejsce — rząd pól siatki (kropka = miejsce,
 * plusy = reszta kolejki) z liczbą — i obok druga miara jako cienki pasek, np. próg (zob. queueLayout; na stronie blocks/QueueChart).
 * Jedenasty, „skład” (pole `roster`): członkowie gremium osoba po osobie — gwiazda albo kropka jak węzły grafu
 * Konstelacji, funkcja, zawód, klub; powiązanie w ramce pod wierszem (zob. rosterLayout).
 * Dwunasty, „rozkład” (pole `distribution`): dwie krzywe gęstości na osi logarytmicznej (np. płace), znaczniki
 * kwot, próg z ogonem i ramka z opisem metody; nad wykresem dwie liczby i słupki ich stosunku (zob. distributionLayout).
 * Trzynasty, „reguły” (pole `rules`): dwie kolumny (np. dwa egzaminy) zestawione wiersz po wierszu — etykieta po lewej,
 * wartości w kolumnach, kolumna z tezą na jasnym tle w kobalcie; pod kreską wynik dużymi liczbami z rachunkiem i jedno
 * zdanie pod tabelą (zob. rulesLayout).
 * Czternasty, „rozrzut” (pole `spread`): kilka miar jednego podmiotu na tle innych — wiersz = miara z własną skalą,
 * kropka = podmiot (kraj), wyróżniony w kobalcie z dużą liczbą i miejscem w rankingu; oś zawsze od gorzej do lepiej
 * (zob. spreadLayout; na stronie blocks/SpreadRows).
 * Nowsze style opisane przy swoich typach: `solo`, `blocks`, `columns`, `pairs`, `scatter`, `calendar`, a z rekordów:
 * „podium” (pole `podium`): trzy najwyższe wartości jako podesty z pucharami, wysokość podestu = wartość od zera,
 * dalsze miejsca na liście (zob. podiumLayout); „jedna liczba” (pole `poster`): liczba na całą szerokość na kobaltowym tle
 * (ciemna: tło strony i liczba w kobalcie) i trzy przeliczenia pod nią, opcjonalnie dalsze miejsca na liście (zob. posterLayout).
 * „głębokość” (pole `depth`, ./glebokosc.ts): jedna skala od pni palm nad wodą po dno — niebo, woda i stopka na dnie to
 * jeden obraz, więc grafika ma jedną wersję kolorów (pole `single`: bez pary jasna/ciemna, po jednym pliku na format).
 * „bombki” (pole `baubles`, ./bombki.ts): grafika świąteczna, kwoty jako bombki — jedna wersja kolorów i tylko pion (`formats`).
 * „list z Hawany” (pole `letter`, ./list.ts): koperta lotnicza z danymi na znaczkach — gotowe rysunki serii Polska–Kuba–USA, jedna wersja kolorów.
 * Rama (nagłówek i stopka) wspólna dla wszystkich stylów — w ./rama.ts, razem z grafiką z porównywarki krajów (./porownanie.ts).
 */
import satori from 'satori';
import { formatNumber, formatPL, typo } from '@/lib/format';
import type { Locale } from '@/i18n/locales';
import { geo } from '@/lib/mapa/geo';
import { radius, R_MISSING, toneOfClass } from '@/lib/mapa/layout';
import { mapSets, type MapSetId } from '@/lib/mapa/sets';
import { regionTones, renderMapSvg, staticColors } from '@/lib/mapa/svg';
import { GEOMETRY } from '@/lib/siatka';
import { svgUri } from '@/lib/og/atomy';
import { BODY, DISPLAY, MONO, h, loadFonts, type Node } from '@/lib/og/render';
import { site } from '@/data/navigation';
import { svgToPng } from '@/lib/svg-png';
import { CUP_VIEWBOX, METAL, cupShapes } from './puchar';
import { baublesLayout, type Baubles } from './bombki';
import { letterFonts, letterLayout, type LetterKey } from './list';
import { depthLayout, type Depth } from './glebokosc';
import { COBALT, FORMATS, G, SCALE, THEMES, fileSize, flagBox, frame as frameBase, textWidth, type FormatKey, type FrameSource, type Palette, type ThemeKey } from './rama';

export { FORMATS, SCALE, THEMES, fileSize, type FormatKey, type Palette, type ThemeKey } from './rama';

export interface ComparisonRow {
  label: string;
  /** kto decyduje / dopisek pod nazwą (wersaliki, mono) */
  sub?: string;
  value: number;
  /** wartość do druku (np. zaokrąglona) */
  display: string;
  /** dopisek pod liczbą (np. „szacunek”), wersaliki, mono */
  valueNote?: string;
  highlight?: boolean;
  /** flaga kraju przed nazwą: kod pliku z ui/flags (ISO 3166-1 alfa-2, np. „gb”) */
  flag?: string;
}

/** Punkt wykresu: położenie na osi lat (rok + ułamek) i wartość (indeks albo liczba). */
export interface ChartPoint {
  x: number;
  v: number;
  /** przerwa w pomiarach przed tym punktem: odcinek kropkowany */
  gapBefore?: boolean;
}

export interface ChartSeries {
  label: string;
  /** kolor linii; red — to, co powinno spadać (rysowane na wierzchu) */
  tone: 'blue' | 'amber' | 'slate' | 'red';
  points: ChartPoint[];
  /** punkty od tego x to plan w toku albo projekt: linia przerywana, puste kropki */
  dashedFrom?: number;
  /** duża liczba nad wykresem, np. „+59%” */
  value: string;
  /** jednostka za liczbą, mniejszym stopniem (np. „tys.”) */
  unit?: string;
  /** dopisek pod liczbą, np. „z 138,7 do 220,2 mld zł (2025)” — bez strzałek: Plex Mono ich nie ma */
  detail: string;
}

/** Wykres liniowy (np. indeks, rok bazowy = 100): linie zamiast pasków, gdy liczy się kierunek zmian w czasie. */
export interface LineChart {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  yTicks: number[];
  xTicks: { x: number; label: string }[];
  series: ChartSeries[];
  /** dopisek przy punkcie (np. ostatnim punkcie projektu), kolejne linie w kolejnych wierszach */
  note?: { x: number; v: number; lines: string[] };
  /**
   * Różnica między końcami dwóch linii: klamra na prawo od kropek (od `from` do `to` w punkcie `x`)
   * i podpis obok niej — pierwsza linia w kolorze alarmu. Wymaga zapasu na osi: xMax wyraźnie za `x`.
   */
  gap?: { x: number; from: number; to: number; lines: string[] };
  /** kropki przy każdym punkcie (pomiary) albo tylko na końcu linii (projekcja rok po roku) */
  markers?: 'all' | 'last';
  /** poziom odniesienia (np. stan dzisiejszy): przerywana linia przez cały wykres, podpis nad nią po prawej */
  baseline?: { v: number; label: string; /** dalszy ciąg podpisu w kolorze alarmu */ accent?: string };
}

/** Część całości: segment paska 100%. */
export interface SplitSegment {
  label: string;
  /** dopisek pod nazwą (wersaliki, mono) */
  sub?: string;
  /** wielkość segmentu; skala = suma segmentów paska */
  value: number;
  /** duża liczba przy segmencie */
  display: string;
  /** napis w segmencie (pasek poziomy), np. „66,7%” */
  share?: string;
  /** blue — to, o czym jest grafika; slate i soft — reszta */
  tone: 'blue' | 'slate' | 'soft';
}

export interface SplitBar {
  /** nagłówek kolumny (kolumny pionowe) */
  label?: string;
  segments: SplitSegment[];
}

/**
 * Styl „proporcje”: jeden pasek → gruby pasek poziomy podzielony na części, liczby pod nim;
 * kilka pasków → kolumny 100% obok siebie, liczby przy segmentach.
 */
export interface Split {
  bars: SplitBar[];
  /** jednostka za dużymi liczbami (np. „%”) */
  unit?: string;
}

/** Podmiot tabeli (kraj): kolumna w pionie, wiersz w poziomie. */
export interface TableSeries {
  label: string;
  /** dopisek pod nazwą (wersaliki, mono), np. kto decyduje */
  sub?: string;
  /** liczby w kolejności `periods` */
  values: number[];
  highlight?: boolean;
  /** flaga kraju nad nazwą (pion) albo przed nią (poziom): kod pliku z ui/flags */
  flag?: string;
}

/** Styl „tabela”: liczby rok po roku dla kilku podmiotów, z sumą na końcu. */
export interface DataTable {
  /** etykiety okresów (lat): wiersze w pionie, kolumny w poziomie */
  periods: string[];
  series: TableSeries[];
  /**
   * Podsumowania pod latami (pion) albo za nimi (poziom), np. suma i wskaźnik na 100 tys.:
   * wartości do druku w kolejności `series`, `sub` — okres, gdy inny niż w tabeli.
   */
  summary: { label: string; sub?: string; values: string[] }[];
  /**
   * Indeksy `periods` z tezą (np. grupy wieku 61+): jasne tło i liczby w kobalcie, ostatnie podsumowanie
   * też w kobalcie. Tabela z tym polem ma układ rejestru (zob. highlightTableLayout): okresy to kategorie
   * (grupy wieku), liczby wyrównane do prawej krawędzi kolumny, nagłówki nad liczbami.
   */
  highlightPeriods?: number[];
}

export interface Quote {
  /**
   * Wiersze cytatu osobno dla formatów — łamane ręcznie, żeby nazwa nie rozpadła się na dwa wiersze
   * i ostatnie słowo nie zostało samo. Fragment w `**…**` w kobalcie. Cudzysłów otwierający dokleja szablon.
   */
  lines: Record<FormatKey, string[]>;
  /** kto mówi — funkcja, nie nazwisko (pogrubione) */
  who: string;
  /** gdzie i kiedy, np. „w RMF FM, czerwiec 2026” */
  where: string;
  /** fakty pod cytatem: etykieta (mono) i tekst; `**…**` pogrubione, `\n` = nowy wiersz */
  facts: { label: string; text: string }[];
}

/**
 * Plansza 10×10 = 100 pól siatki strony: kropka (zapalone), mniejsza kropka (pośrednie, np. „mniej
 * niż 1”) albo plus (wygaszone). Kobalt niesie tezę; obrysów wokół pól nie ma — część odróżnia kolor.
 */
export interface DotPanel {
  /** duża liczba nad planszą, w kobalcie */
  display: string;
  label: string;
  /** dopisek pod opisem (wersaliki, mono) */
  sub?: string;
  /** ile pól w kobalcie */
  blue: number;
  /** kształt pól w kobalcie */
  blueCell: 'on' | 'mid';
  /** reszta pól: łupkowe kropki (część całości) albo wygaszone plusy */
  rest: 'on' | 'off';
  /** pola w kobalcie od końca planszy (dolny wiersz) albo od początku */
  from: 'start' | 'end';
}

/** Styl „kropki”: dwie plansze obok siebie, liczby i opisy nad nimi (pion) albo po bokach (poziom). */
export interface Dots {
  panels: [DotPanel, DotPanel];
}

/** Wiersz stylu „kolejka”: osoby na jedno miejsce (kolejka ma Math.round(count) pól) i druga miara jako pasek. */
export interface QueueRow {
  label: string;
  count: number;
  countDisplay: string;
  /** druga miara w skali 0…barMax */
  bar: number;
  barDisplay: string;
  highlight?: boolean;
}

/** Styl „kolejka”: kolejki obok siebie, przy każdej pasek drugiej miary (np. próg). */
export interface Queue {
  rows: QueueRow[];
  /** nagłówki kolumn (poziom) i podpis paska (pion), np. „zgłoszenia na jedno miejsce”, „próg” */
  countLabel: string;
  barLabel: string;
  barMax: number;
}

/** Część w stylu „trzy okna”: kto ją widzi i które pola planszy (od `from`, `dots` pól) są jej. */
export interface ViewPart {
  /** kto widzi tę część (wersaliki, mono), np. „widzi szpital A” */
  who: string;
  /** liczba pod planszą (bez „zł” — dokleja szablon) */
  display: string;
  /** rodzaj części, np. „etat” */
  label: string;
  /** pierwsze pole części (0–99); części leżą obok siebie, więc razem dają pełną planszę */
  from: number;
  dots: number;
}

/**
 * Styl „trzy okna”: każdy widzi na swojej planszy tylko swoje pola (reszta to wygaszone plusy), a pełnej
 * planszy w kobalcie z sumą nie widzi nikt. Nad planszami opcjonalnie nawiasy ⊓ jak w filmie „Doba”.
 */
export interface Views {
  parts: ViewPart[];
  total: { display: string; label: string; sub: string };
  /** hasło w prawym dolnym rogu, np. „Jedna osoba. Jedna suma. Anonimowo.” */
  slogan: string;
  /** podpisy nawiasów: nad każdą małą planszą i nad pełną */
  brackets?: { part: string; total: string };
}

/** Zdarzenie na osi czasu: rok, co się stało, kto (wersaliki, mono). */
export interface TimelineEvent {
  year: string;
  text: string;
  who: string;
}

/** Duża liczba pod osią czasu ze zdaniem obok (poziom) albo pod nią (pion). */
export interface TimelineFigure {
  value: string;
  /** jednostka za liczbą, mniejszym stopniem (np. „mies.”) */
  unit?: string;
  text: string;
  /** liczba w kobalcie (to, o czym teza) */
  highlight?: boolean;
}

/**
 * Styl „oś czasu”: zdarzenia jedno po drugim — w poziomie kolumny wzdłuż osi, w pionie wiersze
 * wzdłuż osi pionowej. Znacznik każdego zdarzenia to krzyżyk w kółku w kolorze alarmu (sprzeciw).
 */
export interface Timeline {
  events: TimelineEvent[];
  /** zdanie pod osią, np. uzasadnienie podmiotu (szare) */
  note?: string;
  /** dwie liczby pod osią */
  figures: TimelineFigure[];
}

export interface RosterMember {
  name: string;
  /** funkcja w gremium, np. „przewodnicząca” */
  role: string;
  /** klub albo partia, do prawej krawędzi */
  party: string;
  /** zawód i najważniejsza funkcja, jedna linia */
  note: string;
  /** należy do grupy, o której mówi tytuł (np. lekarz): gwiazda zamiast kropki */
  marked?: boolean;
  /** powiązanie pokazane pod wierszem w ramce (np. z innym gremium) */
  link?: string;
}

export interface Roster {
  members: RosterMember[];
  /** podpisy znaków: [gwiazda, kropka] */
  legend: [string, string];
}

/** Seria rozkładu: krzywa gęstości na osi logarytmicznej i duża liczba nad wykresem. */
export interface DistributionSeries {
  /** etykieta nad liczbą (wersaliki, mono) */
  label: string;
  tone: 'blue' | 'slate';
  /** podpis nad szczytem krzywej */
  curve: string;
  /** przedział, w którym szukać szczytu do podpisu */
  peakRange: [number, number];
  /** gęstość na jednostkę ln(x): pole pod krzywą = 100%, więc krzywe grup o różnej liczebności są porównywalne */
  density: (x: number) => number;
  /** liczba nad wykresem i wartość do słupków stosunku */
  value: string;
  unit?: string;
  amount: number;
  detail: string;
}

/**
 * Rozkład (np. płac): dwie krzywe na wspólnej osi logarytmicznej, znaczniki kwot (przerywane linie z podpisem
 * na półprzezroczystym tle), próg z mocniej wypełnionym ogonem niebieskiej krzywej i ramka z opisem metody.
 */
export interface Distribution {
  xMin: number;
  xMax: number;
  /** górna granica osi gęstości */
  yMax: number;
  xTicks: { x: number; label: string }[];
  /** [szara, niebieska]; słupki stosunku: druga liczba = pełna długość */
  series: [DistributionSeries, DistributionSeries];
  ratio: { value: string; note: string };
  /** znaczniki od lewej, podpisy schodkami w dół */
  markers: { x: number; tone: 'blue' | 'slate'; label: string; amount: string }[];
  threshold: { x: number; lines: [string, string] };
  note: { lead: string; text: string };
}

/**
 * Styl „reguły”: dwie kolumny zestawione wiersz po wierszu (np. zasady dwóch egzaminów), pod kreską wynik.
 * Wartości to krótkie frazy albo liczby (`big`); zdanie pod tabelą (`note`) niesie jedną liczbę, która łączy reguły z wynikiem.
 */
export interface Rules {
  /** nagłówki kolumn; kolumna `highlight` (teza) w kobalcie na jasnym tle */
  columns: { label: string; sub: string; highlight?: boolean }[];
  /** etykieta wiersza i wartość w każdej kolumnie; `big` — wartość liczbowa dużym krojem */
  rows: { label: string; values: string[]; big?: boolean }[];
  /** wynik pod kreską: duże liczby, pod nimi rachunek (`subs`; w pionie łamany w wiersze po „ · ”) */
  result: { label: string; sub?: string; values: string[]; subs: string[] };
  /** zdanie pod tabelą; fragmenty `strong` pogrubione (szukane w słowach po `typo`, więc bez spójki doklejonej twardą spacją) */
  note?: { text: string; strong: string[] };
}

export interface Infographic {
  /** slug pliku */
  id: string;
  /** tytuł na /media/ i w udostępnianiu; grafika z `quote` go nie rysuje */
  title: string;
  /** dalszy ciąg tytułu w kolorze alarmu (wykres): „Kolejka nie maleje.” */
  titleAccent?: string;
  /** kolor dopisku: domyślnie alarm (`--bad`); `blue` — kobalt (decyzja usera 14.12.2026: nowe grafiki bez czerwieni) */
  titleAccentTone?: 'bad' | 'blue';
  /** zamiast wierszy: wykres liniowy */
  chart?: LineChart;
  /** zamiast wierszy: części całości */
  split?: Split;
  /** zamiast wierszy: tabela rok po roku */
  table?: DataTable;
  /** zamiast wierszy: oś czasu */
  timeline?: Timeline;
  /** zamiast wierszy: warstwa mapy z lib/mapa/sets */
  map?: { set: MapSetId; layer: string };
  /** zamiast wierszy: dwie plansze po 100 pól */
  dots?: Dots;
  /** zamiast wierszy: części na osobnych planszach i pełna plansza z sumą */
  views?: Views;
  /** zamiast wierszy: kolejki na jedno miejsce z drugą miarą obok */
  queue?: Queue;
  /** zamiast wierszy: cytat */
  quote?: Quote;
  /** zamiast wierszy: dwie krzywe rozkładu na osi logarytmicznej */
  distribution?: Distribution;
  /** zamiast wierszy: skład gremium osoba po osobie (znaki z grafu Konstelacji) */
  roster?: Roster;
  /** zamiast wierszy: dwie kolumny reguł i wynik pod kreską */
  rules?: Rules;
  /** zamiast wierszy: kilka miar z własnymi skalami, kropka = podmiot */
  spread?: Spread;
  /** zamiast wierszy: jedna miara z rozrzutu — duża liczba, opis i oś ze wszystkimi krajami */
  solo?: Solo;
  /** zamiast wierszy: ile razy jedna kwota mieści się w drugiej — klocek jednostki i ściana klocków */
  blocks?: Blocks;
  /** zamiast wierszy: jedna miara dla wielu podmiotów jako słupki, próg i lista wyróżnionych */
  columns?: Columns;
  /** zamiast wierszy: dwie miary w każdym wierszu (para pasków) i ich iloraz */
  pairs?: Pairs;
  /** zamiast wierszy: wykres punktowy dwóch miar z linią trendu */
  scatter?: Scatter;
  /** zamiast wierszy: kalendarz tydzień po tygodniu, pod nim cytat i trzy liczby */
  calendar?: Calendar;
  /** zamiast wierszy: trzy najwyższe wartości na podium z pucharami i lista dalszych miejsc */
  podium?: Podium;
  /** zamiast wierszy: jedna liczba na całą szerokość i jej przeliczenia */
  poster?: Poster;
  /** zamiast wierszy: dwie wyspy nad wodą i poziomy pod nią w jednej skali (./glebokosc.ts); wymaga `single` */
  depth?: Depth;
  /** zamiast wierszy: kwoty jako bombki na gałęzi (./bombki.ts); wymaga `single` i `formats: ['pion']` */
  baubles?: Baubles;
  /** zamiast wierszy: list z Hawany (./list.ts) — gotowy rysunek o tym kluczu; wymaga `single`, wiersze tytułu i źródeł łamane ręcznie (`\n`) */
  letter?: LetterKey;
  /** formaty, w których grafika istnieje; domyślnie wszystkie. Pion musi być zawsze (miniatury) */
  formats?: ['pion'];
  /** jedna wersja kolorów zamiast pary jasna/ciemna: po jednym pliku na format, w podglądzie bez wyboru wersji */
  single?: boolean;
  /** miara i okres, np. „na 100 tys. lekarzy rocznie · 2020–2025”; przy cytacie — etykieta obok logo */
  measure: string;
  /** jednostka za każdą liczbą, mniejszym stopniem (np. „%”) */
  unit?: string;
  /** wartość odpowiadająca pełnej długości paska w wierszach (np. 100 dla odsetków); domyślnie najwyższa wartość */
  max?: number;
  /** wiersze porównania (styl podstawowy); grafika z `chart`, `split`, `table`, `map`, `dots`, `views` albo `timeline` ich nie ma */
  rows?: ComparisonRow[];
  /** jedna linia stopki: źródła + najważniejsze zastrzeżenie */
  sources: string;
  /** tekst alternatywny podglądu — pełne liczby */
  alt: string;
  /** źródła z linkami w podglądzie grafiki — gdy zestaw nie ma własnej strony z przypisami (`slug`) */
  links?: { label: string; href: string }[];
}

export interface InfographicSet {
  /** trasa strony, np. /analizy/odpowiedzialnosc-zawodowa-lekarzy/ */
  route: string;
  /**
   * zestaw bez własnej strony: `route` to /media/ (/en/media/), `slug` = klucz zestawu — z niego adres plików, a kod QR
   * i link pod grafiką otwierają jej podgląd (#ig-…), w którym są źródła z linkami (`links` grafiki)
   */
  slug?: string;
  /** nazwa tej strony w linku pod grafiką na /media/ */
  page: string;
  /** początek nazwy pobieranego pliku */
  filePrefix: string;
  items: Infographic[];
  /** język stałych napisów i zapisu liczb (wersje EN: src/lib/infografiki/zestawy-en.ts); domyślnie polski */
  locale?: Locale;
  /**
   * klucze zestawów innych stron, których grafiki pokazujemy też w sekcji „Infografiki do pobrania” tej strony
   * (bez kopii plików: adres, QR i podpis prowadzą do strony źródłowej; na /media/ grafika jest raz);
   * `klucz#id` — tylko jedna grafika z tamtego zestawu
   */
  also?: string[];
}

/** Klucz strony i klucze z jej `also` — kolejność siatki w sekcji „Infografiki do pobrania”. */
export const withAlso = (all: Record<string, InfographicSet>, key: string) => (all[key] ? [key, ...(all[key].also ?? [])] : []);

/** Grafiki z listy kluczy (`klucz` = cały zestaw, `klucz#id` = jedna grafika) razem z zestawem, z którego pochodzą. */
export function setEntries(all: Record<string, InfographicSet>, refs: string[]) {
  return refs.flatMap((ref) => {
    const [key, only] = ref.split('#');
    const set = all[key];
    if (!set) throw new Error(`[infografiki] nieznany zestaw „${key}”`);
    const items = only ? set.items.filter((item) => item.id === only) : set.items;
    if (only && !items.length) throw new Error(`[infografiki] brak grafiki „${only}” w zestawie „${key}”`);
    return items.map((item) => ({ set, item }));
  });
}

/** Wersje kolorów grafiki: para jasna/ciemna albo jedna (`single`; plik bez przyrostka, jak jasna). */
export const themesOf = (item: Infographic): ThemeKey[] => (item.single ? ['jasny'] : (Object.keys(THEMES) as ThemeKey[]));

/** Formaty grafiki: pion i poziom albo tylko te z pola `formats`. */
export const formatsOf = (item: Infographic): FormatKey[] => item.formats ?? (Object.keys(FORMATS) as FormatKey[]);

/** Które wersje kolorów ma zestaw grafik — do opisów: każda dwie, część jedną, każda jedną. */
export const versionsIn = (items: Infographic[]): 'pairs' | 'mixed' | 'single' =>
  items.every((x) => x.single) ? 'single' : items.some((x) => x.single) ? 'mixed' : 'pairs';

/** Akapit nad siatką infografik: formaty i to, co jest na grafice. */
const VERSIONS = { pairs: 'w wersji jasnej i ciemnej', mixed: 'w wersji jasnej i ciemnej (niektóre w jednej wersji kolorów)', single: 'w jednej wersji kolorów' };
export const infographicsLead = (items: Infographic[]) =>
  `${items.length > 1 ? 'Grafiki' : 'Grafika'} do udostępnienia w dwóch formatach: pionowym ${fileSize('pion')} (${FORMATS.pion.use}) i poziomym ${fileSize('poziom')} (${FORMATS.poziom.use})${items.some((x) => x.formats) ? ', niektóre tylko w pionie' : ''}, ${VERSIONS[versionsIn(items)]}. Źródła, adres strony i kod QR do niej są na grafice.`;

/** Do czego pasuje format — po angielsku (strony /en/; po polsku `FORMATS[f].use`). */
export const FORMAT_USE_EN: Record<FormatKey, string> = { pion: 'Instagram, Facebook, X', poziom: 'X, LinkedIn, presentations' };

/** Akapit nad siatką infografik po angielsku (blocks/Infographics, /en/media/). */
const VERSIONS_EN = { pairs: 'light and dark', mixed: 'light and dark (some in one colour version)', single: 'in one colour version' };
export const infographicsLeadEn = (items: Infographic[]) =>
  `${items.length > 1 ? 'Graphics' : 'A graphic'} to share in two formats — portrait ${fileSize('pion')} (${FORMAT_USE_EN.pion}) and landscape ${fileSize('poziom')} (${FORMAT_USE_EN.poziom})${items.some((x) => x.formats) ? ', some in portrait only' : ''} — ${VERSIONS_EN[versionsIn(items)]}. The sources, the page address and a QR code to the page are on the graphic.`;

const setSlug = (set: InfographicSet) => set.slug ?? set.route.replace(/^\/|\/$/g, '').split('/').pop()!;

/** Kotwica podglądu grafiki w blocks/InfographicBrowser. */
export const previewId = (key: string, id: string) => `ig-${key}-${id}`;

/** Dokąd prowadzi grafika (kod QR, link pod podglądem, udostępnianie): strona zestawu albo podgląd na /media/ (`slug`). */
export const graphicRoute = (set: InfographicSet, id: string) => (set.slug ? `${set.route}#${previewId(set.slug, id)}` : set.route);

/** Adres PNG: /infografiki/[en/]<ostatni człon trasy>/<id>-<szer>x<wys>[-ciemny].png */
export const infographicUrl = (set: InfographicSet, id: string, f: FormatKey, theme: ThemeKey = 'jasny') =>
  `/infografiki/${set.locale === 'en' ? 'en/' : ''}${setSlug(set)}/${id}-${FORMATS[f].width}x${FORMATS[f].height}${theme === 'jasny' ? '' : `-${theme}`}.png`;

/** Flaga kraju z ui/flags (4:3, jak w hubie /kraje/ i na OG), SVG jako <img> jak kod QR. */
const FLAG_FILES = import.meta.glob<string>('/src/components/ui/flags/*.svg', { query: '?raw', import: 'default', eager: true });

function flag(code: string, w: number, C: Palette): Node {
  const svg = FLAG_FILES[`/src/components/ui/flags/${code}.svg`];
  if (!svg) throw new Error(`[infografiki] brak flagi src/components/ui/flags/${code}.svg`);
  return flagBox(svg, w, C);
}

/** Strona zestawu dla ramy: adres w stopce, kod QR, język i konto X serwisu. */
const sourceOf = (set: InfographicSet, i: Infographic): FrameSource =>
  ({ route: set.route, qrRoute: graphicRoute(set, i.id), locale: set.locale, handle: site.twitter });

/** Rama z ./rama.ts z kontem X serwisu — wywołanie jak dotąd: frame(set, i, f, theme, body). */
const frame = (set: InfographicSet, i: Infographic, f: FormatKey, theme: ThemeKey, body: Node, colors?: Palette): Node =>
  frameBase(sourceOf(set, i), i, f, theme, body, colors);

const LOOSE_ROWS = 4;
/** Gęsty układ (5–8 wierszy): nazwa | liczba | pasek w jednej linii także w pionie; wiersze dzielą `rowsH`. */
const GD = {
  pion: { ...G.pion, rowsH: 840, label: 24, sub: 14, num: 84, numW: 170, labelW: 330, bar: 18 },
  poziom: { ...G.poziom, rowsH: 357, label: 17, sub: 11, num: 40, numW: 100, labelW: 250, bar: 12 },
};

const UNIT_SCALE = 0.42;

function layout(set: InfographicSet, i: Infographic, rows: ComparisonRow[], f: FormatKey, theme: ThemeKey): Node {
  const { width } = FORMATS[f];
  const C = THEMES[theme].colors;
  const dense = rows.length > LOOSE_ROWS;
  const g = dense ? { ...GD[f], rowH: Math.floor(GD[f].rowsH / rows.length) } : G[f];
  const pion = f === 'pion';
  // luźny pion: nazwa nad liczbą; poza tym nazwa | liczba | pasek w jednej linii
  const stacked = pion && !dense;
  const inner = width - 2 * g.padX;
  const max = i.max ?? Math.max(...rows.map((r) => r.value));
  // kolumna liczb: domyślna szerokość albo szersza, gdy liczby z jednostką się w niej nie mieszczą
  const unitW = i.unit ? textWidth(i.unit, g.num * UNIT_SCALE) + 8 : 0;
  const numW = Math.max(g.numW, Math.ceil(Math.max(...rows.map((r) => textWidth(r.display, g.num))) + unitW + g.num * 0.3));

  const subLine = (r: ComparisonRow) =>
    r.sub ? h('span', { style: { fontFamily: MONO, fontSize: g.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: r.highlight ? C.blue : C.muted } }, typo(r.sub)) : null;
  const figure = (r: ComparisonRow) =>
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: g.num, lineHeight: 1, letterSpacing: '-0.05em', color: r.highlight ? C.blue : C.ink } },
      r.display,
      i.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(g.num * UNIT_SCALE), letterSpacing: '-0.02em' } }, i.unit));
  const number = (r: ComparisonRow) =>
    r.valueNote
      ? h('div', { style: { width: numW, flexShrink: 0, flexDirection: 'column' } },
          figure(r),
          h('span', { style: { marginTop: 4, fontFamily: MONO, fontSize: g.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(r.valueNote)))
      : h('div', { style: { width: numW, flexShrink: 0 } }, figure(r));
  const bar = (r: ComparisonRow, w: number) =>
    h('div', { style: { width: Math.max(8, (r.value / max) * w), height: g.bar, background: r.highlight ? C.blue : C.bar } });
  // flaga w linii nazwy; dopisek pod nazwą wcięty do jej początku, żeby nazwy stały w jednej kolumnie
  const flagW = Math.round(g.label * 2);
  const flagGap = Math.round(g.label * 0.6);
  const flagOf = (r: ComparisonRow) => r.flag && h('div', { style: { marginRight: flagGap } }, flag(r.flag, flagW, C));
  const name = (r: ComparisonRow) => {
    const text = h('span', { style: { fontFamily: BODY, fontSize: g.label, color: C.ink } }, typo(r.label));
    return r.flag ? h('div', { style: { alignItems: 'center' } }, flagOf(r), text) : text;
  };

  const row = (r: ComparisonRow) =>
    stacked
      ? h('div', { style: { flexDirection: 'column', justifyContent: 'center', height: g.rowH, borderTop: `1px solid ${C.line}` } },
          h('div', { style: { alignItems: r.flag ? 'center' : 'baseline', fontFamily: BODY, fontSize: g.label, color: C.ink } }, flagOf(r), typo(r.label), r.sub && h('span', { style: { marginLeft: 10 } }, subLine(r))),
          h('div', { style: { alignItems: 'center', marginTop: 10 } }, number(r), bar(r, inner - numW)))
      : h('div', { style: { alignItems: 'center', height: g.rowH, borderTop: `1px solid ${C.line}` } },
          h('div', { style: { flexDirection: 'column', width: g.labelW, flexShrink: 0, paddingRight: 16 } },
            name(r),
            r.sub && h('div', { style: { marginTop: 4, ...(r.flag ? { marginLeft: flagW + flagGap } : {}) } }, subLine(r))),
          number(r),
          bar(r, inner - g.labelW - numW));

  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } }, ...rows.map(row)));
}

/* ---------- Styl „wykres”: linie w czasie na jednej osi, duże liczby nad wykresem ---------- */

/**
 * Geometria wykresu. Pion: trzy liczby w rzędzie nad wykresem na całą szerokość; poziom: liczby
 * w kolumnie po lewej, wykres po prawej. `chartH` obejmuje podpisy lat pod osią.
 */
const CG = {
  pion: { legendW: 0, gap: 40, chartH: 600, gutter: 56, xLab: 40, label: 14, value: 80, valueDense: 64, detail: 15, tick: 15, stroke: 5, dot: 6, note: 20, noteSub: 17 },
  poziom: { legendW: 280, gap: 32, chartH: 360, gutter: 44, xLab: 28, label: 11, value: 50, valueDense: 36, detail: 12, tick: 12, stroke: 3.5, dot: 4.5, note: 15, noteSub: 13 },
};

/**
 * Wykres liniowy w wersji jasnej: bursztyn i czerwień żywsze niż --amber i --bad, które są przyciemnione pod
 * kontrast drobnego tekstu i na wykresie wyglądały „mdło” (decyzja usera 8.12.2026). Obie ≥ 3:1 na bieli
 * (3,4 i 4,8), więc wystarczają dla linii i dużych liczb nad wykresem. Tytuł i rama zostają w kolorach tokenów.
 */
const LIGHT_CHART = { amber: '#C27C00', bad: '#D92D20' };

function chartLayout(set: InfographicSet, i: Infographic, c: LineChart, f: FormatKey, theme: ThemeKey): Node {
  const C = theme === 'jasny' ? { ...THEMES[theme].colors, ...LIGHT_CHART } : THEMES[theme].colors;
  const g = G[f];
  const cg = CG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * g.padX;
  const W = pion ? inner : inner - cg.legendW - cg.gap;
  const H = cg.chartH;
  // liczba nad wykresem w kolorze swojej linii; szarość łupku = --muted, bo jaśniejsze --chart
  // nie ma kontrastu tekstu (2,3:1 na białym)
  const color = (s: ChartSeries) => ({ blue: C.blue, amber: C.amber, slate: C.muted, red: C.bad })[s.tone];
  // przy czterech seriach liczby nad wykresem mniejsze, żeby zmieściły się w rzędzie (pion) i kolumnie (poziom)
  const valueSize = c.series.length > 3 ? cg.valueDense : cg.value;

  // pole wykresu: od lewej podpisy osi, u góry zapas na obwódkę kropki, na dole podpisy lat
  const top = 14;
  const left = cg.gutter;
  const plotW = W - left - 14;
  const plotH = H - top - cg.xLab;
  const sx = (x: number) => left + ((x - c.xMin) / (c.xMax - c.xMin)) * plotW;
  const sy = (v: number) => top + ((c.yMax - v) / (c.yMax - c.yMin)) * plotH;
  const r1 = (n: number) => Math.round(n * 10) / 10;

  const svg: string[] = [];
  for (const t of c.yTicks) {
    // linia 100 = rok bazowy: przerywana i mocniejsza od siatki
    const base = t === 100;
    svg.push(`<line x1="${left}" x2="${left + plotW}" y1="${r1(sy(t))}" y2="${r1(sy(t))}" stroke="${base ? C.bar : C.line}" stroke-width="${base ? 1.5 : 1}"${base ? ' stroke-dasharray="3 6"' : ''}/>`);
  }
  if (c.baseline) {
    const y = r1(sy(c.baseline.v));
    svg.push(`<line x1="${left}" x2="${left + plotW}" y1="${y}" y2="${y}" stroke="${C.ink}" stroke-width="${r1(cg.stroke * 0.4)}" stroke-dasharray="${r1(cg.stroke * 1.6)} ${r1(cg.stroke * 1.2)}"/>`);
  }
  // czerwień na wierzchu
  const order = [...c.series].sort((a, b) => Number(a.tone === 'red') - Number(b.tone === 'red'));
  for (const s of order) {
    const col = color(s);
    const w = cg.stroke;
    const planned = (p: ChartPoint) => s.dashedFrom !== undefined && p.x >= s.dashedFrom;
    s.points.slice(1).forEach((b, k) => {
      const a = s.points[k];
      const dash = b.gapBefore ? ` stroke-dasharray="0.1 ${r1(w * 2.4)}"` : planned(b) ? ` stroke-dasharray="${r1(w * 2.4)} ${r1(w * 1.8)}"` : '';
      svg.push(`<line x1="${r1(sx(a.x))}" y1="${r1(sy(a.v))}" x2="${r1(sx(b.x))}" y2="${r1(sy(b.v))}" stroke="${col}" stroke-width="${b.gapBefore ? r1(w * 0.8) : w}" stroke-linecap="round"${dash}/>`);
    });
    const last = s.points.at(-1)!;
    svg.push(`<circle cx="${r1(sx(last.x))}" cy="${r1(sy(last.v))}" r="${r1(cg.dot * 2.2)}" fill="${col}" fill-opacity="0.22"/>`);
    for (const p of c.markers === 'last' ? [last] : s.points) {
      const r = cg.dot;
      svg.push(planned(p)
        ? `<circle cx="${r1(sx(p.x))}" cy="${r1(sy(p.v))}" r="${r1(r)}" fill="${C.bg}" stroke="${col}" stroke-width="${r1(w * 0.6)}"/>`
        : `<circle cx="${r1(sx(p.x))}" cy="${r1(sy(p.v))}" r="${r1(r)}" fill="${col}"/>`);
    }
  }
  // klamra różnicy: pionowa kreska z wąsami do obu kropek, na prawo od ich obwódek
  const gapX = c.gap ? r1(sx(c.gap.x) + cg.dot * 3.4) : 0;
  if (c.gap) {
    const [y1, y2] = [r1(sy(c.gap.from)), r1(sy(c.gap.to))];
    const tickW = r1(cg.dot * 1.6);
    const sw = r1(cg.stroke * 0.45);
    svg.push(`<path d="M${r1(gapX - tickW)} ${y1}H${gapX}V${y2}H${r1(gapX - tickW)}" fill="none" stroke="${C.bad}" stroke-width="${sw}"/>`);
  }
  const lines = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg.join('')}</svg>`).toString('base64')}`;

  // podpisy jako elementy Satori (krój Plex Mono), linie i kropki jako obrazek SVG pod nimi
  const tick = (text: string, style: Record<string, string | number>) =>
    h('div', { style: { position: 'absolute', fontFamily: MONO, fontSize: cg.tick, lineHeight: 1, color: C.muted, ...style } }, text);
  const note = c.note && (() => {
    const lh = 1.3;
    const height = Math.round(cg.note * lh + (c.note.lines.length - 1) * cg.noteSub * lh);
    return h('div', { style: { position: 'absolute', right: Math.round(W - sx(c.note.x) - cg.dot), top: Math.round(sy(c.note.v) - cg.dot * 3 - height), flexDirection: 'column', alignItems: 'flex-end', lineHeight: lh } },
      ...c.note.lines.map((text, k) =>
        h('span', { style: k === 0 ? { fontFamily: BODY, fontSize: cg.note, color: C.ink } : { fontFamily: BODY, fontSize: cg.noteSub, color: C.bad } }, typo(text))));
  })();
  const gapLabel = c.gap && (() => {
    const lh = 1.25;
    const height = Math.round(cg.note * lh + (c.gap!.lines.length - 1) * cg.noteSub * lh);
    const leftX = Math.round(gapX + 12);
    return h('div', { style: { position: 'absolute', left: leftX, width: W - leftX, top: Math.round(sy((c.gap.from + c.gap.to) / 2) - height / 2), flexDirection: 'column', lineHeight: lh } },
      ...c.gap.lines.map((text, k) =>
        h('span', { style: k === 0 ? { fontFamily: BODY, fontSize: cg.note, color: C.bad } : { fontFamily: BODY, fontSize: cg.noteSub, color: C.ink } }, typo(text))));
  })();
  const chart = h('div', { style: { position: 'relative', width: W, height: H, flexShrink: 0 } },
    h('img', { src: lines, width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } }),
    ...c.yTicks.map((t) => tick(String(t), { left: 0, width: left - 12, top: Math.round(sy(t) - cg.tick / 2), justifyContent: 'flex-end' })),
    ...c.xTicks.map((t) => tick(t.label, { left: Math.round(sx(t.x) - 40), width: 80, top: top + plotH + Math.round((cg.xLab - cg.tick) / 2), justifyContent: 'center' })),
    c.baseline && h('div', { style: { position: 'absolute', right: 14, top: Math.round(sy(c.baseline.v) - cg.note * 1.3 - 8), fontFamily: BODY, fontSize: cg.note, lineHeight: 1.3, color: C.ink } },
      typo(c.baseline.label),
      c.baseline.accent && h('span', { style: { marginLeft: '0.3em', color: C.bad } }, typo(c.baseline.accent))),
    note,
    gapLabel);

  const legendItem = (s: ChartSeries) =>
    h('div', { style: { flexDirection: 'column', flexGrow: 1, flexBasis: 0, paddingTop: pion ? 18 : 12, paddingRight: 16, borderTop: `1px solid ${C.line}` } },
      h('div', { style: { alignItems: 'center', fontFamily: MONO, fontSize: cg.label, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.ink } },
        h('div', { style: { width: pion ? 28 : 20, height: cg.stroke, marginRight: 10, background: color(s), flexShrink: 0 } }),
        typo(s.label)),
      h('div', { style: { marginTop: pion ? 12 : 6, alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: valueSize, lineHeight: 1, letterSpacing: '-0.05em', color: color(s) } },
        s.value,
        s.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(valueSize * UNIT_SCALE), letterSpacing: '-0.02em' } }, s.unit)),
      h('div', { style: { marginTop: pion ? 10 : 6, fontFamily: MONO, fontSize: cg.detail, lineHeight: 1.35, color: C.muted } }, typo(s.detail)));
  const legend = h('div', { style: pion ? { width: W } : { flexDirection: 'column', width: cg.legendW, flexShrink: 0, justifyContent: 'space-between', marginRight: cg.gap } },
    ...c.series.map(legendItem));

  return frame(set, i, f, theme,
    pion
      ? h('div', { style: { flexDirection: 'column' } }, legend, h('div', { style: { marginTop: cg.gap } }, chart))
      : h('div', { style: { alignItems: 'stretch' } }, legend, chart));
}

/* ---------- Styl „proporcje”: części całości ---------- */

/** Geometria: pasek poziomy (barH, liczby pod nim) albo kolumny 100% (colW × colH, liczby obok segmentów). */
const SG = {
  pion: { barH: 220, gap: 56, seam: 4, num: 96, label: 24, sub: 14, share: 28, head: 15, headH: 52, colW: 150, colH: 600, tick: 16 },
  poziom: { barH: 84, gap: 28, seam: 3, num: 56, label: 18, sub: 11, share: 18, head: 11, headH: 32, colW: 96, colH: 300, tick: 12 },
};

function splitLayout(set: InfographicSet, i: Infographic, sp: Split, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const sg = SG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const fill = (seg: SplitSegment) => ({ blue: C.blue, slate: C.bar, soft: C.soft })[seg.tone];
  // napis na kobalcie w kolorze tła (biel w dzień, granat w nocy), na łupku — atrament
  const onFill = (seg: SplitSegment) => (seg.tone === 'blue' ? C.bg : C.ink);
  const total = (bar: SplitBar) => bar.segments.reduce((n, seg) => n + seg.value, 0);
  const number = (seg: SplitSegment) =>
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: sg.num, lineHeight: 1, letterSpacing: '-0.05em', color: seg.tone === 'blue' ? C.blue : C.ink } },
      seg.display,
      sp.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(sg.num * UNIT_SCALE), letterSpacing: '-0.02em' } }, sp.unit));
  const labels = (seg: SplitSegment) => [
    h('span', { style: { marginTop: pion ? 12 : 6, fontFamily: BODY, fontSize: sg.label, lineHeight: 1.25, color: C.ink } }, typo(seg.label)),
    seg.sub && h('span', { style: { marginTop: pion ? 6 : 3, fontFamily: MONO, fontSize: sg.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: seg.tone === 'blue' ? C.blue : C.muted } }, typo(seg.sub)),
  ];

  // jeden pasek: gruba krecha na całą szerokość, udziały w segmentach, liczby w kolumnach pod spodem
  if (sp.bars.length === 1) {
    const bar = sp.bars[0];
    const width = inner - (bar.segments.length - 1) * sg.seam;
    const strip = h('div', { style: { width: inner, height: sg.barH } },
      ...bar.segments.map((seg, k) =>
        h('div', { style: { width: Math.round((seg.value / total(bar)) * width), height: sg.barH, marginLeft: k ? sg.seam : 0, background: fill(seg), alignItems: 'flex-end', padding: pion ? 16 : 10, fontFamily: DISPLAY, fontSize: sg.share, lineHeight: 1, color: onFill(seg) } },
          seg.share ?? '')));
    const legend = h('div', { style: { width: inner, marginTop: sg.gap } },
      ...bar.segments.map((seg) =>
        h('div', { style: { flexDirection: 'column', flexGrow: 1, flexBasis: 0, paddingRight: 16 } },
          h('div', { style: { width: pion ? 28 : 20, height: pion ? 10 : 7, marginBottom: pion ? 16 : 10, background: fill(seg) } }),
          number(seg),
          ...labels(seg))));
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } }, strip, legend));
  }

  // kilka pasków: kolumny 100% obok siebie, przy każdym segmencie kreska do liczby
  const blockH = sg.num + sg.label * 1.25 + (pion ? 12 : 6) + sg.sub * 1.4 + (pion ? 6 : 3);
  const column = (bar: SplitBar) => {
    const height = sg.colH - (bar.segments.length - 1) * sg.seam;
    let y = 0;
    const placed = bar.segments.map((seg, k) => {
      const hgt = (seg.value / total(bar)) * height;
      const top = y + (k ? sg.seam : 0);
      y = top + hgt;
      return { seg, top, hgt, mid: top + hgt / 2 };
    });
    return h('div', { style: { flexDirection: 'column', flexGrow: 1, flexBasis: 0 } },
      h('div', { style: { height: sg.headH, alignItems: 'flex-end', paddingBottom: pion ? 14 : 8, paddingRight: 24, fontFamily: MONO, fontSize: sg.head, lineHeight: 1.35, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.ink } }, typo(bar.label ?? '')),
      h('div', {},
        h('div', { style: { position: 'relative', width: sg.colW, height: sg.colH, flexShrink: 0 } },
          ...placed.map(({ seg, top, hgt }) =>
            h('div', { style: { position: 'absolute', left: 0, top: Math.round(top), width: sg.colW, height: Math.max(2, Math.round(hgt)), background: fill(seg) } }))),
        h('div', { style: { position: 'relative', flexGrow: 1, height: sg.colH } },
          ...placed.flatMap(({ seg, mid }) => [
            h('div', { style: { position: 'absolute', left: 0, top: Math.round(mid - 1), width: sg.tick, height: 2, background: fill(seg) } }),
            h('div', { style: { position: 'absolute', left: sg.tick + 10, top: Math.round(Math.min(Math.max(mid - blockH / 2, 0), sg.colH - blockH)), flexDirection: 'column' } },
              number(seg),
              ...labels(seg)),
          ]))));
  };
  return frame(set, i, f, theme, h('div', { style: { width: inner } }, ...sp.bars.map(column)));
}

/* ---------- Styl „tabela”: liczby rok po roku ---------- */

/**
 * Geometria tabeli. Pion: lata w wierszach, podmioty w kolumnach. Poziom: podmioty w wierszach,
 * lata w kolumnach (16 lat nie zmieści się w wysokości 675). Same liczby, bez pasków w komórkach:
 * małe paski nic nie mówiły (decyzja 21.10.2026); proporcje niesie grafika z porównaniem krajów.
 */
const TG = {
  pion: { headH: 84, rowH: 39, sumH: 60, periodW: 150, num: 24, numW: 60, label: 22, sub: 13, period: 16, sumSub: 12, total: 30, flagW: 0 },
  poziom: { headH: 46, rowH: 76, labelW: 190, sumW: 92, num: 20, label: 17, sub: 10, period: 11, sumSub: 10, total: 24, flagW: 32 },
};
/**
 * Pion z flagami: flaga nad nazwą w nagłówku kolumny (obok nazwy „Wielka Brytania” by się nie zmieściła),
 * więc nagłówek rośnie o flagę z odstępem, a wiersze lat i podsumowań oddają tyle samo wysokości.
 */
const TG_FLAGS_PION = { ...TG.pion, headH: 121, rowH: 37, sumH: 58, flagW: 36 };
const TABLE_FLAG_GAP = { pion: 10, poziom: 10 };

function tableLayout(set: InfographicSet, i: Infographic, t: DataTable, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const inner = FORMATS[f].width - 2 * G[f].padX;
  // zera wyciszone (jak tabela w artykule), żeby było widać lata z decyzjami
  const numColor = (s: TableSeries, v: number) => (v === 0 ? C.muted : s.highlight ? C.blue : C.ink);
  const tint = (s: TableSeries) => (s.highlight ? C.tint : 'transparent');
  const numStyle = (s: TableSeries, v: number, size: number) => ({ fontFamily: DISPLAY, fontWeight: 300, fontSize: size, lineHeight: 1, letterSpacing: '-0.03em', color: numColor(s, v) });
  const sumStyle = (s: TableSeries, size: number) => ({ fontFamily: DISPLAY, fontWeight: 400, fontSize: size, lineHeight: 1, letterSpacing: '-0.04em', color: s.highlight ? C.blue : C.ink });
  const mono = (size: number, color: string) => ({ fontFamily: MONO, fontSize: size, lineHeight: 1.3, letterSpacing: '0.05em', textTransform: 'uppercase', color });
  const head = (s: TableSeries, g: { label: number; sub: number }) => [
    h('span', { style: { fontFamily: BODY, fontSize: g.label, lineHeight: 1.2, color: C.ink } }, typo(s.label)),
    s.sub && h('span', { style: { marginTop: 4, ...mono(g.sub, s.highlight ? C.blue : C.muted) } }, typo(s.sub)),
  ];
  const sumHead = (row: DataTable['summary'][number], g: { period: number; sumSub: number }) => [
    h('span', { style: mono(g.period, C.ink) }, typo(row.label)),
    row.sub && h('span', { style: { marginTop: 2, ...mono(g.sumSub, C.muted) } }, typo(row.sub)),
  ];

  // Wiersz bez alignItems: komórki rozciągają się na wnętrze wiersza (bez jego linii), więc tło
  // kolumny wyróżnionej nie zasłania linii; treść komórki centruje sama komórka.
  if (f === 'pion') {
    const g = t.series.some((s) => s.flag) ? TG_FLAGS_PION : TG.pion;
    const colW = Math.floor((inner - g.periodW) / t.series.length);
    const cell = (s: TableSeries, ...children: (Node | false | undefined)[]) =>
      h('div', { style: { width: colW, flexShrink: 0, alignItems: 'center', paddingLeft: 12, background: tint(s) } }, ...children);
    const line = (color: string) => `1px solid ${color}`;
    const header = h('div', { style: { height: g.headH, borderBottom: line(C.line) } },
      h('div', { style: { width: g.periodW, flexShrink: 0 } }),
      ...t.series.map((s) =>
        h('div', { style: { width: colW, flexShrink: 0, flexDirection: 'column', justifyContent: 'flex-end', paddingLeft: 12, paddingBottom: 12, background: tint(s) } },
          s.flag && h('div', { style: { marginBottom: TABLE_FLAG_GAP.pion } }, flag(s.flag, g.flagW, C)),
          ...head(s, g))));
    const row = (period: string, k: number) =>
      h('div', { style: { height: g.rowH, borderBottom: line(C.line) } },
        h('div', { style: { width: g.periodW, flexShrink: 0, alignItems: 'center', ...mono(g.period, C.muted), textTransform: 'none' } }, period),
        ...t.series.map((s) => {
          const v = s.values[k];
          return cell(s, h('div', { style: { width: g.numW, flexShrink: 0, justifyContent: 'flex-end', ...numStyle(s, v, g.num) } }, formatNumber(v, 0, set.locale ?? 'pl')));
        }));
    // pierwsze podsumowanie oddziela od lat linia w kolorze tekstu, kolejne — zwykła
    const summary = t.summary.map((sum, k) =>
      h('div', { style: { height: g.sumH, borderTop: line(k ? C.line : C.ink) } },
        h('div', { style: { width: g.periodW, flexShrink: 0, flexDirection: 'column', justifyContent: 'center' } }, ...sumHead(sum, g)),
        ...t.series.map((s, j) => cell(s, h('div', { style: sumStyle(s, g.total) }, sum.values[j])))));
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, header, ...t.periods.map(row), ...summary));
  }

  const g = TG.poziom;
  const cellW = Math.floor((inner - g.labelW - t.summary.length * g.sumW) / t.periods.length);
  const header = h('div', { style: { height: g.headH, borderBottom: `1px solid ${C.line}` } },
    h('div', { style: { width: g.labelW, flexShrink: 0 } }),
    ...t.periods.map((p) => h('div', { style: { width: cellW, flexShrink: 0, justifyContent: 'center', alignItems: 'flex-end', paddingBottom: 6, ...mono(g.period, C.muted), textTransform: 'none' } }, p)),
    ...t.summary.map((sum) =>
      h('div', { style: { width: g.sumW, flexShrink: 0, flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-end', paddingBottom: 6, paddingRight: 8, textAlign: 'right' } }, ...sumHead(sum, g))));
  const row = (s: TableSeries, j: number) =>
    h('div', { style: { height: g.rowH, alignItems: 'center', borderBottom: `1px solid ${C.line}`, background: tint(s) } },
      s.flag
        ? h('div', { style: { width: g.labelW, flexShrink: 0, alignItems: 'center', paddingLeft: 8 } },
            h('div', { style: { marginRight: TABLE_FLAG_GAP.poziom } }, flag(s.flag, g.flagW, C)),
            h('div', { style: { flexDirection: 'column' } }, ...head(s, g)))
        : h('div', { style: { width: g.labelW, flexShrink: 0, flexDirection: 'column', paddingLeft: 8 } }, ...head(s, g)),
      ...s.values.map((v) =>
        h('div', { style: { width: cellW, flexShrink: 0, justifyContent: 'center', ...numStyle(s, v, g.num) } }, formatNumber(v, 0, set.locale ?? 'pl'))),
      ...t.summary.map((sum) =>
        h('div', { style: { width: g.sumW, flexShrink: 0, justifyContent: 'flex-end', paddingRight: 8, ...sumStyle(s, g.total) } }, sum.values[j])));
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, header, ...t.series.map(row)));
}

/**
 * Tabela rejestru (pole `highlightPeriods`): kategorie (np. grupy wieku) w wierszach w pionie i w kolumnach w poziomie,
 * podmioty — odwrotnie. Liczby i nagłówki wyrównane do prawej krawędzi kolumny, kategorie z tezą na jasnym tle
 * w kobalcie, w tym samym kolorze ostatnie podsumowanie (np. „Ponad 60 lat”). Czytelniejsze od tabeli rok po roku
 * przy dużych liczbach: grubszy krój, wyższe wiersze, etykiety kategorii zwykłym krojem.
 */
const HG = {
  pion: { headH: 92, rowH: 50, sumH: 64, periodW: 170, padR: 20, num: 30, label: 22, sub: 16, period: 21, sumLabel: 17, sumSub: 12, total: 34 },
  poziom: { headH: 40, rowH: 72, labelW: 150, sumW: 104, padR: 4, num: 18, label: 16, sub: 12, period: 13, sumLabel: 10, sumSub: 10, total: 24 },
};

function highlightTableLayout(set: InfographicSet, i: Infographic, t: DataTable, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const locale = set.locale ?? 'pl';
  const hot = (k: number) => t.highlightPeriods?.includes(k) ?? false;
  const last = t.summary.length - 1;
  const line = (color: string) => `1px solid ${color}`;
  const mono = (size: number, color: string) => ({ fontFamily: MONO, fontSize: size, lineHeight: 1.3, letterSpacing: '0.05em', textTransform: 'uppercase', color });
  const numStyle = (k: number, size: number) => ({ fontFamily: DISPLAY, fontWeight: 400, fontSize: size, lineHeight: 1, letterSpacing: '-0.03em', color: hot(k) ? C.blue : C.ink });
  const sumStyle = (k: number, size: number) => ({ fontFamily: DISPLAY, fontWeight: 500, fontSize: size, lineHeight: 1, letterSpacing: '-0.03em', color: k === last ? C.blue : C.ink });
  // dopisek zwykłym krojem, nie wersalikami: to on odróżnia wiersze o tej samej nazwie („z prawem…” / „wykonujący…”)
  const head = (s: TableSeries, g: { label: number; sub: number }, align: 'left' | 'right') => [
    h('span', { style: { fontFamily: BODY, fontSize: g.label, lineHeight: 1.2, color: C.ink, textAlign: align } }, typo(s.label)),
    s.sub && h('span', { style: { marginTop: 3, fontFamily: BODY, fontSize: g.sub, lineHeight: 1.2, color: C.muted, textAlign: align } }, typo(s.sub)),
  ];
  const sumHead = (row: DataTable['summary'][number], g: { sumLabel: number; sumSub: number }, k: number) => [
    h('span', { style: mono(g.sumLabel, k === last ? C.blue : C.ink) }, typo(row.label)),
    row.sub && h('span', { style: { marginTop: 2, ...mono(g.sumSub, C.muted) } }, typo(row.sub)),
  ];

  if (f === 'pion') {
    const g = HG.pion;
    const colW = Math.floor((inner - g.periodW) / t.series.length);
    const cell = (child: Node) => h('div', { style: { width: colW, flexShrink: 0, alignItems: 'center', justifyContent: 'flex-end', paddingRight: g.padR } }, child);
    const header = h('div', { style: { height: g.headH, borderBottom: line(C.ink) } },
      h('div', { style: { width: g.periodW, flexShrink: 0 } }),
      ...t.series.map((s) =>
        h('div', { style: { width: colW, flexShrink: 0, flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-end', paddingRight: g.padR, paddingBottom: 12 } }, ...head(s, g, 'right'))));
    const row = (period: string, k: number) =>
      h('div', { style: { height: g.rowH, borderBottom: line(C.line), background: hot(k) ? C.tint : 'transparent' } },
        h('div', { style: { width: g.periodW, flexShrink: 0, alignItems: 'center', paddingLeft: 8, fontFamily: BODY, fontSize: g.period, color: hot(k) ? C.blue : C.ink } }, typo(period)),
        ...t.series.map((s) => cell(h('div', { style: numStyle(k, g.num) }, formatNumber(s.values[k], 0, locale)))));
    // pierwsze podsumowanie oddziela od kategorii linia w kolorze tekstu, kolejne — zwykła
    const summary = t.summary.map((sum, k) =>
      h('div', { style: { height: g.sumH, borderTop: line(k ? C.line : C.ink) } },
        h('div', { style: { width: g.periodW, flexShrink: 0, flexDirection: 'column', justifyContent: 'center', paddingLeft: 8 } }, ...sumHead(sum, g, k)),
        ...sum.values.map((v) => cell(h('div', { style: sumStyle(k, g.total) }, v)))));
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, header, ...t.periods.map(row), ...summary));
  }

  const g = HG.poziom;
  const cellW = Math.floor((inner - g.labelW - t.summary.length * g.sumW) / t.periods.length);
  const header = h('div', { style: { height: g.headH, borderBottom: line(C.ink) } },
    h('div', { style: { width: g.labelW, flexShrink: 0 } }),
    ...t.periods.map((p, k) =>
      h('div', { style: { width: cellW, flexShrink: 0, justifyContent: 'flex-end', alignItems: 'flex-end', paddingRight: g.padR, paddingBottom: 6, fontFamily: BODY, fontSize: g.period, color: hot(k) ? C.blue : C.ink, background: hot(k) ? C.tint : 'transparent' } }, typo(p))),
    ...t.summary.map((sum, k) =>
      h('div', { style: { width: g.sumW, flexShrink: 0, flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-end', paddingBottom: 6, paddingRight: 8, textAlign: 'right' } }, ...sumHead(sum, g, k))));
  const row = (s: TableSeries, j: number) =>
    h('div', { style: { height: g.rowH, borderBottom: line(C.line) } },
      h('div', { style: { width: g.labelW, flexShrink: 0, flexDirection: 'column', justifyContent: 'center', paddingLeft: 4 } }, ...head(s, g, 'left')),
      ...s.values.map((v, k) =>
        h('div', { style: { width: cellW, flexShrink: 0, alignItems: 'center', justifyContent: 'flex-end', paddingRight: g.padR, background: hot(k) ? C.tint : 'transparent', ...numStyle(k, g.num) } }, formatNumber(v, 0, locale))),
      ...t.summary.map((sum, k) =>
        h('div', { style: { width: g.sumW, flexShrink: 0, alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8, ...sumStyle(k, g.total) } }, sum.values[j])));
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, header, ...t.series.map(row)));
}

/* ---------- Styl „mapa”: warstwa z zestawu map, obok duża liczba i legenda ---------- */

/** Geometria: pion — liczba nad mapą, legenda obok mapy; poziom — mapa po lewej, liczba i legenda po prawej. */
const MG = {
  pion: { mapW: 600, gap: 40, num: 120, text: 24, head: 14, item: 20, sw: 18, val: 22, sizeLab: 15 },
  poziom: { mapW: 410, gap: 44, num: 76, text: 17, head: 11, item: 15, sw: 14, val: 15, sizeLab: 12 },
};

function mapLayout(set: InfographicSet, i: Infographic, m: NonNullable<Infographic['map']>, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const sc = staticColors(theme === 'ciemny');
  const mg = MG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const layer = mapSets[m.set].layers.find((l) => l.id === m.layer);
  if (!layer) throw new Error(`[infografiki] zestaw map „${m.set}” nie ma warstwy „${m.layer}”`);

  // mapa jako obrazek SVG z tego samego renderera co strona; wartości województw jako tekst Satori (krój)
  const W = mg.mapW, H = Math.round((W * geo.height) / geo.width), k = W / geo.width;
  const src = `data:image/svg+xml;base64,${Buffer.from(renderMapSvg([layer], { theme, active: layer.id, labels: false })).toString('base64')}`;
  const tones = layer.kind === 'regions' ? regionTones(layer) : null;
  const values = tones
    ? geo.voivodeships.map((r) => {
        const t = tones.get(r.teryt)!;
        return h('div', { style: { position: 'absolute', left: Math.round(r.label[0] * k - 40), top: Math.round(r.label[1] * k - mg.val * 0.6), width: 80, justifyContent: 'center', fontFamily: MONO, fontWeight: 500, fontSize: mg.val, lineHeight: 1.2, color: sc.onSeq[t.tone] } }, t.display);
      })
    : [];
  const map = h('div', { style: { position: 'relative', width: W, height: H, flexShrink: 0 } }, h('img', { src, width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } }), ...values);

  const head = (text: string) =>
    h('div', { style: { marginBottom: pion ? 12 : 8, fontFamily: MONO, fontSize: mg.head, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(text));
  const item = (sw: Node, label: string, n?: string) =>
    h('div', { style: { alignItems: 'center', marginTop: pion ? 10 : 6, fontFamily: BODY, fontSize: mg.item, lineHeight: 1.3, color: C.ink } },
      h('div', { style: { width: Math.round(mg.sw * 1.6), flexShrink: 0, justifyContent: 'center' } }, sw),
      h('span', { style: { marginLeft: 10, flexGrow: 1 } }, typo(label)),
      n && h('span', { style: { marginLeft: 12, fontFamily: MONO, fontSize: Math.round(mg.item * 0.85), color: C.muted } }, n));
  const swatch = (color: string, square: boolean) =>
    h('div', { style: square ? { width: Math.round(mg.sw * 1.6), height: Math.round(mg.sw * 0.7), background: color } : { width: mg.sw, height: mg.sw, borderRadius: '50%', background: color } });

  const summary = layer.summary &&
    h('div', { style: { alignItems: 'baseline', marginBottom: pion ? 32 : 18 } },
      h('span', { style: { flexShrink: 0, fontFamily: DISPLAY, fontWeight: 300, fontSize: mg.num, lineHeight: 1, letterSpacing: '-0.05em', color: C.ink } }, layer.summary.value),
      h('span', { style: { marginLeft: 18, maxWidth: pion ? 420 : 300, fontFamily: BODY, fontSize: mg.text, lineHeight: 1.35, color: C.ink } }, layer.summary.text));

  const scale = h('div', { style: { flexDirection: 'column' } },
    head(layer.scale.title),
    ...layer.scale.labels.map((label, t) => item(swatch(sc.seq[toneOfClass(t, layer.scale)], layer.kind === 'regions'), label, layer.scale.counts && formatPL(layer.scale.counts[t]))));
  const sizes = layer.kind === 'points' && layer.size && (() => {
    const R = radius(Math.max(...layer.size.samples), layer.size.radius) * k * 1.6;
    return h('div', { style: { flexDirection: 'column', marginTop: pion ? 28 : 16 } },
      head(layer.size.title),
      h('div', { style: { alignItems: 'flex-end' } },
        ...layer.size.samples.map((n) => {
          const r = radius(n, layer.size!.radius) * k * 1.6;
          return h('div', { style: { flexDirection: 'column', alignItems: 'center', width: Math.max(2 * R, 48), marginRight: 12 } },
            h('div', { style: { width: 2 * r, height: 2 * r, borderRadius: '50%', border: `1px solid ${C.muted}` } }),
            h('span', { style: { marginTop: 6, fontFamily: MONO, fontSize: mg.sizeLab, color: C.muted } }, formatPL(n)));
        })));
  })();
  const missing = layer.kind === 'points' && layer.missing &&
    h('div', { style: { marginTop: pion ? 18 : 10 } }, item(h('div', { style: { width: Math.round(R_MISSING * k * 4), height: Math.round(R_MISSING * k * 4), borderRadius: '50%', background: sc.missing } }), layer.missing.label, formatPL(layer.missing.count)));
  const legend = h('div', { style: { flexDirection: 'column', flexGrow: 1 } }, scale, sizes, missing);

  return frame(set, i, f, theme,
    pion
      ? h('div', { style: { flexDirection: 'column', width: inner } }, summary, h('div', { style: { alignItems: 'flex-start' } }, map, h('div', { style: { flexDirection: 'column', marginLeft: mg.gap, width: inner - W - mg.gap } }, legend)))
      : h('div', { style: { alignItems: 'center', width: inner } }, map, h('div', { style: { flexDirection: 'column', marginLeft: mg.gap, width: inner - W - mg.gap } }, summary, legend)));
}

/* ---------- Styl „cytat”: wypowiedź dosłownie, podpis funkcją, pod spodem fakty ---------- */

/** Geometria: `hang` = margines, w który wisi cudzysłów otwierający; pion — fakty jeden pod drugim, poziom — obok siebie. */
const QG = {
  pion: { quote: 82, hang: 42, who: 24, whoGap: 32, label: 15, fact: 23, factPad: 26 },
  poziom: { quote: 62, hang: 34, who: 19, whoGap: 20, label: 12, fact: 16, factPad: 16 },
};

function quoteLayout(set: InfographicSet, i: Infographic, q: Quote, f: FormatKey, theme: ThemeKey): Node {
  const { width } = FORMATS[f];
  const C = THEMES[theme].colors;
  const g = G[f];
  const qg = QG[f];
  const pion = f === 'pion';
  const inner = width - 2 * g.padX;

  // fragmenty `**…**` jako osobne spany, odstęp między nimi marginesem (Satori obcina spacje na brzegach)
  const parts = (text: string, marked: Record<string, string | number>) =>
    text.split(/\*\*(.+?)\*\*/).map((part, j) => part.trim()
      ? h('span', { style: { marginRight: '0.25em', ...(j % 2 ? marked : {}) } }, typo(part.trim()))
      : null);
  const line = (text: string, k: number) =>
    h('div', { style: { position: 'relative', color: C.ink } },
      // cudzysłów otwierający: po polsku dolny „, po angielsku górny “
      k === 0 && h('span', { style: { position: 'absolute', left: -qg.hang, top: 0, color: C.blue } }, set.locale === 'en' ? '“' : '„'),
      ...parts(text, { color: C.blue }));
  const quote = h('div', { style: { flexDirection: 'column', flexGrow: 1, justifyContent: 'center', paddingLeft: qg.hang } },
    h('div', { style: { flexDirection: 'column', fontFamily: DISPLAY, fontWeight: 400, fontSize: qg.quote, lineHeight: 1.08, letterSpacing: '-0.022em' } },
      ...q.lines[f].map(line)),
    h('div', { style: { marginTop: qg.whoGap, fontFamily: BODY, fontSize: qg.who, color: C.muted } },
      h('span', { style: { marginRight: '0.3em' } }, '—'),
      h('span', { style: { marginRight: '0.25em', fontWeight: 600, color: C.ink } }, typo(q.who)),
      typo(q.where)));

  const factW = pion ? inner : Math.floor((inner * 2) / 3);
  const fact = (x: Quote['facts'][number], k: number) => {
    const w = pion ? inner : k === 0 ? factW : inner - factW;
    const side = !pion && k > 0;
    return h('div', { style: { flexDirection: 'column', width: w, padding: `${qg.factPad}px ${side ? 0 : 24}px ${qg.factPad}px ${side ? 32 : 0}px`, ...(side ? { borderLeft: `1px solid ${C.line}` } : {}), ...(pion && k > 0 ? { borderTop: `1px solid ${C.line}` } : {}) } },
      h('span', { style: { marginBottom: pion ? 10 : 6, fontFamily: MONO, fontSize: qg.label, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.muted } }, typo(x.label)),
      ...x.text.split('\n').map((row) =>
        h('div', { style: { flexWrap: 'wrap', fontFamily: BODY, fontSize: qg.fact, lineHeight: 1.4, color: C.ink } }, ...parts(row, { fontWeight: 600 }))));
  };
  const facts = h('div', { style: { flexDirection: pion ? 'column' : 'row', width: inner, marginBottom: pion ? 8 : 4, borderTop: `1px solid ${C.line}` } }, ...q.facts.map(fact));

  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', flexGrow: 1, width: inner } }, quote, facts));
}

/* ---------- Styl „kropki”: dwie plansze po 100 pól ---------- */

/** Geometria: `cell` = bok pola planszy; poziom — opisy po bokach, `gap` między planszami. */
const DG = {
  pion: { cell: 38, num: 120, label: 24, sub: 14, gap: 40 },
  poziom: { cell: 27, num: 64, label: 16, sub: 10, gap: 120 },
};
const DOTS_N = 10;

function dotsLayout(set: InfographicSet, i: Infographic, d: Dots, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const dg = DG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const side = DOTS_N * dg.cell;
  const total = DOTS_N * DOTS_N;

  // plansza jako SVG w <img> (Satori nie rysuje ścieżek inline); kształty z geometrii siatki strony
  const board = (p: DotPanel) => {
    const c = dg.cell;
    const arm = GEOMETRY.arm * c;
    const cells = Array.from({ length: total }, (_, k) => {
      const cx = (k % DOTS_N) * c + c / 2;
      const cy = Math.floor(k / DOTS_N) * c + c / 2;
      const blue = p.from === 'end' ? k >= total - p.blue : k < p.blue;
      if (blue) return `<circle cx="${cx}" cy="${cy}" r="${GEOMETRY[p.blueCell] * c}" fill="${C.blue}"/>`;
      return p.rest === 'on'
        ? `<circle cx="${cx}" cy="${cy}" r="${GEOMETRY.on * c}" fill="${C.bar}"/>`
        : `<path d="M${cx} ${cy - arm}v${2 * arm}M${cx - arm} ${cy}h${2 * arm}" stroke="${C.bar}" stroke-width="${GEOMETRY.stroke * c}" fill="none"/>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">${cells.join('')}</svg>`;
    return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: side, height: side });
  };
  const figure = (p: DotPanel, w: number) =>
    h('div', { style: { flexDirection: 'column', width: w } },
      h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: dg.num, lineHeight: 1, letterSpacing: '-0.05em', color: C.blue } },
        p.display,
        i.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(dg.num * UNIT_SCALE), letterSpacing: '-0.02em' } }, i.unit)),
      h('span', { style: { marginTop: pion ? 12 : 6, fontFamily: BODY, fontSize: dg.label, lineHeight: 1.25, color: C.ink } }, typo(p.label)),
      p.sub && h('span', { style: { marginTop: pion ? 8 : 4, fontFamily: MONO, fontSize: dg.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(p.sub)));

  const [a, b] = d.panels;
  if (pion) {
    return frame(set, i, f, theme,
      h('div', { style: { flexDirection: 'column', width: inner } },
        h('div', { style: { justifyContent: 'space-between', alignItems: 'flex-end' } }, figure(a, side), figure(b, side)),
        h('div', { style: { justifyContent: 'space-between', marginTop: dg.gap } }, board(a), board(b))));
  }
  // poziom: opis | plansza — przerwa — plansza | opis
  const textW = Math.floor((inner - 2 * side - dg.gap) / 2) - 20;
  return frame(set, i, f, theme,
    h('div', { style: { alignItems: 'center', justifyContent: 'space-between', width: inner } },
      figure(a, textW),
      h('div', { style: { width: 2 * side + dg.gap, justifyContent: 'space-between' } }, board(a), board(b)),
      figure(b, textW)));
}

/* ---------- Styl „trzy okna”: każdy widzi swoje pola, pełnej planszy nikt ---------- */

/**
 * Geometria. Pion: małe plansze w rzędzie, pod linią pełna plansza z sumą i hasłem obok. Poziom: małe
 * plansze po lewej, za pionową linią pełna plansza z sumą. `hb`/`hbBig` — podpisy nawiasów.
 */
const VG = {
  pion: { cell: 22, who: 15, num: 52, label: 19, board: 28, totalNum: 112, slogan: 34, gap: 30, hb: 26, hbBig: 28, stroke: 3, tick: 14, partsW: 0 },
  poziom: { cell: 13, who: 10, num: 30, label: 13, board: 20, totalNum: 58, slogan: 20, gap: 28, hb: 15, hbBig: 19, stroke: 2, tick: 8, partsW: 560 },
};

function viewsLayout(set: InfographicSet, i: Infographic, v: Views, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = VG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;

  // plansza 10×10 jako SVG w <img>, kształty z geometrii siatki strony; flexShrink: 0 — inaczej Satori ściska ją w owal
  const board = (cell: number, lit: (k: number) => boolean, on: string) => {
    const side = DOTS_N * cell;
    const arm = GEOMETRY.arm * cell;
    const cells = Array.from({ length: DOTS_N * DOTS_N }, (_, k) => {
      const cx = (k % DOTS_N) * cell + cell / 2;
      const cy = Math.floor(k / DOTS_N) * cell + cell / 2;
      return lit(k)
        ? `<circle cx="${cx}" cy="${cy}" r="${GEOMETRY.on * cell}" fill="${on}"/>`
        : `<path d="M${cx} ${cy - arm}v${2 * arm}M${cx - arm} ${cy}h${2 * arm}" stroke="${C.bar}" stroke-width="${GEOMETRY.stroke * cell}" fill="none"/>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">${cells.join('')}</svg>`;
    return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: side, height: side, style: { flexShrink: 0 } });
  };
  // nawias jak w filmie (ujęcie „72 h”): ⊓ na szerokość planszy, pogrubiony podpis w jednym wierszu nad nim
  const bracket = (label: string, side: number, size: number) =>
    h('div', { style: { flexDirection: 'column', width: side } },
      h('span', { style: { fontFamily: BODY, fontWeight: 600, fontSize: size, lineHeight: 1, whiteSpace: 'nowrap', color: C.ink } }, typo(label)),
      h('div', { style: { marginTop: pion ? 10 : 6, width: side, height: g.tick, borderTop: `${g.stroke}px solid ${C.ink}`, borderLeft: `${g.stroke}px solid ${C.ink}`, borderRight: `${g.stroke}px solid ${C.ink}` } }));
  const mono = (text: string, color: string, marginTop = 0) =>
    h('span', { style: { marginTop, fontFamily: MONO, fontSize: g.who, letterSpacing: '0.06em', textTransform: 'uppercase', color } }, typo(text));
  // waluta jak w tekście strony: „240 000 zł”, po angielsku „PLN 240,000”
  const unit = (size: number, side: 'marginLeft' | 'marginRight') =>
    h('span', { style: { [side]: 6, fontSize: Math.round(size * UNIT_SCALE), letterSpacing: '-0.02em' } }, set.locale === 'en' ? 'PLN' : 'zł');
  const money = (text: string, size: number, color: string) =>
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: size, lineHeight: 1, letterSpacing: '-0.05em', color } },
      ...(set.locale === 'en' ? [unit(size, 'marginRight'), text] : [text, unit(size, 'marginLeft')]));

  const part = (p: ViewPart, w: number) =>
    h('div', { style: { flexDirection: 'column', width: w } },
      mono(p.who, C.muted),
      v.brackets && h('div', { style: { marginTop: pion ? 18 : 10 } }, bracket(v.brackets.part, DOTS_N * g.cell, g.hb)),
      h('div', { style: { marginTop: pion ? 10 : 6 } }, board(g.cell, (k) => k >= p.from && k < p.from + p.dots, C.ink)),
      h('div', { style: { marginTop: pion ? 16 : 8 } }, money(p.display, g.num, C.ink)),
      h('span', { style: { marginTop: pion ? 6 : 3, fontFamily: BODY, fontSize: g.label, color: C.ink } }, typo(p.label)));
  const full = h('div', { style: { flexDirection: 'column', flexShrink: 0 } },
    v.brackets && bracket(v.brackets.total, DOTS_N * g.board, g.hbBig),
    h('div', { style: { marginTop: v.brackets ? (pion ? 10 : 6) : 0 } }, board(g.board, () => true, C.blue)));
  const total = h('div', { style: { flexDirection: 'column' } },
    mono(set.locale === 'en' ? 'seen by nobody' : 'nie widzi nikt', C.blue),
    h('div', { style: { marginTop: pion ? 14 : 8 } }, money(v.total.display, g.totalNum, C.blue)),
    h('span', { style: { marginTop: pion ? 10 : 5, fontFamily: BODY, fontSize: g.label + 2, color: C.ink } }, typo(v.total.label)),
    mono(v.total.sub, C.muted, pion ? 6 : 3));
  const slogan = h('div', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: g.slogan, lineHeight: 1.15, letterSpacing: '-0.03em', color: C.ink } }, typo(v.slogan));
  // suma u góry, hasło na wysokości dołu planszy
  const side = (extra: Record<string, unknown>) =>
    h('div', { style: { flexDirection: 'column', justifyContent: 'space-between', alignSelf: 'stretch', ...extra } }, total, slogan);

  if (pion) {
    const colW = Math.floor(inner / v.parts.length);
    return frame(set, i, f, theme,
      h('div', { style: { flexDirection: 'column', width: inner, marginTop: 20 } },
        h('div', {}, ...v.parts.map((p) => part(p, colW))),
        h('div', { style: { marginTop: g.gap, paddingTop: g.gap, borderTop: `1px solid ${C.line}` } }, full, side({ marginLeft: 40 }))));
  }
  const colW = Math.floor(g.partsW / v.parts.length);
  return frame(set, i, f, theme,
    h('div', { style: { width: inner, alignItems: 'flex-start', justifyContent: 'space-between' } },
      h('div', { style: { width: g.partsW } }, ...v.parts.map((p) => part(p, colW))),
      h('div', { style: { width: inner - g.partsW - g.gap, paddingLeft: g.gap, borderLeft: `1px solid ${C.line}` } }, full, side({ marginLeft: 24, flexGrow: 1 }))));
}

/* ---------- Styl „oś czasu”: krzyżyki na osi, pod nią dwie liczby ---------- */

/**
 * Geometria. Poziom: zdarzenia w równych kolumnach (rok nad znacznikiem, zdanie i podmiot pod nim,
 * wyśrodkowane), liczby w dwóch kolumnach ze zdaniem obok. Pion: wiersz = rok | znacznik | zdanie
 * i podmiot, liczby ze zdaniem pod spodem.
 */
const LG = {
  pion: { node: 30, year: 44, yearW: 120, rowH: 86, text: 24, who: 14, note: 19, num: 96, unit: 40, figText: 20 },
  poziom: { node: 26, year: 34, yearW: 0, rowH: 0, text: 15, who: 11, note: 14, num: 64, unit: 26, figText: 15 },
};

/** Krzyżyk w kółku na tle grafiki (przerywa oś); SVG jako <img>, bo Satori nie rysuje ścieżek inline. */
function crossMark(size: number, color: string, bg: string): Node {
  const c = size / 2, r = c - 1.5, a = size * 0.3;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${c}" cy="${c}" r="${r}" fill="${bg}" stroke="${color}" stroke-width="2"/><path d="M${a} ${a}L${size - a} ${size - a}M${size - a} ${a}L${a} ${size - a}" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: size, height: size });
}

function timelineLayout(set: InfographicSet, i: Infographic, t: Timeline, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const lg = LG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const n = t.events.length;
  const yearStyle = { fontFamily: DISPLAY, fontWeight: 300, fontSize: lg.year, lineHeight: 1, letterSpacing: '-0.04em', color: C.ink };
  const whoStyle = { fontFamily: MONO, fontSize: lg.who, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted };
  const figure = (x: TimelineFigure, style: Record<string, string | number> = {}) =>
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: lg.num, lineHeight: 1, letterSpacing: '-0.05em', color: x.highlight ? C.blue : C.ink, ...style } },
      x.value,
      x.unit && h('span', { style: { marginLeft: pion ? 10 : 8, fontSize: lg.unit, letterSpacing: '-0.02em' } }, x.unit));
  const note = (style: Record<string, string | number>) =>
    t.note && h('span', { style: { fontFamily: BODY, fontSize: lg.note, color: C.muted, ...style } }, typo(t.note));
  // odcinki osi między znacznikami (pod znacznik Satori by ich nie schował: rysuje pozycjonowane na wierzchu)
  const segment = (style: Record<string, number>) => h('div', { style: { position: 'absolute', background: C.ink, ...style } });

  if (!pion) {
    const colW = Math.floor(inner / n);
    const axisY = lg.year + 14 + lg.node / 2;
    const axis = h('div', { style: { position: 'relative', width: inner } },
      ...t.events.slice(1).map((_, k) => segment({ left: colW / 2 + lg.node / 2 + k * colW, top: axisY, width: colW - lg.node, height: 1 })),
      ...t.events.map((e) => h('div', { style: { width: colW, flexDirection: 'column', alignItems: 'center', paddingLeft: 8, paddingRight: 8 } },
        h('span', { style: yearStyle }, e.year),
        h('div', { style: { marginTop: 14 } }, crossMark(lg.node, C.bad, C.bg)),
        h('span', { style: { marginTop: 14, fontFamily: BODY, fontSize: lg.text, lineHeight: 1.3, color: C.ink, textAlign: 'center' } }, typo(e.text)),
        h('span', { style: { marginTop: 8, ...whoStyle, textAlign: 'center' } }, typo(e.who)))));
    const figures = h('div', { style: { borderTop: `1px solid ${C.line}`, paddingTop: 18 } },
      ...t.figures.map((x, k) => h('div', { style: { width: inner / t.figures.length, alignItems: 'center', paddingRight: k === 0 ? 32 : 0, paddingLeft: k > 0 ? 32 : 0, borderLeft: k > 0 ? `1px solid ${C.line}` : 'none' } },
        figure(x, { flexShrink: 0 }),
        h('span', { style: { marginLeft: 20, fontFamily: BODY, fontSize: lg.figText, lineHeight: 1.3, color: C.ink } }, typo(x.text)))));
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } },
      axis,
      note({ marginTop: 14, marginBottom: 16, textAlign: 'center', justifyContent: 'center' }),
      figures));
  }

  const axis = h('div', { style: { position: 'relative', flexDirection: 'column', width: inner } },
    ...t.events.slice(1).map((_, k) => segment({ left: lg.yearW + lg.node / 2, top: lg.rowH / 2 + lg.node / 2 + k * lg.rowH, width: 1, height: lg.rowH - lg.node })),
    ...t.events.map((e) => h('div', { style: { height: lg.rowH, alignItems: 'center' } },
      h('span', { style: { width: lg.yearW, ...yearStyle } }, e.year),
      crossMark(lg.node, C.bad, C.bg),
      h('div', { style: { flexDirection: 'column', marginLeft: 28, width: inner - lg.yearW - lg.node - 28 } },
        h('span', { style: { fontFamily: BODY, fontSize: lg.text, lineHeight: 1.25, color: C.ink } }, typo(e.text)),
        h('span', { style: { marginTop: 6, ...whoStyle } }, typo(e.who))))));
  const figures = h('div', { style: { borderTop: `1px solid ${C.line}` } },
    ...t.figures.map((x, k) => h('div', { style: { width: inner / t.figures.length, flexDirection: 'column', paddingTop: 24, paddingRight: k === 0 ? 28 : 0, paddingLeft: k > 0 ? 28 : 0, borderLeft: k > 0 ? `1px solid ${C.line}` : 'none' } },
      figure(x),
      h('span', { style: { marginTop: 12, fontFamily: BODY, fontSize: lg.figText, lineHeight: 1.3, color: C.ink } }, typo(x.text)))));
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } },
    axis,
    note({ marginTop: 18, marginBottom: 28 }),
    figures));
}

/* ---------- Styl „kolejka”: ilu chętnych na jedno miejsce, obok druga miara ---------- */

/**
 * Geometria. Pion: wiersz w dwóch liniach — nazwa i pasek z wartością, pod spodem kolejka z liczbą
 * (pole do `cell`, mniejsze, gdy najdłuższa kolejka się nie mieści). Poziom: nazwa | kolejka z liczbą | pasek
 * w jednej linii, nad wierszami nagłówki kolumn.
 */
const KG = {
  pion: { cell: 24, label: 27, num: 54, barW: 170, bar: 9, val: 30, head: 15, padY: 18, gap: 12, labelW: 0, rowH: 0 },
  poziom: { cell: 14, label: 18, num: 30, barW: 170, bar: 7, val: 20, head: 11, padY: 0, gap: 0, labelW: 230, rowH: 58 },
};

function queueLayout(set: InfographicSet, i: Infographic, q: Queue, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const qg = KG[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const longest = Math.max(...q.rows.map((r) => Math.max(1, Math.round(r.count))));
  const numW = Math.ceil(Math.max(...q.rows.map((r) => textWidth(r.countDisplay, qg.num))) + qg.num * 0.3);
  // miejsce na wartość paska: szacunek szerokości z zapasem (Inter Tight 400 jest szerszy niż Light z textWidth)
  const valW = Math.ceil(textWidth('00,00', qg.val) * 1.15);
  const barCol = qg.barW + 16 + valW;
  const queueW = pion ? inner - numW - 16 : inner - qg.labelW - barCol - 2 * 24 - numW - 12;
  const cell = Math.min(qg.cell, Math.floor(queueW / longest));

  // kolejka jako SVG w <img> (Satori nie rysuje ścieżek inline); kształty z geometrii siatki strony
  const dots = (r: QueueRow) => {
    const n = Math.max(1, Math.round(r.count));
    const arm = GEOMETRY.arm * cell;
    const cells = Array.from({ length: n }, (_, k) => {
      const cx = k * cell + cell / 2;
      const cy = cell / 2;
      return k === 0
        ? `<circle cx="${cx}" cy="${cy}" r="${GEOMETRY.on * cell}" fill="${r.highlight ? C.blue : C.ink}"/>`
        : `<path d="M${cx} ${cy - arm}v${2 * arm}M${cx - arm} ${cy}h${2 * arm}" stroke="${C.bar}" stroke-width="${GEOMETRY.stroke * cell * 1.2}" fill="none"/>`;
    });
    const w = n * cell;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${cell}" viewBox="0 0 ${w} ${cell}">${cells.join('')}</svg>`;
    return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: w, height: cell });
  };
  const count = (r: QueueRow) =>
    h('span', { style: { marginLeft: 12, fontFamily: DISPLAY, fontWeight: r.highlight ? 400 : 300, fontSize: qg.num, lineHeight: 1, letterSpacing: '-0.05em', color: r.highlight ? C.blue : C.ink } }, r.countDisplay);
  const bar = (r: QueueRow) =>
    h('div', { style: { alignItems: 'center' } },
      h('div', { style: { width: qg.barW, height: qg.bar, background: C.line } },
        h('div', { style: { width: Math.max(2, (r.bar / q.barMax) * qg.barW), height: qg.bar, background: r.highlight ? C.blue : C.bar } })),
      h('span', { style: { marginLeft: 16, width: valW, justifyContent: 'flex-end', fontFamily: DISPLAY, fontWeight: 400, fontSize: qg.val, lineHeight: 1, color: r.highlight ? C.blue : C.ink } }, r.barDisplay));
  const name = (r: QueueRow) =>
    h('span', { style: { fontFamily: BODY, fontSize: qg.label, lineHeight: 1.2, fontWeight: r.highlight ? 500 : 400, color: r.highlight ? C.blue : C.ink } }, typo(r.label));
  const mono = (text: string) =>
    h('span', { style: { fontFamily: MONO, fontSize: qg.head, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(text));

  if (pion) {
    const row = (r: QueueRow) =>
      h('div', { style: { flexDirection: 'column', padding: `${qg.padY}px 0`, borderTop: `1px solid ${C.line}` } },
        h('div', { style: { alignItems: 'center', justifyContent: 'space-between' } },
          name(r),
          h('div', { style: { alignItems: 'center' } }, h('span', { style: { marginRight: 16, display: 'flex' } }, mono(q.barLabel)), bar(r))),
        h('div', { style: { alignItems: 'center', marginTop: qg.gap } }, dots(r), count(r)));
    // w pionie bez nagłówków kolumn — miara nad treścią mówi, co liczymy, a „próg” stoi przy każdym pasku
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, ...q.rows.map(row)));
  }

  const row = (r: QueueRow) =>
    h('div', { style: { alignItems: 'center', height: qg.rowH, borderTop: `1px solid ${C.line}` } },
      h('div', { style: { width: qg.labelW, flexShrink: 0, paddingRight: 16 } }, name(r)),
      h('div', { style: { flexGrow: 1, alignItems: 'center' } }, dots(r), count(r)),
      h('div', { style: { width: barCol, flexShrink: 0, justifyContent: 'flex-end' } }, bar(r)));
  return frame(set, i, f, theme,
    h('div', { style: { flexDirection: 'column', width: inner } },
      h('div', { style: { paddingBottom: 8 } },
        h('div', { style: { width: qg.labelW, flexShrink: 0 } }),
        h('div', { style: { flexGrow: 1 } }, mono(q.countLabel)),
        h('div', { style: { width: barCol, flexShrink: 0 } }, mono(q.barLabel))),
      ...q.rows.map(row)));
}

/** PNG z paletą 8-bit, jak obrazki OG. */
/* ---------- Styl „skład”: członkowie gremium osoba po osobie, znaki z grafu Konstelacji ---------- */

/** Geometria. Pion: jedna kolumna wierszy; poziom: dwie kolumny (wiersze dzielone po połowie, pierwsza dłuższa). */
const RG = {
  pion: { mark: 52, name: 31, role: 14, note: 19, party: 16, padY: 11, link: 20, legend: 14, cols: 1, gap: 0 },
  poziom: { mark: 34, name: 21, role: 10, note: 13.5, party: 11, padY: 7, link: 14, legend: 11, cols: 2, gap: 48 },
};

/** Gwiazda (osoba z grupy z tytułu) albo mała kropka — te same znaki co węzły na /konstelacja/. */
function rosterMark(marked: boolean, size: number, C: Palette, night: boolean): Node {
  const svg = marked
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="${size}" height="${size}"><defs><radialGradient id="g"><stop offset="0" stop-color="${C.blue}" stop-opacity=".4"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient></defs><circle r="50" fill="url(#g)"/><path d="M0-46 6-6 46 0 6 6 0 46-6 6-46 0-6-6Z" fill="${C.blue}"/><circle r="6" fill="${night ? '#fff' : C.bg}"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="${size}" height="${size}"><circle r="11" fill="${C.muted}"/></svg>`;
  return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: size, height: size });
}

function rosterLayout(set: InfographicSet, i: Infographic, r: Roster, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const rg = RG[f];
  const night = theme === 'ciemny';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const colW = (inner - (rg.cols - 1) * rg.gap) / rg.cols;
  const mono = (size: number) => ({ fontFamily: MONO, fontSize: size, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.muted });
  const row = (m: RosterMember) =>
    h('div', { style: { flexDirection: 'column', width: colW, paddingTop: rg.padY, paddingBottom: rg.padY + (m.link ? 3 : 0), borderTop: `1px solid ${C.line}` } },
      h('div', { style: { alignItems: 'center' } },
        h('div', { style: { marginLeft: -rg.mark * 0.15, marginRight: rg.mark * 0.3 } }, rosterMark(!!m.marked, rg.mark, C, night)),
        h('div', { style: { flexDirection: 'column', flex: 1 } },
          h('div', { style: { alignItems: 'baseline' } },
            h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: rg.name, letterSpacing: '-0.02em', color: m.marked ? C.ink : C.muted } }, m.name),
            h('span', { style: { marginLeft: rg.name * 0.4, ...mono(rg.role) } }, m.role)),
          h('span', { style: { marginTop: 3, fontFamily: BODY, fontSize: rg.note, color: C.muted } }, typo(m.note))),
        h('span', { style: { ...mono(rg.party), fontWeight: 500 } }, m.party)),
      m.link && h('div', { style: { marginTop: rg.padY * 0.8, marginLeft: rg.mark * 1.15, alignItems: 'center' } },
        h('div', { style: { width: rg.mark * 0.6, height: 1, background: C.blue, marginRight: rg.mark * 0.22 } }),
        h('span', { style: { padding: `${Math.round(rg.link * 0.4)}px ${Math.round(rg.link * 0.7)}px`, border: `1px solid ${C.blue}`, background: C.tint, fontFamily: BODY, fontSize: rg.link, color: C.ink } }, typo(m.link))));
  const per = Math.ceil(r.members.length / rg.cols);
  const columns = Array.from({ length: rg.cols }, (_, k) => r.members.slice(k * per, (k + 1) * per));
  const legend = (marked: boolean, label: string, first: boolean) => [
    h('div', { style: { marginLeft: first ? -rg.mark * 0.1 : rg.mark * 0.4, marginRight: marked ? rg.mark * 0.12 : 0 } }, rosterMark(marked, Math.round(rg.mark * 0.65), C, night)),
    h('span', { style: mono(rg.legend) }, label),
  ];
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } },
    h('div', { style: { justifyContent: 'space-between', alignItems: 'flex-start' } },
      ...columns.map((col) => h('div', { style: { flexDirection: 'column', width: colW, borderBottom: `1px solid ${C.line}` } }, ...col.map(row)))),
    h('div', { style: { marginTop: rg.padY, alignItems: 'center' } }, ...legend(true, r.legend[0], true), ...legend(false, r.legend[1], false))));
}

/* ---------- Styl „rozkład”: dwie krzywe gęstości na osi logarytmicznej, nad nimi dwie liczby i słupki ich stosunku ---------- */

/**
 * Geometria. Pion: liczby w rzędzie (słupki stosunku pionowe, pośrodku między liczbami), pod nimi wykres
 * na całą szerokość i ramka z opisem metody. Poziom: liczby w kolumnie po lewej (słupki poziome między nimi),
 * wykres i opis po prawej. `pillRow0`/`pillStep` — wiersze podpisów znaczników schodkami od lewej.
 */
const DG2 = {
  pion: { legendW: 0, gap: 32, label: 14, value: 80, detail: 15, stroke: 5, chartH: 480, top: 30, xLab: 40, tick: 19, curve: 22, pill: 19, pillPad: '3px 9px', pillRow0: 120, pillStep: 38, thTop: 80, dot: 4, barLong: 110, barThick: 56, barGap: 24, ratio: 24, ratioNote: 13, note: 15, notePad: '12px 16px', noteGap: 14, chartGap: 24 },
  poziom: { legendW: 250, gap: 32, label: 11, value: 46, detail: 11, stroke: 3.5, chartH: 250, top: 14, xLab: 24, tick: 13, curve: 15, pill: 13, pillPad: '1px 6px', pillRow0: 52, pillStep: 23, thTop: 30, dot: 3, barLong: 150, barThick: 16, barGap: 6, ratio: 16, ratioNote: 10, note: 11, notePad: '7px 10px', noteGap: 10, chartGap: 0 },
};

/** #rrggbb albo #rgb → rgba z przezroczystością (tło podpisów na wykresie). */
const alpha = (hex: string, a: number) => {
  const h6 = hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, '$1$1$2$2$3$3') : hex.slice(1);
  const n = parseInt(h6, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

function distributionLayout(set: InfographicSet, i: Infographic, d: Distribution, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = G[f];
  const dg = DG2[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * g.padX;
  const W = pion ? inner : inner - dg.legendW - dg.gap;
  const H = dg.chartH;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const color = (tone: 'blue' | 'slate') => (tone === 'blue' ? C.blue : C.muted);

  // oś x logarytmiczna, oś y: gęstość na jednostkę ln (pole pod każdą krzywą = 100% grupy)
  const plotH = H - dg.top - dg.xLab;
  const lx = (v: number) => (Math.log(v / d.xMin) / Math.log(d.xMax / d.xMin)) * W;
  const ly = (y: number) => dg.top + plotH - (y / d.yMax) * plotH;
  const base = ly(0);
  const N = 400;
  const curve = (fn: (x: number) => number, from: number, to: number) =>
    Array.from({ length: N + 1 }, (_, k) => { const x = from * (to / from) ** (k / N); return [r1(lx(x)), r1(ly(fn(x)))] as const; });
  const line = (pts: readonly (readonly [number, number])[]) => `M${pts.map((p) => p.join(',')).join('L')}`;
  const area = (pts: readonly (readonly [number, number])[]) => `${line(pts)}L${pts.at(-1)![0]},${r1(base)}L${pts[0][0]},${r1(base)}Z`;
  const peak = (fn: (x: number) => number, [from, to]: [number, number]) => {
    let best = [from, 0];
    for (let k = 0; k <= N; k++) { const x = from * (to / from) ** (k / N); if (fn(x) > best[1]) best = [x, fn(x)]; }
    return best;
  };

  const svg: string[] = [];
  for (const t of d.xTicks) svg.push(`<line x1="${r1(lx(t.x))}" x2="${r1(lx(t.x))}" y1="${dg.top}" y2="${r1(base)}" stroke="${C.line}"/>`);
  const curves = d.series.map((s) => curve(s.density, d.xMin, d.xMax));
  d.series.forEach((s, k) => svg.push(`<path d="${area(curves[k])}" fill="${s.tone === 'blue' ? C.blue : C.bar}" fill-opacity="${s.tone === 'blue' ? 0.1 : 0.22}"/>`));
  // ogon ponad progiem: mocniej wypełniony
  const tailSeries = d.series.find((s) => s.tone === 'blue')!;
  svg.push(`<path d="${area(curve(tailSeries.density, d.threshold.x, d.xMax))}" fill="${C.blue}" fill-opacity="${theme === 'ciemny' ? 0.45 : 0.28}"/>`);
  d.series.forEach((s, k) => svg.push(`<path d="${line(curves[k])}" fill="none" stroke="${color(s.tone)}" stroke-width="${dg.stroke}" stroke-linejoin="round"/>`));
  svg.push(`<line x1="0" x2="${W}" y1="${r1(base)}" y2="${r1(base)}" stroke="${C.ink}"/>`);
  const rowY = (k: number) => dg.top + dg.pillRow0 + k * dg.pillStep;
  d.markers.forEach((m, k) => {
    const x = r1(lx(m.x));
    svg.push(`<line x1="${x}" x2="${x}" y1="${rowY(k)}" y2="${r1(base)}" stroke="${color(m.tone)}" stroke-width="${pion ? 2 : 1.5}" stroke-dasharray="${pion ? '4 5' : '3 4'}"/>`);
    svg.push(`<circle cx="${x}" cy="${rowY(k)}" r="${dg.dot}" fill="${color(m.tone)}"/>`);
  });
  svg.push(`<line x1="${r1(lx(d.threshold.x))}" x2="${r1(lx(d.threshold.x))}" y1="${dg.top + dg.thTop + Math.round(dg.pill * 0.6)}" y2="${r1(base)}" stroke="${C.blue}" stroke-width="${pion ? 2 : 1.5}"/>`);
  const lines = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg.join('')}</svg>`).toString('base64')}`;

  // podpisy na półprzezroczystym tle, żeby krzywe pod nimi nie mieszały się z tekstem
  const pill = (style: Record<string, string | number>, tone: 'blue' | 'slate', ...children: (Node | string)[]) =>
    h('div', { style: { position: 'absolute', padding: dg.pillPad, borderRadius: 4, background: alpha(C.bg, 0.82), fontFamily: BODY, fontSize: dg.pill, lineHeight: 1.3, color: color(tone), whiteSpace: 'nowrap', ...style } }, ...children);
  const bold = (text: string) => h('span', { style: { marginLeft: '0.35em', fontWeight: 600 } }, typo(text));
  const curveLabel = (s: DistributionSeries) => {
    const [px, py] = peak(s.density, s.peakRange);
    return h('div', { style: { position: 'absolute', left: Math.round(lx(px) - 120), width: 240, top: Math.round(ly(py) - dg.curve * 1.6), justifyContent: 'center', fontFamily: BODY, fontWeight: 600, fontSize: dg.curve, lineHeight: 1.2, color: color(s.tone) } }, typo(s.curve));
  };
  const chart = h('div', { style: { position: 'relative', width: W, height: H, flexShrink: 0 } },
    h('img', { src: lines, width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } }),
    ...d.series.map(curveLabel),
    ...d.markers.map((m, k) => pill({ left: Math.round(lx(m.x) + dg.dot * 2), top: Math.round(rowY(k) - dg.pill * 0.65 - 3) }, m.tone, typo(m.label), bold(m.amount))),
    pill({ left: Math.round(lx(d.threshold.x) + dg.dot * 2), top: dg.top + dg.thTop - Math.round(dg.pill * 0.65), flexDirection: 'column' }, 'blue',
      h('span', {}, typo(d.threshold.lines[0])), h('span', { style: { fontWeight: 600 } }, typo(d.threshold.lines[1]))),
    ...d.xTicks.map((t) => h('div', { style: { position: 'absolute', left: Math.round(lx(t.x) - 60), width: 120, top: Math.round(base + dg.xLab * 0.3), justifyContent: 'center', fontFamily: BODY, fontSize: dg.tick, lineHeight: 1, color: C.ink } }, t.label)));

  const legendItem = (s: DistributionSeries) =>
    h('div', { style: { flexDirection: 'column', flexShrink: 0, paddingTop: pion ? 18 : 10, borderTop: `1px solid ${C.line}` } },
      h('div', { style: { alignItems: 'center', fontFamily: MONO, fontSize: dg.label, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.ink } },
        h('div', { style: { width: pion ? 28 : 20, height: dg.stroke, marginRight: 10, background: color(s.tone), flexShrink: 0 } }),
        typo(s.label)),
      h('div', { style: { marginTop: pion ? 12 : 6, alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: dg.value, lineHeight: 1, letterSpacing: '-0.05em', color: color(s.tone) } },
        s.value,
        s.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(dg.value * UNIT_SCALE), letterSpacing: '-0.02em' } }, s.unit)),
      h('div', { style: { marginTop: pion ? 10 : 5, fontFamily: MONO, fontSize: dg.detail, lineHeight: 1.35, color: C.muted } }, typo(s.detail)));

  // słupki stosunku dwóch liczb: wspólna skala, dłuższy = druga liczba; nad nim mnożnik, pod nimi dopisek (np. „wynik modelu”)
  const [a, b] = d.series;
  const short = Math.max(4, Math.round((dg.barLong * a.amount) / b.amount));
  const ratioText = h('span', { style: { fontFamily: MONO, fontWeight: 500, fontSize: dg.ratio, lineHeight: 1, color: C.blue } }, d.ratio.value);
  const ratioNote = h('span', { style: { fontFamily: MONO, fontSize: dg.ratioNote, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.blue } }, typo(d.ratio.note));
  const bars = pion
    ? h('div', { style: { flexGrow: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingTop: 18, borderTop: `1px solid ${C.line}` } },
        h('div', { style: { alignItems: 'flex-end' } },
          h('div', { style: { width: dg.barThick, height: short, marginRight: dg.barGap, background: C.bar } }),
          h('div', { style: { flexDirection: 'column', alignItems: 'center' } },
            h('div', { style: { marginBottom: 6 } }, ratioText),
            h('div', { style: { width: dg.barThick, height: dg.barLong, background: C.blue } }))),
        h('div', { style: { width: dg.barThick * 2 + dg.barGap + 40, height: 1, background: C.ink } }),
        h('div', { style: { marginTop: 10 } }, ratioNote))
    : h('div', { style: { flexDirection: 'column', paddingTop: 10, paddingBottom: 10, borderTop: `1px solid ${C.line}` } },
        h('div', { style: { width: short, height: dg.barThick, marginBottom: dg.barGap, background: C.bar } }),
        h('div', { style: { alignItems: 'center' } },
          h('div', { style: { width: dg.barLong, height: dg.barThick, marginRight: 10, background: C.blue } }),
          ratioText),
        h('div', { style: { marginTop: 8 } }, ratioNote));

  const note = h('div', { style: { marginTop: dg.noteGap, padding: dg.notePad, borderLeft: `3px solid ${C.blue}`, background: C.tint, fontFamily: BODY, fontSize: dg.note, lineHeight: 1.45, color: C.ink, flexWrap: 'wrap' } },
    h('span', { style: { fontWeight: 600, marginRight: '0.3em' } }, typo(d.note.lead)),
    typo(d.note.text));

  return frame(set, i, f, theme,
    pion
      ? h('div', { style: { flexDirection: 'column' } },
          h('div', { style: { width: W, justifyContent: 'space-between' } }, legendItem(a), bars, legendItem(b)),
          h('div', { style: { marginTop: dg.chartGap } }, chart),
          note)
      : h('div', { style: { alignItems: 'stretch' } },
          h('div', { style: { flexDirection: 'column', width: dg.legendW, flexShrink: 0, justifyContent: 'space-between', marginRight: dg.gap } }, legendItem(a), bars, legendItem(b)),
          h('div', { style: { flexDirection: 'column', width: W } }, chart, note)));
}

/* ---------- Styl „reguły”: dwie kolumny zestawione wiersz po wierszu, wynik pod kreską ---------- */

/** Geometria stylu „reguły”. Poziom: wiersze niskie, wartości w jednej linii; pion: wiersze po 76 px, etykiety łamią się w dwie linie. */
const RULES_G = {
  pion: { labelW: 290, headH: 104, padT: 16, padB: 16, rowH: 76, resultH: 150, colName: 40, colSub: 14, label: 21, val: 25, big: 50, total: 76, totalSub: 13, resultLabel: 16, note: 21, noteH: 96, notePad: 14 },
  poziom: { labelW: 300, headH: 62, padT: 10, padB: 8, rowH: 30, resultH: 66, colName: 24, colSub: 10, label: 15, val: 17, big: 28, total: 40, totalSub: 10, resultLabel: 12, note: 14, noteH: 30, notePad: 6 },
};

function rulesLayout(set: InfographicSet, i: Infographic, r: Rules, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = RULES_G[f];
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const colW = Math.floor((inner - g.labelW) / r.columns.length);
  const hl = (k: number) => !!r.columns[k]?.highlight;
  const ink = (k: number) => (hl(k) ? C.blue : C.ink);
  const mono = (size: number, color: string) => ({ fontFamily: MONO, fontSize: size, lineHeight: 1.3, letterSpacing: '0.06em', textTransform: 'uppercase', color });
  // komórka kolumny: tło kolumny z tezą ciągnie się przez nagłówek, wiersze i wynik
  const cell = (k: number, style: Record<string, unknown>, ...children: (Node | false | undefined)[]) =>
    h('div', { style: { width: colW, flexShrink: 0, paddingLeft: 20, paddingRight: 12, background: hl(k) ? C.tint : 'transparent', ...style } }, ...children);

  const header = h('div', { style: { height: g.headH } },
    h('div', { style: { width: g.labelW, flexShrink: 0 } }),
    ...r.columns.map((c, k) => cell(k, { flexDirection: 'column', justifyContent: 'flex-end', paddingTop: g.padT, paddingBottom: g.padB },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: g.colName, lineHeight: 1, letterSpacing: '-0.03em', color: ink(k) } }, typo(c.label)),
      h('span', { style: { marginTop: 6, ...mono(g.colSub, hl(k) ? C.blue : C.muted) } }, typo(c.sub)))));
  const row = (w: Rules['rows'][number]) =>
    h('div', { style: { height: g.rowH, borderTop: `1px solid ${C.line}` } },
      h('div', { style: { width: g.labelW, flexShrink: 0, alignItems: 'center', paddingRight: 16, fontFamily: BODY, fontSize: g.label, lineHeight: 1.2, color: C.muted } }, typo(w.label)),
      ...w.values.map((v, k) => cell(k, { alignItems: 'center' },
        h('span', { style: w.big
          ? { fontFamily: DISPLAY, fontWeight: 300, fontSize: g.big, lineHeight: 1, letterSpacing: '-0.04em', color: ink(k) }
          : { fontFamily: BODY, fontSize: g.val, lineHeight: 1.15, color: ink(k) } }, typo(v)))));
  const res = r.result;
  const result = h('div', { style: { height: g.resultH, borderTop: `1px solid ${C.ink}` } },
    h('div', { style: { width: g.labelW, flexShrink: 0, flexDirection: 'column', justifyContent: 'center', paddingRight: 24 } },
      h('span', { style: mono(g.resultLabel, C.ink) }, typo(res.label)),
      res.sub && h('span', { style: { marginTop: 6, ...mono(g.totalSub, C.muted) } }, typo(res.sub))),
    ...res.values.map((v, k) => cell(k, { flexDirection: 'column', justifyContent: 'center' },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 300, fontSize: g.total, lineHeight: 1, letterSpacing: '-0.05em', color: ink(k) } }, v),
      // rachunek: w pionie wiersz na fragment, żeby obie kolumny łamały się tak samo; w poziomie mieści się w jednej linii
      ...(f === 'pion' ? res.subs[k].split(' · ') : [res.subs[k]]).map((line, n) =>
        h('span', { style: { marginTop: n ? 2 : 8, ...mono(g.totalSub, hl(k) ? C.blue : C.muted) } }, typo(line))))));
  // zdanie: słowa osobno, żeby tekst się łamał; pogrubiony tylko fragment `strong`
  const note = r.note && (() => {
    const strong = r.note.strong;
    const words = typo(r.note.text).split(' ').map((word) => {
      const st = strong.find((s) => word.includes(s));
      if (!st) return h('span', { style: { marginRight: '0.25em' } }, word);
      const at = word.indexOf(st);
      return h('div', { style: { marginRight: '0.25em' } },
        at > 0 && h('span', { style: { whiteSpace: 'pre' } }, word.slice(0, at)),
        h('span', { style: { fontWeight: 600, color: C.ink } }, st),
        at + st.length < word.length && h('span', { style: { whiteSpace: 'pre' } }, word.slice(at + st.length)));
    });
    return h('div', { style: { minHeight: g.noteH, alignItems: 'center', flexWrap: 'wrap', borderTop: `1px solid ${C.line}`, paddingTop: g.notePad, fontFamily: BODY, fontSize: g.note, lineHeight: 1.35, color: C.muted } }, ...words);
  })();
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column', width: inner } }, header, ...r.rows.map(row), result, note));
}

/* ---------- Styl „rozrzut”: kilka miar, każda z własną skalą, kropka = kraj, wyróżniony podmiot w kobalcie ---------- */

/**
 * Wiersz rozrzutu: jedna miara. Oś biegnie zawsze od gorszego (lewa) do lepszego (prawa) końca — przy mierze
 * „mniej = lepiej” (`lowerBetter`, np. zgony) odwrócona — więc wyróżniony podmiot w ogonie stoi po lewej w każdym
 * wierszu. Skala od najmniejszej do największej wartości wiersza (kropki, nie paski: długość nic nie koduje).
 */
export interface SpreadRow {
  label: string;
  /** jednostka i rok (wersaliki, mono) */
  sub?: string;
  /** wynik wyróżnionego podmiotu i tekst do druku */
  value: number;
  display: string;
  /** jednostka za dużą liczbą, mniejszym stopniem (np. „%”) */
  unit?: string;
  /** pozostałe podmioty: nazwa, wynik, tekst do druku (z jednostką), flaga z ui/flags */
  dots: { label: string; value: number; display: string; flag?: string }[];
  /** średnia (np. UE): kreska z podpisem nad osią */
  average?: { value: number; display: string };
  lowerBetter?: boolean;
  /** miejsce wyróżnionego podmiotu do druku („11.”, „11th”; 1 = najlepiej) i liczba podmiotów razem z nim */
  place: string;
  of: number;
  /** podpisy końców skali: [gorszy, lepszy], np. ['najwięcej', 'najmniej'] */
  ends: [string, string];
}

export interface Spread {
  rows: SpreadRow[];
  /** podpis nad kropką wyróżnionego podmiotu („Polska”) */
  subject: string;
  /** podpis przed wartością średniej („średnia UE”) */
  averageLabel: string;
  /** „miejsce na” — między miejscem a liczbą podmiotów */
  placeOf: string;
  /** spójnik przy remisie na końcu skali („Belgia, Dania i Luksemburg 86%”): „i”, „and” */
  and: string;
}

/**
 * Geometria rozrzutu. Pion: nazwa i miejsce w jednej linii, pod nimi duża liczba i skala. Poziom (4 wiersze nie
 * mieszczą się w dwóch liniach): po lewej kolumna z nazwą, pod nią liczba i miejsce; po prawej skala. Od 5 wierszy
 * układ gęsty (SPREAD_GD): mniejsze liczby, niższa oś i ciaśniejsze odstępy, ten sam podział.
 */
const SPREAD_G = {
  pion: { numW: 270, num: 92, figW: 270, label: 25, sub: 14, rank: 21, rankNum: 46, stripH: 104, axis: 50, dot: 18, dotPl: 30, tag: 13, end: 15, flag: 22, gap: 10, padTop: 18, padBottom: 10 },
  poziom: { numW: 390, num: 42, figW: 125, label: 15, sub: 10, rank: 13, rankNum: 26, stripH: 66, axis: 30, dot: 11, dotPl: 18, tag: 10, end: 11, flag: 14, gap: 4, padTop: 10, padBottom: 6 },
};
const SPREAD_LOOSE_ROWS = 4;
const SPREAD_GD = {
  pion: { ...SPREAD_G.pion, num: 76, figW: 270, rankNum: 40, rank: 19, stripH: 90, axis: 44, dot: 16, dotPl: 26, gap: 6, padTop: 12, padBottom: 6 },
  poziom: { ...SPREAD_G.poziom, num: 34, figW: 105, label: 13, sub: 9, rank: 12, rankNum: 22, stripH: 54, axis: 25, dot: 10, dotPl: 16, tag: 9, end: 10, flag: 12, gap: 3, padTop: 6, padBottom: 3 },
};

function spreadLayout(set: InfographicSet, i: Infographic, s: Spread, f: FormatKey, theme: ThemeKey): Node {
  const { width } = FORMATS[f];
  const C = THEMES[theme].colors;
  const g = G[f];
  const sg = (s.rows.length > SPREAD_LOOSE_ROWS ? SPREAD_GD : SPREAD_G)[f];
  const pion = f === 'pion';
  const stripW = width - 2 * g.padX - sg.numW;

  const row = (r: SpreadRow, k: number) => {
    const all = [r.value, ...r.dots.map((d) => d.value)];
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const pad = (hi - lo) * 0.04;
    const [a, b] = [lo - pad, hi + pad];
    // położenie na osi: lepiej zawsze po prawej
    const x = (v: number) => ((r.lowerBetter ? b - v : v - a) / (b - a)) * stripW;
    const sorted = [...r.dots].sort((p, q) => x(p.value) - x(q.value));
    const plX = x(r.value);

    // szerokość podpisu w mono: ok. 0,6 em na znak plus odstęp liter 0,06 em
    const tagW = (text: string) => text.length * sg.tag * 0.66;
    // podpis nad osią: wyśrodkowany nad punktem albo — gdy podpis średniej wszedłby na „Polska” — od kreski w stronę z dala
    // od Polski, dosunięty do krawędzi osi, jeśli by za nią wyszedł
    const tag = (cx: number, text: string, color: string, top: number, align: 'center' | 'start' | 'end' = 'center') => {
      const w = Math.ceil(tagW(text)) + 8;
      const left = align === 'center' ? cx - 100 : align === 'start' ? Math.min(cx + 6, stripW - w) : Math.max(cx - 6 - w, 0);
      return h('div', { style: { position: 'absolute', left, top, width: align === 'center' ? 200 : w, justifyContent: align === 'center' ? 'center' : align === 'start' ? 'flex-start' : 'flex-end', fontFamily: MONO, fontSize: sg.tag, letterSpacing: '0.06em', textTransform: 'uppercase', color } }, typo(text));
    };
    const avgText = r.average ? `${s.averageLabel} ${r.average.display}` : '';
    const avgX = r.average ? x(r.average.value) : 0;
    const avgAlign = r.average && Math.abs(avgX - plX) < (tagW(s.subject) + tagW(avgText)) / 2 + 8 ? (avgX >= plX ? 'start' : 'end') : 'center';
    const circle = (cx: number, d: number, color: string, ring: number) =>
      h('div', { style: { position: 'absolute', left: cx - d / 2, top: sg.axis - d / 2, width: d, height: d, borderRadius: d, background: color, border: `${ring}px solid ${C.bg}` } });
    // koniec skali: podpis (najwięcej, najdłużej…) przy krawędzi, kraj z wynikiem bliżej środka; przy remisie wszystkie
    // kraje z tym samym wynikiem („Belgia i Dania 86%”), flagi obok siebie
    const end = (ds: SpreadRow['dots'], word: string, side: 'left' | 'right') => {
      const label = h('span', { style: { fontFamily: BODY, fontWeight: 600, fontSize: sg.end + 1, color: C.ink, ...(side === 'left' ? { marginRight: sg.end * 0.7 } : { marginLeft: sg.end * 0.7 }) } }, typo(word));
      const who = h('div', { style: { alignItems: 'center' } },
        ...ds.filter((d) => d.flag).map((d) => h('div', { style: { marginRight: Math.round(sg.end / 2) } }, flag(d.flag!, sg.flag, C))),
        h('span', { style: { fontFamily: MONO, fontSize: sg.end, color: C.muted } }, typo(`${ds.map((d) => d.label).join(', ').replace(/, ([^,]+)$/, ` ${s.and} $1`)} ${ds[0].display}`)));
      return h('div', { style: { position: 'absolute', top: sg.axis + sg.dotPl / 2 + (pion ? 8 : 4), ...(side === 'left' ? { left: 0 } : { right: 0 }), alignItems: 'center' } },
        ...(side === 'left' ? [label, who] : [who, label]));
    };
    const tickH = pion ? 32 : 22;

    const strip = h('div', { style: { position: 'relative', width: stripW, height: sg.stripH, flexShrink: 0 } },
      h('div', { style: { position: 'absolute', left: 0, top: sg.axis - 1, width: stripW, height: 2, background: C.line } }),
      r.average && h('div', { style: { position: 'absolute', left: x(r.average.value) - 1, top: sg.axis - tickH / 2, width: 2, height: tickH, background: C.ink } }),
      r.average && tag(avgX, avgText, C.muted, sg.axis - tickH / 2 - sg.tag - (pion ? 8 : 4), avgAlign),
      ...r.dots.map((d) => circle(x(d.value), sg.dot, C.bar, 2)),
      circle(plX, sg.dotPl, C.blue, 3),
      tag(plX, s.subject, C.blue, sg.axis - sg.dotPl / 2 - sg.tag - (pion ? 8 : 4)),
      end(sorted.filter((d) => d.value === sorted[0].value), r.ends[0], 'left'),
      end(sorted.filter((d) => d.value === sorted[sorted.length - 1].value), r.ends[1], 'right'));

    const name = h('div', { style: { alignItems: 'baseline', flexWrap: 'wrap' } },
      h('span', { style: { fontFamily: BODY, fontSize: sg.label, color: C.ink, marginRight: Math.round(sg.label / 2) } }, typo(r.label)),
      r.sub && h('span', { style: { fontFamily: MONO, fontSize: sg.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(r.sub)));
    const place = h('div', { style: { alignItems: 'baseline', color: C.ink } },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 500, fontSize: sg.rankNum, lineHeight: 1, letterSpacing: '-0.03em' } }, r.place),
      h('span', { style: { marginLeft: Math.round(sg.rank * 0.4), fontFamily: BODY, fontWeight: 600, fontSize: sg.rank } }, typo(`${s.placeOf} ${r.of}`)));
    const figure = h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: sg.num, lineHeight: 1, letterSpacing: '-0.05em', color: C.blue } },
      r.display,
      r.unit && h('span', { style: { marginLeft: 6, fontSize: Math.round(sg.num * UNIT_SCALE), letterSpacing: '-0.02em' } }, r.unit));
    // kreska tylko między wierszami: nad pierwszym oddzielała nagłówek skali, którego już nie ma
    const rowStyle = { paddingTop: sg.padTop, paddingBottom: sg.padBottom, ...(k > 0 && { borderTop: `1px solid ${C.line}` }) };

    return pion
      ? h('div', { style: { flexDirection: 'column', ...rowStyle } },
          h('div', { style: { alignItems: 'baseline', justifyContent: 'space-between' } }, name, place),
          h('div', { style: { alignItems: 'center', marginTop: sg.gap } }, h('div', { style: { width: sg.numW, flexShrink: 0 } }, figure), strip))
      : h('div', { style: { alignItems: 'center', ...rowStyle } },
          h('div', { style: { flexDirection: 'column', width: sg.numW, flexShrink: 0, paddingRight: 24 } },
            name,
            h('div', { style: { alignItems: 'baseline', marginTop: 6 } }, h('div', { style: { width: sg.figW, flexShrink: 0 } }, figure), place)),
          strip);
  };

  // bez nagłówka skali nad wierszami (decyzja usera 15.12.2026): kierunek osi mówią końce skali pod nią
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } }, ...s.rows.map(row)));
}

/* ---------- „solo” — jedna miara z rozrzutu: duża liczba, opis miary i oś ze wszystkimi krajami (seria do zestawu `kraje`) ---------- */

export interface Solo {
  row: SpreadRow;
  /** podpis pod liczbą: „zgonów na 100 tys. mieszkańców” */
  caption: string;
  /** jedno–dwa zdania: co mierzy i gdzie są granice */
  note: string;
  subject: string;
  averageLabel: string;
  and: string;
}

const SOLO_G = {
  pion: { num: 230, cap: 20, note: 25, noteW: 936, stripH: 150, axis: 64, dot: 24, dotPl: 40, tag: 17, end: 19, flag: 28, gap: 44, tick: 44 },
  poziom: { num: 128, cap: 13, note: 17, noteW: 560, stripH: 100, axis: 42, dot: 15, dotPl: 26, tag: 12, end: 13, flag: 18, gap: 18, tick: 28 },
};

function soloLayout(set: InfographicSet, i: Infographic, s: Solo, f: FormatKey, theme: ThemeKey): Node {
  const { width } = FORMATS[f];
  const C = THEMES[theme].colors;
  const g = G[f];
  const sg = SOLO_G[f];
  const pion = f === 'pion';
  const r = s.row;
  const W = width - 2 * g.padX;

  const all = [r.value, ...r.dots.map((d) => d.value)];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.04;
  const [a, b] = [lo - pad, hi + pad];
  const x = (v: number) => ((r.lowerBetter ? b - v : v - a) / (b - a)) * W;
  const sorted = [...r.dots].sort((p, q) => x(p.value) - x(q.value));
  const plX = x(r.value);

  const tagW = (text: string) => text.length * sg.tag * 0.66;
  // podpis wyśrodkowany nad punktem; podpis średniej, który wszedłby na „Polska”, idzie od kreski w stronę z dala od Polski
  const tag = (cx: number, text: string, color: string, top: number, align: 'center' | 'start' | 'end' = 'center') => {
    const w = Math.ceil(tagW(text)) + 8;
    if (align !== 'center') {
      const left = align === 'start' ? Math.min(cx + 8, W - w) : Math.max(cx - 8 - w, 0);
      return h('div', { style: { position: 'absolute', left, top, width: w, justifyContent: align === 'start' ? 'flex-start' : 'flex-end', fontFamily: MONO, fontSize: sg.tag, letterSpacing: '0.06em', textTransform: 'uppercase', color } }, typo(text));
    }
    return h('div', { style: { position: 'absolute', left: Math.min(Math.max(cx - 130, 0), W - 260), top, width: 260, justifyContent: cx < 130 ? 'flex-start' : cx > W - 130 ? 'flex-end' : 'center', fontFamily: MONO, fontSize: sg.tag, letterSpacing: '0.06em', textTransform: 'uppercase', color } }, typo(text));
  };
  const avgText = r.average ? `${s.averageLabel} ${r.average.display}` : '';
  const avgX = r.average ? x(r.average.value) : 0;
  const avgAlign = r.average && Math.abs(avgX - plX) < (tagW(s.subject) + tagW(avgText)) / 2 + 12 ? (avgX >= plX ? 'start' : 'end') : 'center';
  const circle = (cx: number, d: number, color: string, ring: number) =>
    h('div', { style: { position: 'absolute', left: cx - d / 2, top: sg.axis - d / 2, width: d, height: d, borderRadius: d, background: color, border: `${ring}px solid ${C.bg}` } });
  const end = (ds: SpreadRow['dots'], word: string, side: 'left' | 'right') => {
    const label = h('span', { style: { fontFamily: BODY, fontWeight: 600, fontSize: sg.end + 1, color: C.ink, ...(side === 'left' ? { marginRight: sg.end * 0.7 } : { marginLeft: sg.end * 0.7 }) } }, typo(word));
    const who = h('div', { style: { alignItems: 'center' } },
      ...ds.filter((d) => d.flag).map((d) => h('div', { style: { marginRight: Math.round(sg.end / 2) } }, flag(d.flag!, sg.flag, C))),
      h('span', { style: { fontFamily: MONO, fontSize: sg.end, color: C.muted } }, typo(`${ds.map((d) => d.label).join(', ').replace(/, ([^,]+)$/, ` ${s.and} $1`)} ${ds[0].display}`)));
    return h('div', { style: { position: 'absolute', top: sg.axis + sg.dotPl / 2 + (pion ? 12 : 6), ...(side === 'left' ? { left: 0 } : { right: 0 }), alignItems: 'center' } },
      ...(side === 'left' ? [label, who] : [who, label]));
  };

  const strip = h('div', { style: { position: 'relative', width: W, height: sg.stripH, flexShrink: 0 } },
    h('div', { style: { position: 'absolute', left: 0, top: sg.axis - 1, width: W, height: 2, background: C.line } }),
    r.average && h('div', { style: { position: 'absolute', left: x(r.average.value) - 1, top: sg.axis - sg.tick / 2, width: 2, height: sg.tick, background: C.ink } }),
    r.average && tag(avgX, avgText, C.muted, sg.axis - sg.tick / 2 - sg.tag - (pion ? 10 : 5), avgAlign),
    ...r.dots.map((d) => circle(x(d.value), sg.dot, C.bar, 2)),
    circle(plX, sg.dotPl, C.blue, 3),
    tag(plX, s.subject, C.blue, sg.axis - sg.dotPl / 2 - sg.tag - (pion ? 10 : 5)),
    end(sorted.filter((d) => d.value === sorted[0].value), r.ends[0], 'left'),
    end(sorted.filter((d) => d.value === sorted[sorted.length - 1].value), r.ends[1], 'right'));

  const figure = h('div', { style: { flexDirection: 'column', flexShrink: 0, marginRight: pion ? 0 : 48 } },
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: sg.num, lineHeight: 1, letterSpacing: '-0.05em', color: C.blue } },
      r.display,
      r.unit && h('span', { style: { marginLeft: 8, fontSize: Math.round(sg.num * UNIT_SCALE), letterSpacing: '-0.02em' } }, r.unit)),
    h('span', { style: { marginTop: pion ? 28 : 16, fontFamily: MONO, fontSize: sg.cap, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(s.caption)));
  const note = h('div', { style: { maxWidth: sg.noteW, fontFamily: BODY, fontSize: sg.note, lineHeight: 1.45, color: C.ink, marginTop: pion ? 36 : 0 } }, typo(s.note));

  // bez podpisu skali („gorzej/lepiej”) nad osią (decyzja usera 15.12.2026): kierunek mówią końce osi
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } },
    h('div', { style: pion ? { flexDirection: 'column' } : { alignItems: 'flex-end' } }, figure, note),
    h('div', { style: { marginTop: sg.gap } }, strip)));
}

/* ---------- „klocki” — ile razy jedna kwota mieści się w drugiej: klocek jednostki i ściana klocków ---------- */

/** Kwota przy klockach: duża liczba z jednostką, podpis i dopisek (wersaliki, mono). */
export interface BlocksFigure {
  display: string;
  /** jednostka za liczbą, mniejszym stopniem (np. „mln zł”) */
  unit?: string;
  label: string;
  sub?: string;
}

/**
 * Styl „klocki”: jeden klocek w kolorze tekstu to jednostka (np. cały Finał WOŚP), ściana klocków w kobalcie to druga
 * kwota w tej samej skali — ostatni klocek węższy o część ułamkową. Klocki mają jeden rozmiar, więc liczy się ich liczba.
 */
export interface Blocks {
  unit: BlocksFigure;
  /** ile jednostek mieści druga kwota (np. 35,1) */
  count: number;
  total: BlocksFigure;
}

/**
 * Geometria. Pion: jednostka nad kreską, pod nią ściana (`cols` kolumn) i liczba obok w kolumnie `textW`. Poziom: jednostka
 * w lewej kolumnie (`leftW`), za pionową kreską liczba z podpisem w rzędzie i ściana pod nimi.
 */
const BLOCKS_G = {
  pion: { cols: 9, gap: 12, textW: 300, leftW: 0, num: 104, unit: 44, label: 24, totalLabel: 22, sub: 14, space: 28, divide: 40 },
  poziom: { cols: 12, gap: 8, textW: 0, leftW: 300, num: 64, unit: 27, label: 16, totalLabel: 16, sub: 10, space: 16, divide: 36 },
};

function blocksLayout(set: InfographicSet, i: Infographic, b: Blocks, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const bg = BLOCKS_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  // szerokość ściany: w pionie obok kolumny z liczbą, w poziomie za lewą kolumną i kreską
  const wallW = pion ? inner - bg.textW - bg.space : inner - bg.leftW - 2 * bg.divide - 1;
  const side = Math.floor((wallW - (bg.cols - 1) * bg.gap) / bg.cols);
  const step = side + bg.gap;
  const radius = Math.round(side * 0.1);

  const svgImg = (svg: string, w: number, hh: number) =>
    h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: w, height: hh });
  const unitBlock = svgImg(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}"><rect width="${side}" height="${side}" rx="${radius}" fill="${C.ink}"/></svg>`, side, side);
  const full = Math.floor(b.count);
  const part = b.count - full;
  const count = part > 0.005 ? full + 1 : full;
  const rows = Math.ceil(count / bg.cols);
  const ww = bg.cols * step - bg.gap;
  const wh = rows * step - bg.gap;
  const rects = Array.from({ length: count }, (_, k) => {
    const w = k < full ? side : Math.max(3, side * part);
    return `<rect x="${(k % bg.cols) * step}" y="${Math.floor(k / bg.cols) * step}" width="${Math.round(w * 10) / 10}" height="${side}" rx="${Math.min(radius, w / 2)}" fill="${C.blue}"/>`;
  });
  const wall = svgImg(`<svg xmlns="http://www.w3.org/2000/svg" width="${ww}" height="${wh}" viewBox="0 0 ${ww} ${wh}">${rects.join('')}</svg>`, ww, wh);

  const number = (x: BlocksFigure, color: string) =>
    h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: bg.num, lineHeight: 1, letterSpacing: '-0.05em', color } },
      x.display,
      x.unit && h('span', { style: { marginLeft: pion ? 10 : 6, fontSize: bg.unit, letterSpacing: '-0.02em' } }, x.unit));
  const caption = (x: BlocksFigure, size: number) => [
    h('span', { style: { marginTop: pion ? 10 : 6, fontFamily: BODY, fontSize: size, lineHeight: 1.25, color: C.ink } }, typo(x.label)),
    x.sub && h('span', { style: { marginTop: pion ? 8 : 4, fontFamily: MONO, fontSize: bg.sub, lineHeight: 1.4, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(x.sub)),
  ];
  const unitFigure = h('div', { style: { flexDirection: 'column' } }, number(b.unit, C.ink), ...caption(b.unit, bg.label));
  const totalFigure = (w: number) => h('div', { style: { flexDirection: 'column', width: w } }, number(b.total, C.blue), ...caption(b.total, bg.totalLabel));

  if (pion) {
    return frame(set, i, f, theme,
      h('div', { style: { flexDirection: 'column', width: inner } },
        h('div', { style: { alignItems: 'center' } }, unitBlock, h('div', { style: { marginLeft: bg.space } }, unitFigure)),
        h('div', { style: { marginTop: bg.divide, paddingTop: bg.divide - 4, borderTop: `1px solid ${C.line}`, alignItems: 'flex-start', justifyContent: 'space-between' } },
          wall, totalFigure(bg.textW))));
  }
  // poziom: jednostka | kreska | liczba z podpisem w rzędzie, ściana pod nimi
  return frame(set, i, f, theme,
    h('div', { style: { width: inner, alignItems: 'stretch' } },
      h('div', { style: { flexDirection: 'column', width: bg.leftW, flexShrink: 0, justifyContent: 'flex-end' } }, unitBlock, h('div', { style: { marginTop: bg.space } }, unitFigure)),
      h('div', { style: { width: 1, marginLeft: bg.divide, marginRight: bg.divide, background: C.line } }),
      h('div', { style: { flexDirection: 'column', width: wallW, justifyContent: 'flex-end' } },
        h('div', { style: { alignItems: 'flex-end', marginBottom: bg.space + 4 } },
          number(b.total, C.blue),
          h('div', { style: { flexDirection: 'column', marginLeft: 24, paddingBottom: 4, flexShrink: 1 } }, ...caption(b.total, bg.totalLabel))),
        wall)));
}

/* ---------- wspólne dla „kolumn”, „par” i „punktów” ---------- */

/** Przybliżona szerokość tekstu w Plex Mono (stała szerokość znaku) i w kroju tekstu (Inter). */
const monoWidth = (text: string, size: number, spacing = 0) => [...text].length * (0.6 + spacing) * size;
const bodyWidth = (text: string, size: number) => [...text].length * 0.54 * size;
const svgData = (svg: string, w: number, hh: number) =>
  h('img', { src: `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}">${svg}</svg>`).toString('base64')}`, width: w, height: hh, style: { position: 'absolute', left: 0, top: 0 } });
const round1 = (n: number) => Math.round(n * 10) / 10;
/** Opis koloru: kwadracik i tekst w wersalikach (mono). */
const swatchLabel = (color: string, text: string, size: number, sw: number, C: Palette, round = false) =>
  h('div', { style: { alignItems: 'center', marginRight: size * 2 } },
    h('div', { style: { width: sw, height: sw, borderRadius: round ? sw : 2, background: color, marginRight: Math.round(sw * 0.7), flexShrink: 0 } }),
    h('span', { style: { fontFamily: MONO, fontSize: size, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.ink } }, typo(text)));

/**
 * Linia odniesienia (mediana płac) ma własny kolor — bursztyn, jedyny ciepły kolor palety (czerwieni
 * infografiki nie używają) — i etykietę w bursztynowym polu, żeby nie ginęła wśród słupków i kropek.
 */
const refStroke = (C: Palette, pion: boolean) => `stroke="${C.amber}" stroke-width="${pion ? 4 : 3}"`;
const badgeH = (size: number) => Math.round(size * 1.2) + 2 * Math.round(size * 0.3);
const refBadge = (text: string, size: number, C: Palette, style: Record<string, string | number>) =>
  h('div', { style: { position: 'absolute', height: badgeH(size), alignItems: 'center', padding: `0 ${Math.round(size * 0.55)}px`, background: C.amber, borderRadius: 3, fontFamily: BODY, fontWeight: 600, fontSize: size, lineHeight: 1.2, color: C.bg, whiteSpace: 'nowrap', ...style } }, typo(text));

/* ---------- „kolumny” — jedna miara dla wielu podmiotów: słupki od najwyższego, próg i lista wyróżnionych ---------- */

export interface Columns {
  /** słupki w kolejności rysowania (zwykle od najwyższego); `highlight` — kobalt, reszta łupek */
  bars: { label: string; value: number; highlight?: boolean }[];
  yMax: number;
  yTicks: { v: number; label: string }[];
  /** próg: przerywana linia przez wykres, podpis nad nią przy prawej krawędzi */
  threshold: { v: number; label: string };
  /** opis kolorów nad wykresem: [kobalt, łupek] */
  legend: [string, string];
  /** linia odniesienia (np. mediana płac): bursztynowa, na słupkach; etykieta na niej przy prawej krawędzi */
  reference?: { v: number; label: string };
  /**
   * podpisy wybranych słupków (indeks w `bars`): nad słupkiem i jego sąsiadami, kreska do słupka;
   * `at` — wysokość podpisu w jednostkach osi (gdy nad sąsiadami nie ma miejsca)
   */
  callouts?: { index: number; text: string; at?: number; /** start — tekst od słupka w prawo, end — w lewo; domyślnie od środka wykresu na zewnątrz */ align?: 'start' | 'end' }[];
  /** nazwy wyróżnionych pod wykresem (pion) albo obok niego (poziom) */
  list?: { head: string; items: string[] };
}

const COLS_G = {
  pion: { chartH: 430, gutter: 52, tick: 15, legend: 15, swatch: 14, gap: 26, call: 16, listHead: 14, list: 19, listW: 0, listGap: 30 },
  poziom: { chartH: 286, gutter: 38, tick: 11, legend: 11, swatch: 10, gap: 14, call: 12, listHead: 10, list: 13, listW: 380, listGap: 36 },
};

function columnsLayout(set: InfographicSet, i: Infographic, c: Columns, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = G[f];
  const cg = COLS_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * g.padX;
  const W = pion ? inner : inner - cg.listW - cg.listGap;
  const H = cg.chartH;
  const top = 8;
  const left = cg.gutter;
  const plotW = W - left;
  const plotH = H - top - 2;
  const n = c.bars.length;
  const pitch = plotW / n;
  const bw = Math.max(2, pitch * 0.7);
  const sy = (v: number) => top + (1 - v / c.yMax) * plotH;
  const cx = (k: number) => left + pitch * (k + 0.5);

  const svg: string[] = [];
  for (const t of c.yTicks) svg.push(`<line x1="${left}" x2="${W}" y1="${round1(sy(t.v))}" y2="${round1(sy(t.v))}" stroke="${C.line}" stroke-width="1"/>`);
  c.bars.forEach((b, k) => {
    const y = sy(b.value);
    svg.push(`<rect x="${round1(cx(k) - bw / 2)}" y="${round1(y)}" width="${round1(bw)}" height="${round1(sy(0) - y)}" rx="${round1(Math.min(2, bw / 4))}" fill="${b.highlight ? C.blue : C.bar}"/>`);
  });
  // linia odniesienia leży na słupkach; etykieta stoi na niej przy prawej krawędzi
  const refY = c.reference && round1(sy(c.reference.v));
  if (c.reference) svg.push(`<line x1="${left}" x2="${W}" y1="${refY}" y2="${refY}" ${refStroke(C, pion)}/>`);
  const ty = round1(sy(c.threshold.v));
  svg.push(`<line x1="${left}" x2="${W}" y1="${ty}" y2="${ty}" stroke="${C.ink}" stroke-width="${pion ? 2 : 1.5}" stroke-dasharray="${pion ? '8 6' : '6 4'}"/>`);

  // podpis słupka stoi nad najwyższym słupkiem, który zasłania; kreska prowadzi do szczytu wskazanego słupka
  const callouts = (c.callouts ?? []).map(({ index, text, at, align }) => {
    const w = bodyWidth(text, cg.call);
    const startLeft = align ? align === 'start' : index < n / 2;
    const x0 = startLeft ? cx(index) - bw / 2 : cx(index) + bw / 2 - w;
    const covered = c.bars.filter((_, k) => cx(k) + bw / 2 >= x0 && cx(k) - bw / 2 <= x0 + w);
    const textTop = sy(at ?? Math.max(...covered.map((b) => b.value))) - cg.call * 1.3 - (pion ? 14 : 9);
    const lineTop = textTop + cg.call * 1.3 + 2;
    svg.push(`<line x1="${round1(cx(index))}" x2="${round1(cx(index))}" y1="${round1(lineTop)}" y2="${round1(sy(c.bars[index].value) - 3)}" stroke="${C.ink}" stroke-width="1"/>`);
    return h('div', { style: { position: 'absolute', left: Math.round(Math.max(left, Math.min(x0, W - w))), top: Math.round(textTop), fontFamily: BODY, fontSize: cg.call, lineHeight: 1.3, color: C.ink, whiteSpace: 'nowrap' } }, typo(text));
  });

  const tick = (text: string, y: number) =>
    h('div', { style: { position: 'absolute', left: 0, width: left - 10, top: Math.round(y - cg.tick / 2), justifyContent: 'flex-end', fontFamily: MONO, fontSize: cg.tick, lineHeight: 1, color: C.muted } }, text);
  const chart = h('div', { style: { position: 'relative', width: W, height: H, flexShrink: 0 } },
    svgData(svg.join(''), W, H),
    ...c.yTicks.map((t) => tick(t.label, sy(t.v))),
    h('div', { style: { position: 'absolute', right: 0, top: Math.round(ty - cg.call * 1.3 - 6), fontFamily: BODY, fontSize: cg.call, lineHeight: 1.3, color: C.ink, paddingLeft: 8, background: C.bg } }, typo(c.threshold.label)),
    ...callouts,
    c.reference && refBadge(c.reference.label, Math.round(cg.call * 1.15), C, { right: 0, top: Math.round(refY! - badgeH(Math.round(cg.call * 1.15)) - (pion ? 2 : 1)) }));

  const legend = h('div', { style: { flexWrap: 'wrap', marginBottom: cg.gap } },
    swatchLabel(C.blue, c.legend[0], cg.legend, cg.swatch, C),
    swatchLabel(C.bar, c.legend[1], cg.legend, cg.swatch, C));
  const list = c.list && h('div', { style: { flexDirection: 'column', ...(pion ? { marginTop: cg.listGap } : { width: cg.listW, marginLeft: cg.listGap, flexShrink: 0 }) } },
    h('span', { style: { fontFamily: MONO, fontSize: cg.listHead, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.blue } }, typo(c.list.head)),
    h('div', { style: { marginTop: pion ? 10 : 6, fontFamily: BODY, fontSize: cg.list, lineHeight: 1.45, color: C.ink } }, typo(c.list.items.join(' · '))));

  return frame(set, i, f, theme,
    pion
      ? h('div', { style: { flexDirection: 'column' } }, legend, chart, list)
      : h('div', { style: { alignItems: 'flex-start' } }, h('div', { style: { flexDirection: 'column' } }, legend, chart), list));
}

/* ---------- „pary” — dwie miary w każdym wierszu (para pasków we wspólnej skali) i ich iloraz po prawej ---------- */

export interface Pairs {
  /** podpisy pasków: [kobalt, górny; łupek, dolny] */
  legend: [string, string];
  rows: { label: string; sub?: string; a: number; aDisplay: string; b: number; bDisplay: string; ratio: string }[];
  /** podpis nad kolumną ilorazów */
  ratioHead: string;
  /**
   * wartość odniesienia (np. mediana płac), bursztynem: pas od zera do wartości za paskami, linia na jego krawędzi
   * i etykieta pod ostatnim wierszem. W poziomie pas jest ciągły; w pionie idzie wierszami, bo nazwy stoją nad paskami.
   */
  reference?: { value: number; label: string };
}

const PAIRS_G = {
  pion: { bodyH: 780, legend: 15, swatch: 14, legendH: 58, label: 22, sub: 12, bar: 15, barGap: 6, num: 19, ratio: 46, ratioW: 150, labelW: 0 },
  poziom: { bodyH: 356, legend: 11, swatch: 10, legendH: 30, label: 15, sub: 9, bar: 9, barGap: 4, num: 12, ratio: 28, ratioW: 96, labelW: 270 },
};

function pairsLayout(set: InfographicSet, i: Infographic, p: Pairs, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = G[f];
  const pg = PAIRS_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * g.padX;
  // pas odniesienia: miejsce na etykietę pod wierszami
  const badgeSize = Math.round(pg.label * 0.8);
  const extraH = p.reference ? badgeH(badgeSize) + 10 : 0;
  const rowH = Math.floor((pg.bodyH - pg.legendH - extraH) / p.rows.length);
  const max = Math.max(...p.rows.map((r) => Math.max(r.a, r.b)));
  const barsW = inner - pg.ratioW - pg.labelW - 16;
  // szerokość liczby z najdłuższego zapisu (co najmniej 4 znaki) — „16 173” nie może łamać się w pionie
  const numW = monoWidth('0'.repeat(Math.max(4, ...p.rows.flatMap((r) => [r.aDisplay.length, r.bDisplay.length]))), pg.num) + 12;
  const barsH = 2 * (pg.bar + pg.barGap);
  const refX = p.reference ? round1((p.reference.value / max) * (barsW - numW)) : 0;
  const refOffset = pion ? 6 : 4;
  const barLine = (v: number, display: string, color: string, numColor: string) =>
    // position: Satori maluje elementy pozycjonowane nad zwykłymi — pasek ma leżeć nad pasem odniesienia
    h('div', { style: { position: 'relative', alignItems: 'center', height: pg.bar + pg.barGap } },
      h('div', { style: { width: Math.max(4, (v / max) * (barsW - numW)), height: pg.bar, background: color, borderRadius: 2 } }),
      h('span', { style: { marginLeft: 10, fontFamily: MONO, fontSize: pg.num, lineHeight: 1, color: numColor } }, display));
  const name = (r: Pairs['rows'][number]) => h('div', { style: { flexDirection: pion ? 'row' : 'column', alignItems: pion ? 'baseline' : 'flex-start', ...(pion ? { marginBottom: 8 } : { width: pg.labelW, flexShrink: 0, paddingRight: 12 }) } },
    h('span', { style: { fontFamily: BODY, fontSize: pg.label, lineHeight: 1.15, color: C.ink } }, typo(r.label)),
    r.sub && h('span', { style: { ...(pion ? { marginLeft: 12 } : { marginTop: 3 }), fontFamily: MONO, fontSize: pg.sub, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(r.sub)));
  // pas w pionie idzie wierszami (nazwy stoją nad paskami, ciągła linia by je przecinała); w poziomie — ciągły, niżej
  const bandRow = p.reference && pion;
  const segH = barsH + 2 * refOffset - pg.barGap;
  const bars = (r: Pairs['rows'][number]) => h('div', { style: { position: 'relative', flexDirection: 'column', width: barsW } },
    bandRow && h('div', { style: { position: 'absolute', left: 0, top: -refOffset, width: refX, height: segH, background: C.amber, opacity: 0.16 } }),
    barLine(r.a, r.aDisplay, C.blue, C.blue), barLine(r.b, r.bDisplay, C.bar, C.muted),
    bandRow && h('div', { style: { position: 'absolute', left: refX - 2, top: -refOffset, width: 4, height: segH, background: C.amber } }));
  const ratio = (r: Pairs['rows'][number]) => h('div', { style: { width: pg.ratioW, flexShrink: 0, justifyContent: 'flex-end', fontFamily: DISPLAY, fontWeight: 300, fontSize: pg.ratio, lineHeight: 1, letterSpacing: '-0.04em', color: C.blue } }, r.ratio);
  const row = (r: Pairs['rows'][number]) =>
    h('div', { style: { position: 'relative', alignItems: 'center', height: rowH, borderTop: `1px solid ${C.line}` } },
      pion ? h('div', { style: { flexDirection: 'column', flexGrow: 1 } }, name(r), bars(r)) : h('div', { style: { alignItems: 'center', flexGrow: 1 } }, name(r), bars(r)),
      ratio(r));
  const legend = h('div', { style: { alignItems: 'center', justifyContent: 'space-between', height: pg.legendH } },
    h('div', { style: { flexWrap: 'wrap' } }, swatchLabel(C.blue, p.legend[0], pg.legend, pg.swatch, C), swatchLabel(C.bar, p.legend[1], pg.legend, pg.swatch, C)),
    h('span', { style: { fontFamily: MONO, fontSize: pg.legend, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.blue, flexShrink: 0 } }, typo(p.ratioHead)));

  if (p.reference) {
    // pas za wierszami (wiersze nie mają tła), linia na wierzchu, etykieta pod ostatnim wierszem
    const rowsH = rowH * p.rows.length;
    const x0 = pion ? 0 : pg.labelW;
    const rowsBox = h('div', { style: { position: 'relative', flexDirection: 'column', height: rowsH + extraH } },
      !pion && h('div', { style: { position: 'absolute', left: x0, top: 0, width: refX, height: rowsH, background: C.amber, opacity: 0.16 } }),
      ...p.rows.map(row),
      // w pionie: łącznik od paska ostatniego wiersza do etykiety
      h('div', { style: { position: 'absolute', left: x0 + refX - (pion ? 2 : 1.5), top: pion ? rowsH - 16 : 0, width: pion ? 4 : 3, height: pion ? 24 : rowsH + 8, background: C.amber } }),
      refBadge(p.reference.label, badgeSize, C, { left: x0 + refX - (pion ? 2 : 1.5), top: rowsH + 8 }));
    return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } }, legend, rowsBox));
  }
  return frame(set, i, f, theme, h('div', { style: { flexDirection: 'column' } }, legend, ...p.rows.map(row)));
}

/* ---------- „punkty” — wykres punktowy: podmiot = kropka w dwóch miarach, linia trendu, podpisy wybranych ---------- */

export interface Scatter {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xTicks: { v: number; label: string }[];
  yTicks: { v: number; label: string }[];
  /** podpisy osi: x pod podziałką (do prawej), y nad podziałką (do lewej) */
  xTitle: string;
  yTitle: string;
  /** `labelAt` — podpis w wolnym polu (współrzędne osi, lewy brzeg tekstu) z kreską do kropki */
  points: { x: number; y: number; tone: 'blue' | 'slate'; label?: string; side?: 'left' | 'right' | 'above' | 'below'; labelAt?: [number, number] }[];
  legend: { tone: 'blue' | 'slate'; label: string }[];
  /** linia trendu: najmniejsze kwadraty po wszystkich punktach */
  trend?: boolean;
  /** poziom odniesienia na osi y (np. mediana płac): bursztynowa linia, etykieta na niej przy prawej krawędzi */
  reference?: { v: number; label: string };
  /** zdanie pod wykresem (pion) albo w kolumnie obok (poziom) */
  note?: string;
}

const SCATTER_G = {
  pion: { chartH: 610, gutter: 56, xLab: 58, tick: 15, axisTitle: 13, dot: 9, label: 16, legend: 15, swatch: 14, gap: 22, note: 19, sideW: 0 },
  poziom: { chartH: 344, gutter: 42, xLab: 40, tick: 11, axisTitle: 10, dot: 6, label: 12, legend: 11, swatch: 10, gap: 12, note: 14, sideW: 300 },
};

function scatterLayout(set: InfographicSet, i: Infographic, s: Scatter, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = G[f];
  const sg = SCATTER_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * g.padX;
  const W = pion ? inner : inner - sg.sideW - 32;
  const H = sg.chartH;
  const top = sg.axisTitle * 2 + 8;
  const left = sg.gutter;
  const plotW = W - left - 12;
  const plotH = H - top - sg.xLab;
  const sx = (x: number) => left + ((x - s.xMin) / (s.xMax - s.xMin)) * plotW;
  const sy = (y: number) => top + ((s.yMax - y) / (s.yMax - s.yMin)) * plotH;
  const tone = (t: 'blue' | 'slate') => (t === 'blue' ? C.blue : C.muted);

  const svg: string[] = [];
  for (const t of s.yTicks) svg.push(`<line x1="${left}" x2="${left + plotW}" y1="${round1(sy(t.v))}" y2="${round1(sy(t.v))}" stroke="${C.line}" stroke-width="1"/>`);
  for (const t of s.xTicks) svg.push(`<line x1="${round1(sx(t.v))}" x2="${round1(sx(t.v))}" y1="${top}" y2="${round1(top + plotH)}" stroke="${C.line}" stroke-width="1"/>`);
  if (s.trend) {
    const n = s.points.length;
    const mx = s.points.reduce((a, p) => a + p.x, 0) / n;
    const my = s.points.reduce((a, p) => a + p.y, 0) / n;
    const slope = s.points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / s.points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
    const at = (x: number) => my + slope * (x - mx);
    // odcinek w polu wykresu: od xMin do xMax, przycięty do yMin–yMax
    const xs = [s.xMin, s.xMax].map((x) => Math.min(Math.max(x, mx + (s.yMin - my) / slope), mx + (s.yMax - my) / slope));
    svg.push(`<line x1="${round1(sx(xs[0]))}" y1="${round1(sy(at(xs[0])))}" x2="${round1(sx(xs[1]))}" y2="${round1(sy(at(xs[1])))}" stroke="${C.ink}" stroke-width="${pion ? 2 : 1.5}" stroke-dasharray="${pion ? '8 6' : '6 4'}"/>`);
  }
  if (s.reference) svg.push(`<line x1="${left}" x2="${left + plotW}" y1="${round1(sy(s.reference.v))}" y2="${round1(sy(s.reference.v))}" ${refStroke(C, pion)}/>`);
  // łupek pod kobaltem
  for (const p of [...s.points].sort((a, b) => Number(a.tone === 'blue') - Number(b.tone === 'blue')))
    svg.push(`<circle cx="${round1(sx(p.x))}" cy="${round1(sy(p.y))}" r="${sg.dot}" fill="${tone(p.tone)}" fill-opacity="${p.tone === 'blue' ? 0.85 : 0.8}" stroke="${C.bg}" stroke-width="${pion ? 2 : 1.5}"/>`);

  const svgLabels: string[] = [];
  const labels = s.points.filter((p) => p.label).map((p) => {
    const w = bodyWidth(p.label!, sg.label);
    const x = sx(p.x);
    const y = sy(p.y);
    const lh = sg.label * 1.25;
    const off = sg.dot + 5;
    const pos = p.labelAt
      ? { left: sx(p.labelAt[0]), top: sy(p.labelAt[1]) - lh / 2 }
      : { right: { left: x + off, top: y - lh / 2 }, left: { left: x - off - w, top: y - lh / 2 }, above: { left: x - w / 2, top: y - off - lh }, below: { left: x - w / 2, top: y + off } }[p.side ?? 'right'];
    if (p.labelAt) {
      // kreska od kropki do bliższego końca podpisu
      const tx = p.labelAt[0] > p.x ? pos.left - 4 : pos.left + w + 4;
      const ty = sy(p.labelAt[1]);
      const len = Math.hypot(tx - x, ty - y);
      svgLabels.push(`<line x1="${round1(x + ((tx - x) / len) * (sg.dot + 2))}" y1="${round1(y + ((ty - y) / len) * (sg.dot + 2))}" x2="${round1(tx)}" y2="${round1(ty)}" stroke="${C.ink}" stroke-width="1"/>`);
    }
    return h('div', { style: { position: 'absolute', left: Math.round(pos.left), top: Math.round(pos.top), fontFamily: BODY, fontSize: sg.label, lineHeight: 1.25, color: p.tone === 'blue' ? C.ink : C.muted, whiteSpace: 'nowrap' } }, typo(p.label!));
  });
  const tick = (text: string, style: Record<string, string | number>) =>
    h('div', { style: { position: 'absolute', fontFamily: MONO, fontSize: sg.tick, lineHeight: 1, color: C.muted, ...style } }, text);
  const axisTitle = (text: string, style: Record<string, string | number>) =>
    h('div', { style: { position: 'absolute', fontFamily: MONO, fontSize: sg.axisTitle, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted, ...style } }, typo(text));
  const chart = h('div', { style: { position: 'relative', width: W, height: H, flexShrink: 0 } },
    svgData(svg.join('') + svgLabels.join(''), W, H),
    ...s.yTicks.map((t) => tick(t.label, { left: 0, width: left - 10, top: Math.round(sy(t.v) - sg.tick / 2), justifyContent: 'flex-end' })),
    ...s.xTicks.map((t) => tick(t.label, { left: Math.round(sx(t.v) - 40), width: 80, top: Math.round(top + plotH + 10), justifyContent: 'center' })),
    axisTitle(s.yTitle, { left: 0, top: 0 }),
    s.reference && refBadge(s.reference.label, sg.label, C, { right: 12, top: Math.round(sy(s.reference.v) - badgeH(sg.label) - (pion ? 2 : 1)) }),
    axisTitle(s.xTitle, { right: 12, top: Math.round(top + plotH + 10 + sg.tick + (pion ? 12 : 7)) }),
    ...labels);

  const legend = h('div', { style: { flexWrap: 'wrap', ...(pion ? { marginBottom: sg.gap } : { flexDirection: 'column' }) } },
    ...s.legend.map((l) => h('div', { style: { marginBottom: pion ? 0 : 10 } }, swatchLabel(tone(l.tone), l.label, sg.legend, sg.swatch, C, true))));
  const note = s.note && h('div', { style: { marginTop: pion ? sg.gap : 18, fontFamily: BODY, fontSize: sg.note, lineHeight: 1.4, color: C.ink } }, typo(s.note));

  return frame(set, i, f, theme,
    pion
      ? h('div', { style: { flexDirection: 'column' } }, legend, chart, note)
      : h('div', { style: { alignItems: 'flex-start' } }, h('div', { style: { flexDirection: 'column', width: sg.sideW, marginRight: 32, flexShrink: 0, paddingTop: 8 } }, legend, note), chart));
}

/* ---------- „kalendarz” — tydzień po tygodniu: dni z wydarzeniem w kobalcie, dni wolne w ramce ---------- */

export interface CalendarCell {
  /** dzień miesiąca albo zakres dni („5–7”) */
  date: string;
  /** etykieta w rogu komórki, np. „szpital A” */
  tag?: string;
  /** co się dzieje tego dnia; komórka bez `what` to dzień wolny (ramka, szary napis `tag` na dole) */
  what?: string;
  /** kwota na dole komórki */
  amount?: string;
}

export interface CalendarFigure {
  display: string;
  /** jednostka za liczbą, mniejszym stopniem */
  unit?: string;
  label: string;
  /** liczba w kobalcie */
  accent?: boolean;
}

/**
 * Styl „kalendarz”: plan kilku tygodni jednej osoby (np. objazd po szpitalach). Kolumna, w której żadna komórka nie ma
 * `what`, jest wąska (np. „Pt–Nd”). Pod kalendarzem opcjonalny cytat i trzy liczby — w pionie w rzędzie pod kreską,
 * w poziomie w kolumnie obok kalendarza.
 */
export interface Calendar {
  /** nagłówki kolumn */
  head: string[];
  /** tygodnie; każdy ma tyle komórek, ile jest nagłówków */
  weeks: CalendarCell[][];
  quote?: { text: string; by: string };
  figures: CalendarFigure[];
}

const CAL_G = {
  pion: { gap: 8, restW: 104, cellH: 106, pad: 10, radius: 6, head: 30, day: 15, tag: 12, what: 15, amount: 19, quote: 20, by: 13, num: 60, unit: 30, label: 16, sideW: 0 },
  poziom: { gap: 5, restW: 64, cellH: 63, pad: 6, radius: 4, head: 18, day: 10, tag: 8, what: 10, amount: 12, quote: 13, by: 9, num: 40, unit: 20, label: 12, sideW: 240 },
};

function calendarLayout(set: InfographicSet, i: Infographic, c: Calendar, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const cg = CAL_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const divide = 30;
  const calW = pion ? inner : inner - cg.sideW - 2 * divide - 1;
  const onBlue = theme === 'ciemny' ? C.bg : '#fff';

  const busy = c.head.map((_, k) => c.weeks.some((w) => w[k]?.what));
  const wide = busy.filter(Boolean).length;
  const cw = (calW - (busy.length - wide) * cg.restW - (busy.length - 1) * cg.gap) / wide;
  const colW = (k: number) => (busy[k] ? cw : cg.restW);
  const mono = (size: number, color: string, extra: Record<string, string | number> = {}) =>
    ({ fontFamily: MONO, fontSize: size, letterSpacing: '0.06em', textTransform: 'uppercase', color, ...extra });

  const cell = (x: CalendarCell, k: number) => {
    const box = { width: colW(k), height: cg.cellH, padding: cg.pad, flexDirection: 'column', justifyContent: 'space-between', borderRadius: cg.radius, flexShrink: 0 };
    if (!x.what) {
      return h('div', { style: { ...box, border: `1px solid ${C.line}` } },
        h('span', { style: { fontFamily: MONO, fontWeight: 500, fontSize: cg.day, color: C.muted } }, x.date),
        x.tag && h('span', { style: { fontFamily: MONO, fontSize: cg.tag, lineHeight: 1.3, color: C.muted } }, typo(x.tag)));
    }
    return h('div', { style: { ...box, background: C.blue, color: onBlue } },
      h('div', { style: { justifyContent: 'space-between', alignItems: 'baseline' } },
        h('span', { style: { fontFamily: MONO, fontWeight: 500, fontSize: cg.day } }, x.date),
        x.tag && h('span', { style: mono(cg.tag, onBlue) }, typo(x.tag))),
      h('span', { style: { fontFamily: BODY, fontSize: cg.what, lineHeight: 1.2 } }, typo(x.what)),
      x.amount && h('span', { style: { fontFamily: BODY, fontWeight: 600, fontSize: cg.amount, lineHeight: 1.1 } }, typo(x.amount)));
  };

  const head = h('div', { style: { height: cg.head, alignItems: 'flex-end', paddingBottom: pion ? 6 : 3, marginBottom: pion ? 10 : 5, borderBottom: `1px solid ${C.ink}` } },
    ...c.head.map((d, k) => h('span', { style: { width: colW(k), marginRight: k < c.head.length - 1 ? cg.gap : 0, ...mono(cg.day, busy[k] ? C.ink : C.muted) } }, typo(d))));
  const weeks = c.weeks.map((w, n) => h('div', { style: { justifyContent: 'space-between', marginTop: n ? cg.gap : 0 } }, ...w.map(cell)));
  const quote = c.quote && h('div', { style: { flexDirection: 'column', marginTop: pion ? 22 : 10 } },
    h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: cg.quote, lineHeight: 1.3, letterSpacing: '-0.01em', color: C.ink } }, typo(c.quote.text)),
    h('span', { style: { marginTop: pion ? 6 : 3, ...mono(cg.by, C.muted, { letterSpacing: '0.04em', textTransform: 'none' }) } }, typo(c.quote.by)));
  const calendar = h('div', { style: { flexDirection: 'column', width: calW } }, head, ...weeks, quote);

  const figW = pion ? (inner - (c.figures.length - 1) * 28) / c.figures.length : cg.sideW;
  const figure = (x: CalendarFigure, n: number) =>
    h('div', { style: { flexDirection: 'column', width: figW, marginTop: !pion && n ? 14 : 0 } },
      h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: cg.num, lineHeight: 1, letterSpacing: '-0.05em', color: x.accent ? C.blue : C.ink } },
        x.display,
        x.unit && h('span', { style: { marginLeft: pion ? 8 : 5, fontSize: cg.unit, letterSpacing: '-0.02em' } }, typo(x.unit))),
      h('span', { style: { marginTop: pion ? 10 : 5, fontFamily: BODY, fontSize: cg.label, lineHeight: 1.3, color: C.ink } }, typo(x.label)));
  const figures = h('div', { style: { flexDirection: pion ? 'row' : 'column', justifyContent: 'space-between', width: pion ? inner : cg.sideW } }, ...c.figures.map(figure));

  return frame(set, i, f, theme, pion
    ? h('div', { style: { flexDirection: 'column', width: inner } },
        calendar,
        h('div', { style: { marginTop: 24, paddingTop: 22, borderTop: `1px solid ${C.line}` } }, figures))
    : h('div', { style: { width: inner, alignItems: 'flex-end' } },
        calendar,
        h('div', { style: { width: 1, alignSelf: 'stretch', background: C.line, marginLeft: divide, marginRight: divide } }),
        figures));
}

export interface PodiumPlace {
  /** kto albo gdzie, np. „Kalisz” */
  label: string;
  /** dopisek (wersaliki, mono), np. „szpital wojewódzki” */
  sub: string;
  value: number;
  display: string;
}

/** Styl „podium”: miejsca od najwyższego; trzy pierwsze na podestach, reszta (do 8) na liście. Jednostka w `measure`. */
export interface Podium {
  places: PodiumPlace[];
  /** punkty odniesienia pod listą, gdy miejsc jest mało: liczba i zdanie */
  facts?: { display: string; label: string }[];
}

const cup = (w: number, metal: string[]): Node => h('img', {
  width: w, height: w * 1.1,
  src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="220" viewBox="${CUP_VIEWBOX}">${cupShapes(metal)}</svg>`),
});

/** stepH — wysokość najwyższego podestu; niższe w tej samej skali od zera. */
const PODIUM_G = {
  pion: { stepW: 300, gap: 18, stepH: 352, cup: [168, 134, 134], num: 104, label: 30, sub: 15, place: 56, padTop: 22, rowH: 54, rowN: 24, rowLabel: 23, rowSub: 13, rowNum: 38, nW: 44, listGap: 16, factNum: 46, factLabel: 20, factGap: 40 },
  poziom: { stepW: 204, gap: 14, stepH: 222, cup: [98, 78, 78], num: 62, label: 20, sub: 11, place: 34, padTop: 12, rowH: 42, rowN: 17, rowLabel: 17, rowSub: 10, rowNum: 30, nW: 30, listGap: 40, factNum: 32, factLabel: 14, factGap: 16 },
};

interface RankG { rowH: number; rowN: number; rowLabel: number; rowSub: number; rowNum: number; nW: number }

/** Lista miejsc od `from`: jedna albo dwie kolumny (najpierw lewa z góry na dół). Wspólna dla „podium” i „jednej liczby”. */
function rankList(places: PodiumPlace[], from: number, width: number, columns: 1 | 2, g: RankG, C: Palette): Node {
  const perCol = Math.ceil(places.length / columns);
  const colW = columns === 2 ? (width - 40) / 2 : width;
  const row = (x: PodiumPlace, k: number, last: boolean) =>
    h('div', { style: { width: colW, height: g.rowH, alignItems: 'center', borderBottom: `1px solid ${last ? 'transparent' : C.line}` } },
      h('span', { style: { width: g.nW, flexShrink: 0, fontFamily: DISPLAY, fontWeight: 400, fontSize: g.rowN, color: C.muted } }, String(k)),
      h('div', { style: { flexGrow: 1, alignItems: 'baseline' } },
        h('span', { style: { marginRight: g.rowSub > 11 ? 10 : 8, flexShrink: 0, fontFamily: BODY, fontWeight: 600, fontSize: g.rowLabel, color: C.ink } }, typo(x.label)),
        h('span', { style: { fontFamily: MONO, fontSize: g.rowSub, textTransform: 'uppercase', color: C.muted } }, typo(x.sub))),
      h('span', { style: { flexShrink: 0, fontFamily: DISPLAY, fontWeight: 300, fontSize: g.rowNum, letterSpacing: '-0.05em', color: C.ink } }, x.display));
  const column = (start: number) => {
    const part = places.slice(start, start + perCol);
    return h('div', { style: { flexDirection: 'column', width: colW } }, ...part.map((x, n) => row(x, start + n + from, n === part.length - 1)));
  };
  return h('div', { style: { width, justifyContent: 'space-between' } }, column(0), columns === 2 && places.length > perCol && column(perCol));
}

function podiumLayout(set: InfographicSet, i: Infographic, p: Podium, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const pg = PODIUM_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const onBlue = theme === 'ciemny' ? C.bg : '#fff';
  const top = p.places.slice(0, 3);
  const rest = p.places.slice(3);
  if (top.length < 3 || rest.length > 8) throw new Error(`[infografiki] podium „${i.id}”: potrzeba 3–11 miejsc, jest ${p.places.length}`);
  // mniej wierszy listy = wyższe podium (pion); przy pełnych czterech wierszach bez zmian
  const factsH = p.facts ? pg.factNum * 1.1 + pg.factLabel * 1.35 * 2 + 40 : 0;
  // z punktami odniesienia podium jest wyższe, a puchary mniejsze: najniższy podest ma zmieścić podpis
  const maxStep = pion ? pg.stepH + Math.max(0, (4 - Math.ceil(rest.length / 2)) * pg.rowH - factsH) + (p.facts ? 44 : 0) : pg.stepH + (p.facts ? 42 : 0);
  const cups = p.facts ? (pion ? [146, 120, 120] : [80, 68, 68]) : pg.cup;
  const scale = maxStep / top[0].value;
  // cyfry na podeście: ok. 0,56 em na cyfrę i 0,2 em na odstęp; dłuższa liczba zmniejsza wszystkie trzy
  const em = [...top[0].display].reduce((w, ch) => w + (/\d/.test(ch) ? 0.56 : 0.2), 0);
  const num = Math.min(pg.num, (pg.stepW * 0.92) / em / 1.25);
  const stageW = 3 * pg.stepW + 2 * pg.gap;
  const stageH = Math.round(maxStep + cups[0] * 1.1);

  // kolejność na podium: drugie, pierwsze, trzecie miejsce
  const steps = [1, 0, 2].flatMap((k, pos) => {
    const x = top[k];
    const left = pos * (pg.stepW + pg.gap);
    const stepH = Math.round(x.value * scale);
    const cw = cups[k];
    const first = k === 0;
    const fg = first ? onBlue : C.ink;
    const place = (first ? pg.place * 1.2 : pg.place) * (cups[0] / pg.cup[0]);
    return [
      h('div', { style: { position: 'absolute', left, bottom: 0, width: pg.stepW, height: stepH, paddingTop: pg.padTop, flexDirection: 'column', alignItems: 'center', background: first ? C.blue : C.soft, color: fg } },
        h('span', { style: { fontFamily: DISPLAY, fontWeight: 300, fontSize: first ? num * 1.25 : num, lineHeight: 1, letterSpacing: '-0.05em' } }, x.display),
        h('span', { style: { marginTop: pion ? 12 : 6, fontFamily: BODY, fontWeight: 600, fontSize: pg.label } }, typo(x.label)),
        h('span', { style: { marginTop: pion ? 6 : 3, fontFamily: MONO, fontSize: pg.sub, letterSpacing: '0.04em', textTransform: 'uppercase' } }, typo(x.sub))),
      h('div', { style: { position: 'absolute', left: left + (pg.stepW - cw) / 2, bottom: stepH } }, cup(cw, METAL[k])),
      // cyfra miejsca na pucharze: zawsze ciemna, bo metal jest jasny w obu motywach
      h('div', { style: { position: 'absolute', left: left + (pg.stepW - cw) / 2, bottom: stepH + cw * 0.55, width: cw, justifyContent: 'center', fontFamily: DISPLAY, fontWeight: 500, fontSize: place, lineHeight: 1, color: THEMES.jasny.colors.ink } }, String(k + 1)),
    ];
  });
  const stage = h('div', { style: { position: 'relative', width: stageW, height: stageH, flexShrink: 0, borderBottom: `2px solid ${C.ink}` } }, ...steps);

  // pion: dwie kolumny pod podium (najpierw lewa z góry na dół), poziom: jedna obok
  const listW = pion ? inner : inner - stageW - pg.listGap;
  const factW = p.facts && pion ? (listW - (p.facts.length - 1) * pg.factGap) / p.facts.length : listW;
  const facts = p.facts && h('div', { style: { flexDirection: pion ? 'row' : 'column', justifyContent: 'space-between', width: listW, marginTop: pion ? 12 : 10 } },
    ...p.facts.map((x, n) => h('div', { style: { flexDirection: 'column', width: factW, marginTop: !pion && n ? pg.factGap : 0, paddingTop: pion ? 14 : 10, borderTop: `1px solid ${C.line}` } },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: pg.factNum, lineHeight: 1.1, letterSpacing: '-0.045em', color: C.ink } }, typo(x.display)),
      h('span', { style: { marginTop: pion ? 6 : 3, fontFamily: BODY, fontSize: pg.factLabel, lineHeight: 1.35, color: C.muted } }, typo(x.label)))));
  const ranks = rankList(rest, 4, listW, pion ? 2 : 1, pg, C);
  const list = h('div', { style: { flexDirection: 'column', width: listW, marginTop: pion ? pg.listGap : 0 } }, ranks, facts);

  return frame(set, i, f, theme, h('div', { style: pion ? { flexDirection: 'column', width: inner } : { width: inner, alignItems: 'flex-end', justifyContent: 'space-between' } }, stage, list));
}

/** Styl „jedna liczba”: `unit` za liczbą mniejszym stopniem („mln zł”), `prefix` nad nim (po angielsku „PLN” nad „million”). */
export interface Poster {
  display: string;
  prefix?: string;
  unit: string;
  /** przeliczenia: krótka liczba i zdanie */
  facts: { display: string; label: string }[];
  /** dalsze miejsca (od drugiego, do 10) i nagłówek listy; bez nich pod liczbą są same przeliczenia */
  next?: { heading: string; places: PodiumPlace[] };
}

const POSTER_G = {
  pion: { num: 372, unit: 84, unitLong: 70, gap: 26, shift: -14, factsTop: 74, factGap: 28, factNum: 50, factLabel: 19, listTop: 36, listW: 0, heading: 17, rowH: 50, rowN: 22, rowLabel: 22, rowSub: 12, rowNum: 36, nW: 40 },
  poziom: { num: 226, unit: 48, unitLong: 42, gap: 16, shift: -9, factsTop: 46, factGap: 20, factNum: 33, factLabel: 13, listTop: 0, listW: 340, heading: 12, rowH: 32, rowN: 15, rowLabel: 16, rowSub: 10, rowNum: 25, nW: 28 },
};

function posterLayout(set: InfographicSet, i: Infographic, p: Poster, f: FormatKey, theme: ThemeKey): Node {
  // jasna: kobaltowe tło; ciemna: tło strony w trybie nocnym i liczba w kobalcie
  const colors = theme === 'jasny' ? COBALT : undefined;
  const C = colors ?? THEMES[theme].colors;
  const pg = POSTER_G[f];
  const pion = f === 'pion';
  const inner = FORMATS[f].width - 2 * G[f].padX;
  if (p.next && p.next.places.length > 10) throw new Error(`[infografiki] „jedna liczba” „${i.id}”: najwyżej 10 dalszych miejsc, jest ${p.next.places.length}`);
  const mainW = pion || !p.next ? inner : inner - pg.listW - 48;
  const factW = (mainW - (p.facts.length - 1) * pg.factGap) / p.facts.length;
  // dłuższa liczba (np. „11 577”) zmniejsza się tak, żeby razem z jednostką zmieściła się w kolumnie
  const em = [...p.display].reduce((w, ch) => w + (ch === '1' ? 0.32 : /\d/.test(ch) ? 0.5 : 0.2), 0);
  const numSize = Math.min(pg.num, (mainW - pg.gap - pg.shift - (p.prefix ? pg.unitLong : pg.unit) * 0.47 * p.unit.length) / em);
  // jednostka za liczbą; waluta (EN: „PLN”) nad jednostką, bo przed liczbą się nie mieści
  const unit = { fontSize: p.prefix ? pg.unitLong : pg.unit, lineHeight: 1, letterSpacing: '-0.03em' };
  const number = h('div', { style: { alignItems: 'baseline', marginLeft: pg.shift, color: C.blue, fontFamily: DISPLAY, fontWeight: 500 } },
    h('span', { style: { fontSize: numSize, lineHeight: 0.8, letterSpacing: '-0.06em' } }, p.display),
    h('div', { style: { position: 'relative', marginLeft: pg.gap } },
      p.prefix && h('span', { style: { ...unit, position: 'absolute', left: 0, bottom: pg.unitLong * 1.08 } }, typo(p.prefix)),
      h('span', { style: unit }, typo(p.unit))));
  const facts = h('div', { style: { width: mainW, justifyContent: 'space-between', marginTop: pg.factsTop } },
    ...p.facts.map((x) => h('div', { style: { flexDirection: 'column', width: factW, paddingTop: pion ? 16 : 12, borderTop: `1px solid ${C.line}` } },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: pg.factNum, lineHeight: 1.1, letterSpacing: '-0.045em', color: C.ink } }, typo(x.display)),
      h('span', { style: { marginTop: pion ? 8 : 6, fontFamily: BODY, fontSize: pg.factLabel, lineHeight: 1.35, color: C.muted } }, typo(x.label)))));
  const listW = pion ? inner : pg.listW;
  const list = p.next && h('div', { style: { flexDirection: 'column', width: listW, flexShrink: 0, marginTop: pg.listTop } },
    h('span', { style: { marginBottom: pion ? 8 : 6, fontFamily: MONO, fontSize: pg.heading, letterSpacing: '0.04em', textTransform: 'uppercase', color: C.muted } }, typo(p.next.heading)),
    rankList(p.next.places, 2, listW, pion ? 2 : 1, pg, C));
  const main = h('div', { style: { flexDirection: 'column', width: mainW } }, number, facts);

  return frame(set, i, f, theme, h('div', { style: pion ? { flexDirection: 'column', width: inner } : { width: inner, alignItems: 'center', justifyContent: 'space-between' } }, main, list), colors);
}

export async function renderInfographic(set: InfographicSet, i: Infographic, f: FormatKey, theme: ThemeKey = 'jasny'): Promise<Buffer> {
  const { width, height } = FORMATS[f];
  if (i.depth && !i.single) throw new Error(`[infografiki] „${i.id}”: styl „głębokość” ma jedną wersję kolorów — dodaj \`single: true\``);
  if (i.baubles && !(i.single && i.formats)) throw new Error(`[infografiki] „${i.id}”: styl „bombki” ma jedną wersję kolorów i tylko pion — dodaj \`single: true, formats: ['pion']\``);
  if (i.letter && !i.single) throw new Error(`[infografiki] „${i.id}”: styl „list z Hawany” ma jedną wersję kolorów — dodaj \`single: true\``);
  const tree = i.quote
    ? quoteLayout(set, i, i.quote, f, theme)
    : i.map
    ? mapLayout(set, i, i.map, f, theme)
    : i.chart
      ? chartLayout(set, i, i.chart, f, theme)
      : i.split
        ? splitLayout(set, i, i.split, f, theme)
        : i.table
          ? (i.table.highlightPeriods ? highlightTableLayout : tableLayout)(set, i, i.table, f, theme)
          : i.dots
            ? dotsLayout(set, i, i.dots, f, theme)
            : i.views
            ? viewsLayout(set, i, i.views, f, theme)
            : i.queue
            ? queueLayout(set, i, i.queue, f, theme)
            : i.timeline
              ? timelineLayout(set, i, i.timeline, f, theme)
              : i.roster
              ? rosterLayout(set, i, i.roster, f, theme)
              : i.distribution
              ? distributionLayout(set, i, i.distribution, f, theme)
              : i.rules
              ? rulesLayout(set, i, i.rules, f, theme)
              : i.spread
              ? spreadLayout(set, i, i.spread, f, theme)
              : i.solo
              ? soloLayout(set, i, i.solo, f, theme)
              : i.blocks
              ? blocksLayout(set, i, i.blocks, f, theme)
              : i.columns
              ? columnsLayout(set, i, i.columns, f, theme)
              : i.pairs
              ? pairsLayout(set, i, i.pairs, f, theme)
              : i.scatter
              ? scatterLayout(set, i, i.scatter, f, theme)
              : i.calendar
              ? calendarLayout(set, i, i.calendar, f, theme)
              : i.podium
              ? podiumLayout(set, i, i.podium, f, theme)
              : i.poster
              ? posterLayout(set, i, i.poster, f, theme)
              : i.depth
              ? depthLayout(sourceOf(set, i), i, i.depth, f)
              : i.baubles
              ? baublesLayout(sourceOf(set, i), i, i.baubles)
              : i.letter
              ? letterLayout(i, i.letter, f)
              : layout(set, i, i.rows ?? [], f, theme);
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width, height, fonts: i.letter ? [...(await loadFonts()), ...(await letterFonts())] : await loadFonts() });
  // SVG z Satori rasteryzowane w gęstości 72 × SCALE: wektorowy układ, plik SCALE razy większy w każdym wymiarze
  return svgToPng(svg, { density: 72 * SCALE, fine: !!i.letter });
}
