import type { CoverDecorator, PageDecorator } from '@/lib/og/render';
import { newYearCover, newYearStreamers } from '@/lib/og/nowy-rok';
import { christmasCover, christmasGarland } from '@/lib/og/swieta';

/**
 * Nakładki sezonowe: samodzielne pliki w `public/`, które BaseLayout dokłada do każdej strony w podanym okresie
 * (CSS w <head>, skrypt na końcu <body>). Kod strony o nich nie wie — nakładka sama znajduje elementy i dokłada swoje.
 * Nakładka może też ozdobić obrazki OG (`og`): okładkę strony głównej (`cover`, rysuje na jej siatce) i białe
 * obrazki pozostałych stron (`page`, SVG na cały kadr). Gotowe pliki (`og.image`) zostają bez zmian. `id` zmienia
 * wersję obrazków, więc serwisy pobiorą je na nowo, a po okresie nakładki wrócą do zwykłych.
 * Wyłączenie: usuń wpis (albo poczekaj na datę `to` — build biegnie co noc). Daty włącznie, czas Warszawy.
 */
export interface Overlay {
  css: string;
  js: string;
  /** RRRR-MM-DD, pierwszy dzień */
  from: string;
  /** RRRR-MM-DD, ostatni dzień */
  to: string;
  /** ozdoba obrazków OG: okładki strony głównej i białych obrazków */
  og?: { id: string; cover?: CoverDecorator; page?: PageDecorator };
}

export const overlays: Overlay[] = [
  // Święta: śnieg na boxach, girlanda z lampkami, lampki w kropkowych grafikach, Mikołaj przy mapach, laska cukrowa;
  // na okładce OG choinka z kropek, zaspa i girlanda, na białych OG girlanda u góry (src/lib/og/swieta.ts)
  {
    css: '/swieta/swieta.css',
    js: '/swieta/swieta.js',
    from: '2026-12-06',
    to: '2026-12-27',
    og: { id: 'swieta', cover: christmasCover, page: christmasGarland },
  },
  // Nowy Rok: serpentyny i odliczanie do północy pod nagłówkiem, rzadkie fajerwerki w tle, konfetti na boxach i za treścią, serpentyna, fajerwerk z kropek przy mapach;
  // na okładce OG „2027”, życzenia i fajerwerki z kropek, na białych OG serpentyny u góry (src/lib/og/nowy-rok.ts)
  {
    css: '/nowy-rok/nowy-rok.css',
    js: '/nowy-rok/nowy-rok.js',
    from: '2026-12-28',
    to: '2027-01-06',
    og: { id: 'nowy-rok', cover: newYearCover, page: newYearStreamers },
  },
];

const warsawDay = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(d);

/** Nakładki włączone w dniu buildu */
export const activeOverlays = (now = new Date()): Overlay[] => {
  const day = warsawDay(now);
  return overlays.filter((o) => o.from <= day && day <= o.to);
};
