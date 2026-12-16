import type { CoverDecorator } from '@/lib/og/render';
import { christmasCover } from '@/lib/og/swieta';

/**
 * Nakładki sezonowe: samodzielne pliki w `public/`, które BaseLayout dokłada do każdej strony w podanym okresie
 * (CSS w <head>, skrypt na końcu <body>). Kod strony o nich nie wie — nakładka sama znajduje elementy i dokłada swoje.
 * Nakładka może też ozdobić okładkę OG strony głównej (`og`): generator rysuje ją na siatce okładki,
 * a `id` zmienia wersję obrazka, więc serwisy pobiorą go na nowo i po świętach wrócą do zwykłego.
 * Wyłączenie: usuń wpis (albo poczekaj na datę `to` — build biegnie co noc). Daty włącznie, czas Warszawy.
 */
export interface Overlay {
  css: string;
  js: string;
  /** RRRR-MM-DD, pierwszy dzień */
  from: string;
  /** RRRR-MM-DD, ostatni dzień */
  to: string;
  /** ozdoba okładki OG (strona główna i trasy bez własnego obrazka) */
  og?: { id: string; cover: CoverDecorator };
}

export const overlays: Overlay[] = [
  // Święta: śnieg na boxach, girlanda z lampkami, lampki w kropkowych grafikach, Mikołaj przy mapach, laska cukrowa;
  // na okładce OG choinka z kropek, zaspa i girlanda (src/lib/og/swieta.ts)
  {
    css: '/swieta/swieta.css',
    js: '/swieta/swieta.js',
    from: '2026-12-06',
    to: '2027-01-06',
    og: { id: 'swieta', cover: christmasCover },
  },
];

const warsawDay = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(d);

/** Nakładki włączone w dniu buildu */
export const activeOverlays = (now = new Date()): Overlay[] => {
  const day = warsawDay(now);
  return overlays.filter((o) => o.from <= day && day <= o.to);
};
