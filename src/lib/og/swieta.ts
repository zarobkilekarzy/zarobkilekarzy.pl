/**
 * Świąteczne ozdoby obrazków OG — część nakładki świątecznej: włącza je wpis w src/data/nakladki.ts,
 * w tych samych datach co śnieg i lampki na stronie.
 * - Okładka strony głównej: choinka z kropek w prawym pasie siatki (gwiazda to krzyż z kropek, jak krzyże okładki),
 *   zaspa przy dolnej krawędzi, śnieg w miejscu części plusów i świerkowa girlanda z lampkami pod polem tytułu.
 * - Białe obrazki: ta sama girlanda zawieszona na górnej krawędzi, nad logo.
 * Barwy jak w public/swieta/swieta.css: na ciemnej okładce nocne, na białych obrazkach dzienne.
 */
import { GEOMETRY } from '@/lib/siatka';
import type { CoverDecor, CoverGrid } from './render';

const SNOW = '#F4F7FC';
const NEEDLE = '#3C915E';
const TRUNK = '#7A5B3E';
const BULB = { warm: '#FFE3A3', red: '#FF5A4E', gold: '#F6B93B', blue: '#8FB4FF' } as const;
type Bulb = keyof typeof BULB;
const GARLAND_BULBS: Bulb[] = ['warm', 'red', 'gold', 'blue'];

interface Palette { spruce: string[]; socket: string; bulbs: Record<Bulb, string>; halo: number }
const NIGHT: Palette = { spruce: ['#1F5235', '#2C7149', '#3C915E', '#5DB07A'], socket: '#7C879D', bulbs: BULB, halo: 0.55 };
/** w dzień ciemniejsze odcienie: ciepła biel na białym tle by znikła */
const DAY: Palette = {
  spruce: ['#1C4A30', '#1F5B39', '#2E7A4B', '#4C9A63'],
  socket: '#4A5466',
  bulbs: { warm: '#E9A62B', red: '#D3362C', gold: '#C98A12', blue: '#2664EC' },
  halo: 0.32,
};

/** połowa szerokości korony w wierszach 4–12 (oś choinki w kolumnie cols − 4) */
const CROWN = [0, 1, 2, 1, 2, 3, 2, 3, 3];
/** lampki na choince: przesunięcie od osi, wiersz, barwa */
const TREE_LIGHTS: [number, number, Bulb][] = [
  [-1, 5, 'red'], [1, 6, 'warm'], [-2, 6, 'gold'], [0, 7, 'blue'], [-1, 8, 'warm'], [2, 8, 'red'], [-3, 9, 'gold'],
  [0, 9, 'red'], [3, 9, 'warm'], [-1, 10, 'blue'], [1, 10, 'gold'], [-2, 11, 'red'], [0, 11, 'warm'], [2, 11, 'blue'],
  [-3, 12, 'warm'], [-1, 12, 'gold'], [1, 12, 'red'], [3, 12, 'gold'],
];
/** część wolnych pól siatki, w których zamiast plusa pada śnieg */
const SNOWFALL = 0.05;

const r1 = (n: number) => Math.round(n * 10) / 10;
/** stałe ziarno: obrazek wychodzi za każdym razem taki sam */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const halos = (p: Palette) => `<defs>${(Object.keys(p.bulbs) as Bulb[]).map((name) =>
  `<radialGradient id="xm-${name}"><stop offset="0" stop-color="${p.bulbs[name]}" stop-opacity="${p.halo}"/><stop offset="1" stop-color="${p.bulbs[name]}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;

/** Świerkowa girlanda z łuków od x0 do x1 na wysokości y0, trzy lampki na łuk. */
function garland(x0: number, x1: number, y0: number, span: number, sag: number, scale: number, p: Palette): string {
  const g = rng(1224), look = rng(2026);
  const n = Math.max(2, Math.round((x1 - x0) / span)), step = (x1 - x0) / n;
  const needles = ['', '', ''];
  let core = `M${x0} ${y0}`, glow = '', bulbs = '', idx = 0;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step, c = a + step / 2, b = a + step, low = y0 + 2 * sag;
    core += ` Q${r1(c)} ${low} ${r1(b)} ${y0}`;
    const point = (t: number) => [(1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * low + t * t * y0];
    const samples = Math.ceil(step / (2.4 * scale));
    for (let j = 0; j < samples; j++) {
      const t = j / samples, [px, py] = point(t);
      const angle = Math.atan2(2 * (1 - t) * (low - y0) + 2 * t * (y0 - low), 2 * (1 - t) * (c - a) + 2 * t * (b - c));
      for (let m = 0; m < 3; m++) {
        const side = m % 2 ? 1 : -1, dir = angle + side * (0.55 + g() * 0.85) + (g() - 0.5) * 0.3, len = (4.5 + g() * 3.2) * scale;
        needles[Math.floor(g() * 3)] += `M${r1(px)} ${r1(py)}l${r1(Math.cos(dir) * len)} ${r1(Math.sin(dir) * len)}`;
      }
    }
    for (const t of [0.25, 0.5, 0.75]) {
      const [bx, by] = point(t), name = GARLAND_BULBS[idx++ % GARLAND_BULBS.length], tilt = (look() - 0.5) * 16;
      const h = 10 * scale, mid = by + 3 * scale + h / 2;
      glow += `<circle cx="${r1(bx)}" cy="${r1(mid)}" r="${r1(h * 1.3)}" fill="url(#xm-${name})"/>`;
      bulbs += `<g transform="rotate(${r1(tilt)} ${r1(bx)} ${r1(by)})"><rect x="${r1(bx - 2 * scale)}" y="${r1(by)}" width="${r1(4 * scale)}" height="${r1(3.5 * scale)}" fill="${p.socket}"/>`
        + `<ellipse cx="${r1(bx)}" cy="${r1(mid)}" rx="${r1(3.5 * scale)}" ry="${r1(h / 2)}" fill="${p.bulbs[name]}"/></g>`;
    }
  }
  return `<g fill="none" stroke-linecap="round"><path d="${core}" stroke="${p.spruce[0]}" stroke-width="${r1(3.2 * scale)}"/>`
    + needles.map((d, i) => `<path d="${d}" stroke="${p.spruce[i + 1]}" stroke-width="${r1((1.4 - i * 0.1) * scale)}"/>`).join('')
    + `</g>${glow}${bulbs}`;
}

export function christmasCover({ cols, rows, cell, field, lit, night }: CoverGrid): CoverDecor {
  // śnieg i ciepłe lampki są pomyślane na ciemną okładkę
  if (!night) return {};
  const key = (q: number, r: number) => `${q},${r}`;
  const center = (n: number) => n * cell + cell / 2;
  // prawy pas siatki oddaje miejsce choince: znikają tam znaki okładki
  const strip = cols - 7;
  const drop = [...lit].filter((k) => Number(k.split(',')[0]) >= strip);
  const kept = new Set([...lit].filter((k) => !drop.includes(k)));
  const dots = new Map<string, { color: string; r?: number; glow?: Bulb }>();
  const put = (q: number, r: number, color: string, glow?: Bulb) => { if (!kept.has(key(q, r))) dots.set(key(q, r), { color, glow }); };

  const axis = cols - 4;
  for (const [dq, dr] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) put(axis + dq, 2 + dr, BULB.gold, 'gold');
  CROWN.forEach((w, i) => { for (let dq = -w; dq <= w; dq++) put(axis + dq, 4 + i, NEEDLE); });
  put(axis, 13, TRUNK);
  put(axis, 14, TRUNK);
  for (const [dq, r, name] of TREE_LIGHTS) put(axis + dq, r, BULB[name], name);

  // zaspa przez cały dół, pod choinką najwyższa; znaki okładki zostają w niej na wierzchu
  for (let q = 0; q < cols; q++) {
    const height = q >= cols - 8 ? 4 : 1 + Math.round(1.2 + Math.sin(q / 3.1) * 1.1 + Math.sin(q / 1.7 + 1) * 0.5);
    for (let i = 0; i < height; i++) if (!dots.has(key(q, rows - 1 - i))) put(q, rows - 1 - i, SNOW);
  }

  // wiersz pod polem tytułu bez plusów: tam wisi girlanda
  const bare = new Set<string>();
  const below = field.r1 + 1;
  for (let q = field.c0; q <= field.c1; q++) bare.add(key(q, below));
  const inField = (q: number, r: number) => q >= field.c0 && q <= field.c1 && r >= field.r0 && r <= field.r1;
  const flake = rng(7);
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const k = key(q, r);
    if (kept.has(k) || dots.has(k) || inField(q, r) || bare.has(k) || flake() > SNOWFALL) continue;
    dots.set(k, { color: SNOW, r: r1(cell * (0.1 + flake() * 0.117)) });
  }

  let glow = '', marks = '';
  for (const [k, d] of dots) {
    const [q, r] = k.split(',').map(Number);
    bare.add(k);
    if (d.glow) glow += `<circle cx="${center(q)}" cy="${center(r)}" r="${r1(cell * GEOMETRY.on * 2.1)}" fill="url(#xm-${d.glow})"/>`;
    marks += `<circle cx="${center(q)}" cy="${center(r)}" r="${d.r ?? r1(cell * GEOMETRY.on)}" fill="${d.color}"/>`;
  }
  const svg = `${halos(NIGHT)}${glow}${marks}`
    + garland(field.c0 * cell + 10, (field.c1 + 1) * cell - 10, below * cell + 2, 150, 13, 2, NIGHT);
  return { drop, bare, svg };
}

/** Biały obrazek: girlanda zawieszona na górnej krawędzi; najniższa lampka kończy się ok. 20 px nad logo. */
export function christmasGarland(width: number, height: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `${halos(DAY)}${garland(-8, width + 8, 2, 150, 11, 1.7, DAY)}</svg>`;
}
