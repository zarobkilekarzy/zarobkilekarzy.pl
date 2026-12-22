/**
 * Podium z trzema pucharami — ilustracja OG rankingu /dane/rekordy/ (PL i EN, bez napisów). Te same puchary co na
 * infografice i w tabeli (lib/infografiki/puchar.ts). Bez kwot: na OG nie ma liczb, które się zmieniają, więc wysokość
 * podestów jest poglądowa.
 */
import { CUP_INK, METAL, cupShapes } from '@/lib/infografiki/puchar';
import { tokenColor } from '@/lib/tokens';
import { digits } from './znak';

const CUP_RATIO = 220 / 200;
/** kolejność od lewej: drugie, pierwsze, trzecie miejsce; `cup` — szerokość pucharu, `step` — wysokość podestu */
const PLACES = [
  { place: 2, cup: 136, step: 142 },
  { place: 1, cup: 172, step: 212 },
  { place: 3, cup: 136, step: 96 },
];
const GAP = 12;

export function podium(width: number, height: number): string {
  const w = (width - 2 * GAP) / 3;
  const top = Math.max(...PLACES.map((p) => p.step + p.cup * CUP_RATIO));
  const base = height - (height - top) / 2;
  const ink = tokenColor('ink', false);
  const f = (n: number) => n.toFixed(1);
  return PLACES.map(({ place, cup, step }, n) => {
    const x = n * (w + GAP), cx = x + w / 2, y = base - step;
    return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${step}" fill="${place === 1 ? tokenColor('blue', false) : tokenColor('chart-soft', false)}"/>`
      + `<g transform="translate(${f(cx - cup / 2)} ${f(y - cup * CUP_RATIO)}) scale(${(cup / 200).toFixed(4)})">${cupShapes(METAL[place - 1])}</g>`
      + `<g fill="${CUP_INK}">${digits(String(place), cx, y - cup * 0.72, cup * 0.27)}</g>`;
  }).join('') + `<rect x="0" y="${f(base)}" width="${width}" height="2" fill="${ink}"/>`;
}
