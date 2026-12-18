/**
 * Układ wykresu decyli (blocks/DecileChart): wspólny dla renderu na serwerze i skryptu w przeglądarce,
 * żeby stan bez JS i po przełączeniu liczyły się tak samo.
 */
import { formatEN, formatPL } from '@/lib/format';
import type { Locale } from '@/i18n/locales';

/** D1–D9: górne granice kolejnych decyli (D5 = mediana) */
export type Deciles = readonly number[];

export interface DecileRow {
  name: string;
  /** liczba osób w każdej serii (klucz = `DecileSeries.key`) */
  counts: Record<string, number>;
  /** D1–D9 w każdej serii, kwoty roczne */
  deciles: Record<string, Deciles>;
}

export interface DecileSeries {
  key: string;
  label: string;
  /** co mierzy seria — do opisu pod wykresem i w szczegółach */
  measure: string;
}

export type SortKey = 'median' | 'd1' | 'd9' | 'count' | 'az';

export interface DecileState {
  series: string;
  month: boolean;
  sort: SortKey;
  selected: string;
}

/** Zaokrąglenie w górę do „ładnej” wartości (1; 1,5; 2; 2,5; 3; 4; 5; 6; 8 × 10ⁿ). */
export function niceMax(v: number): number {
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x * p >= v) ?? 10) * p;
}

/** Podziałka osi od zera co „ładny” krok, ok. 5 przedziałów. */
export function ticksFor(max: number): number[] {
  const step = niceMax(max / 5);
  const ticks: number[] = [];
  for (let v = 0; v <= max + step / 1000; v += step) ticks.push(v);
  return ticks;
}

/** Liczba w zapisie języka strony: „1 234,5” albo „1,234.5”. */
export const num = (lang: Locale, n: number, decimals = 0) => (lang === 'en' ? formatEN(n, decimals) : formatPL(n, decimals));

/** Kwota w złotych: „615 912 zł” albo „PLN 615,912” (wykres bez euro — kurs podaje podpis pod nim). */
export const money = (lang: Locale, v: number) =>
  lang === 'en' ? `PLN ${formatEN(Math.round(v))}` : `${formatPL(Math.round(v))} zł`;

/** Krótki podpis osi: „500 tys.”, „1,5 mln” albo „500k”, „1.5m”. */
export const short = (lang: Locale, v: number) => {
  if (v >= 1e6) return `${num(lang, v / 1e6, v % 1e6 ? 1 : 0)}${lang === 'en' ? 'm' : ' mln'}`;
  if (v >= 1e3) return `${num(lang, v / 1e3)}${lang === 'en' ? 'k' : ' tys.'}`;
  return '0';
};

const scale = (d: Deciles, month: boolean) => d.map((v) => (month ? v / 12 : v));

/** Wszystko, co zależy od stanu: skala, podziałka, kolejność wierszy i ich decyle w bieżącej jednostce. */
export function layout(rows: DecileRow[], reference: Deciles, state: DecileState) {
  const dec = (row: DecileRow) => scale(row.deciles[state.series], state.month);
  const ref = scale(reference, state.month);
  const max = niceMax(Math.max(...rows.map((r) => dec(r)[8]), ref[8]));
  const pick = { median: 4, d1: 0, d9: 8 } as const;
  const order = [...rows].sort((a, b) => {
    if (state.sort === 'az') return a.name.localeCompare(b.name, 'pl');
    if (state.sort === 'count') return b.counts[state.series] - a.counts[state.series];
    return dec(b)[pick[state.sort]] - dec(a)[pick[state.sort]];
  });
  const byMedian = [...rows].sort((a, b) => dec(b)[4] - dec(a)[4]);
  const selected = rows.find((r) => r.name === state.selected) ?? byMedian[0];
  return {
    max,
    ticks: ticksFor(max),
    ref,
    pct: (v: number) => `${(v / max) * 100}%`,
    rows: order.map((row) => ({ row, d: dec(row), n: row.counts[state.series] })),
    selected: { row: selected, d: dec(selected), rank: byMedian.indexOf(selected) + 1, ratio: dec(selected)[4] / ref[4] },
  };
}

export type DecileLayout = ReturnType<typeof layout>;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** Podpisy podziałki i — nad nimi — podpis mediany odniesienia (w pasku osi, więc przykleja się razem z nią). */
export const axisHtml = (L: DecileLayout, medianLabel: string, lang: Locale) =>
  L.ticks.map((t, i) => `<span class="dc__tick${i === L.ticks.length - 1 ? ' is-end' : ''}" style="left:${L.pct(t)}">${short(lang, t)}</span>`).join('') +
  `<span class="dc__reflabel" style="left:${L.pct(L.ref[4])}">${esc(medianLabel)}<span class="dc__refval">${money(lang, L.ref[4])}</span></span>`;

/** Linie siatki, pas odniesienia (D1–D9) i pionowa linia jego mediany. */
export const overlayHtml = (L: DecileLayout) =>
  L.ticks.map((t) => `<i class="dc__gl" style="left:${L.pct(t)}"></i>`).join('') +
  `<i class="dc__band" style="left:${L.pct(L.ref[0])};width:${L.pct(L.ref[8] - L.ref[0])}"></i>` +
  `<i class="dc__refline" style="left:${L.pct(L.ref[4])}"></i>`;

export interface DetailText {
  people: string;
  /** miejsce w rankingu median: `{rank}` i `{n}` podstawia skrypt („{rank}. miejsce z {n} według mediany”) */
  rank: string;
  ratio: string;
  median: string;
}

/** Panel wybranego wiersza: liczebności, opis miary, miejsce, iloraz do mediany odniesienia i wszystkie progi. */
export function detailHtml(L: DecileLayout, series: DecileSeries[], current: string, seriesLabel: string, t: DetailText, lang: Locale) {
  const { row, d, rank, ratio } = L.selected;
  const s = series.find((x) => x.key === current) ?? series[0];
  const counts = [`${num(lang, row.counts[series[0].key])} ${t.people}`, ...series.slice(1).map((x) => `${x.label.toLowerCase()} ${num(lang, row.counts[x.key])}`)].join(' · ');
  const place = t.rank.replace('{rank}', String(rank)).replace('{n}', String(L.rows.length));
  return `<span class="dc__dmain">
      <span class="dc__dname">${esc(row.name)}</span>
      <span class="dc__dmeta">${counts}<br>${esc(seriesLabel)}: ${esc(s.label.toLowerCase())} (${esc(s.measure)}) · ${esc(place)}</span>
    </span>
    <span class="dc__dratio"><span class="dc__dbig">${num(lang, ratio, 1)}×</span><span class="dc__dsmall">${esc(t.ratio)}</span></span>
    <span class="dc__ddec">${d.map((v, i) => `<span${i === 4 ? ' class="is-med"' : ''}><span class="dc__dk">${i === 4 ? `D5 · ${t.median}` : `D${i + 1}`}</span><span class="dc__dv">${money(lang, v)}</span></span>`).join('')}</span>`;
}

/** Teksty interfejsu wykresu (DecileChart, prop `text`). */
export interface DecileChartText {
  series: string;
  unit: string;
  year: string;
  month: string;
  sort: string;
  sorts: Record<DecileState['sort'], string>;
  pick: string;
  people: string;
  legend: { row: string; ref: string; band: string };
  detail: DetailText;
}
