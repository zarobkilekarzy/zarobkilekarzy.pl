/**
 * Czepek pielęgniarski — ilustracja OG analizy /analizy/zarobki-pielegniarek/. Sam kontur w kolorze tekstu: tył i wygięta
 * w łuk przednia fałda, czarny pasek zamiast krzyża (czerwony krzyż to znak chroniony prawem, a czerwieni na grafikach
 * nie używamy). Kształt odrysowany według wzoru wybranego przez usera 15.12.2026. Geometria w polu 470×440 (kolumna mediów OG).
 */
import { tokenColor } from '@/lib/tokens';

type Pt = [number, number];
const lerpPt = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const toward = (p: Pt, q: Pt, d: number): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * d, p[1] + ((q[1] - p[1]) / l) * d]; };
const pt = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
/** Czworokąt z łukowatą górą i dołem (krzywe kwadratowe o punktach kontrolnych cTop i cBot) i zaokrąglonymi rogami r. */
function archShape(tl: Pt, tr: Pt, br: Pt, bl: Pt, cTop: Pt, cBot: Pt, r: number): string {
  const a1 = toward(tl, cTop, r), a2 = toward(tr, cTop, r);
  const b1 = toward(tr, br, r), b2 = toward(br, tr, r);
  const c1 = toward(br, cBot, r), c2 = toward(bl, cBot, r);
  const d1 = toward(bl, tl, r), d2 = toward(tl, bl, r);
  return `M${pt(a1)} Q${pt(cTop)} ${pt(a2)} Q${pt(tr)} ${pt(b1)} L${pt(b2)} Q${pt(br)} ${pt(c1)} Q${pt(cBot)} ${pt(c2)} Q${pt(bl)} ${pt(d1)} L${pt(d2)} Q${pt(tl)} ${pt(a1)} Z`;
}
export function nurseCap(w: number, h: number): string {
  const ink = tokenColor('ink', false);
  const cx = w / 2;
  const st = `fill="#fff" stroke="${ink}" stroke-width="6" stroke-linejoin="round"`;
  // tył: szerszy u góry, schowany dołem za przednią fałdą
  const back = archShape([cx - 150, 150], [cx + 150, 150], [cx + 134, 262], [cx - 134, 262], [cx, 120], [cx, 262], 16);
  // przednia fałda: góra i dół wygięte w łuk, boki zwężają się ku dołowi
  const TL: Pt = [cx - 213, 250], TR: Pt = [cx + 213, 250], BR: Pt = [cx + 165, 376], BL: Pt = [cx - 165, 376];
  const CT: Pt = [cx, 166], CB: Pt = [cx, 322];
  const front = archShape(TL, TR, BR, BL, CT, CB, 16);
  // pasek: pas między dwoma łukami równoległymi do krawędzi fałdy, od boku do boku
  const at = (f: number) => ({ l: lerpPt(TL, BL, f), r: lerpPt(TR, BR, f), c: lerpPt(CT, CB, f) });
  const s1 = at(0.4), s2 = at(0.6);
  const stripe = `M${pt(s1.l)} Q${pt(s1.c)} ${pt(s1.r)} L${pt(s2.r)} Q${pt(s2.c)} ${pt(s2.l)} Z`;
  return `<g transform="translate(0 ${(h - 440) / 2 - 36})"><path d="${back}" ${st}/><path d="${front}" ${st}/><path d="${stripe}" fill="${ink}"/></g>`;
}
