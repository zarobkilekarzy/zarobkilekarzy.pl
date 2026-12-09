/**
 * Geometria schematu 28 zębów stałych (bez zębów mądrości) w widoku od strony zgryzu, jak w karcie stomatologicznej:
 * prawa strona pacjenta po lewej, numery według FDI. Liczona raz (1 jednostka = 1 mm): szerokości zębów to typowe
 * wymiary anatomiczne, linia łuku w kształcie U skalowana tak, żeby zęby ją wypełniły. Używa jej
 * components/stomatologia/TeethBilling.
 */

type Kind = 'inc' | 'can' | 'pre' | 'mol';
type Def = [name: string, w: number, d: number];
// od linii pośrodkowej do tyłu: nazwa, szerokość przyśrodkowo-dalsza i policzkowo-językowa (mm)
const UPPER: Def[] = [['siekacz przyśrodkowy', 8.5, 7], ['siekacz boczny', 6.5, 6], ['kieł', 7.5, 8], ['pierwszy przedtrzonowiec', 7, 9], ['drugi przedtrzonowiec', 6.5, 9], ['pierwszy trzonowiec', 10, 11], ['drugi trzonowiec', 9, 10.5]];
const LOWER: Def[] = [['siekacz przyśrodkowy', 5, 6], ['siekacz boczny', 5.5, 6], ['kieł', 7, 7.5], ['pierwszy przedtrzonowiec', 7, 7.5], ['drugi przedtrzonowiec', 7, 8], ['pierwszy trzonowiec', 11, 10.5], ['drugi trzonowiec', 10.5, 10]];
const KIND: Kind[] = ['inc', 'inc', 'can', 'pre', 'pre', 'mol', 'mol'];
// linia środków zębów (kształt U); skala wynika z sumy szerokości zębów
const UPPER_PATH: [number, number][] = [[0, 0], [8.5, 1.2], [15.5, 4], [21, 8.5], [25, 14.5], [28.2, 21.5], [30.8, 29.5], [32.8, 38]];
const LOWER_PATH: [number, number][] = [[0, 0], [6, 0.8], [11.5, 2.8], [16.5, 6.4], [20.8, 11.6], [24.4, 18.2], [27.4, 26], [29.8, 35]];
const GAP = 0.7;
const MID = 0.8;

interface Point { x: number; y: number; ang: number; tx: number; ty: number }
interface Placed extends Point { name: string; w: number; d: number; kind: Kind; s0: number; s1: number }
interface Arch { placed: Placed[]; at: (s: number) => Point }

type V = [number, number];
const cr = (p0: V, p1: V, p2: V, p3: V, u: number): V =>
  [0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u ** 3)) as V;

function arch(teeth: Def[], path: V[]): Arch {
  const L = MID / 2 + teeth.reduce((s, t) => s + t[1], 0) + GAP * (teeth.length - 1);
  const last = path[path.length - 1], prev = path[path.length - 2];
  const P: V[] = [[-path[1][0], path[1][1]], ...path, [2 * last[0] - prev[0], 2 * last[1] - prev[1]]];
  const raw: V[] = [];
  for (let i = 1; i < P.length - 2; i++) for (let j = 0; j < 60; j++) raw.push(cr(P[i - 1], P[i], P[i + 1], P[i + 2], j / 60));
  raw.push(last);
  let len = 0;
  for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  const k = L / len;
  const pts: { x: number; y: number; s: number }[] = [];
  raw.forEach((r, i) => {
    const x = r[0] * k, y = r[1] * k, p = pts[i - 1];
    pts.push({ x, y, s: p ? p.s + Math.hypot(x - p.x, y - p.y) : 0 });
  });
  const at = (s: number): Point => {
    let i = pts.findIndex((p) => p.s >= s);
    if (i < 1) i = i === 0 ? 1 : pts.length - 1;
    const a = pts[i - 1], b = pts[i], n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // poza krzywą — dalej wzdłuż ostatniej stycznej
    const tx = (b.x - a.x) / n, ty = (b.y - a.y) / n, f = s - a.s;
    return { x: a.x + tx * f, y: a.y + ty * f, ang: (Math.atan2(ty, tx) * 180) / Math.PI, tx, ty };
  };
  let s = MID / 2;
  const placed = teeth.map(([name, w, d], i) => {
    const t = { name, w, d, kind: KIND[i], s0: s, s1: s + w, ...at(s + w / 2) };
    s += w + GAP;
    return t;
  });
  return { placed, at };
}

// gładki zamknięty kontur przez punkty (Catmull-Rom → Bézier)
function smooth(p: V[], k = 0.5): string {
  const n = p.length, f = (v: number) => +v.toFixed(2);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const c1 = [p1[0] + ((p2[0] - p0[0]) * k) / 3, p1[1] + ((p2[1] - p0[1]) * k) / 3];
    const c2 = [p2[0] - ((p3[0] - p1[0]) * k) / 3, p2[1] - ((p3[1] - p1[1]) * k) / 3];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

// kontur zęba w układzie lokalnym: x wzdłuż łuku, y < 0 — strona policzkowa (wargowa)
function shape(kind: Kind, w: number, d: number): { body: string; groove: string } {
  const W = w / 2, D = d / 2, f = (v: number) => +v.toFixed(2);
  if (kind === 'inc') return {
    body: smooth([[-W, -D * 0.35], [-W * 0.55, -D], [W * 0.55, -D], [W, -D * 0.35], [W * 0.3, D * 0.85], [0, D], [-W * 0.3, D * 0.85]]),
    groove: `M${f(-W * 0.62)} ${f(-D * 0.42)} Q0 ${f(-D * 0.62)} ${f(W * 0.62)} ${f(-D * 0.42)}`,
  };
  if (kind === 'can') return {
    body: smooth([[-W, -D * 0.15], [-W * 0.45, -D * 0.85], [0, -D], [W * 0.45, -D * 0.85], [W, -D * 0.15], [W * 0.35, D * 0.8], [-W * 0.35, D * 0.8]]),
    groove: `M${f(-W * 0.6)} ${f(-D * 0.1)} L0 ${f(-D * 0.45)} L${f(W * 0.6)} ${f(-D * 0.1)} M0 ${f(-D * 0.45)} L0 ${f(D * 0.45)}`,
  };
  if (kind === 'pre') return {
    body: smooth([[-W, -D * 0.2], [-W * 0.7, -D * 0.9], [0, -D], [W * 0.7, -D * 0.9], [W, -D * 0.2], [W * 0.75, D * 0.8], [0, D * 0.95], [-W * 0.75, D * 0.8]]),
    groove: `M${f(-W * 0.55)} ${f(-D * 0.05)} Q0 ${f(D * 0.12)} ${f(W * 0.55)} ${f(-D * 0.05)}`,
  };
  return {
    body: smooth([[-W, -D * 0.55], [-W * 0.6, -D], [0, -D * 0.9], [W * 0.6, -D], [W, -D * 0.55], [W * 0.95, D * 0.55], [W * 0.55, D], [-W * 0.1, D * 0.9], [-W * 0.6, D], [-W * 0.95, D * 0.55]]),
    groove: `M${f(-W * 0.6)} ${f(-D * 0.05)} L${f(W * 0.6)} ${f(D * 0.05)} M${f(-W * 0.05)} ${f(-D * 0.75)} L0 0 M${f(W * 0.15)} ${f(D * 0.75)} L${f(W * 0.05)} ${f(D * 0.05)}`,
  };
}

const UP = arch(UPPER, UPPER_PATH);
const LO = arch(LOWER, LOWER_PATH);
const reach = (t: Placed) => Math.max(t.w, t.d) / 2;
const TOP = 6, GAPY = 12;
const upDepth = Math.max(...UP.placed.map((t) => t.y + reach(t)));
const LOWER_BASE = TOP + upDepth + GAPY + Math.max(...LO.placed.map((t) => t.y + reach(t)));
const halfW = Math.max(...UP.placed.concat(LO.placed).map((t) => t.x + reach(t))) + 4;
const viewBox = `${(-halfW).toFixed(2)} 0 ${(2 * halfW).toFixed(2)} ${(LOWER_BASE + TOP).toFixed(2)}`;

// ćwiartki FDI: 1 — górna prawa (na schemacie z lewej), 2 — górna lewa, 3 — dolna lewa, 4 — dolna prawa
interface Quad { q: number; arch: Arch; sx: 1 | -1; sy: 1 | -1; jaw: string; side: string }
const QUADS: Quad[] = [
  { q: 1, arch: UP, sx: -1, sy: 1, jaw: 'górny', side: 'prawy' },
  { q: 2, arch: UP, sx: 1, sy: 1, jaw: 'górny', side: 'lewy' },
  { q: 3, arch: LO, sx: 1, sy: -1, jaw: 'dolny', side: 'lewy' },
  { q: 4, arch: LO, sx: -1, sy: -1, jaw: 'dolny', side: 'prawy' },
];
const pos = (Q: Quad, x: number, y: number): V => [Q.sx * x, Q.sy === 1 ? TOP + y : LOWER_BASE - y];
const r2 = (v: number) => v.toFixed(2);

const teeth = QUADS.flatMap((Q) => {
  const order = Q.q === 1 || Q.q === 3 ? [6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6];
  return order.map((i) => ({ Q, t: Q.arch.placed[i], fdi: `${Q.q}${i + 1}` }));
}).map(({ Q, t, fdi }, k) => {
  const [cx, cy] = pos(Q, t.x, t.y);
  return {
    seq: k + 1,
    fdi,
    q: Q.q,
    label: `${t.name}, ${Q.jaw} ${Q.side}`,
    transform: `translate(${r2(cx)} ${r2(cy)}) scale(${Q.sx} ${Q.sy}) rotate(${r2(t.ang)})`,
    textTransform: `rotate(${r2(-t.ang)}) scale(${Q.sx} ${Q.sy})`,
    ...shape(t.kind, t.w, t.d),
  };
});

// pas ćwiartki: linia łuku odsunięta o pół szerokości zęba z marginesem, po obu stronach
const bands = QUADS.map((Q) => {
  const A = Q.arch, P = A.placed, pad = 1.6;
  const s0 = 0.9, s1 = P[P.length - 1].s1 + 1.2;
  const depthAt = (s: number) => (P.find((t) => s <= t.s1 + GAP / 2) ?? P[P.length - 1]).d / 2 + pad;
  const outer: V[] = [], inner: V[] = [];
  for (let i = 0; i <= 80; i++) {
    const s = s0 + ((s1 - s0) * i) / 80, c = A.at(s), h = depthAt(s);
    outer.push(pos(Q, c.x + c.ty * h, c.y - c.tx * h));
    inner.push(pos(Q, c.x - c.ty * h, c.y + c.tx * h));
  }
  const d = 'M' + outer.concat(inner.reverse()).map((p) => `${r2(p[0])} ${r2(p[1])}`).join(' L') + 'Z';
  const mid = P[3], c = A.at((mid.s0 + mid.s1) / 2), h = mid.d / 2 + 7.5;
  const [lx, ly] = pos(Q, c.x - c.ty * h, c.y + c.tx * h);
  return { q: Q.q, d, lx: r2(lx), ly: r2(ly) };
});
const sideY = r2(TOP + upDepth + GAPY / 2 + 1);

/** schemat w jednostkach mm: `viewBox` od −halfW do halfW, wysokość `height` */
export const TEETH_SCHEME = { teeth, bands, viewBox, halfW, height: LOWER_BASE + TOP, sideY };
