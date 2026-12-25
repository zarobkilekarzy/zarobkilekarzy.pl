/**
 * Obrazki OG stron spoza kolekcji (trasa → treść obrazka).
 * Artykuły mają je automatycznie (lib/og/presets.ts) i nadpisują polem `og` we frontmatterze.
 * Strona główna jest też obrazkiem domyślnym dla tras bez własnego wpisu.
 */
import type { OgDots, OgPage, OgStamp } from '@/types';
import { danePage, dataTopics } from '@/data/dane';
import { getArticle, getTopicGroups } from '@/lib/content';
import { lastUpdated } from '@/i18n/entries';
import { DATA_TOPICS } from '@/types';
import { formatDate, formatPL, plural } from '@/lib/format';
import { monitoring, type Response } from '@/lib/monitoring';
import { currentStage, projekt, stages } from '@/data/projekt-ustawy';
import { ui } from '@/i18n/ui';
import { adresaci } from '@/data/adresaci';
import { writeToolOn } from '@/data/dzialaj';
import { helpline } from '@/data/prawa-pacjenta';
import { GUS_MAY_2026, MEDIANS } from '@/data/rozklad-wynagrodzen';
import { BOTTOM as PIT_BOTTOM, ROWS as PIT_ROWS, TOP as PIT_TOP } from '@/data/dochody-w-pit';
import { decileStrip, type DecileStripText } from '@/lib/og/decyle';
import sorOgSnapshot from '@/data/sor/migawka-og.json';
import { frozenLayer } from '@/lib/sor/map';
import { pusteMiejscaMap } from '@/lib/puste-miejsca/map';
import { simulatorOgPanels } from '@/lib/podaz/og';
import { nurseSimulatorOgPanels } from '@/lib/podaz/pielegniarki/og';
import { columnChart, FAULT_CARD_H, faultCard, label, magnifier, frontPage, FRONT_PAGE_H, type FrontPageText, monthGrid, stageTrack, svg, virus, visitList } from '@/lib/og/charts';
import { hemicycle, tallyClubs } from '@/lib/sejm/hemicycle';
import { tokenColor } from '@/lib/tokens';
import { CLUBS_LAST, limityVoting } from '@/data/glosowania';
import { ageRows, dayRows } from '@/data/ciecie-limitow-na-medycyne';
import { BUDGET } from '@/data/budzet-nfz';
import { filmDuration, filmHref, films } from '@/data/film';
import filmDobaOg from '@/assets/aktualnosci/film-doba-og.webp';
import stronaPoAngielsku from '@/assets/aktualnosci/strona-po-angielsku.webp';
import { AOS_FIRST, AOS_LAST, WHC_2022, WHC_2024, pct as change } from '@/data/wizyty-prywatne-kolejka-cena';
import { funnelRows } from '@/data/odsiew-na-medycynie';
import { CONTROL_COUNTS, CONTROL_GRID } from '@/data/kontrola-nfz';
import { EXAMS_2025, passRate } from '@/data/zdawalnosc-egzaminow';
import { COUNTRIES, WINDOW, ratePer100k, type CountryKey } from '@/data/odpowiedzialnosc-zawodowa-lekarzy';
import { pseudonymDemo } from '@/data/postulat';
import { createHmac } from 'node:crypto';
import { gradeTwo } from '@/lib/og/ocena';
import { nurseCap } from '@/lib/og/czepek';
import { podium } from '@/lib/og/podium';
import { SEARCH_CARD_H, searchCard } from '@/lib/og/szukaj';
import { speedSign } from '@/lib/og/znak';
import { KANADA } from '@/lib/siatka/kraje';
import { COUNTRIES as HUB_COUNTRIES } from '@/data/kraje';
import { frameLines } from '@/lib/siatka';
import { PICTOGRAMS } from '@/lib/siatka/piktogramy';
import { episodeHref, episodes } from '@/data/podcasty';
import { globeOgBody } from '@/lib/swiat/og';
import { CASES as COURT_CASES, CATALOG_HREF, GAME_HREF, SCALE as COURT_SCALE, caseHref, verdictLabel } from '@/data/sad-lekarski';

import barometrOg from '@/assets/img/barometr-polityczny-og.png';
import konstelacjaOg from '@/assets/konstelacja/og.png';
import mobywatelOg from '@/assets/mobywatel/og-moje-zdrowie.png';
import { newsIllustration } from '@/lib/news';
import izbySzafkaOg from '@/assets/articles/czy-mozna-zlikwidowac-izby-lekarskie/szafka-og.webp';
import { barometrPoliticians, barometrProfiles, compareExample, compareExampleHref, compareHref, comparePairs } from '@/data/barometr-polityczny';

// odpowiedzi placówek na wniosek o płace (monitoring Watchdog Polska)
const answered = (...r: Response[]) => monitoring.facilities.filter((f) => r.includes(f.response)).length;
const fullLists = monitoring.facilities.filter((f) => f.payroll).length;

/* ---------- Wykresy na obrazkach (strony i artykuły) ---------- */

// ramka 21 pól zamiast domyślnych 20: mikrofon ma nieparzystą szerokość i inaczej stałby o pół pola poza środkiem
const MIKROFON_DOTS: OgDots = { mask: frameLines(PICTOGRAMS.mikrofon, 21, 22), codes: { '#': { size: 'on', color: 'blue' }, o: { size: 'mid', color: 'blue' } } };

const MEDIA_W = 470; // kolumna mediów w lib/og/render.ts
const PANEL_H = 440;
const MAGNIFIER_H = 492; // 22 wiersze siatki 21-kolumnowej
const TWO_PANELS_H = 196;

// Projekt ustawy: droga do Sejmu z projekt-ustawy.ts — przestawienie etapu zmienia obrazek
const STAGE_STATE = ui.pl.blocks.stage;
const TRACK_H = 470;
const billTrack = stageTrack(
  stages.map((s) => ({ state: s.state, kicker: s.date ? `${STAGE_STATE[s.state]} · ${formatDate(s.date)}` : STAGE_STATE[s.state], label: s.label, note: s.note })),
  TRACK_H,
);

// Postulat: identyfikator z przykładu na /postulat/ na zaczernionym nazwisku
const demoId = `${createHmac('sha256', pseudonymDemo.key).update(pseudonymDemo.pwz).digest('hex').slice(0, 8)}…`;

// Cięcie limitów: rok naboru skrócony do podpisu pod kolumną („2015/16” → „2015”, „1994–2000” → „94–00”)
const shortYear = (label: string) => (label.includes('–') ? label.replace(/\d\d(\d\d)–\d\d(\d\d)/, '$1–$2') : label.slice(0, 4));
const intakeCols = dayRows.map((r, i) => ({
  label: shortYear(r.label),
  value: r.value,
  display: i === 0 ? `>${formatPL(r.value)}` : r.highlight || i === dayRows.length - 1 ? r.display : undefined,
  highlight: r.highlight,
}));
// od najstarszych do najmłodszych, żeby oś czasu studiów szła w tę samą stronę co nabór
const ageCols = [...ageRows].reverse().map((r) => ({ label: r.label.replace(' lat', ''), value: r.value, display: r.highlight ? r.display : undefined, highlight: r.highlight }));

const finals = BUDGET.filter((r) => r.status === 'final');
const costCols = finals.map((r, i) => ({
  label: r.year % 5 === 0 ? String(r.year) : '',
  value: r.costs,
  display: i === 0 || i === finals.length - 1 ? formatPL(r.costs, 1) : undefined,
  highlight: i === finals.length - 1,
}));

const country = (key: CountryKey) => {
  const c = COUNTRIES.find((x) => x.key === key)!;
  // jedno miejsce po przecinku: Polska ma 1,2, a „1” zaniżałoby wynik na korzyść tezy
  return { label: c.name, sub: c.body, value: ratePer100k(key), display: formatPL(ratePer100k(key), 1), marked: key === 'pl' };
};

const aosCost = change(AOS_FIRST.cost, AOS_LAST.cost);
const aosServices = change(AOS_FIRST.services, AOS_LAST.services);
const queueGrowth = change(WHC_2022.single, WHC_2024.single);

/** Media artykułów (trasa → wykres w miejscu zdjęcia); etykieta, lead i stopka zostają z presetu artykułu. */
// katalog orzeczeń sądów lekarskich: trzy rozstrzygnięcia z różnych końców skali (strona katalogu i wpis o nim)
const COURT_STAMPS: OgStamp[] = [
  { kicker: 'Sąd orzekł', label: 'Uniewinnienie', level: 0, tone: 'muted' },
  { kicker: 'Sąd orzekł', label: COURT_SCALE[3].label, level: 3 },
  { kicker: 'Sąd orzekł', label: COURT_SCALE[6].label, level: 6 },
];

// pułap płacy medyków w płacach minimalnych: mnożniki zamiast złotych, bo kwoty zmieniają się co roku
// z płacą minimalną, a na OG nic, co się zmienia (analiza i wpis o niej w aktualnościach)
const LIMITY_BARS: OgPage['bars'] = {
  head: 'Pułap miesięczny w płacach minimalnych',
  unit: '×',
  rows: [
    { label: 'Pół etatu w jednej placówce', value: 4 },
    { label: 'Pełny etat w jednej placówce', value: 8 },
    { label: 'Etat z dodatkami', sub: 'np. za funkcję kierowniczą', value: 12 },
    { label: 'Łącznie we wszystkich placówkach', sub: 'najwyżej dwa etaty', value: 16, marked: true },
  ],
};

/** Kontrola NFZ: siatka miesięcy pod lupą — szkło nad miesiącami, które sprawdziła kontrola; podpisy w języku obrazka. */
const CONTROL_PL = {
  head: 'Miesiące rozliczeń H52 i H53, 2021–2025',
  axis: ['I', 'IV', 'VII', 'X'],
  legend: ['sprawdzonych przez kontrolę NFZ', 'niesprawdzonych — H52', 'niesprawdzonych — H53 po zmianie kodu'],
};

/* Dochody w PIT: 59 specjalizacji jak na wykresie strony — D1–D9 z kropką mediany, w tle pas płac ogółu (GUS, maj × 12).
   Liczby z danych strony; wersja EN podaje własne podpisy (bez euro, jak wszystkie OG). */
type PitText = DecileStripText & { head: string };
export const PIT_MEDIANS = { low: Math.round(PIT_BOTTOM.d[4] / 1000), high: Math.round(PIT_TOP.d[4] / 1000) };
const PIT_PL: PitText = {
  head: 'Kwoty w PIT za 2025 r., zł rocznie',
  band: 'płace ogółu', median: 'mediana', range: 'D1–D9',
  tickLabels: ['0', '0,5 mln', '1 mln', '1,5 mln', '2 mln zł'],
  notes: [
    { value: `${PIT_MEDIANS.low}–${PIT_MEDIANS.high} tys. zł`, text: 'mediany w 59 specjalizacjach', tone: 'blue' },
  ],
};

export function pitPanels({ head, ...text }: PitText = PIT_PL): OgPage['panels'] {
  const body = decileStrip(PIT_ROWS.map((r) => r.d), GUS_MAY_2026.deciles.map((v) => v * 12), { max: 2.4e6, ticks: [0, 5e5, 1e6, 1.5e6, 2e6] }, text, MEDIA_W, PANEL_H);
  return [{ head, height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, body) }];
}

export function controlPanels(text: typeof CONTROL_PL = CONTROL_PL): OgPage['panels'] {
  const { body, height } = monthGrid({
    ...CONTROL_GRID,
    after: CONTROL_GRID.switchAt,
    axis: text.axis,
    lens: { at: '2023-05' },
    legend: [
      { cell: 'on', count: String(CONTROL_COUNTS.checked), text: text.legend[0] },
      { cell: 'rest', count: String(CONTROL_COUNTS.h52), text: text.legend[1] },
      { cell: 'after', count: String(CONTROL_COUNTS.h53), text: text.legend[2] },
    ],
  }, MEDIA_W);
  return [{ head: text.head, height, svg: svg(MEDIA_W, height, body) }];
}

/** Kalendarium afer: pierwsza strona gazety z nagłówkami trzech spraw z listy (stałe — na OG nic, co się zmienia). */
const casesFrontPage: FrontPageText = {
  strap: ['WYDANIE SPECJALNE', 'OCHRONA ZDROWIA'],
  lead: ['33 szpitale tymczasowe', 'kosztowały 941,6 mln zł'],
  columns: [['NIK: 134 dyżury', 'ponad 40 godzin'], ['NFZ: 607 porodów', 'jako ciąża brzuszna']],
};

/** Podpisy półkola: legenda (za, przeciw, wstrzymało się, nie głosowało) i opis wyniku pod łukiem. */
const HEMICYCLE_PL = { legend: ['za', 'przeciw', 'wstrz.', 'nie gł.'], result: 'za : przeciw' };

/** Półkole głosowania nad ustawą o limitach płac (jak `sejm/Hemicycle` na stronie) — barwy dzienne, podpisy przez label(). */
/** Data „stan na” w stopce obrazka działu danych — ta sama co „Aktualizacja” na /dane/ (najświeższy materiał w spisie). */
export const dataUpdated = lastUpdated([
  await getArticle(danePage.flagship),
  ...(await getTopicGroups(DATA_TOPICS, dataTopics)).flatMap((g) => g.articles),
]);

export function hemicyclePanel(text: typeof HEMICYCLE_PL = HEMICYCLE_PL): string {
  const W = MEDIA_W, ARC_H = 250, H = 300;
  const tok = (name: string) => tokenColor(name, false);
  const { seats, dot } = hemicycle(limityVoting.votes, tallyClubs(limityVoting.votes, CLUBS_LAST), { width: W, height: ARC_H });
  const f = (n: number) => n.toFixed(1);
  const mark = (vote: string, x: number, y: number, r = dot) =>
    vote === 'YES' ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${tok('blue')}"/>`
    : vote === 'NO' ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.78)}" fill="none" stroke="${tok('ink')}" stroke-width="1.3"/>`
    : vote === 'ABSTAIN' ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.5)}" fill="${tok('text')}"/>`
    : `<path d="M${f(x - r * 0.55)} ${f(y)}h${f(r * 1.1)}M${f(x)} ${f(y - r * 0.55)}v${f(r * 1.1)}" stroke="${tok('chart')}" stroke-width="1.2"/>`;
  const { yes, no, abstain, absent } = limityVoting.totals;
  const legend = [['YES', `${text.legend[0]} ${yes}`], ['NO', `${text.legend[1]} ${no}`], ['ABSTAIN', `${text.legend[2]} ${abstain}`], ['ABSENT', `${text.legend[3]} ${absent}`]]
    .map(([v, text], i) => mark(v, 8 + i * 118, H - 14, 6) + label(20 + i * 118, H - 9, text));
  return svg(W, H, seats.map((s) => mark(s.vote.vote, s.x, s.y)).join('')
    + label(W / 2, ARC_H - 40, `${yes} : ${no}`, ['big', 'strong'], 'middle')
    + label(W / 2, ARC_H - 12, text.result, [], 'middle')
    + legend.join(''));
}

export const ogArticleMedia: Record<string, Pick<OgPage, 'bars' | 'panels' | 'dots' | 'stamps' | 'flags' | 'map' | 'illustration' | 'photo' | 'position' | 'overhang'>> = {
  // opisy krajów z hubu /kraje/: jedna duża flaga; wpis niżej ma pierwszeństwo
  ...Object.fromEntries(HUB_COUNTRIES.filter((c) => c.text && !c.text.draft).map((c) => [c.text!.href, { flags: [c.flag] }])),
  '/mechanizmy/kontrola-nfz/': { panels: controlPanels() },
  '/mechanizmy/kalendarium-afer/': { panels: [{ height: FRONT_PAGE_H, svg: svg(MEDIA_W, FRONT_PAGE_H, frontPage(casesFrontPage)) }] },
  '/mechanizmy/fikcyjne-wizyty/': { panels: [{ head: 'Historia wizyt w IKP', height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, visitList('Dopisana wizyta', MEDIA_W)) }] },
  // ta sama szafka co na obrazku tekstu: szuflada wystaje poza ramkę (og.overhang)
  '/aktualnosci/izby-lekarskie/': { photo: izbySzafkaOg, overhang: 70 },
  '/mechanizmy/no-fault/': { panels: [{ head: 'System bez orzekania o winie', height: FAULT_CARD_H, svg: svg(MEDIA_W, FAULT_CARD_H, faultCard([['Szkoda', 'stwierdzona'], ['Pieniądze', 'wypłacone pacjentowi']], ['Wina', 'tego się nie ustala'], MEDIA_W)) }] },
  '/analizy/covid-pieniadz-publiczny/': { panels: [{ height: MEDIA_W, svg: svg(MEDIA_W, MEDIA_W, virus(MEDIA_W)) }] },
  // Movember: same wąsy, bez pola pod spodem; kształt jak nad wstępem artykułu
  '/przewodnik/movember-profilaktyka-mezczyzn/': { panels: [{ height: 120, svg: svg(MEDIA_W, 120, `<g transform="translate(${MEDIA_W / 2} 50) scale(${MEDIA_W / 380})" fill="${tokenColor('ink', false)}"><path d="M0,6 C18,-26 72,-34 112,-6 C136,10 160,6 174,-24 C182,18 146,50 102,42 C62,35 26,30 0,20 Z"/><path d="M0,6 C-18,-26 -72,-34 -112,-6 C-136,10 -160,6 -174,-24 C-182,18 -146,50 -102,42 C-62,35 -26,30 0,20 Z"/></g>`) }] },
  // wpis w aktualnościach: pieczątki jak na obrazku katalogu (okładka wpisu przycięta pokazałaby tylko tytuł)
  '/aktualnosci/gra-i-katalog-orzeczen/': { stamps: COURT_STAMPS },
  // wpis o filmie „Doba”: pionowy wariant miniatury w kolorze (miniatura 16:9 przycięta do panelu gubiłaby liczby)
  '/aktualnosci/film-doba/': { illustration: filmDobaOg },
  '/aktualnosci/podcasty/': { dots: MIKROFON_DOTS },
  // wpis o wersji angielskiej: ilustracja w kolorze, kadr na stronie angielskiej (z przodu)
  '/aktualnosci/strona-po-angielsku/': { illustration: stronaPoAngielsku, position: '66% 50%' },
  // wpis o analizie limitów płac: paski jak na obrazku analizy (zdjęciem wpisu jest obrazek OG analizy)
  '/aktualnosci/limity-plac-medykow-w-sejmie/': { bars: LIMITY_BARS },
  // wpis o uchwaleniu ustawy: półkole głosowania nr 149 (jak w analizie i we wpisie)
  '/aktualnosci/sejm-uchwalil-limity-plac-medykow/': { panels: [{ head: 'Sejm, 22.10.2026 — głosowanie nad całością', height: 300, svg: hemicyclePanel() }] },
  // mapy krajów z kropek (lib/siatka/kraje.ts); kolor = to, co o danej prowincji mówi artykuł
  '/analizy/kanada-lekarze-ustawa-specjalna/': {
    dots: {
      mask: KANADA,
      codes: { q: { size: 'on', color: 'blue' }, a: { size: 'on', color: 'seq-0' }, j: { size: 'on', color: 'ok' }, o: { size: 'mid', color: 'chart' } },
      legend: [
        { code: 'q', label: 'Quebec — ustawa nr 2 z 2025 r.' },
        { code: 'a', label: 'Ontario i Alberta — warunki narzucone wcześniej' },
        { code: 'j', label: 'Kolumbia Brytyjska i Nowy Brunszwik — jawne płatności' },
      ],
    },
  },
  // obsada rezydentur w województwach po jesiennym naborze 2026 (zamknięty nabór — obrazek się nie zmienia); ciemna mapa jak SOR
  '/analizy/puste-miejsca-specjalizacyjne/': {
    map: { layer: pusteMiejscaMap.layers[0], theme: 'ciemny', legend: [[0, 'poniżej 50% obsadzonych'], [1, '50–70%'], [2, '70–90%']] },
  },
  '/analizy/ciecie-limitow-na-medycyne/': {
    panels: [
      { head: 'Miejsca na I roku medycyny', height: TWO_PANELS_H, svg: svg(MEDIA_W, TWO_PANELS_H, columnChart(intakeCols, MEDIA_W, TWO_PANELS_H)) },
      { head: 'Lekarze dziś według wieku', height: TWO_PANELS_H, svg: svg(MEDIA_W, TWO_PANELS_H, columnChart(ageCols, MEDIA_W, TWO_PANELS_H)) },
    ],
  },
  // podium z pucharami jak na infografice, bez kwot (te się zmieniają) — lib/og/podium.ts
  '/dane/rekordy/': { panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, podium(MEDIA_W, PANEL_H)) }] },
  '/dane/dochody-w-pit/': { panels: pitPanels() },
  // pole wyszukiwania i trzy źródła, z których każde pokazuje tylko część — lib/og/szukaj.ts
  '/przewodnik/gdzie-sprawdzic-zarobki-lekarza/': {
    panels: [{
      height: SEARCH_CARD_H,
      svg: svg(MEDIA_W, SEARCH_CARD_H, searchCard('ile zarabia mój lekarz', [
        ['Oświadczenia majątkowe', 'tylko lekarze na funkcjach'],
        ['Centralny Rejestr Umów', 'pojedyncze umowy, nie suma'],
        ['Listy płac szpitali', 'kwoty bez nazwisk'],
      ], MEDIA_W)),
    }],
  },
  '/dane/budzet-nfz/': {
    panels: [{ head: 'Koszty w planie NFZ, mld zł', height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, columnChart(costCols, MEDIA_W, PANEL_H)) }],
  },
  '/analizy/wizyty-prywatne-kolejka-cena/': {
    bars: {
      head: `Poradnie specjalistyczne z NFZ, ${AOS_FIRST.year}–${AOS_LAST.year}`,
      unit: '%',
      rows: [
        { label: 'Pieniądze NFZ', sub: `z ${formatPL(AOS_FIRST.cost / 1e6, 1)} do ${formatPL(AOS_LAST.cost / 1e6, 1)} mld zł`, value: aosCost, display: `+${formatPL(aosCost, 1)}`, marked: true },
        { label: 'Świadczenia', sub: `z ${formatPL(AOS_FIRST.services / 1e6, 1)} do ${formatPL(AOS_LAST.services / 1e6, 1)} mln`, value: aosServices, display: `+${formatPL(aosServices, 1)}` },
        { label: 'Czas oczekiwania', sub: `z ${formatPL(WHC_2022.single, 1)} do ${formatPL(WHC_2024.single, 1)} mies.`, value: queueGrowth, display: `+${formatPL(queueGrowth)}` },
      ],
    },
  },
  '/analizy/odsiew-na-medycynie/': {
    bars: {
      head: 'Ze 100 osób, które zaczynają studia',
      rows: funnelRows.map((r) => ({ label: r.label, value: r.value, display: r.display, marked: r.highlight })),
    },
  },
  // po uchwaleniu ustawy: półkole głosowania nr 149 zamiast pasków 4×–16× (paski zostają na wpisie z 20.10)
  '/analizy/limity-wynagrodzen-medykow/': { panels: [{ head: 'Sejm, 22.10.2026 — głosowanie nad całością', height: 300, svg: hemicyclePanel() }] },
  // znak ograniczenia prędkości z najwyższą stawką godzinową za świadczenia z NFZ w 2027 r. (1/20 płacy minimalnej) — lib/og/znak.ts
  '/przewodnik/limity-plac-medykow/': { panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, speedSign(MEDIA_W, PANEL_H, '247,50')) }] },
  '/analizy/odpowiedzialnosc-zawodowa-lekarzy/': {
    bars: {
      head: `Odebrania prawa do zawodu na 100 tys. lekarzy rocznie, ${WINDOW.from}–${WINDOW.to}`,
      rows: (['no', 'se', 'uk', 'pl'] as const).map(country),
    },
  },
  // ocena szkolna: dwójka (dopuszczający) w czerwonym kółku — lib/og/ocena.ts
  '/analizy/zadowolenie-z-ochrony-zdrowia/': { panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, gradeTwo(MEDIA_W, PANEL_H)) }] },
  // czepek pielęgniarski z czarnym paskiem (lib/og/czepek.ts) — wzór wybrany przez usera 15.12.2026
  '/analizy/zarobki-pielegniarek/': { panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, nurseCap(MEDIA_W, PANEL_H)) }] },
  // aktualność o tym tekście: ten sam czepek zamiast domyślnej ilustracji wpisu
  // wpis o tekście o pustych miejscach: ta sama mapa obsady rezydentur co na obrazku artykułu
  '/aktualnosci/puste-miejsca-specjalizacyjne/': { map: { layer: pusteMiejscaMap.layers[0], theme: 'ciemny', legend: [[0, 'poniżej 50% obsadzonych'], [1, '50–70%'], [2, '70–90%']] } },
  // wpis o kalendarium afer: ta sama pierwsza strona gazety co na obrazku kalendarium
  '/aktualnosci/kalendarium-afer/': { panels: [{ height: FRONT_PAGE_H, svg: svg(MEDIA_W, FRONT_PAGE_H, frontPage(casesFrontPage)) }] },
  '/aktualnosci/zarobki-pielegniarek/': { panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, nurseCap(MEDIA_W, PANEL_H)) }] },
};

export const ogPages: Record<string, OgPage> = {
  '/': {
    eyebrow: 'Przewodnik po pracy i zarobkach',
    title: 'Zarobki lekarzy.\nBez emocji,\nze źródłami',
    // obrazek domyślny (też dla tras bez własnego wpisu): okładka z siatki kropek, wersja ciemna jak w propozycji motywu
    cover: { lines: ['Zarobki lekarzy', 'bez emocji, ze źródłami'], label: 'zarobkilekarzy.pl', theme: 'ciemny' },
    footer: { text: 'Każda liczba ze źródłem', flags: true },
  },
  '/dane/': {
    eyebrow: 'Dane',
    title: 'Zarobki lekarzy\ni pieniądze publiczne',
    lead: 'Wynagrodzenia, budżet NFZ, długi szpitali i kolejki — każda liczba ze źródłem.',
    media: 'stat',
    stat: {
      // roczna = 12 × mediana miesięczna z lutego 2026 r., dlatego szacunek
      value: formatPL(MEDIANS.specKontrakt * 12),
      unit: 'zł',
      label: 'Roczna mediana kontraktu specjalisty',
      desc: 'brutto, z jednej umowy w jednym szpitalu: 12 × mediana miesięczna z lutego 2026 r.',
      accuracy: 'est',
      source: 'AOTMiT · Rzeczpospolita, 27.05.2026',
    },
    footer: { text: `Dział danych${dataUpdated ? ` · stan na ${formatDate(dataUpdated)}` : ''}`, flags: true },
  },
  // liczby z danych monitoringu — po regeneracji JSON-a obrazek aktualizuje się sam
  // glob w kolorach widoku „× przeciętna płaca”; bez napisów, ten sam rysunek na obrazku EN
  '/dane/zarobki-lekarzy-na-swiecie/': {
    eyebrow: 'Dane · porównanie międzynarodowe',
    title: 'Ile zarabia lekarz\nna świecie',
    lead: 'Płaca lekarza na tle przeciętnej płacy w kraju, kwota i siła nabywcza.',
    panels: [{ height: PANEL_H, svg: svg(MEDIA_W, PANEL_H, globeOgBody(MEDIA_W, PANEL_H)) }],
    footer: { text: 'OECD i krajowe urzędy statystyczne' },
  },
  '/dane/monitoring-watchdog/': {
    eyebrow: 'Dane · przeglądarka monitoringu',
    title: 'Kto ujawnił\npłace lekarzy,\na kto milczy',
    bars: {
      head: `Odpowiedzi ${formatPL(monitoring.facilities.length)} placówek`,
      rows: [
        { label: 'Ujawniły dane', value: answered('disclosed'), sub: `w tym ${formatPL(fullLists)} ${plural(fullLists, ['pełna lista', 'pełne listy', 'pełnych list'])} płac`, marked: true },
        { label: 'Odmówiły', value: answered('refused') },
        { label: 'Nie odpowiedziały', value: answered('silence') },
        { label: 'Inna odpowiedź, bez danych', value: answered('other', 'receipt', 'forwarded', 'unknown') },
      ],
    },
    footer: { text: `Watchdog Polska, płace za ${monitoring.year} r.` },
  },
  '/mechanizmy/': {
    eyebrow: 'Mechanizmy',
    title: 'Jak działa system,\nnie kto w nim pracuje',
    lead: 'Rozliczenia NFZ, kontrakty, dyżury i dostęp do zawodu — opisujemy mechanizmy, nie nazwiska.',
    footer: { text: 'Każda teza ze źródłem' },
  },
  '/analizy/': {
    eyebrow: 'Analizy',
    title: 'Pogłębione tematy\nze źródłami',
    lead: 'Jawność i rejestr, pieniądz publiczny, kształcenie lekarzy i porównania międzynarodowe.',
    footer: { text: 'Każda teza ze źródłem' },
  },
  '/kraje/': {
    eyebrow: 'Polska na tle innych krajów',
    title: 'Ochrona zdrowia\nw innych krajach',
    lead: 'Koszt, model ubezpieczenia, zarobki lekarzy, dostęp i jawność — tymi samymi miarami, obok Polski.',
    footer: { text: 'Eurostat, OECD i źródła krajowe' },
    // Polska i 14 krajów z opisem w hubie, alfabetycznie po polsku (siatka 3 × 5)
    flags: ['pl', 'at', 'be', 'cz', 'dk', 'fr', 'es', 'nl', 'ca', 'de', 'se', 'us', 'hu', 'gb', 'it'],
  },
  '/kraje/porownaj/': {
    eyebrow: 'Polska na tle innych krajów',
    title: 'Porównaj kraje\nobok siebie',
    lead: 'Koszt, dopłaty pacjenta, lekarze, prywatny sektor, wyniki i jawność — do czterech krajów naraz.',
    footer: { text: 'Każdy punkt ze źródłem' },
  },
  '/ustawy/': {
    eyebrow: 'Przepisy',
    title: 'Ustawy\nna stronie',
    lead: 'Obowiązujące ustawy, projekty w Sejmie i projekt obywatelski: co mówią o płacach i jawności.',
    footer: { text: 'Opisy na podstawie tekstu aktu' },
    pictogram: 'paragraf',
  },
  // osobna trasa (wpis kolekcji bez treści, więc bez presetu artykułu) — na obrazku wykresy samego narzędzia
  '/analizy/symulator-podazy-lekarzy/': {
    eyebrow: 'Analizy · narzędzie',
    title: 'Symulator\npodaży lekarzy',
    lead: 'Zmień limit przyjęć na medycynę i zobacz, ilu lekarzy będzie w 2040 i 2050 r.',
    panels: simulatorOgPanels(),
    footer: { text: 'Start modelu: rejestr NIL co do osoby' },
  },
  '/analizy/symulator-podazy-pielegniarek/': {
    eyebrow: 'Analizy · narzędzie',
    title: 'Symulator\npodaży pielęgniarek',
    lead: 'Zmień dopływ do zawodu i wiek odejścia — zobacz, ile pielęgniarek będzie pracować i jak zmieni się drabina wieku.',
    panels: nurseSimulatorOgPanels(),
    footer: { text: 'Start modelu: zatrudnione z rejestru CRPiP' },
  },
  '/egzamin/': {
    eyebrow: 'Egzamin LEK',
    title: 'Sprawdź się\nna pytaniach LEK',
    lead: '200 pytań, 4 godziny, próg 56%. Nauka, szybki test albo pełny egzamin na czas — ze statystyką zdających.',
    // ta sama lista co infografika „Jaka część zdających zdaje egzamin” (lib/infografiki/zestawy.ts)
    bars: {
      head: 'Zdało egzamin w 2025 r., wszystkie podejścia',
      unit: '%',
      rows: EXAMS_2025.filter((e) => !e.approx).map((e) => ({ label: e.name, value: passRate(e), display: formatPL(passRate(e), 1), marked: e.key === 'lek' })),
    },
  },
  // bez wersji i etapu projektu: na obrazku nic, co się zmienia
  '/postulat/': {
    eyebrow: 'Postulat',
    title: 'Jawne kwoty,\nchronione nazwiska',
    redact: demoId,
    footer: { text: 'Łączna kwota każdej osoby · co kwartał · stały identyfikator' },
  },
  '/postulat/projekt-ustawy/': {
    eyebrow: 'Postulat · projekt ustawy',
    title: 'Nowelizacja art. 27a\nustawy o działalności\nleczniczej',
    lead: 'Co kwartał, bez nazwisk, z sankcją — dwa nowe punkty, bez zmian w obowiązujących przepisach.',
    panels: [{ head: 'Droga projektu do Sejmu', height: TRACK_H, svg: svg(MEDIA_W, TRACK_H, billTrack) }],
    footer: { text: `Wersja ${projekt.version} · ${formatDate(projekt.date)} · ${currentStage.label.toLowerCase()}` },
  },
  '/postulat/petycja/': {
    eyebrow: 'Postulat · archiwum',
    title: 'Petycja o jawny\nrejestr wynagrodzeń',
    lead: 'Pierwsza forma postulatu (lipiec 2026): rejestr imienny po numerze PWZ. Dziś postulujemy publikację bez nazwisk.',
  },
  // etap z projekt-ustawy.ts, liczba adresów z adresaci.json — zmiana etapu albo listy zmienia obrazek
  '/dzialaj/': {
    eyebrow: 'Działaj',
    title: 'Jak możesz pomóc\nprojektowi ustawy',
    lead: writeToolOn
      ? 'Udostępnij postulat, napisz do posła lub senatora gotowym listem, poleć projekt ustawy.'
      : 'Udostępnij postulat, poleć projekt ustawy, przyślij dane albo sprostowanie.',
    footer: { text: writeToolOn ? `${adresaci.length} oficjalnych adresów · etap: ${currentStage.label.toLowerCase()}` : `etap projektu: ${currentStage.label.toLowerCase()}` },
  },
  '/o-projekcie/': {
    eyebrow: 'O serwisie',
    title: 'O projekcie\nzarobkilekarzy.pl',
    lead: 'Po co powstał serwis, na jakich zasadach dobieramy źródła i jak zgłosić błąd.',
    footer: { text: 'Mechanizmy, nie nazwiska' },
    logo: 'znak',
  },
  '/aktualnosci/': {
    eyebrow: 'O serwisie',
    title: 'Aktualności',
    lead: 'Co zmienia się na stronie i w projekcie — z datą przy każdym wpisie.',
    photo: newsIllustration.src,
    position: '70% 50%',
    footer: { text: 'Co nowego w projekcie' },
  },
  '/podcasty/': {
    eyebrow: 'Publicystyka',
    title: 'Podcasty',
    lead: 'Rozmowy o pieniądzach publicznych w ochronie zdrowia i o przepisach, które o nich decydują.',
    footer: { text: 'Źródła przy każdym odcinku' },
    dots: MIKROFON_DOTS,
  },
  ...Object.fromEntries(episodes.map((ep) => [episodeHref(ep), {
    eyebrow: `Podcast · odcinek ${ep.number}`,
    title: ep.title.replace(': ', ':\n'),
    lead: ep.summary,
    footer: { text: 'Źródła pod odcinkiem' },
    dots: MIKROFON_DOTS,
  }])),
  '/media/': {
    eyebrow: 'O serwisie',
    title: 'Materiały\nmedialne',
    lead: 'Filmy, infografiki i logo do pobrania. Źródła, adres strony i kod QR na każdej grafice.',
    footer: { text: 'Licencja CC BY 4.0' },
  },
  ...Object.fromEntries(films.map((f) => [filmHref(f), {
    eyebrow: `Film · ${filmDuration(f)}`,
    title: f.title,
    lead: `${f.topic}. Z lektorem, do pobrania w MP4, ze źródłami każdej liczby.`,
    footer: { text: 'Licencja CC BY 4.0' },
  }])),
  '/dane/do-pobrania/': {
    eyebrow: 'Dane',
    title: 'Dane\ndo pobrania',
    lead: 'Pliki CSV z tych samych danych co teksty i infografiki, ze źródłem pierwotnym.',
    footer: { text: 'Licencja CC BY 4.0' },
  },
  '/sklep/': {
    eyebrow: 'Działaj',
    title: 'Grafiki\ndo druku',
    lead: 'Hasła serwisu na koszulkę, kubek, torbę, body i podkładkę. Pliki PNG do samodzielnego druku.',
    footer: { text: 'Licencja CC BY 4.0' },
  },
  '/prywatnosc/': {
    eyebrow: 'O serwisie',
    title: 'Polityka\nprywatności',
    lead: 'Bez kont, bez ciasteczek, bez zbierania danych osobowych.',
    footer: { text: 'kontakt@zarobkilekarzy.pl' },
  },
  '/faq/': {
    eyebrow: 'Pytania i zarzuty',
    title: 'Najczęstsze zarzuty\nwobec jawności płac',
    lead: 'Populizm, emigracja, RODO, porównania z OECD — co odpowiadamy na kontrargumenty, które słyszymy najczęściej.',
    footer: { text: 'Krytykujemy mechanizm, nie zawód' },
  },
  '/slownik/': {
    eyebrow: 'Słownik pojęć',
    title: 'Kontrakt, kapitacja,\nryczałt — po ludzku',
    lead: 'Najważniejsze pojęcia z ochrony zdrowia w kilku zdaniach. Przy każdym haśle podstawa prawna albo źródło.',
    footer: { text: 'Definicje bez ocen, ze źródłem' },
  },
  // bez liczby partii i dat wysyłki — na OG nic, co się zmienia (X trzyma obrazek w pamięci).
  // Gotowa grafika (barometr publiczna–prywatna) zamiast generatora; tytuł zostaje jako og:image:alt.
  // Przy zmianie tekstu albo obszarów grafikę trzeba wygenerować od nowa.
  '/barometr-polityczny/': {
    image: barometrOg,
    eyebrow: 'Barometr polityczny',
    title: 'Co partie proponują\nw ochronie zdrowia',
    lead: 'Te same pytania dla każdej partii. Odpowiedzi publikujemy bez zmian w treści, z dokumentami wskazanymi przez partię.',
    footer: { text: 'Pieniądz publiczny, nie polityka' },
  },
  // Opis partii: logo partii (ta sama powierzchnia dla każdej), bez dat odpowiedzi i aktualizacji.
  // Wzór na fikcyjnej partii — logo serwisu w miejscu logo partii, jak na samej stronie.
  ...Object.fromEntries(
    barometrProfiles.map((profile): [string, OgPage] => [
      profile.href,
      {
        eyebrow: profile.example ? 'Barometr polityczny · wzór' : 'Barometr polityczny',
        title: profile.name,
        lead: 'Stanowisko w sześciu obszarach polityki zdrowotnej, w nadesłanym brzmieniu.',
        leadAlways: true,
        logo: profile.example ? 'serwis' : profile.logo,
        footer: { text: 'Pieniądz publiczny, nie polityka' },
      },
    ]),
  ),
  // Porównanie dwóch partii: nad ilustracją kontekst (barometr, ochrona zdrowia, zestawienie stanowisk), pod nim loga
  // obu partii o tej samej powierzchni po dwóch stronach skośnego pasa z „vs”. Bez dat i stanów odpowiedzi.
  // Wzór na fikcyjnych partiach — logo serwisu w miejscu logo partii, jak na wzorze podstrony.
  ...Object.fromEntries(
    [[compareExampleHref, compareExample] as const, ...comparePairs.map((pair) => [compareHref(...pair), pair] as const)].map(
      ([href, pair]): [string, OgPage] => [
        href,
        {
          eyebrow: href === compareExampleHref ? 'Barometr polityczny · wzór' : 'Barometr polityczny · ochrona zdrowia',
          title: 'Zestawienie stanowisk partii',
          lead: 'Te same pytania, odpowiedzi obok siebie, bez zmian w treści',
          versus: [{ name: pair[0].name, logo: pair[0].logo }, { name: pair[1].name, logo: pair[1].logo }],
          footer: { text: 'Pieniądz publiczny, nie polityka' },
        },
      ],
    ),
  ),
  // Wypowiedź polityka pod nazwiskiem: imię i nazwisko, bez dat i liczby obszarów.
  ...Object.fromEntries(
    barometrPoliticians.map((politician): [string, OgPage] => [
      politician.href,
      {
        eyebrow: politician.example ? 'Barometr polityczny · wzór' : 'Barometr polityczny · politycy',
        title: politician.name,
        lead: 'Wypowiedź pod własnym nazwiskiem o polityce zdrowotnej, w nadesłanym brzmieniu.',
        leadAlways: true,
        footer: { text: 'Pieniądz publiczny, nie polityka' },
      },
    ]),
  ),
  '/program/': {
    eyebrow: 'Szerszy program',
    title: 'Co poza jawnością\nwynagrodzeń',
    lead: 'Osiem kierunków — od ewidencji czasu pracy po sądy lekarskie. Przy każdym fakt ze źródłem i najmocniejszy kontrargument.',
    footer: { text: 'Kierunki, nie projekt ustawy' },
  },
  // strony-ścieżki: te same piktogramy co na ich kartach na stronie głównej
  '/dla-pacjenta/': {
    eyebrow: 'Ścieżka · dla pacjenta',
    title: 'Prawa, kolejki,\nTwoje konto\ni skargi',
    lead: 'Sześć sytuacji, w których dobrze wiedzieć, na czym stoisz. Przy każdej jest coś do sprawdzenia od razu.',
    footer: { text: 'Prostym językiem, ze źródłami' },
    pictogram: 'serce',
  },
  '/ile-placimy/': {
    eyebrow: 'Ścieżka · od składki do wypłaty',
    title: 'Ile i za co\npłacimy lekarzom',
    lead: 'Cztery przystanki publicznych pieniędzy. Sumy widać na każdym z nich, a łącznej kwoty dla jednej osoby na żadnym.',
    footer: { text: 'Każda liczba ze źródłem' },
    pictogram: 'pieniadze',
  },
  '/droga-do-zawodu/': {
    eyebrow: 'Ścieżka · od matury do specjalisty',
    title: 'Kształcenie\nlekarzy',
    lead: 'Rekrutacja, studia, LEK ze stażem i specjalizacja: od 11 do 13 lat od przyjęcia na studia do tytułu specjalisty.',
    footer: { text: 'Każda liczba ze źródłem' },
    pictogram: 'torba',
  },
  // „0 zł” zamiast numeru infolinii: 11 znaków numeru nie mieści się w karcie liczby bez łamania
  '/prawa-pacjenta/': {
    eyebrow: 'Dla pacjenta',
    title: 'Prawa pacjenta.\nCo Ci przysługuje\ni gdzie to zgłosić',
    media: 'stat',
    stat: {
      value: '0 zł',
      label: 'Pierwsza kopia dokumentacji',
      desc: `W rejestracji rzadko ktoś o tym mówi. Bezpłatna infolinia pacjenta: ${helpline.phone.display}.`,
      source: `art. 28 ustawy o prawach pacjenta`,
    },
    footer: { text: 'Prostym językiem, ze źródłami' },
  },
  '/prawa-pacjenta/druk/': {
    eyebrow: 'Prawa pacjenta · do druku',
    title: 'Karta kieszonkowa\ni duży druk',
    lead: 'Dwie karty na kartce A4: przetnij i złóż. Albo dwie strony dużą czcionką — dla osoby starszej i na tablicę.',
    footer: { text: 'PDF, czarno-biały, do rozdawania bez pytania o zgodę' },
  },
  '/prawa-pacjenta/sor/': {
    eyebrow: 'Dla pacjenta · na żywo',
    title: 'Kolejki na SOR.\nIle się czeka\ni czy w normie',
    lead: 'Wszystkie szpitalne oddziały ratunkowe na jednej mapie, odświeżanej co 10 minut — z normami czasu z rozporządzenia.',
    footer: { text: 'Dane systemu TOPSOR, ze źródłami' },
    // ilustracja z jednej migawki (17.10.2026, 13:26) — zamrożona, bo na OG nic się nie zmienia
    map: { layer: frozenLayer(sorOgSnapshot), theme: 'ciemny', legend: [[1, 'w normie'], [2, 'ponad normę'], [3, 'ponad 2× normę']] },
  },
  // gra i katalog orzeczeń sądów lekarskich: pieczątki jak w katalogu (ui/Stamp), kary ze skali art. 83 ust. 1
  [GAME_HREF]: {
    eyebrow: 'Gra · prawdziwe orzeczenia',
    title: 'Czy orzekasz\njak sąd lekarski?',
    lead: 'Fakty z prawomocnych orzeczeń. Wybierz karę ze skali z ustawy i porównaj z wyrokiem.',
    footer: { text: 'Orzeczenia z portalu Naczelnej Izby Lekarskiej' },
    stamps: [{ kicker: 'Sąd orzekł', label: COURT_SCALE[2].label, level: 2 }],
  },
  [CATALOG_HREF]: {
    eyebrow: 'Katalog orzeczeń',
    title: 'Za co i jak karzą\nsądy lekarskie',
    lead: 'Streszczenia prawomocnych orzeczeń: co ustalił sąd, jaki był zarzut i jaka zapadła kara.',
    footer: { text: 'Orzeczenia z portalu Naczelnej Izby Lekarskiej' },
    stamps: COURT_STAMPS,
  },
  // osobna strona każdej sprawy z katalogu: tytuł sprawy i pieczątka z orzeczoną karą
  ...Object.fromEntries(
    COURT_CASES.map((c): [string, OgPage] => [
      caseHref(c.id),
      {
        eyebrow: 'Sąd lekarski · orzeczenie',
        title: c.title,
        lead: c.summary,
        footer: { text: 'Orzeczenia z portalu Naczelnej Izby Lekarskiej' },
        stamps: [{ kicker: 'Sąd orzekł', label: verdictLabel(c), level: c.verdict.level, tone: c.verdict.level ? 'blue' : 'muted' }],
      },
    ]),
  ),
  // Gotowa grafika: prawdziwy układ grafu bez podpisów, huby jako gwiazdy (generator poza repo, przy danych grafu).
  '/konstelacja/': { image: konstelacjaOg, title: 'Konstelacja ochrony zdrowia — kto decyduje o publicznych pieniądzach i jak te osoby łączą się w danych' },
  // lupa z kropek na polu plusów (lib/og/charts.ts → magnifier); rączka = ukośnik komendy ze stopki
  '/znajdz-lekarza/': {
    eyebrow: 'Skill dla asystenta AI',
    title: 'Znajdź lekarza',
    lead: 'Asystent szuka lekarza, który leczy właśnie Twój problem. Gwiazdki są na końcu.',
    panels: [{ height: MAGNIFIER_H, svg: svg(MEDIA_W, MAGNIFIER_H, magnifier(MEDIA_W, MAGNIFIER_H)) }],
    footer: { text: 'Wpisz /znajdz-lekarza w swoim asystencie' },
  },
  '/szukaj/': {
    eyebrow: 'Wyszukiwarka',
    title: 'Szukaj w serwisie',
    lead: 'Artykuły, zestawienia danych i pojęcia ze słowniczka.',
  },
  // Podprojekt „Prototypy mObywatela” (src/mobywatel/) — usunąć razem z nim. Gotowa grafika ze zrzutem
  // telefonu (src/mobywatel/prototypy/narzedzia/og.mjs); wariant pod /mobywatel/<wariant>/ to statyczna
  // aplikacja spoza BaseLayout — tagi og:* dopisuje mu zloz.mjs.
  '/mobywatel/': { image: mobywatelOg, title: 'Moje zdrowie w mObywatelu — prototyp na mObywatel Challenge' },
  '/mobywatel/moje-zdrowie/': { image: mobywatelOg, title: 'Moje zdrowie w mObywatelu — klikalny prototyp' },
};
