/**
 * Klocki Satori wspólne dla obrazków OG (./render.ts), infografik (lib/infografiki/render.ts) i grafik rysowanych
 * w przeglądarce (porównywarka krajów, lib/infografiki/porownanie.ts): mini-JSX `h`, rodziny fontów, logo, linia
 * „Obserwuj na X” i SVG jako adres data:. Bez Node (Buffer, fs, sharp) — moduł trafia też do skryptu strony.
 */
import { icons, type IconName } from '@/icons';
import type { Locale } from '@/i18n/locales';

export const DISPLAY = 'Inter Tight, Inter Tight Ext';
export const BODY = 'Plex Sans, Plex Sans Ext';
export const MONO = 'Plex Mono, Plex Mono Ext';

/* ---------- Mini-JSX dla Satori ---------- */
export type Child = Node | string | false | null | undefined;
export interface Node { type: string; props: Record<string, unknown> }
export type Style = Record<string, string | number>;

export function h(type: string, props: { style?: Style; [k: string]: unknown } = {}, ...children: (Child | Child[])[]): Node {
  const { style = {}, ...rest } = props;
  return {
    type,
    props: {
      ...rest,
      // jak reset w base.css; Satori ≥0.40 liczy domyślnie content-box (jak przeglądarka)
      style: type === 'div' ? { display: 'flex', boxSizing: 'border-box', ...style } : style,
      children: children.flat().filter((c) => c !== false && c != null),
    },
  };
}

/** SVG jako adres data: w base64 (UTF-8) — to samo co Buffer.from(svg).toString('base64'), ale działa też w przeglądarce. */
export function svgUri(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

export const iconUri = (name: IconName, color: string) =>
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${icons[name].replaceAll('currentColor', color)}</svg>`);

type Colors = { ink: string; muted: string; blue: string };

/** Logo; kolory podaje wywołujący (obrazki OG — dzienne, ciemne infografiki — nocne). */
export const logo = (c: Colors) =>
  h('div', { style: { alignItems: 'center', fontFamily: DISPLAY, fontWeight: 500, fontSize: 26, letterSpacing: '-0.03em', color: c.ink } },
    h('img', { src: iconUri('logo', c.blue), width: 30, height: 30, style: { marginRight: 14 } }),
    'zarobkilekarzy',
    h('span', { style: { color: c.muted } }, '.pl'));

/** „Obserwuj @konto na [logo X]” — dyskretna linia w stopce obrazków OG i infografik; po angielsku „Follow … on”. */
export const followX = (c: Pick<Colors, 'ink' | 'muted'>, size: number, handle: string, style: Style = {}, locale: Locale = 'pl') =>
  h('div', { style: { alignItems: 'center', fontSize: size, color: c.muted, whiteSpace: 'nowrap', ...style } },
    locale === 'en' ? 'Follow' : 'Obserwuj',
    h('span', { style: { margin: '0 0.6em', color: c.ink } }, handle),
    locale === 'en' ? 'on' : 'na',
    h('img', { src: iconUri('x', c.ink), width: size, height: size, style: { marginLeft: Math.round(size * 0.45) } }));
