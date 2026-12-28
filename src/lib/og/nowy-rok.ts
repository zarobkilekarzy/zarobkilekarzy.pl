/**
 * Noworoczne ozdoby obrazków OG — część nakładki noworocznej: włącza je wpis w src/data/nakladki.ts,
 * w tych samych datach co serpentyny i konfetti na stronie.
 * - Okładka strony głównej: „2027” z kropek nad polem tytułu, życzenia pod nim, fajerwerki wokół krzyży okładki,
 *   konfetti w miejscu części plusów.
 * - Białe obrazki: serpentyny wzdłuż górnej krawędzi, nad logo.
 * Barwy jak w public/nowy-rok/nowy-rok.css: na ciemnej okładce nocne, na białych obrazkach dzienne.
 */
import { GEOMETRY } from '@/lib/siatka';
import type { CoverDecor, CoverGrid } from './render';

/** ciepła biel, kobalt, złoto — na ciemnej okładce */
const NIGHT = ['#FFE3A3', '#6E9BFF', '#F6B93B'] as const;
/** serpentyny na białych obrazkach: ciemniejsze odcienie, jasne złoto na białym by znikło */
const DAY: [string, string][] = [['#E9A62B', '#9E711D'], ['#2664EC', '#1A44A0']];

/** cyfry 3×5 kropek; odstęp dwóch pól między „20” a „27” daje 16 kolumn, więc rok stoi równo na środku okładki */
const YEAR: [col: number, glyph: string[]][] = [
  [0, ['###', '..#', '###', '#..', '###']], [4, ['###', '#.#', '#.#', '#.#', '###']],
  [9, ['###', '..#', '###', '#..', '###']], [13, ['###', '..#', '..#', '.#.', '.#.']],
];
const YEAR_COLS = 16;
/** krzyże okładki, wokół których wybucha fajerwerk: środek i długość ramienia */
const BURSTS: [q: number, r: number, arm: number][] = [[2, 2, 1], [37, 3, 2], [5, 17, 2], [35, 18, 1]];
const GREETING = { pl: 'Szczęśliwego Nowego Roku', en: 'Happy New Year' } as const;
/** wiersze siatki pod życzeniami: puste, jak pole tytułu */
const GREETING_ROWS = [15, 16, 17];
/** część wolnych pól siatki, w których zamiast plusa jest konfetti */
const CONFETTI = 0.045;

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
const halos = `<defs>${NIGHT.map((c, i) =>
  `<radialGradient id="ny-${i}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;

/** Dwie skręcone serpentyny od x0 do x1 wokół wysokości y0: przód wstążki jasny, tył ciemniejszy. */
function streamers(x0: number, x1: number, y0: number, scale: number, colors: [front: string, back: string][]): string {
  const waves: [wave: number, amp: number, phase: number][] = [[46, 5.5, 10], [74, 8, 30]];
  return waves.map(([w, a, phase], i) => {
    const wave = w * scale, amp = a * scale;
    let front = '', back = '';
    for (let x = x0 - phase * scale, up = true; x < x1; x += wave / 2, up = !up) {
      const from = r1(y0 + (up ? amp : -amp)), to = r1(y0 + (up ? -amp : amp));
      const seg = `M${r1(x)} ${from}C${r1(x + wave * 0.2)} ${from} ${r1(x + wave * 0.3)} ${to} ${r1(x + wave / 2)} ${to}`;
      if (up) front += seg; else back += seg;
    }
    const [light, dark] = colors[i];
    return `<g fill="none" stroke-width="${r1(3.2 * scale)}" stroke-linecap="round"><path d="${back}" stroke="${dark}"/><path d="${front}" stroke="${light}"/></g>`;
  }).join('');
}

export function newYearCover({ cols, rows, cell, field, lit, night, locale }: CoverGrid): CoverDecor {
  // ciepłe światło jest pomyślane na ciemną okładkę
  if (!night) return {};
  const key = (q: number, r: number) => `${q},${r}`;
  const center = (n: number) => n * cell + cell / 2;
  const [warm, blue, gold] = NIGHT;
  // rok nad polem tytułu: zapis EKG w tym miejscu znika
  const left = (cols - YEAR_COLS) / 2, top = field.r0 - 5;
  const drop = [...lit].filter((k) => { const [q, r] = k.split(',').map(Number); return q >= left - 1 && q <= field.c1 && r < field.r0; });
  const kept = new Set([...lit].filter((k) => !drop.includes(k)));
  const dots = new Map<string, { color: string; r?: number; glow?: number }>();
  const put = (q: number, r: number, color: string, glow?: number, size?: number) => {
    if (q >= 0 && q < cols && r >= 0 && r < rows && !kept.has(key(q, r))) dots.set(key(q, r), { color, glow, r: size });
  };

  for (const [dq, glyph] of YEAR) glyph.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') put(left + dq + x, top + y, gold, 2);
  }));
  const bare = new Set<string>();
  const inField = (q: number, r: number) => q >= field.c0 && q <= field.c1 && r >= field.r0 && r <= field.r1;
  // krzyż jest środkiem fajerwerku: po skosie i na przedłużeniach ramion dochodzą iskry
  for (const [q, r, arm] of BURSTS) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const spark = (d: number, color: string, glow?: number, size?: number) => {
      if (!inField(q + x * d, r + y * d)) put(q + x * d, r + y * d, color, glow, size);
    };
    if (x && y) { spark(2, warm, 0, cell * 0.27); if (arm > 1) spark(3, gold, undefined, cell * 0.18); }
    else spark(arm + 2, gold, 2, cell * 0.24);
  }
  // pod życzeniami siatka jest pusta
  const half = locale === 'en' ? 7 : 10;
  for (const r of GREETING_ROWS) for (let q = cols / 2 - half; q < cols / 2 + half; q++) if (!kept.has(key(q, r)) && !dots.has(key(q, r))) bare.add(key(q, r));
  const pick = rng(27);
  const colors = [warm, blue, gold, '#DCE6FA'];
  let glow = '', marks = '';
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const k = key(q, r);
    if (kept.has(k) || dots.has(k) || inField(q, r) || bare.has(k) || pick() > CONFETTI) continue;
    bare.add(k);
    marks += `<rect x="-6" y="-2.5" width="12" height="5" fill="${colors[Math.floor(pick() * 4)]}" transform="translate(${center(q)} ${center(r)}) rotate(${Math.round(pick() * 180)})"/>`;
  }
  for (const [k, d] of dots) {
    const [q, r] = k.split(',').map(Number);
    bare.add(k);
    if (d.glow !== undefined) glow += `<circle cx="${center(q)}" cy="${center(r)}" r="${r1(cell * GEOMETRY.on * 2.1)}" fill="url(#ny-${d.glow})"/>`;
    marks += `<circle cx="${center(q)}" cy="${center(r)}" r="${r1(d.r ?? cell * GEOMETRY.on)}" fill="${d.color}"/>`;
  }
  const greeting = { text: GREETING[locale], color: warm, y: center(GREETING_ROWS[1]) };
  return { drop, bare, svg: `${halos}${glow}${marks}`, greeting };
}

/** Biały obrazek: serpentyny wzdłuż górnej krawędzi, nad logo. */
export function newYearStreamers(width: number, height: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `${streamers(0, width, 15, 1.5, DAY)}</svg>`;
}
