/**
 * Obrazek OG strony z decylami w wielu grupach (np. 59 specjalizacji w PIT): w każdym wierszu włoskowa linia
 * od D1 do D9 z kropką mediany, wiersze od najwyższej mediany, a w tle pas rozkładu odniesienia (np. płace ogółu
 * według GUS) — skrót wykresu blocks/DecileChart. Skala liniowa od zera, podpisy przez `label` (krój serwisu).
 */
import { tokenColor } from '@/lib/tokens';
import { label } from './charts';

const c = (name: string) => tokenColor(name, false);
const f1 = (n: number) => n.toFixed(1);

export interface DecileStripText {
  /** legenda nad wykresem */
  band: string;
  median: string;
  range: string;
  /** podpisy osi, np. ['0', '0,5 mln', …] dla wartości `ticks` */
  tickLabels: string[];
  /** adnotacja w pustym rogu: duża liczba + podpis, kolejno */
  notes: { value: string; text: string; tone: 'blue' | 'strong' }[];
}

export function decileStrip(
  rows: readonly (readonly number[])[],
  reference: readonly number[],
  { max, ticks }: { max: number; ticks: number[] },
  t: DecileStripText,
  width: number,
  height: number,
): string {
  const sorted = [...rows].sort((a, b) => b[4] - a[4]);
  const X = (v: number) => (v / max) * (width - 2) + 1;
  const top = 34, bottom = height - 40;
  const pitch = (bottom - top) / (sorted.length - 1);
  const last = sorted.length - 1;

  let s = '';
  // pas odniesienia: D1–D9 na całą wysokość (bez kreski mediany — decyzja usera 18.12.2026)
  s += `<rect x="${f1(X(reference[0]))}" y="${top - 6}" width="${f1(X(reference[8]) - X(reference[0]))}" height="${f1(bottom - top + 12)}" fill="${c('chart-soft')}" fill-opacity="0.7"/>`;

  sorted.forEach((d, i) => {
    const y = top + i * pitch;
    const edge = i === 0 || i === last;
    const ink = edge ? c('blue') : c('chart');
    s += `<line x1="${f1(X(d[0]))}" x2="${f1(X(d[8]))}" y1="${f1(y)}" y2="${f1(y)}" stroke="${ink}" stroke-width="${edge ? 1.8 : 1.3}" stroke-linecap="round"/>`;
    s += `<circle cx="${f1(X(d[4]))}" cy="${f1(y)}" r="${edge ? 3.4 : 2.5}" fill="${edge ? c('blue') : c('ink')}"/>`;
  });

  // oś
  const axisY = bottom + 14;
  s += `<line x1="0" x2="${width}" y1="${axisY}" y2="${axisY}" stroke="${c('line-2')}" stroke-width="1"/>`;
  ticks.forEach((v, k) => {
    const x = X(v);
    s += `<line x1="${f1(x)}" x2="${f1(x)}" y1="${axisY}" y2="${axisY + 5}" stroke="${c('line-2')}" stroke-width="1"/>`;
    s += label(x, axisY + 22, t.tickLabels[k], [], k === 0 ? undefined : 'middle');
  });

  // legenda nad wykresem: pas, kropka, linia
  s += `<rect x="0" y="2" width="14" height="12" fill="${c('chart-soft')}"/>`;
  s += label(20, 13, t.band);
  const lx = 20 + t.band.length * 7.9 + 22;
  s += `<circle cx="${f1(lx + 4)}" cy="8" r="3" fill="${c('ink')}"/>`;
  s += label(lx + 14, 13, t.median);
  const rx = lx + 14 + t.median.length * 7.9 + 22;
  s += `<line x1="${f1(rx)}" x2="${f1(rx + 22)}" y1="8" y2="8" stroke="${c('chart')}" stroke-width="1.6"/>`;
  s += label(rx + 30, 13, t.range);

  // adnotacje w pustym prawym dolnym rogu (dolne wiersze kończą się daleko od prawej krawędzi)
  const nx = Math.round(width * 0.5);
  let ny = bottom - t.notes.length * 66 + 24;
  for (const n of t.notes) {
    s += label(nx, ny, n.value, ['big', n.tone]);
    s += label(nx, ny + 22, n.text);
    ny += 66;
  }
  return s;
}
