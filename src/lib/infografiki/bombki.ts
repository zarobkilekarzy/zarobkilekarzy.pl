/**
 * Styl „bombki” (pole `baubles`): kwoty jako bombki na gałęzi świerku, pole bombki = kwota. Grafika okolicznościowa (święta):
 * jedna wersja kolorów (`single`) i tylko pion (`formats: ['pion']` w ./render.ts). Zawsze 16 bombek — środki w `POS`
 * dobrane raz, tak żeby się nie nakładały, a nitki omijały inne bombki; inna liczba albo inne kwoty = nowy układ.
 * Tło, śnieg i gałąź to jeden obraz SVG, więc nie ma tu ramy z ./rama.ts, tylko jej nagłówek i stopka.
 */
import { typo } from '@/lib/format';
import { BODY, DISPLAY, h, svgUri, type Node, type Style } from '@/lib/og/atomy';
import { COBALT, FORMATS, THEMES, frameFoot, frameHead, type FrameItem, type FrameSource } from './rama';

export interface Bauble {
  /** kwota; pole bombki jest do niej proporcjonalne */
  value: number;
  /** liczba na bombce, np. „4,04” (jednostka wspólna: `unit`) */
  display: string;
  /** oddział, po jednym wierszu na element — mieści się tylko na największych bombkach */
  ward?: string[];
  /** czym ta kwota jest, np. „najwyższa ujawniona…”; bombka z dopiskiem jest złota */
  note?: string[];
}

export interface Baubles {
  /** od najwyższej kwoty; 16 pozycji */
  items: Bauble[];
  unit: string;
  /** życzenia w prawym górnym rogu */
  wish: string;
  /** trzy liczby na śniegu pod bombkami */
  records: { display: string; text: string }[];
}

type Kind = 'gold' | 'red' | 'white';
interface Placed { x: number; y: number; r: number; kind: Kind }

const { width: W, height: H } = FORMATS.pion;
const L = THEMES.jasny.colors;
const f = (n: number) => Math.round(n * 10) / 10;
/** Powtarzalne liczby losowe: ten sam układ igieł i śniegu w każdym buildzie. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Środki bombek od najwyższej kwoty i kolory (złote dostają bombki z dopiskiem). */
const POS = [[374, 815], [646, 848], [932, 836], [148, 844], [504, 651], [802, 706], [575, 491], [664, 626], [352, 585], [733, 457], [217, 679], [285, 455], [974, 622], [439, 457], [867, 536], [104, 553]];
const WHITE = new Set([4, 5, 8, 9, 11, 15]);
/** promień największej bombki */
const R = 120;
const GROUND = 1000;
const branchY = (x: number) => 322 + 16 * Math.sin((x / W) * Math.PI) - 4 * Math.sin((x / W) * Math.PI * 3);

function rays() {
  let o = '';
  for (let i = 0; i < 26; i += 2) { const a = (i / 26) * Math.PI * 2 + 0.06, b = a + Math.PI / 13; o += `<path d="M540 640L${f(540 + Math.cos(a) * 1800)} ${f(640 + Math.sin(a) * 1800)}L${f(540 + Math.cos(b) * 1800)} ${f(640 + Math.sin(b) * 1800)}Z" fill="#fff" fill-opacity=".04"/>`; }
  return o;
}
function snow(balls: Placed[]) {
  const r = rng(77); let o = '';
  for (let i = 0; i < 210; i++) {
    const x = r() * W, y = 30 + r() * (GROUND - 40), q = 1.6 + r() * r() * 6, op = f(0.35 + r() * 0.5);
    if (y < 290 && x > 40 && x < 1020) continue;
    if (balls.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + 10)) continue;
    o += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="#fff" fill-opacity="${op}"/>`;
  }
  return o;
}

/* ---------- gałąź świerku ---------- */
const TONES = ['#0D2E1C', '#123C25', '#184B2F', '#1F5C3A', '#287046', '#358655', '#4A9E68', '#69B982', '#93D3A4'];
class Brush {
  paths = TONES.map(() => ''); frost = '';
  line(t: number, d: string) { this.paths[Math.max(0, Math.min(TONES.length - 1, Math.round(t)))] += d; }
  out(w: number) { return `<g fill="none" stroke-linecap="round" stroke-width="${w}">${this.paths.map((d, i) => (d ? `<path d="${d}" stroke="${TONES[i]}"/>` : '')).join('')}${this.frost ? `<path d="${this.frost}" stroke="#F4F8FF" stroke-opacity=".9"/>` : ''}</g>`; }
}
/** Gałązka od (x, y) w kierunku `a` (kąt od pionu w dół), igły po obu stronach. */
function sprig(p: Brush, x: number, y: number, a: number, len: number, tone: number, g: () => number, frost = 0) {
  const dx = Math.sin(a), dy = Math.cos(a), n = Math.round(len / 2.4);
  p.line(tone - 1.5, `M${f(x)} ${f(y)}l${f(dx * len)} ${f(dy * len)}`);
  for (let i = 1; i <= n; i++) {
    const t = i / n, px = x + dx * len * t, py = y + dy * len * t, L = (5 + len * 0.2) * (1.1 - t * 0.6) * (0.8 + g() * 0.4);
    for (const s of [-1, 1]) {
      const b = a + s * (0.7 - t * 0.35 + (g() - 0.5) * 0.25), d = `M${f(px)} ${f(py)}l${f(Math.sin(b) * L)} ${f(Math.cos(b) * L)}`;
      if (Math.cos(b) < 0.45 && g() < frost) p.frost += d; else p.line(tone + (Math.cos(b) < Math.cos(a) ? 0.9 : -0.5) + t + (g() - 0.5), d);
    }
  }
}
function branch() {
  const g = rng(512), back = new Brush(), mid = new Brush(), front = new Brush();
  for (let x = -20; x < W + 20; x += 9) {
    const y = branchY(x), s = x < W / 2 ? 1 : -1; // gałązki rosną od brzegów ku środkowi
    sprig(back, x, y + 2, s * (0.5 + g() * 0.5), 32 + g() * 12, 1.6, g);
    sprig(back, x, y - 2, s * (1.9 + g() * 0.4), 24 + g() * 8, 1.8, g);
    if (g() < 0.75) sprig(mid, x, y + 1, s * (0.7 + g() * 0.6), 26 + g() * 10, 3, g);
    if (g() < 0.7) sprig(mid, x, y - 2, s * (1.75 + g() * 0.35), 22 + g() * 8, 3.6, g, 0.05);
    if (g() < 0.6) sprig(front, x, y + (g() - 0.5) * 8, s * (1.2 + g() * 0.5), 24 + g() * 10, 4.4, g, 0.09);
  }
  let core = ''; for (let x = -20; x <= W + 20; x += 20) core += `${core ? 'L' : 'M'}${x} ${f(branchY(x))}`;
  const lights = [30, 130, 236, 330, 398, 520, 618, 700, 772, 830, 920, 1050].map((x, i) => {
    const c = ['#FFE3A3', '#8FB4FF', '#F6B93B', '#FF5A4E'][i % 4], y = branchY(x) + (i % 2 ? 9 : -5);
    return `<circle cx="${x}" cy="${f(y)}" r="22" fill="${c}" fill-opacity=".5" filter="url(#glow)"/><circle cx="${x}" cy="${f(y)}" r="5.4" fill="${c}"/><circle cx="${x - 1}" cy="${f(y - 1)}" r="2.2" fill="#fff" fill-opacity=".9"/>`;
  }).join('');
  return `<path d="${core}" fill="none" stroke="#04140C" stroke-opacity=".35" stroke-width="40" transform="translate(0 14)" filter="url(#cien)"/>${back.out(1.7)}<path d="${core}" fill="none" stroke="#3E2C1B" stroke-width="7"/>${mid.out(1.7)}${front.out(1.7)}${lights}`;
}

/* ---------- bombki ---------- */
const thread = (b: Placed) => `<path d="M${b.x} ${f(branchY(b.x))}V${f(b.y - b.r - 10)}" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>`;
function ball(b: Placed) {
  const { x, y, r } = b, cw = Math.max(16, r * 0.24), ch = cw * 0.62, top = y - r;
  let ribs = ''; for (let i = 1; i < 5; i++) ribs += `M${f(x - cw / 2 + (cw * i) / 5)} ${f(top - ch + 3)}v${f(ch)}`;
  return `<circle cx="${x}" cy="${f(y + 7)}" r="${f(r)}" fill="#040B1B" fill-opacity=".32" filter="url(#cien)"/>`
    + `<circle cx="${x}" cy="${f(top - ch - 1)}" r="4.5" fill="none" stroke="#E7C36A" stroke-width="2"/>`
    + `<rect x="${f(x - cw / 2)}" y="${f(top - ch + 3)}" width="${f(cw)}" height="${f(ch + 2)}" rx="2" fill="url(#kapsel)"/><path d="${ribs}" stroke="#8A6414" stroke-opacity=".5"/>`
    + `<circle cx="${x}" cy="${f(y)}" r="${f(r)}" fill="url(#b-${b.kind})"/>`
    + `<path d="M${f(x + r * 0.9 * Math.cos(0.35))} ${f(y + r * 0.9 * Math.sin(0.35))}A${f(r * 0.9)} ${f(r * 0.9)} 0 0 1 ${f(x + r * 0.9 * Math.cos(1.35))} ${f(y + r * 0.9 * Math.sin(1.35))}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${f(r * 0.05)}" stroke-linecap="round" filter="url(#miekko)"/>`
    // przy największych bombkach odblask wyżej i mniejszy, żeby nie zlewał się z liczbą
    + ((hx: number, hy: number, k: number) => `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="${f(r * k)}" ry="${f(r * k * 0.4)}" fill="#fff" fill-opacity=".75" transform="rotate(${r > 90 ? -30 : -38} ${f(hx)} ${f(hy)})" filter="url(#miekko)"/>`)(x - r * (r > 90 ? 0.42 : 0.5), y - r * (r > 90 ? 0.77 : 0.62), r > 90 ? 0.17 : 0.24);
}

const scene = (balls: Placed[]) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>`
  + `<filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="7"/></filter><filter id="cien" x="-.3" y="-.5" width="1.6" height="2"><feGaussianBlur stdDeviation="8"/></filter><filter id="miekko" x="-.3" y="-.6" width="1.6" height="2.2"><feGaussianBlur stdDeviation="1.6"/></filter>`
  + `<radialGradient id="tlo" gradientUnits="userSpaceOnUse" cx="540" cy="640" r="900"><stop offset="0" stop-color="#4C82F7"/><stop offset=".55" stop-color="#2664EC"/><stop offset="1" stop-color="#1B4FC4"/></radialGradient>`
  + `<linearGradient id="zaspa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#F3F6FC"/><stop offset="1" stop-color="#E4EBF6"/></linearGradient>`
  + `<linearGradient id="kapsel" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#C9962E"/><stop offset=".4" stop-color="#FFE9B5"/><stop offset="1" stop-color="#A87616"/></linearGradient>`
  + ([['red', '#E4574C', '#BF2B25', '#7F1714'], ['gold', '#FFEDBF', '#F6BE48', '#BC7D10'], ['white', '#fff', '#F0F4FC', '#A9B9D6']] as const).map(([n, a, b, c]) => `<radialGradient id="b-${n}" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('')
  + `</defs><rect width="${W}" height="${H}" fill="url(#tlo)"/>${rays()}${snow(balls)}${balls.map(thread).join('')}${branch()}`
  + [...balls].sort((a, b) => a.y - b.y).map(ball).join('')
  + `<path d="M0 ${GROUND}C96 ${GROUND - 18} 186 ${GROUND + 8} 292 ${GROUND - 3}S484 ${GROUND - 24} 585 ${GROUND - 5}S765 ${GROUND + 10} 855 ${GROUND + 1}S1012 ${GROUND - 17} ${W} ${GROUND - 4}V${H}H0Z" fill="url(#zaspa)"/></svg>`;

/* ---------- układ ---------- */
const abs = (left: number, top: number, s: Style = {}): Style => ({ position: 'absolute', left, top, ...s });
const TEXT: Record<Kind, string> = { gold: L.ink, red: COBALT.ink, white: L.ink };
/** znak logo na kobalcie z gradientem: białe pole, linia w kolorze tła */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><path d="M0 14H7.5L10 5.5 13.5 18.5 15.5 14H24" fill="none" stroke="${COBALT.bg}" stroke-width="2" stroke-miterlimit="5"/></svg>`;

export function baublesLayout(source: FrameSource, i: FrameItem, d: Baubles): Node {
  if (d.items.length !== POS.length) throw new Error(`[infografiki] „${i.title}”: styl „bombki” ma układ na ${POS.length} kwot, a dostał ${d.items.length}`);
  const top = d.items[0].value;
  const balls = d.items.map((b, k) => ({ ...b, x: POS[k][0], y: POS[k][1], r: R * Math.sqrt(b.value / top), kind: (b.note ? 'gold' : WHITE.has(k) ? 'white' : 'red') as Kind }));
  const lines = (rows: string[], style: Style) => h('div', { style: { flexDirection: 'column', alignItems: 'center', ...style } }, ...rows.map((row) => h('span', {}, typo(row))));

  return h('div', { style: { position: 'relative', width: W, height: H, background: COBALT.bg, fontFamily: BODY } },
    h('img', { src: svgUri(scene(balls)), width: W, height: H, style: abs(0, 0) }),
    h('div', { style: abs(72, 56, { width: 936, flexDirection: 'column' }) }, frameHead(i, 'pion', COBALT, { title: 22, measure: 14, size: 54, measureSize: 17 })),
    h('img', { src: svgUri(MARK), width: 30, height: 30, style: abs(72, 57) }),
    h('div', { style: abs(508, 56, { width: 500, height: 32, justifyContent: 'flex-end', alignItems: 'center', fontFamily: DISPLAY, fontSize: 26, letterSpacing: '-0.02em', color: '#FFE9B5' }) }, typo(d.wish)),
    ...balls.map((b) => h('div', { style: abs(b.x - b.r, b.y - b.r, { width: b.r * 2, height: b.r * 2, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: TEXT[b.kind] }) },
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 600, fontSize: b.r * 0.56, lineHeight: 1, letterSpacing: '-0.03em' } }, b.display),
      h('span', { style: { fontSize: Math.max(17, b.r * 0.2), lineHeight: 1.1, marginTop: 2 } }, typo(d.unit)),
      b.ward && lines(b.ward, { marginTop: 6, fontWeight: 600, fontSize: 18, lineHeight: 1.12 }),
      b.note && lines(b.note, { marginTop: 5, fontSize: 16, lineHeight: 1.2 }))),
    h('div', { style: abs(72, GROUND + 30, { width: 936, justifyContent: 'space-between' }) },
      ...d.records.map((r) => h('div', { style: { width: 292, flexDirection: 'column' } },
        h('span', { style: { fontFamily: DISPLAY, fontWeight: 500, fontSize: 46, lineHeight: 1, letterSpacing: '-0.04em', color: L.blue } }, typo(r.display)),
        h('span', { style: { marginTop: 8, fontSize: 18, lineHeight: 1.25, color: L.ink } }, typo(r.text))))),
    h('div', { style: abs(72, 1168, { width: 936, flexDirection: 'column' }) }, frameFoot(source, { ...i, sourcesSize: 13 }, 'pion', L, false)));
}
