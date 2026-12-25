/**
 * Pole wyszukiwania z pytaniem czytelnika i trzema źródłami pod spodem — ilustracja OG poradnika
 * /przewodnik/gdzie-sprawdzic-zarobki-lekarza/ (PL i EN). Kartka z jedną zaczernioną linijką znaczy: to źródło pokazuje
 * tylko część odpowiedzi (zaczernienie jak na obrazku /postulat/). Bez kwot i dat, bo na OG nie ma nic, co się zmienia.
 */
import { tokenColor } from '@/lib/tokens';
import { label } from './charts';
import { INTER_TIGHT_400 } from './szerokosci';

export const SEARCH_CARD_H = 440;

/** szerokość napisu `--big` z render.ts (panel): Inter Tight 400, 26 px, odstęp −0,03 em */
const bigWidth = (text: string) => 26 * [...text].reduce((sum, ch) => sum + (INTER_TIGHT_400[ch] ?? INTER_TIGHT_400.n) / 1000 - 0.03, 0);

/** `rows`: nazwa źródła i czego w nim brakuje. Wysokość: SEARCH_CARD_H. */
export function searchCard(query: string, rows: [string, string][], width: number): string {
  const c = (name: string) => tokenColor(name, false);
  const inset = 4, fieldH = 92, gap = 14, rowH = 106, markX = 42, textX = 80;
  const sheetW = 36, sheetH = 46, fold = 11;
  const fy = inset + fieldH / 2;

  // pole: obrys, lupa, pytanie i kursor za ostatnią literą
  let s = `<rect x="${inset}" y="${inset}" width="${width - 2 * inset}" height="${fieldH}" fill="#fff" stroke="${c('ink')}" stroke-width="4"/>`
    + `<circle cx="${markX - 3}" cy="${fy - 3}" r="11" fill="none" stroke="${c('ink')}" stroke-width="4"/>`
    + `<line x1="${markX + 5}" y1="${fy + 5}" x2="${markX + 15}" y2="${fy + 15}" stroke="${c('ink')}" stroke-width="5"/>`
    + label(textX, fy + 9, query, ['big', 'strong'])
    + `<rect x="${(textX + bigWidth(query) + 6).toFixed(1)}" y="${fy - 18}" width="3.5" height="36" fill="${c('blue')}"/>`;

  rows.forEach(([name, note], i) => {
    const y = inset + fieldH + gap + i * rowH, cy = y + rowH / 2;
    const x = markX - sheetW / 2, top = cy - sheetH / 2;
    if (i) s += `<line x1="${inset}" x2="${width - inset}" y1="${y}" y2="${y}" stroke="${c('line')}" stroke-width="1.5"/>`;
    s += `<path d="M${x} ${top}h${sheetW - fold}l${fold} ${fold}v${sheetH - fold}h${-sheetW}Z" fill="${c('blue-50')}" stroke="${c('blue')}" stroke-width="2.5"/>`;
    // w każdym źródle brakuje czego innego, więc zaczerniona linijka jest za każdym razem inna
    for (let n = 0; n < 3; n++) {
      const ly = top + 15 + n * 10;
      s += n === (i + 1) % 3
        ? `<rect x="${x + 5}" y="${ly - 3.5}" width="${sheetW - 10}" height="8" fill="${c('ink')}"/>`
        : `<rect x="${x + 7}" y="${ly - 1}" width="${sheetW - (n ? 14 : 20)}" height="3" fill="${c('blue')}"/>`;
    }
    s += label(textX, cy - 2, name, ['big', 'strong']) + label(textX, cy + 23, note);
  });
  return s;
}
