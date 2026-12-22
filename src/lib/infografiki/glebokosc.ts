/**
 * Styl „głębokość” (pole `depth`): jedna skala od pnia palmy po dno. Nad wodą dwie wyspy — wysokość pnia to kwota —
 * pod wodą kolejne poziomy tej samej miary (np. zobowiązania na koniec roku), najgłębszy sięga dna. Woda idzie do
 * krawędzi grafiki, stopka stoi na dnie, więc nie ma tu ramy z ./rama.ts, tylko jej nagłówek i stopka.
 * Niebo i woda to jeden obraz, dlatego styl istnieje w jednej wersji kolorów (`single` w ./render.ts).
 */
import { typo } from '@/lib/format';
import { tokenPair } from '@/lib/tokens';
import { BODY, DISPLAY, h, svgUri, type Node } from '@/lib/og/atomy';
import { COBALT, FORMATS, G, THEMES, frameFoot, frameHead, type FormatKey, type FrameItem, type FrameSource } from './rama';

/** Duża liczba do druku: przedrostek i jednostka mniejszym stopniem, np. „ok.” + „3,5” + „mln zł”. */
export interface DepthNumber { pre?: string; display: string; unit: string }

export interface DepthPalm extends DepthNumber {
  /** wartość w jednostce skali: wysokość pnia nad wodą */
  value: number;
  label: string;
  detail: string;
}

export interface Depth {
  /** dwie wyspy nad wodą, od lewej */
  palms: [DepthPalm, DepthPalm];
  /** poziom zaznaczony przerywaną linią tuż pod wodą */
  mark: DepthNumber & { value: number; text: string };
  /** główna liczba pod wodą — ta sama co ostatni poziom */
  total: DepthNumber & { text: string };
  /** poziomy od najpłytszego; ostatni = dno */
  levels: { value: number; label: string; display: string }[];
  /** dwa pytania z odpowiedzią; `**…**` pogrubia */
  notes: [{ q: string; a: string }, { q: string; a: string }];
  /** zdanie pod piaskiem: skala i zastrzeżenie do danych */
  scale: string;
}

const DAY = THEMES.jasny.colors;
const SAND = THEMES.ciemny.colors.amber;
const LEAF = tokenPair('ok')[0];
const WHITE = COBALT.ink;

/** Kolor między dwoma #rrggbb. */
const mix = (a: string, b: string, t: number) => {
  const rgb = (c: string) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16));
  const to = rgb(b);
  return `#${rgb(a).map((v, n) => Math.round(v + (to[n] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
/** Woda: kobalt ciemniejący z głębokością (0 = kobalt, 1 = granat tekstu). */
const sea = (t: number) => mix(DAY.blue, DAY.ink, t);
const SURFACE = 0.2;
const DEEPEST = 0.7;
const SEABED = 0.86;

/** Geometria. `water` — lustro wody, `floor` — dno (najgłębszy poziom); z nich wynika skala. */
const DG = {
  pion: {
    water: 436, floor: 1123, foot: 1186, top: 56, head: { title: 36, measure: 14 }, headW: undefined,
    sun: { x: 972, y: 84, r: 36 }, wave: { amp: 9, len: 60 }, sink: 6,
    palms: [{ x: 134, crown: 56, trunk: 15, island: 74, text: 218, w: 330 }, { x: 602, crown: 38, trunk: 11, island: 50, text: 668, w: 340 }],
    palm: { top: 268, num: 74, unit: 28, label: 20, detail: 15, gap: 7 },
    mark: { num: 66, unit: 26, text: 18, lift: 78 },
    total: { top: 12, num: 98, unit: 36, text: 21, w: undefined },
    notes: { top: 122, x: [72, 560], w: [448, 448], q: 20, a: 15.5, pad: 12 },
    level: { size: 18, last: 22 }, scale: { size: 13, top: 24 },
  },
  poziom: {
    water: 228, floor: 537, foot: 577, top: 36, head: { title: 18, measure: 12, size: 44, measureSize: 13 }, headW: 460,
    sun: { x: 1118, y: 50, r: 24 }, wave: { amp: 6, len: 48 }, sink: 5,
    palms: [{ x: 540, crown: 40, trunk: 11, island: 54, text: 604, w: 250 }, { x: 880, crown: 25, trunk: 7, island: 36, text: 926, w: 220 }],
    palm: { top: 100, num: 50, unit: 20, label: 15, detail: 12, gap: 5 },
    mark: { num: 38, unit: 17, text: 13, lift: 45 },
    total: { top: 10, num: 70, unit: 26, text: 15, w: 150 },
    notes: { top: 16, x: [480, 836], w: [340, 308], q: 15, a: 12, pad: 0 },
    level: { size: 13, last: 15 }, scale: { size: 11, top: 17 },
  },
} as const;

/** Liść palmy: górna krawędź po łuku od środka korony do czubka, spód z nacięciami. */
function frond(dx: number, dy: number, lift: number, w: number): string {
  const cx = dx * 0.52;
  const cy = Math.min(0, dy) - lift;
  const at = (t: number) => [2 * (1 - t) * t * cx + t * t * dx, 2 * (1 - t) * t * cy + t * t * dy];
  // opadające liście kończą się wcześniej: cienki czubek znikał pod obrysem i zostawała kropka
  const end = dy > lift ? 0.8 : 1;
  const side = Math.sign(dx) || 1;
  const CUTS = 6;
  let d = 'M0,0';
  for (let k = 1; k <= 14; k++) {
    const [x, y] = at((k / 14) * end);
    d += `L${x.toFixed(1)},${y.toFixed(1)}`;
  }
  for (let k = CUTS; k >= 1; k--) {
    const [x, y] = at(((k - 0.35) / CUTS) * end);
    const [x2, y2] = at(((k - 1) / CUTS) * end);
    const width = w * (0.45 + 0.55 * Math.sin((Math.PI * (k - 0.35)) / CUTS));
    d += `L${(x + side * w * 0.05).toFixed(1)},${(y + width).toFixed(1)}L${(x2 + side * w * 0.1).toFixed(1)},${(y2 + (k > 1 ? width * 0.55 : 0)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** [czubek x, czubek y, uniesienie] każdego liścia w promieniach korony, od tylnych do przednich. */
const FRONDS = [[-0.34, -0.62, 0.12], [0.34, -0.62, 0.12], [-0.86, -0.22, 0.3], [0.86, -0.22, 0.3], [-0.98, 0.26, 0.36], [0.98, 0.26, 0.36], [-0.62, 0.62, 0.3], [0.62, 0.62, 0.3]];
const NUTS = [[-0.1, 0.1], [0.11, 0.11], [0, 0.17]];

/** Palma: `height` — pień od ziemi do nasady korony (to jest wartość), `r` — promień korony, `tw` — grubość pnia. */
function palmSvg(x: number, ground: number, height: number, r: number, tw: number): string {
  const top = ground - height;
  const half = tw / 2;
  const bend = Math.min(r * 0.24, height * 0.12);
  const mid = ground - height * 0.5;
  const trunk = `M${x - half * 1.25},${ground} Q${x - half + bend},${mid} ${x - half * 0.6},${top} L${x + half * 0.6},${top} Q${x + half + bend},${mid} ${x + half * 1.25},${ground} Z`;
  const step = tw * 0.95;
  let rings = '';
  for (let y = ground - step; y > top + step * 0.8; y -= step) {
    const t = (ground - y) / height;
    const cx = x + 2 * (1 - t) * t * bend;
    const w = half * 1.35;
    rings += `<path d="M${cx - w},${y - tw * 0.1} Q${cx},${y + tw * 0.16} ${cx + w},${y - tw * 0.1}" stroke="${WHITE}" stroke-width="${tw * 0.11}" fill="none"/>`;
  }
  const leaves = FRONDS.map(([a, b, lift]) => `<path d="${frond(a * r, b * r, lift * r, r * 0.25)}" fill="${LEAF}" stroke="${WHITE}" stroke-width="${r * 0.022}"/>`).join('');
  const nuts = NUTS.map(([a, b]) => `<circle cx="${a * r}" cy="${b * r}" r="${r * 0.085}" fill="${DAY.ink}" stroke="${WHITE}" stroke-width="${r * 0.02}"/>`).join('');
  return `<path d="${trunk}" fill="${DAY.amber}"/>${rings}<g transform="translate(${x},${top})">${leaves}${nuts}</g>`;
}

/** Słowa osobno, żeby tekst łamał się w wiersze (Satori nie łamie między spanami); `**…**` pogrubia całe słowa. */
function rich(text: string, size: number, color: string): Node {
  const words = text.split(/\*\*(.+?)\*\*/).flatMap((part, k) => typo(part).split(/ +/).filter(Boolean).map((word) => ({ word, bold: k % 2 === 1 })));
  return h('div', { style: { flexWrap: 'wrap', fontFamily: BODY, fontSize: size, lineHeight: 1.33, color } },
    ...words.map(({ word, bold }) => h('span', { style: { marginRight: '0.26em', ...(bold ? { fontWeight: 600 } : {}) } }, word)));
}

/** Duża liczba z przedrostkiem i jednostką; jednoliterowa jednostka („m”) stoi przy samej liczbie. */
const figure = (n: DepthNumber, size: number, unit: number, color: string): Node =>
  h('div', { style: { alignItems: 'baseline', flexShrink: 0, fontFamily: DISPLAY, fontWeight: 500, fontSize: size, lineHeight: 1, letterSpacing: '-0.035em', whiteSpace: 'nowrap', color } },
    n.pre && h('span', { style: { marginRight: unit * 0.3, fontSize: unit, letterSpacing: '-0.01em' } }, typo(n.pre)),
    n.display,
    h('span', { style: { marginLeft: unit * (n.unit.length > 1 ? 0.3 : 0.08), fontSize: unit, letterSpacing: '-0.01em' } }, typo(n.unit)));

const at = (left: number, top: number, width: number, ...kids: (Node | false)[]) =>
  h('div', { style: { position: 'absolute', left, top, width, flexDirection: 'column' } }, ...kids);

export function depthLayout(source: FrameSource, i: FrameItem, d: Depth, f: FormatKey): Node {
  const { width: W, height: H } = FORMATS[f];
  const g = DG[f];
  const x0 = G[f].padX;
  const inner = W - 2 * x0;
  const pion = f === 'pion';
  const deepest = d.levels[d.levels.length - 1].value;
  if (d.levels.some((l, k) => k > 0 && l.value <= d.levels[k - 1].value)) throw new Error(`[infografiki] „${i.title}”: poziomy stylu „głębokość” muszą rosnąć`);
  const px = (g.floor - g.water) / deepest;
  const y = (v: number) => g.water + v * px;
  const shade = (k: number) => sea(SURFACE + ((DEEPEST - SURFACE) * k) / (d.levels.length - 1));
  const box = (top: number, height: number, fill: string) => `<rect x="0" y="${top}" width="${W}" height="${height}" fill="${fill}"/>`;

  const { amp, len } = g.wave;
  let crest = `M0,${g.water}`;
  for (let x = 0; x < W; x += len) crest += `q${len / 4},${-amp} ${len / 2},0 t${len / 2},0`;
  const water = d.levels.map((l, k) =>
    // warstwy zachodzą na siebie o pół piksela, żeby między nimi nie prześwitywało tło; ostatnia sięga pod piasek
    k === 0
      ? `<path d="${crest} V${y(l.value) + 0.5} H0 Z" fill="${shade(0)}"/>`
      : box(y(d.levels[k - 1].value), y(l.value) - y(d.levels[k - 1].value) + (k === d.levels.length - 1 ? 12 : 0.5), shade(k))).join('');
  const markY = y(d.mark.value);
  const sand = `<path d="M0,${g.floor + 5} Q${W / 6},${g.floor - 9} ${W * 0.35},${g.floor + 3} T${W * 0.7},${g.floor + 2} T${W},${g.floor + 1} V${g.floor + 13} H0 Z" fill="${SAND}"/>`;
  const scene = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + `<circle cx="${g.sun.x}" cy="${g.sun.y}" r="${g.sun.r}" fill="${SAND}"/>`
    // wyspy i pnie zaczynają się `sink` pikseli pod lustrem wody, bo fala je podcina
    + g.palms.map((p) => `<ellipse cx="${p.x}" cy="${g.water + g.sink}" rx="${p.island}" ry="${pion ? 16 : 12}" fill="${SAND}"/>`).join('')
    + g.palms.map((p, k) => palmSvg(p.x, g.water + g.sink, d.palms[k].value * px + g.sink, p.crown, p.trunk)).join('')
    + box(g.floor + 6, H - g.floor - 6, sea(SEABED)) + water + sand
    + `<line x1="${x0}" y1="${markY}" x2="${W - x0}" y2="${markY}" stroke="${SAND}" stroke-width="${pion ? 3 : 2}" stroke-dasharray="${pion ? '4 9' : '3 7'}" stroke-linecap="round"/></svg>`;

  const palmText = (p: DepthPalm, k: number) => at(g.palms[k].text, g.palm.top, g.palms[k].w,
    figure(p, g.palm.num, g.palm.unit, LEAF),
    h('span', { style: { marginTop: g.palm.gap, fontFamily: BODY, fontWeight: 600, fontSize: g.palm.label, lineHeight: 1.25, color: DAY.ink } }, typo(p.label)),
    h('div', { style: { marginTop: 3 } }, rich(p.detail, g.palm.detail, DAY.ink)));
  const note = (n: Depth['notes'][number], k: number) => at(g.notes.x[k], markY + g.notes.top, g.notes.w[k],
    h('div', { style: { flexDirection: 'column', paddingTop: g.notes.pad, ...(pion ? { borderTop: `1px solid ${COBALT.line}` } : {}) } },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 500, fontSize: g.notes.q, letterSpacing: '-0.02em', color: WHITE } }, typo(n.q)),
      h('div', { style: { marginTop: pion ? 5 : 3 } }, rich(n.a, g.notes.a, WHITE))));
  const level = (l: Depth['levels'][number], k: number) => {
    const last = k === d.levels.length - 1;
    const size = last ? g.level.last : g.level.size;
    return h('div', { style: { position: 'absolute', left: x0, top: y(l.value) - Math.round(size * (last ? 1.74 : 1.7)), width: inner, justifyContent: 'space-between', fontFamily: BODY, fontWeight: last ? 600 : 500, fontSize: size, lineHeight: 1.2, color: WHITE } },
      h('span', {}, typo(l.label)), h('span', {}, typo(l.display)));
  };

  return h('div', { style: { position: 'relative', width: W, height: H, background: DAY.bg, fontFamily: BODY } },
    h('img', { src: svgUri(scene), width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } }),
    at(x0, g.top, g.headW ?? inner, frameHead(i, f, DAY, g.head)),
    ...d.palms.map(palmText),
    h('div', { style: { position: 'absolute', left: x0, top: markY - g.mark.lift, width: inner, alignItems: 'baseline', justifyContent: 'space-between' } },
      figure(d.mark, g.mark.num, g.mark.unit, SAND),
      h('span', { style: { fontFamily: BODY, fontSize: g.mark.text, color: WHITE } }, typo(d.mark.text))),
    h('div', { style: { position: 'absolute', left: x0, top: markY + g.total.top, alignItems: pion ? 'baseline' : 'center' } },
      figure(d.total, g.total.num, g.total.unit, WHITE),
      h('span', { style: { marginLeft: pion ? 22 : 16, ...(g.total.w ? { width: g.total.w } : {}), fontFamily: BODY, fontWeight: 600, fontSize: g.total.text, lineHeight: 1.25, color: WHITE } }, typo(d.total.text))),
    ...d.notes.map(note),
    ...d.levels.map(level),
    at(x0, g.floor + g.scale.top, inner, rich(d.scale, g.scale.size, COBALT.muted)),
    at(x0, g.foot, inner, frameFoot(source, i, f, COBALT, true)));
}
