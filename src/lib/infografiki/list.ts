/**
 * Styl „list z Hawany” (pole `letter`): koperta lotnicza, dane na znaczkach pocztowych, w rogu znaczek z wyspą i datownik.
 * Seria sześciu grafik Polska–Kuba–USA; każda treść ma własny układ, więc to gotowe rysunki, a nie szablon na dowolne dane.
 * Jedna wersja kolorów (`single`). Liczby: data/kuba-polska-usa.ts. Kontur Kuby: Natural Earth (domena publiczna).
 * Krzyże na rysunkach są turkusowe, bo czerwony krzyż na białym tle jest znakiem chronionym.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Font } from 'satori';
import cu from '@/components/ui/flags/cu.svg?raw';
import pl from '@/components/ui/flags/pl.svg?raw';
import us from '@/components/ui/flags/us.svg?raw';
import { ACCESS, CUBA_DOCTORS as DATA, CUBA_DOCTORS_PEAK as PEAK, DOCTORS, EMERGENCY, EMERGENCY_CUBA, FAMILY_DOCTOR, FAMILY_DOCTORS, INFANT_DEATHS, INFANT_DEATHS_CUBA_2025, MEASLES, SPECIALISTS, SPENDING, VISITS, type Trio } from '@/data/kuba-polska-usa';
import { site } from '@/data/navigation';
import { formatPL, typo } from '@/lib/format';
import { BODY, MONO, followX, h, logo, svgUri, type Node, type Style } from '@/lib/og/atomy';
import { FORMATS, THEMES, flagBox, qr, type FormatKey, type FrameItem } from './rama';

/** paleta koperty: papier, atrament i kolory krajów (Polska kobalt, Kuba turkus, USA koral) */
const K = { cream: '#F8F1E2', sand: '#D9CDB4', sun2: '#F3C45E', orange: '#D9583B', ink: '#1B2A4A', turq: '#14787C', coral: '#D9583B', blue: '#2664EC', muted: '#5D6270' };
const POSTER = 'Plakat, Plakat Ext';

/* ---------- Krój tytułów i liczb: Inter Tight 900 (rodzina logo), tylko w tym stylu ---------- */
let fonts: Promise<Font[]> | undefined;
export const letterFonts = () => (fonts ??= Promise.all((['latin', 'latin-ext'] as const).map(async (set): Promise<Font> => ({
  name: set === 'latin' ? 'Plakat' : 'Plakat Ext', weight: 900, style: 'normal',
  data: await readFile(createRequire(path.join(process.cwd(), 'package.json')).resolve(`@fontsource/inter-tight/files/inter-tight-${set}-900-normal.woff`)),
}))));

/* ---------- Rysunki: palma, wyspa w barwach flagi, samolot ---------- */
const n1 = (v: number) => Math.round(v * 10) / 10;
const star = (cx: number, cy: number, R: number, r = R * 0.38) => Array.from({ length: 10 }, (_, k) => { const q = k % 2 ? r : R, a = -Math.PI / 2 + (k * Math.PI) / 5; return `${n1(cx + q * Math.cos(a))},${n1(cy + q * Math.sin(a))}`; }).join(' ');

/** Linia środkowa głównej wyspy: pasy flagi biegną wzdłuż lądu */
const spine = (isle: string) => {
  const polys = isle.split('M').filter(Boolean).map((p) => p.replace('Z', '').split('L').map((q) => q.trim().split(' ').map(Number)));
  const main = polys.sort((a, b) => b.length - a.length)[0];
  const xs = main.map((p) => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
  const mids = Array.from({ length: 13 }, (_, k) => {
    const x = lo + 3 + (k * (hi - lo - 6)) / 12, ys: number[] = [];
    main.forEach((p, i) => { const q = main[(i + 1) % main.length]; if ((p[0] - x) * (q[0] - x) < 0) ys.push(p[1] + ((x - p[0]) / (q[0] - p[0])) * (q[1] - p[1])); });
    return [x, (Math.min(...ys) + Math.max(...ys)) / 2];
  });
  const soft = mids.map((p, k) => (k && k < 12 ? [p[0], (mids[k - 1][1] + 2 * p[1] + mids[k + 1][1]) / 4] : p));
  let d = `M${soft[0][0] - 20} ${n1(soft[0][1] + 10)}L${n1(soft[0][0])} ${n1(soft[0][1])}`;
  for (let k = 1; k < 12; k++) d += `Q${n1(soft[k][0])} ${n1(soft[k][1])} ${n1((soft[k][0] + soft[k + 1][0]) / 2)} ${n1((soft[k][1] + soft[k + 1][1]) / 2)}`;
  return { d: `${d}L${n1(soft[12][0] + 20)} ${n1(soft[12][1])}`, at: (t: number) => soft[Math.round(t * 12)] };
};
const flagIsland = (isle: string) => {
  const s = spine(isle), [ax, ay] = s.at(4 / 12), [sx, sy] = s.at(1 / 12);
  return `<clipPath id="isle-c"><path d="${isle}"/></clipPath><g clip-path="url(#isle-c)"><rect x="-20" y="-20" width="360" height="160" fill="#0A3A9E"/><path d="${s.d}" fill="none" stroke="#fff" stroke-width="21"/><path d="${s.d}" fill="none" stroke="#0A3A9E" stroke-width="7"/><path d="M-20 -30H${n1(ax - 34)}L${n1(ax)} ${n1(ay)}L${n1(ax - 34)} 90H-20Z" fill="#CF1B2B"/></g><polygon points="${star(sx + 6, sy - 3, 7.6)}" fill="#fff"/>`;
};

/** F-35 z góry w szarości: panele, dwa stateczniki, kokarda na skrzydłach i mała flaga na ogonie */
const greyJet = (path: string, o: { x: number; y: number; rot: number; s: number; ink: string; body?: string; dark?: string; light?: string }) => {
  const { body = '#A9B2C3', dark = '#7E899F', light = '#CDD4E0' } = o;
  const roundel = (y: number) => `<g transform="translate(17 ${y}) rotate(90)"><rect x="-10.5" y="-2.6" width="21" height="5.2" fill="#fff" stroke="#22386F" stroke-width="1"/><path d="M-10.5 0H10.5" stroke="#C8323F" stroke-width="1.5"/><circle r="5.4" fill="#22386F"/><polygon points="${star(0, 0, 5)}" fill="#fff"/></g>`;
  const flag = `<g transform="translate(-19 -28.5) rotate(8)"><rect width="9" height="6" fill="#fff"/><path d="M0 .6H9M0 2.4H9M0 4.2H9M0 5.7H9" stroke="#C8323F" stroke-width=".9"/><rect width="4" height="3.2" fill="#22386F"/></g>`;
  const half = (k: number) => `<g transform="scale(1 ${k})"><path d="M62 12L55 14L27 49H17L10 17L24 12Z" fill="${light}" opacity="${k < 0 ? 0.75 : 0}"/><path d="M57 9L24 11L-8 9" fill="none" stroke="${dark}" stroke-width="1.6"/><path d="M50 15L22 44M12 20L36 22M14 34L32 34" stroke="${dark}" stroke-width="1.1" fill="none"/><path d="M-2 9L-16 17L-21 15.5L-13 8Z" fill="${dark}" stroke="${o.ink}" stroke-width="1.3" stroke-linejoin="round"/><path d="M58 8L44 11V7L56 5Z" fill="${dark}"/></g>`;
  return `<g transform="translate(${o.x} ${o.y}) rotate(${o.rot}) scale(${o.s})"><path d="M-24 -4L-44 0L-24 4Z" fill="#FFB45C"/><path d="M-24 -2.4L-34 0L-24 2.4Z" fill="#FFF0C0"/><clipPath id="f35"><path d="${path}"/></clipPath><path d="${path}" fill="${body}"/><g clip-path="url(#f35)">${half(1)}${half(-1)}<path d="M100 0L30 -1.4H-24V1.4H30Z" fill="${light}"/>${roundel(-31)}${roundel(31)}${flag}</g><path d="${path}" fill="none" stroke="${o.ink}" stroke-width="2.4" stroke-linejoin="round"/><rect x="-26" y="-4" width="6" height="8" rx="1.5" fill="${o.ink}"/><path d="M86 0Q78 -5 66 -3.6Q62 0 66 3.6Q78 5 86 0Z" fill="#FFC95E" stroke="${o.ink}" stroke-width="1.4"/><path d="M80 -1.6Q74 -3 69 -2" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>`;
};

/** korona palmy */
const crown = (len = 78) => {
  // liść: łuk z ząbkami od spodu
  const leaf = (rot: number, l: number) => `<path transform="rotate(${rot})" d="M0 0Q${l * 0.45} ${-l * 0.36} ${l} ${l * 0.1}L${l * 0.8} ${l * 0.06}L${l * 0.76} ${l * 0.17}L${l * 0.6} ${l * 0.0}L${l * 0.52} ${l * 0.12}L${l * 0.38} ${-l * 0.05}L${l * 0.28} ${l * 0.07}Z"/>`;
  const side = `${leaf(-8, len)}${leaf(-48, len - 8)}${leaf(28, len - 12)}`;
  return `${side}<g transform="scale(-1 1)">${side}</g><circle r="7"/>`;
};
const palm = (x: number, y: number, s: number, lean: number, fill: string) => {
  const tx = lean, ty = -150;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><path d="M-7 0Q${lean * 0.15 - 4} -80 ${tx - 4} ${ty}L${tx + 4} ${ty}Q${lean * 0.15 + 8} -80 9 0Z"/><g transform="translate(${tx} ${ty})">${crown()}</g></g>`;
};

const HALF: [number, number][] = [[100, 0], [86, -4], [72, -7], [62, -12], [55, -14], [27, -49], [17, -49], [10, -17], [2, -15], [-12, -34], [-22, -34], [-20, -11], [-24, -5]];
const jetPath = `M${[...HALF, ...HALF.slice(1).reverse().map(([x, y]) => [x, -y])].map((p) => p.join(' ')).join('L')}Z`;

/** gwiazda na znaczku o HIV */
const STAR = star(42, 44, 34, 13);
/** auto z Hawany; `px` — długość */
const CAR_H = 66;
const car = (px: number, color: string, scale = 1): Node => {
  const w = Math.round(px / scale);
  const roofEnd = w - 100, roof = 58;
  const pillars = Math.max(1, Math.round((roofEnd - roof - 44) / 84));
  const x0 = roof + 20, x1 = roofEnd - 18, pw = (x1 - x0) / pillars;
  const windows = Array.from({ length: pillars }, (_, k) => {
    const a = x0 + k * pw + (k ? 3 : 0), b = x0 + (k + 1) * pw - (k < pillars - 1 ? 3 : 0);
    return `<path d="M${n1(a - (k ? 0 : 9))} 23L${n1(a + (k ? 0 : 4))} 8H${n1(b - (k < pillars - 1 ? 0 : 2))}L${n1(b + (k < pillars - 1 ? 0 : 10))} 23Z" fill="${K.cream}"/>`;
  }).join('');
  const wheel = (x: number) => `<circle cx="${x}" cy="52" r="13.5" fill="${K.ink}"/><circle cx="${x}" cy="52" r="8.6" fill="${K.cream}"/><circle cx="${x}" cy="52" r="4" fill="${K.ink}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CAR_H}" viewBox="0 0 ${w} ${CAR_H}"><path d="M${roof} 26Q${roof + 10} 3 ${roof + 32} 2H${roofEnd - 30}Q${roofEnd - 10} 3 ${roofEnd + 4} 26Z" fill="${color}"/>${windows}<path d="M3 52V36Q2 24 8 12Q22 22 44 25H${w - 34}Q${w - 8} 26 ${w - 3} 38V52Z" fill="${color}"/><path d="M14 34H${w - 74}L${w - 88} 40H14Z" fill="${K.cream}"/><rect x="0" y="43" width="24" height="7" rx="3.5" fill="${K.ink}"/><rect x="${w - 24}" y="43" width="24" height="7" rx="3.5" fill="${K.ink}"/><circle cx="${w - 13}" cy="34" r="5" fill="${K.sun2}" stroke="${K.ink}" stroke-width="1.6"/><path d="M5 25L10 20V30Z" fill="${K.sun2}"/>${wheel(52)}${wheel(w - 52)}</svg>`;
  return h('img', { src: svgUri(svg), width: px, height: CAR_H * scale });
};

/** kontur Kuby (Natural Earth 1:50 mln) */
const isle = 'M85.1 0.8L92.4 2.2L98.3 1.8L101.2 1.0L100.9 1.9L103.5 3.9L104.4 4.1L108.3 3.0L118.2 2.6L119.3 3.2L121.0 5.2L123.6 6.5L126.2 7.4L129.0 7.7L131.7 7.2L134.3 7.5L137.5 9.4L138.5 9.6L141.4 9.1L140.5 10.9L145.4 13.4L149.0 18.4L151.5 20.4L154.3 22.3L156.6 23.5L159.2 24.1L167.0 23.9L168.9 24.0L170.5 24.7L172.1 25.0L173.0 24.7L188.2 32.5L193.0 36.6L196.0 38.7L202.3 41.8L204.9 42.5L206.2 42.1L206.0 41.4L204.1 39.7L203.8 39.1L206.2 39.6L210.6 43.1L211.7 44.4L213.9 45.6L216.1 46.5L215.0 47.8L213.3 48.0L209.9 47.4L212.6 49.6L213.0 51.3L214.3 51.4L216.2 49.6L217.3 48.1L222.1 52.0L224.7 53.8L224.0 54.8L223.8 55.9L226.7 54.9L227.7 55.0L228.8 55.6L229.9 57.2L232.6 57.6L235.3 57.6L240.8 59.0L246.0 61.8L250.8 62.4L255.7 62.5L258.2 63.9L259.3 65.9L258.1 67.4L257.4 68.8L259.2 70.7L255.3 71.4L254.7 72.5L254.9 73.7L255.7 74.4L258.0 73.8L261.3 74.3L266.5 74.8L270.0 74.4L277.0 75.6L279.2 76.3L283.4 78.6L285.3 80.1L289.5 84.3L293.1 85.9L296.2 86.3L297.3 86.0L298.3 86.5L299.1 87.0L300.0 88.9L299.5 90.8L297.8 92.3L296.8 93.4L292.3 93.6L286.1 94.1L280.1 95.8L277.2 97.1L275.8 98.0L272.7 98.8L272.4 98.1L272.5 97.2L271.7 95.6L271.0 97.0L269.8 98.1L267.8 99.0L260.5 99.1L257.6 97.9L254.6 97.0L243.6 96.1L241.0 96.2L233.6 97.1L226.2 97.6L223.2 98.2L220.1 99.0L214.2 99.0L207.2 100.0L200.1 100.2L204.6 93.4L214.1 86.8L215.9 85.4L217.2 83.6L217.5 82.2L217.1 81.1L214.8 79.0L214.4 77.5L213.7 76.5L210.4 75.6L207.1 75.1L203.6 75.1L196.2 74.4L192.3 74.3L188.9 72.9L183.4 68.0L180.9 66.6L179.5 65.5L178.5 64.2L177.2 56.9L176.1 53.4L174.4 50.3L171.9 48.0L169.2 47.2L159.0 49.2L156.6 48.9L154.3 48.2L138.9 43.5L132.5 40.9L129.9 39.6L127.7 37.8L125.4 34.7L122.8 32.0L122.9 33.1L122.5 33.8L109.5 34.2L107.5 33.5L106.2 32.8L105.2 31.7L104.5 29.5L103.3 27.7L102.9 29.7L102.3 31.5L100.5 32.5L98.6 32.6L96.2 30.2L85.7 29.7L84.8 29.3L81.3 27.0L78.4 24.1L81.3 23.1L87.3 21.7L88.7 20.8L89.4 19.7L88.9 18.0L87.7 16.7L86.4 16.0L85.1 15.6L83.3 15.4L60.0 15.1L58.6 16.0L56.5 17.9L52.4 20.3L49.7 22.8L48.7 24.1L47.4 25.1L44.5 26.6L42.1 29.1L39.1 30.1L37.5 29.5L35.9 29.5L34.7 30.1L33.5 30.3L27.5 30.6L26.6 31.3L25.8 33.0L24.8 36.4L23.9 37.5L20.9 37.9L18.0 38.8L12.2 42.0L10.7 42.5L11.1 40.1L10.8 37.8L9.1 37.8L7.3 38.1L5.7 38.8L2.8 40.5L1.4 40.9L0.0 40.0L0.3 38.9L9.9 34.8L11.0 34.5L12.7 34.8L14.3 34.7L15.7 33.5L14.1 28.1L14.7 24.4L16.9 21.5L21.4 17.2L23.5 15.8L45.5 6.7L47.7 6.2L62.0 4.4L64.2 3.8L70.8 1.1L77.7 0.0L85.1 0.8ZM64.9 48.6L62.3 50.2L56.8 52.5L53.8 52.5L50.8 51.7L48.7 49.8L47.5 48.0L47.6 47.1L49.5 48.6L51.1 49.3L52.5 48.8L53.4 48.0L50.4 42.0L50.5 40.8L52.9 37.5L59.5 38.5L60.6 39.0L61.5 41.1L63.0 42.8L64.7 47.1L64.9 48.6ZM174.6 19.2L178.4 19.8L179.8 19.4L181.0 19.3L182.4 19.6L184.3 22.1L182.6 22.4L181.3 22.4L180.3 21.9L176.9 21.8L174.6 21.1L173.4 20.5L172.8 19.7L174.6 19.2ZM201.4 37.2L200.3 38.1L199.0 36.8L198.2 36.6L197.1 36.1L195.0 34.6L194.5 33.1L196.2 33.0L198.5 33.3L202.4 34.1L202.1 35.9L201.4 37.2ZM191.4 27.2L190.9 27.7L189.4 26.6L187.2 26.1L185.9 24.3L184.7 23.7L184.6 23.0L186.6 22.6L188.0 22.8L189.6 24.1L190.5 26.6L191.4 27.2ZM195.6 31.9L194.6 32.0L191.9 30.8L191.0 29.7L192.0 28.3L192.2 26.8L192.6 26.7L193.0 28.5L195.2 29.3L195.3 29.7L196.6 31.3L195.6 31.9Z';

const RED = '#D2483C', BLUE = '#2B56A8', WHITE = '#FFFDF7';
/** pole danych: te same wymiary w pionie i (pomniejszone) w poziomie */
const CW = 928, CH = 714;

/** znaczek: ząbki to półkola wycięte z krawędzi */
const perf = (w: number, ht: number, want = 13, r = 4) => {
  const side = (len: number, dir: [number, number]) => {
    const n = Math.round(len / want), st = len / n, g = st / 2 - r;
    return Array.from({ length: n }, () => `l${n1(dir[0] * g)} ${n1(dir[1] * g)}a${r} ${r} 0 0 0 ${n1(dir[0] * 2 * r)} ${n1(dir[1] * 2 * r)}l${n1(dir[0] * g)} ${n1(dir[1] * g)}`).join('');
  };
  return `M0 0${side(w, [1, 0])}${side(ht, [0, 1])}${side(w, [-1, 0])}${side(ht, [0, -1])}Z`;
};
const stamp = (x: number, y: number, w: number, ht: number, art: string, rot = 0, id = 's') => {
  const p = perf(w, ht);
  return `<g transform="translate(${x} ${y}) rotate(${rot} ${w / 2} ${ht / 2})"><path d="${p}" transform="translate(4 6)" fill="${K.ink}" opacity=".2"/><path d="${p}" fill="${WHITE}"/><clipPath id="${id}"><rect x="14" y="14" width="${w - 28}" height="${ht - 28}"/></clipPath><g clip-path="url(#${id})"><g transform="translate(14 14)">${art}</g></g></g>`;
};
/** obwódka koperty lotniczej */
const border = (W: number, H: number, t: number, st: number) => {
  const bars = Array.from({ length: Math.ceil((W + H) / st) + 2 }, (_, k) => `<path d="M${k * st} 0h${st / 2}l-${H} ${H}h-${st / 2}Z" fill="${k % 2 ? RED : BLUE}"/>`).join('');
  return `<clipPath id="rim"><path clip-rule="evenodd" d="M0 0H${W}V${H}H0ZM${t} ${t}V${H - t}H${W - t}V${t}Z"/></clipPath><g clip-path="url(#rim)"><rect width="${W}" height="${H}" fill="${WHITE}"/>${bars}</g>`;
};

/* ---------- Znaczek z easter eggiem i stempel ---------- */
const SW = 318, SH = 238;
const cuba = `<rect width="${SW}" height="${SH}" fill="#5CB9B4"/><circle cx="238" cy="52" r="30" fill="${K.sun2}"/>${Array.from({ length: 9 }, (_, k) => `<path d="M${-20 + (k % 2) * 20} ${96 + k * 14}${'q10 -6 20 0t20 0'.repeat(9)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".38"/>`).join('')}<g transform="translate(18 98) scale(.86)" stroke-linejoin="round"><path d="${isle}" fill="${WHITE}" stroke="${WHITE}" stroke-width="7"/>${flagIsland(isle)}</g>${[[156, 94], [180, 72]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(38)"><path d="M-34 0H-12" stroke="#fff" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M-8 -3H6L13 0L6 3H-8L-12 -7V7Z" fill="${WHITE}" stroke="${K.ink}" stroke-width="1.4"/></g>`).join('') + greyJet(jetPath, { x: 60, y: 46, rot: 20, s: 0.72, ink: K.ink })}`;
/** grupa 340×330: znaczek, a na jego prawym dolnym rogu datownik */
const egg = `${stamp(4, 6, SW, SH, cuba, 3, 'egg')}<g fill="none" stroke="${K.ink}" opacity=".72"><circle cx="270" cy="273" r="60" stroke-width="3"/><circle cx="270" cy="273" r="43" stroke-width="1.8"/><g stroke-width="3.2">${[0, 1, 2, 3].map((k) => `<path d="M${64 + Math.abs(k - 1.5) * 4} ${253 + k * 13}${'q18 -9 36 0t36 0'.repeat(2)}"/>`).join('')}</g></g>`;
const mark = h('div', { style: { flexDirection: 'column', alignItems: 'center', width: 100, fontFamily: MONO, color: K.ink, transform: 'rotate(-12deg)' } },
  h('span', { style: { fontSize: 15, lineHeight: 1.2, letterSpacing: '0.04em' } }, 'HAWANA'), h('span', { style: { fontSize: 13, lineHeight: 1.3 } }, '28.12.26'));

/* ---------- Dane ---------- */
const at = (left: number, top: number, width: number, node: Node) => h('div', { style: { position: 'absolute', left, top, width } }, node);
const big = (text: string, fontSize: number, color: string, extra = {}) => h('span', { style: { fontFamily: POSTER, fontWeight: 900, fontSize, lineHeight: 1, letterSpacing: '-0.02em', color, ...extra } }, typo(text));
const head = (title: string, unit: string, right?: Node): Node => h('div', { style: { width: CW, alignItems: 'baseline', justifyContent: 'space-between' } },
  h('div', { style: { alignItems: 'baseline' } }, big(title, 31, K.ink, { lineHeight: 1.1 }), h('span', { style: { marginLeft: 14, fontFamily: BODY, fontSize: 20, color: K.muted } }, typo(unit))), right);
const GLYPH = {
  plus: `<path d="M20 17H26V24H33V30H26V37H20V30H13V24H20Z" fill="${WHITE}"/>`,
  procent: `<g fill="none" stroke="${WHITE}" stroke-width="4"><circle cx="16" cy="20" r="4.6"/><circle cx="30" cy="34" r="4.6"/><path d="M31 15L15 39" stroke-linecap="round"/></g>`,
  lekarz: `<circle cx="23" cy="19" r="7.6" fill="${WHITE}"/><path d="M8.5 48.5V42Q8.5 30 23 30Q37.5 30 37.5 42V48.5Z" fill="${WHITE}"/><path d="M17.5 31V37Q17.5 42 23 42Q28.5 42 28.5 37V31" fill="none" stroke="${K.ink}" stroke-width="2.4"/><circle cx="23" cy="43" r="2.8" fill="${K.ink}"/>`,
  puls: `<path d="M8 28H15L19.5 17L26 39L30 28H38" fill="none" stroke="${WHITE}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>`,
  strzykawka: `<g transform="translate(23 27) rotate(-45)" stroke="${WHITE}" stroke-linecap="round" fill="none"><rect x="-9" y="-5" width="18" height="10" fill="${WHITE}" stroke-width="1"/><path d="M9 0H18" stroke-width="2.2"/><path d="M-9 0H-16M-16 -5V5M-9.5 -7V7" stroke-width="3"/></g>`,
};
const NAME = 170, NUM = 158, SHAPE = CW - NAME - NUM;
/** trzy kraje zawsze w tej kolejności i w tych kolorach */
const trio = (d: Trio): Row[] => [
  { name: 'Polska', flag: pl, color: K.blue }, { name: 'Kuba', flag: cu, color: K.turq }, { name: 'USA', flag: us, color: K.coral },
].map((c, k) => ({ ...c, v: d.v[k], year: d.year?.[k] }));
/** rząd małych znaczków; ghost dorysowuje puste miejsca do pełnej skali */
const units = (v: number, color: string, n: number, glyph: string, ghost: boolean): Node => {
  const step = Math.min(SHAPE / n, 62), uw = Math.min(50, step - 5), s = uw / 46, uh = 54 * s, ht = Math.ceil(uh + 2);
  const p = perf(46, 54, 7.7, 2.1), cells = Array.from({ length: ghost ? n : Math.ceil(v) }, (_, k) => {
    const part = Math.max(0, Math.min(1, v - k));
    return `<g transform="translate(${n1(k * step)} 1) scale(${s})">${ghost && part < 1 ? `<rect x="2" y="2" width="42" height="50" fill="none" stroke="${K.ink}" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="4 4"/>` : ''}<clipPath id="u${k}"><rect width="${n1(46 * part)}" height="54"/></clipPath><g clip-path="url(#u${k})"><path d="${p}" fill="${WHITE}" stroke="${K.ink}" stroke-opacity=".35"/><rect x="5.5" y="5.5" width="35" height="43" fill="${color}"/>${glyph}</g></g>`;
  }).join('');
  return h('img', { src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${SHAPE}" height="${ht}" viewBox="0 0 ${SHAPE} ${ht}">${cells}</svg>`), width: SHAPE, height: ht });
};
interface Row { name: string; flag: string; v: number; color: string; year?: number }
const flag = (src: string, w = 44) => flagBox(src, w, { ...THEMES.jasny.colors, line: K.ink });
const rows = (data: Row[], o: { n: number; glyph: string; per?: number; ghost?: boolean; text?: (v: number) => string }): Node =>
  h('div', { style: { flexDirection: 'column', width: CW } }, ...data.map((r) => h('div', { style: { alignItems: 'center', height: 78, borderTop: `2px solid ${K.sand}` } },
    h('div', { style: { width: NAME, flexShrink: 0, alignItems: 'center' } }, flag(r.flag),
      h('div', { style: { flexDirection: 'column', marginLeft: 14 } }, h('span', { style: { fontWeight: 600, fontSize: 25, lineHeight: 1.1, color: K.ink } }, r.name),
        !!r.year && h('span', { style: { fontSize: 17, lineHeight: 1.2, color: K.muted } }, String(r.year)))),
    h('div', { style: { width: NUM, flexShrink: 0, justifyContent: 'flex-end', paddingRight: 22 } }, big((o.text ?? ((v) => formatPL(v, 1)))(r.v), 54, r.color)),
    units(r.v / (o.per ?? 1), r.color, o.n, o.glyph, !!o.ghost))));

/* ---------- Koperta ---------- */
interface Letter { art: string; nodes: Node[] }
/** `i.title` i `i.sources` mają ręczne podziały wierszy (\n); w poziomie źródła idą ciągiem */
export function letterLayout(i: Pick<FrameItem, 'title' | 'sources'>, key: LetterKey, f: FormatKey): Node {
  const { art, nodes } = LETTERS[key](), title = i.title.split('\n'), sources = i.sources.split('\n');
  const wide = f === 'poziom', { width: W, height: H } = FORMATS[f], M = wide ? 50 : 76, s = wide ? 0.74 : 1;
  const data = wide ? { x: W - M - CW * s, y: 42 } : { x: M, y: 426 }, e = wide ? { x: 66, y: 262, s: 0.92 } : { x: 688, y: 58, s: 1 };
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${K.cream}"/>${border(W, H, wide ? 18 : 24, wide ? 36 : 46)}<g transform="translate(${e.x} ${e.y}) scale(${e.s})">${egg}</g><g transform="translate(${data.x} ${data.y}) scale(${s})">${art}</g></svg>`;
  const size = wide ? 37 : 64;
  return h('div', { style: { position: 'relative', width: W, height: H, fontFamily: BODY } },
    h('img', { src: svgUri(bg), width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } }),
    at(M, wide ? 42 : 66, 400, logo({ ...THEMES.jasny.colors, ink: K.ink })),
    at(M, wide ? 92 : 122, wide ? 400 : 640, h('div', { style: { flexDirection: 'column' } }, ...title.map((t) => big(t, size, K.ink, { lineHeight: wide ? 1.06 : 1.02, letterSpacing: '-0.025em' })))),
    h('div', { style: { position: 'absolute', left: e.x + 220 * e.s, top: e.y + 254 * e.s, width: 100, transform: `scale(${e.s})`, transformOrigin: '0 0' } }, mark),
    h('div', { style: { position: 'absolute', left: data.x, top: data.y, width: CW, height: CH, transform: `scale(${s})`, transformOrigin: '0 0' } }, ...nodes),
    at(M, wide ? 582 : 1176, W - 2 * M, h('div', { style: { alignItems: 'center', fontFamily: MONO, color: K.ink } }, qr(new URL('/media/', import.meta.env.SITE).href, wide ? 48 : 88, true),
      h('div', { style: { flexDirection: 'column', marginLeft: wide ? 16 : 22 } },
        h('div', { style: { alignItems: 'center' } }, h('span', { style: { fontSize: wide ? 14 : 18, marginRight: 28 } }, 'zarobkilekarzy.pl/media'), h('div', { style: { marginTop: wide ? 2 : 0 } }, followX(K, wide ? 13 : 16, site.twitter))),
        ...(wide ? [sources.join(' ')] : sources).map((t, k) => h('span', { style: { marginTop: k ? 0 : wide ? 7 : 10, fontSize: wide ? 12 : 14, lineHeight: 1.35, color: K.muted } }, typo(t)))))));
}

const GAP = 20, TW = Math.floor((CW - 2 * GAP) / 3), PW = TW - 28, X = (k: number) => k * (TW + GAP);
/** kolory małych i dużych znaczków muszą się zgadzać: Polska, Kuba, USA */
const SKIN = [{ bg: K.blue, ink: '#fff' }, { bg: K.turq, ink: '#fff' }, { bg: '#EE9C86', ink: K.ink }];
const text = (t: string, fontSize: number, color: string, extra = {}) => h('span', { style: { fontWeight: 600, fontSize, lineHeight: 1.25, color, ...extra } }, typo(t));
const country = (name: string, src: string, color: string): Node => h('div', { style: { alignItems: 'center' } }, flag(src, 40), text(name, 25, color, { marginLeft: 12 }));

/* ---------- 1. Wydatki i zgony niemowląt ---------- */
const spending = (): Letter => {
  const TH = 344, PH = TH - 28, infants = trio(INFANT_DEATHS), most = Math.max(...INFANT_DEATHS.v), track = PW - 44;
  const cot = (k: number, v: number) => {
    const { bg, ink } = SKIN[k], cx = PW / 2, y = PH - 62;
    const night = [[22, 150], [44, 178], [28, 208], [54, 130], [246, 144], [222, 172], [242, 206], [212, 128]].map(([sx, sy], j) => `<circle cx="${sx}" cy="${sy}" r="${j % 3 ? 1.8 : 2.8}" fill="${WHITE}" opacity=".7"/>`).join('');
    return `<rect width="${PW}" height="${PH}" fill="${bg}"/>${night}<g stroke="${K.ink}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path d="M${cx - 62} ${y}Q${cx} ${y + 24} ${cx + 62} ${y}" fill="none" stroke-width="6"/><path d="M${cx - 42} ${y - 14}L${cx - 46} ${y + 6}M${cx + 42} ${y - 14}L${cx + 46} ${y + 6}" stroke-width="5"/><path d="M${cx - 60} ${y - 52}H${cx + 60}L${cx + 48} ${y - 8}H${cx - 48}Z" fill="${WHITE}"/><path d="M${cx - 60} ${y - 52}Q${cx - 62} ${y - 104} ${cx - 8} ${y - 104}Q${cx - 26} ${y - 84} ${cx - 22} ${y - 52}Z" fill="${K.sun2}"/><circle cx="${cx - 8}" cy="${y - 59}" r="11" fill="#D9A078"/><path d="M${cx + 2} ${y - 52}Q${cx + 8} ${y - 68} ${cx + 30} ${y - 64}Q${cx + 54} ${y - 62} ${cx + 58} ${y - 52}Z" fill="${K.sun2}"/><path d="M${cx - 34} ${y - 46}L${cx - 30} ${y - 12}M${cx - 12} ${y - 46}L${cx - 11} ${y - 12}M${cx + 12} ${y - 46}L${cx + 11} ${y - 12}M${cx + 34} ${y - 46}L${cx + 30} ${y - 12}" stroke-width="2"/></g><rect x="22" y="${PH - 28}" width="${track}" height="12" fill="${ink}" opacity=".22"/><rect x="22" y="${PH - 28}" width="${n1((v / most) * track)}" height="12" fill="${ink}"/>`;
  };
  return { art: infants.map((r, k) => stamp(X(k), 334, TW, TH, cot(k, r.v), 0, `d${k}`)).join(''),
    nodes: [at(0, 0, CW, head('Wydatki na zdrowie', 'procent PKB, 2024, jeden znaczek = 1% PKB')), at(0, 43, CW, rows(trio(SPENDING), { n: 18, glyph: GLYPH.procent })),
      at(0, 288, CW, head('Zgony niemowląt', 'na 1000 żywych urodzeń, 2024')),
      ...infants.map((r, k) => at(X(k), 334 + 30, TW, h('div', { style: { flexDirection: 'column', alignItems: 'center', width: TW } }, country(r.name, r.flag, SKIN[k].ink), big(formatPL(r.v, 1), 66, SKIN[k].ink, { marginTop: 6 })))),
      at(0, 693, CW, h('span', { style: { fontSize: 18, lineHeight: 1.2, color: K.muted } }, typo(`Kuba: w 2025 r. już ${formatPL(INFANT_DEATHS_CUBA_2025, 1)} według ministerstwa zdrowia Kuby`)))] };
};

/* ---------- 2. Lekarze ---------- */
const doctors = (): Letter => {
  const LAST = DATA[DATA.length - 1][0], Y = 46, SHT = 346, pad = 7, cw = (CW - 2 * pad) / DATA.length, ground = Y + SHT - 50, k0 = 196 / Math.max(...DATA.map((d) => d[1]));
  const left = (k: number) => pad + cw * k, x = (k: number) => left(k + 0.5), ty = (v: number) => ground - v * k0, strong = (y: number) => y === PEAK || y === LAST;
  const cells = DATA.map(([y, d], k) => {
    const t = ty(d), m = n1((ground + t) / 2), c = x(k), hot = y > PEAK;
    return `<rect x="${n1(left(k) + 7)}" y="${Y + 13}" width="${n1(cw - 14)}" height="${SHT - 26}" fill="${hot ? '#F8DCC6' : '#D3E8E0'}"/><rect x="${n1(left(k) + 7)}" y="${ground}" width="${n1(cw - 14)}" height="${Y + SHT - 13 - ground}" fill="${hot ? K.orange : K.turq}"/><g fill="${hot ? K.orange : K.turq}"><path d="M${n1(c - 5)} ${ground}Q${n1(c - 1.5)} ${m} ${n1(c - 2.6)} ${n1(t)}H${n1(c + 2.6)}Q${n1(c + 5)} ${m} ${n1(c + 7)} ${ground}Z"/><g transform="translate(${n1(c)} ${n1(t)}) scale(.4)">${crown(80)}</g></g>`;
  }).join('');
  const holes = DATA.slice(1).map((_, k) => Array.from({ length: Math.floor(SHT / 12) - 1 }, (_, j) => `<circle cx="${n1(left(k + 1))}" cy="${Y + 13 + j * 12}" r="2.7"/>`).join('')).join('');
  const p = perf(CW, SHT), one = (v: number) => DATA.find((d) => d[0] === v)![1];
  const label = (k: number, top: number, t: string, size: number, color: string, heavy = false) => h('div', { style: { position: 'absolute', left: Math.round(x(k) - 45), top: Math.round(top), width: 90, justifyContent: 'center' } }, heavy ? big(t, size, color) : text(t, size, color, { lineHeight: 1 }));
  return { art: `<path d="${p}" transform="translate(4 ${Y + 6})" fill="${K.ink}" opacity=".2"/><path d="${p}" transform="translate(0 ${Y})" fill="${WHITE}"/>${cells}<g fill="${K.sand}">${holes}</g>`,
    nodes: [at(0, 0, CW, head('Lekarze na Kubie', 'w tysiącach', h('div', { style: { alignItems: 'baseline' } }, big(`−${formatPL((1 - one(LAST) / one(PEAK)) * 100, 1)}%`, 38, K.orange), h('span', { style: { marginLeft: 10, fontSize: 20, color: K.muted } }, typo(`od ${PEAK} r.`))))),
      ...DATA.map(([y, d], k) => label(k, ty(d) - (strong(y) ? 56 : 51), formatPL(d / 1000, 1), strong(y) ? 24 : 20, K.ink, strong(y))),
      ...DATA.map(([y], k) => label(k, ground + 11, String(y), 19, '#fff')),
      at(0, 416, CW, head('Lekarze na 1000 mieszkańców', 'jeden znaczek = jeden lekarz')), at(0, 459, CW, rows(trio(DOCTORS), { n: 8, glyph: GLYPH.lekarz }))] };
};

/* ---------- 3. Mocne strony ---------- */
const strengths = (): Letter => {
  const access = trio(ACCESS), TH = 206, PH = TH - 28, YS = 334, YW = 588, HW = 126, heart = 'M0 48C-42 18 -52 0 -52 -18C-52 -36 -40 -48 -25 -48C-13 -48 -5 -41 0 -31C5 -41 13 -48 25 -48C40 -48 52 -36 52 -18C52 0 42 18 0 48Z';
  const love = (k: number, v: number) => `<rect width="${PW}" height="${PH}" fill="${SKIN[k].bg}"/><g transform="translate(76 112)"><path d="${heart}" fill="${WHITE}" opacity=".3"/><clipPath id="hp${k}"><rect x="-60" y="${n1(48 - (v / 100) * 96)}" width="120" height="100"/></clipPath><path d="${heart}" fill="${WHITE}" clip-path="url(#hp${k})"/><path d="${heart}" fill="none" stroke="${K.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-50 -2H-22L-13 -20L0 18L10 -8L15 -2H50" fill="none" stroke="${SKIN[k].bg}" stroke-width="5" stroke-linejoin="round"/></g>`;
  const pw = CW - 28, ph = HW - 28;
  const mother = `<rect width="${pw}" height="${ph}" fill="${K.turq}"/><circle cx="66" cy="${ph}" r="62" fill="#0E5A5E"/><g stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><path d="M30 ${ph + 4}V70Q32 48 58 48Q86 48 90 72V${ph + 4}Z" fill="${RED}"/><path d="M52 40H66V54Q59 60 52 54Z" fill="#C98A5E"/><circle cx="59" cy="9" r="8" fill="${K.ink}"/><circle cx="59" cy="30" r="16" fill="#C98A5E"/><path d="M42 32Q40 12 59 12Q78 12 76 32Q70 22 60 21Q48 22 42 32Z" fill="${K.ink}"/><path d="M52 82Q56 64 78 66Q100 68 100 84Q96 ${ph - 2} 74 ${ph - 2}Q54 ${ph - 2} 52 82Z" fill="${WHITE}"/><circle cx="88" cy="68" r="10" fill="#D9A078"/></g><g transform="translate(${pw - 74} 14) scale(.8)"><polygon points="${STAR}" fill="${K.sun2}"/></g>`;
  return { art: access.map((r, k) => stamp(X(k), YS, TW, TH, love(k, r.v), 0, `d${k}`)).join('') + stamp(0, YW, CW, HW, mother, 0, 'hiv'),
    nodes: [at(0, 0, CW, head('Szczepienie na odrę', 'dzieci po drugiej dawce, 2025, jeden znaczek = 10%')), at(0, 43, CW, rows(trio(MEASLES), { n: 10, per: 10, ghost: true, glyph: GLYPH.strzykawka, text: (v) => `${v}%` })),
      at(0, 288, CW, head('Dostęp do podstawowej opieki', 'wskaźnik WHO, od 0 do 100, 2023')),
      ...access.map((r, k) => at(X(k) + 32, YS + 26, TW - 40, country(r.name, r.flag, SKIN[k].ink))), ...access.map((r, k) => at(X(k) + 160, YS + 88, 120, big(String(r.v), 78, SKIN[k].ink))),
      at(0, 556, CW, h('span', { style: { fontSize: 18, lineHeight: 1.2, color: K.muted } }, typo('W 2025 r. minister zdrowia Kuby przyznał: dostępnych jest tylko 30% podstawowych leków'))),
      at(140, YW + 36, 150, big('2015', 56, '#fff')), at(290, YW + 35, 560, h('div', { style: { flexDirection: 'column' } }, ...['Pierwszy kraj, w którym WHO potwierdziła wyeliminowanie', 'przenoszenia HIV i kiły z matki na dziecko'].map((t) => text(t, 19.5, '#fff', { lineHeight: 1.4, whiteSpace: 'nowrap' }))))] };
};

/* ---------- 4. Lekarz rodzinny ---------- */
const TH4 = 376, PH = TH4 - 28, Y4 = 338;
const facade = (x: number, w: number, ht: number, fill: string) => `<g transform="translate(${x} ${PH - 26 - ht})"><rect width="${w}" height="${ht + 1}" fill="${fill}"/><rect x="-3" y="-6" width="${w + 6}" height="7" fill="${K.ink}"/>${Array.from({ length: Math.floor((ht - 14) / 27) * 2 }, (_, k) => `<path transform="translate(${k % 2 ? w - 22 : 8} ${10 + Math.floor(k / 2) * 27})" d="M0 18V6Q0 0 7 0Q14 0 14 6V18Z" fill="${K.sun2}" stroke="${K.ink}" stroke-width="1.8"/>`).join('')}</g>`;
const doc = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0V-34Q-22 -54 0 -54Q22 -54 22 -34V0Z" fill="${WHITE}" stroke="${K.ink}" stroke-width="2.6"/><circle cy="-71" r="16" fill="#C98A5E" stroke="${K.ink}" stroke-width="2.6"/><path d="M-16 -74Q-15 -90 0 -90Q15 -90 16 -74Q6 -82 -16 -74Z" fill="${K.ink}"/><path d="M0 -52V0" stroke="${K.ink}" stroke-width="2"/><path d="M-10 -52V-38Q-10 -28 -1 -28Q8 -28 8 -38V-52" fill="none" stroke="${RED}" stroke-width="3.4"/><circle cx="-1" cy="-25" r="4" fill="${K.sun2}" stroke="${K.ink}" stroke-width="1.6"/><g transform="translate(18 -22) scale(.6)"><path d="M13 14V8Q13 3 18 3H26Q31 3 31 8V14" fill="none" stroke="${K.ink}" stroke-width="4"/><path d="M6 13H38L43 41Q43 44 40 44H4Q1 44 1 41Z" fill="${RED}" stroke="${K.ink}" stroke-width="3"/><path d="M19.4 24H24.6V29H29.6V34H24.6V39H19.4V34H14.4V29H19.4Z" fill="#fff"/></g></g>`;
const ground = (fill: string) => `<rect y="${PH - 26}" width="${PW}" height="26" fill="${fill}"/><path d="M0 ${PH - 26}H${PW}" stroke="${K.ink}" stroke-width="2.6"/>`;
const ART = [
  `<rect width="${PW}" height="${PH}" fill="${K.turq}"/>${facade(-14, 52, 92, '#E9836B')}${facade(42, 50, 66, '#F3C45E')}${facade(PW - 92, 48, 74, '#7FC4BE')}${facade(PW - 38, 52, 100, '#EFA9A0')}${ground('#0E5A5E')}${doc(PW / 2, PH - 10, 1.12)}`,
  `<rect width="${PW}" height="${PH}" fill="${K.sun2}"/><circle cx="${PW - 50}" cy="${PH - 92}" r="24" fill="#fff" opacity=".6"/><path d="M0 ${PH - 26}V${PH - 60}Q50 ${PH - 96} 104 ${PH - 62}Q160 ${PH - 94} ${PW} ${PH - 54}V${PH - 26}Z" fill="#D99A2B" opacity=".7"/>${palm(36, PH - 24, 0.62, 12, K.ink)}${palm(PW - 26, PH - 24, 0.5, -10, K.ink)}${ground('#B87B22')}<path d="M8 ${PH - 11}H${PW}" stroke="#fff" stroke-width="3" stroke-dasharray="20 14"/>`,
  `<rect width="${PW}" height="${PH}" fill="#EE9C86"/><g transform="translate(18 ${PH - 122})"><rect width="62" height="62" fill="${K.ink}" stroke="${WHITE}" stroke-width="5"/><circle cx="40" cy="22" r="10" fill="${K.sun2}"/><circle cx="35" cy="19" r="9" fill="${K.ink}"/><path d="M31 0V62M0 34H62" stroke="${WHITE}" stroke-width="3"/></g>${ground('#A8412F')}<g transform="translate(74 ${PH - 26})" stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><path d="M0 0V-62M158 0V-40" stroke-width="7" stroke-linecap="round"/><rect x="2" y="-26" width="156" height="14" fill="${WHITE}"/><path d="M6 -26V-40Q6 -46 14 -46H40Q46 -46 46 -40V-26Z" fill="${WHITE}"/><circle cx="36" cy="-52" r="13" fill="#C98A5E"/><path d="M24 -56Q26 -68 38 -66Q48 -65 49 -55Q38 -60 24 -56Z" fill="${K.ink}" stroke="none"/><path d="M48 -26V-38Q50 -48 66 -48H140Q156 -48 158 -26Z" fill="${K.turq}"/><path d="M74 -48L66 -26M100 -48L94 -26M126 -48L122 -26" stroke="#fff" stroke-width="3"/></g><g transform="translate(${PW - 24} ${PH - 26})" stroke="${K.ink}" stroke-width="3" fill="none"><path d="M0 0V-112H-20V-104"/><rect x="-28" y="-104" width="16" height="24" rx="4" fill="${WHITE}"/><path d="M-20 -80Q-22 -58 -44 -50" stroke-width="2"/></g>`,
];
const INK = ['#fff', K.ink, K.ink];
const HOME_CUBA = [
  { big: formatPL(Math.round(FAMILY_DOCTOR.peoplePerDoctor)), text: ['mieszkańców', 'na jednego lekarza', 'rodzinnego'] },
  { big: `${formatPL(FAMILY_DOCTOR.fieldVisits / 1e6, 1)} mln`, text: ['wizyt lekarzy', 'rodzinnych', 'poza gabinetem'] },
  { big: `${formatPL(Math.round(FAMILY_DOCTOR.homeAdmissions / 1000))} tys.`, text: ['razy pacjenta', 'przyjęto na leczenie', 'we własnym domu'] },
];
const home = (): Letter => ({ art: ART.map((a, k) => stamp(X(k), Y4, TW, TH4, a, 0, `d${k}`)).join(''),
  nodes: [at(0, 0, CW, head('Wizyty u lekarza', 'na mieszkańca w roku, jeden znaczek = jedna wizyta')), at(0, 43, CW, rows(trio(VISITS), { n: 11, glyph: GLYPH.plus })),
    at(0, 290, CW, head('Lekarz rodzinny na Kubie', '2025')), at(X(1) + 62, Y4 + TH4 - 96, 170, car(168, RED, 0.8)),
    ...HOME_CUBA.map((o, k) => at(X(k), Y4 + 32, TW, h('div', { style: { flexDirection: 'column', alignItems: 'center', width: TW } }, big(o.big, 52, INK[k], { marginBottom: 9 }), ...o.text.map((t) => text(t, 22, INK[k])))))] });

/* ---------- 5. SOR ---------- */
const ER_CUBA = [
  { big: `${EMERGENCY_CUBA.outsideHospitals}%`, text: ['nagłych wizyt', 'przyjmują', 'przychodnie'] },
  { big: `${formatPL(EMERGENCY_CUBA.visits, 1)} mln`, text: ['nagłych wizyt w roku,', 'w 2012 r. było ich', `${formatPL(EMERGENCY_CUBA.visits2012, 1)} mln`] },
  { big: String(EMERGENCY_CUBA.intensiveUnits), text: ['punktów intensywnej', 'opieki poza', 'szpitalami'] },
];
/** nie czerwony na białym: znak Czerwonego Krzyża jest chroniony */
const cross = (x: number, y: number, s: number, fill: string) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-4 -12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z" fill="${fill}"/>`;
const ER_ART = [
  `<rect width="${PW}" height="${PH}" fill="${K.turq}"/>${palm(30, PH - 24, 0.56, 10, K.ink)}<g stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><rect x="62" y="${PH - 112}" width="150" height="86" fill="#F3C45E"/><rect x="54" y="${PH - 121}" width="166" height="11" fill="${WHITE}"/><rect x="108" y="${PH - 150}" width="58" height="40" fill="${WHITE}"/><path d="M118 ${PH - 26}V${PH - 62}Q118 ${PH - 78} 137 ${PH - 78}Q156 ${PH - 78} 156 ${PH - 62}V${PH - 26}Z" fill="${K.ink}"/>${[74, 94, 168, 188].map((x) => `<path d="M${x} ${PH - 52}V${PH - 80}Q${x} ${PH - 88} ${x + 6} ${PH - 88}Q${x + 13} ${PH - 88} ${x + 13} ${PH - 80}V${PH - 52}Z" fill="${WHITE}"/>`).join('')}</g>${cross(137, PH - 131, 1.15, K.turq)}${ground('#0E5A5E')}<path d="M137 ${PH - 26}V${PH - 60}" stroke="#F3C45E" stroke-width="2"/>`,
  `<rect width="${PW}" height="${PH}" fill="${K.sun2}"/><path d="M0 ${PH - 26}V${PH - 58}Q60 ${PH - 92} 120 ${PH - 60}Q190 ${PH - 98} ${PW} ${PH - 56}V${PH - 26}Z" fill="#D99A2B" opacity=".7"/>${palm(PW - 24, PH - 24, 0.56, -10, K.ink)}${ground('#B87B22')}<path d="M8 ${PH - 11}H${PW}" stroke="#fff" stroke-width="3" stroke-dasharray="20 14"/><g transform="translate(38 ${PH - 100})" stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><path d="M56 0V-10H72V0Z" fill="${RED}"/><path d="M0 68V8Q0 0 8 0H104Q110 0 114 6L130 34L154 40Q162 42 162 50V68Z" fill="${WHITE}"/><path d="M88 34V10H102Q106 10 108 14L119 34Z" fill="#8CCBD0"/><path d="M0 46H162V56H0Z" fill="${RED}" stroke="none"/><path d="M78 0V68" /><circle cx="34" cy="70" r="14" fill="${K.ink}"/><circle cx="34" cy="70" r="5.5" fill="${WHITE}"/><circle cx="126" cy="70" r="14" fill="${K.ink}"/><circle cx="126" cy="70" r="5.5" fill="${WHITE}"/><circle cx="157" cy="50" r="4" fill="${K.sun2}"/></g>${cross(77, PH - 78, 0.95, K.turq)}<g stroke="${RED}" stroke-width="3" stroke-linecap="round"><path d="M102 ${PH - 122}V${PH - 132}M86 ${PH - 118}L78 ${PH - 126}M118 ${PH - 118}L126 ${PH - 126}"/></g>`,
  `<rect width="${PW}" height="${PH}" fill="#EE9C86"/>${ground('#A8412F')}<g stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><rect x="12" y="${PH - 142}" width="88" height="66" rx="6" fill="${K.ink}"/><path d="M56 ${PH - 76}V${PH - 26}M36 ${PH - 27}H76" stroke-width="6" stroke-linecap="round"/><path d="M21 ${PH - 108}H38L45 ${PH - 126}L56 ${PH - 90}L63 ${PH - 108}H91" fill="none" stroke="#7BE0B4" stroke-width="4" stroke-linecap="round"/></g><g transform="translate(112 ${PH - 26}) scale(.86)" stroke="${K.ink}" stroke-width="3" stroke-linejoin="round"><path d="M0 0V-62M158 0V-40" stroke-width="7" stroke-linecap="round"/><rect x="2" y="-26" width="156" height="14" fill="${WHITE}"/><path d="M6 -26V-40Q6 -46 14 -46H40Q46 -46 46 -40V-26Z" fill="${WHITE}"/><circle cx="36" cy="-52" r="13" fill="#C98A5E"/><path d="M24 -56Q26 -68 38 -66Q48 -65 49 -55Q38 -60 24 -56Z" fill="${K.ink}" stroke="none"/><path d="M48 -26V-38Q50 -48 66 -48H140Q156 -48 158 -26Z" fill="${K.turq}"/></g>`,
];
const emergency = (): Letter => ({ art: ER_ART.map((a, k) => stamp(X(k), Y4, TW, TH4, a, 0, `d${k}`)).join(''),
  nodes: [at(0, 0, CW, head('SOR i izby przyjęć', 'wizyty w roku na 1000 mieszkańców, jeden znaczek = 50')), at(0, 43, CW, rows(trio(EMERGENCY), { n: 10, per: 50, glyph: GLYPH.puls, text: String })),
    at(0, 290, CW, head('Pomoc doraźna na Kubie', '2025')),
    ...ER_CUBA.map((o, k) => at(X(k), Y4 + 32, TW, h('div', { style: { flexDirection: 'column', alignItems: 'center', width: TW } }, big(o.big, 52, INK[k], { marginBottom: 9 }), ...o.text.map((t) => text(t, 22, INK[k])))))] });

/* ---------- 6. Specjaliści ---------- */
const specialists = (): Letter => {
  const TH = 344, P = TH - 28, family = trio({ v: FAMILY_DOCTORS.v }), most = Math.max(...FAMILY_DOCTORS.v), track = PW - 44, cx = PW / 2;
  const home = (k: number, v: number) => { const { bg, ink } = SKIN[k], y = P - 46;
    return `<rect width="${PW}" height="${P}" fill="${bg}"/><g stroke="${K.ink}" stroke-width="2.6" stroke-linejoin="round"><rect x="${cx - 78}" y="${y - 74}" width="156" height="74" fill="${K.sun2}"/><path d="M${cx - 92} ${y - 72}L${cx - 66} ${y - 106}H${cx + 66}L${cx + 92} ${y - 72}Z" fill="${RED}"/>${[-60, 34].map((d) => `<rect x="${cx + d}" y="${y - 56}" width="26" height="30" fill="${WHITE}"/><path d="M${cx + d + 13} ${y - 56}V${y - 26}M${cx + d} ${y - 41}H${cx + d + 26}"/>`).join('')}<path d="M18 ${y}H${PW - 18}" stroke-linecap="round"/></g>${doc(cx, y, 0.92)}<rect x="22" y="${P - 28}" width="${track}" height="12" fill="${ink}" opacity=".22"/><rect x="22" y="${P - 28}" width="${n1((v / most) * track)}" height="12" fill="${ink}"/>`; };
  return { art: family.map((r, k) => stamp(X(k), 334, TW, TH, home(k, r.v), 0, `d${k}`)).join(''),
    nodes: [at(0, 0, CW, head('Specjaliści', 'np. kardiolodzy, chirurdzy, pediatrzy, na 1000 mieszkańców')), at(0, 43, CW, rows(trio(SPECIALISTS), { n: 8, glyph: GLYPH.lekarz })),
      at(0, 288, CW, head('Lekarze rodzinni', 'liczeni osobno, na 1000 mieszkańców, te same lata')),
      ...family.map((r, k) => at(X(k), 334 + 30, TW, h('div', { style: { flexDirection: 'column', alignItems: 'center', width: TW } }, country(r.name, r.flag, SKIN[k].ink), big(formatPL(r.v, 1), 66, SKIN[k].ink, { marginTop: 6 })))),
      at(0, 693, CW, h('span', { style: { fontSize: 18, lineHeight: 1.2, color: K.muted } }, typo('W polskiej podstawowej opiece pracują też interniści i pediatrzy, tu liczeni jako specjaliści')))] };
};

const LETTERS = { wydatki: spending, lekarze: doctors, 'mocne-strony': strengths, 'lekarz-rodzinny': home, sor: emergency, specjalisci: specialists } satisfies Record<string, () => Letter>;
export type LetterKey = keyof typeof LETTERS;
