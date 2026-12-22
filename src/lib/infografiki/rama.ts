/**
 * Rama infografik — formaty, motywy, nagłówek (logo, tytuł, miara) i stopka (adres, „Obserwuj na X”, źródła, kod QR).
 * Wspólna dla grafik z buildu (./render.ts, wszystkie style) i grafik rysowanych w przeglądarce (./porownanie.ts —
 * grafika z porównywarki krajów), więc bez Node: żadnego Buffer, fs ani sharp.
 */
import { renderSVG } from 'uqr';
import { typo } from '@/lib/format';
import type { Locale } from '@/i18n/locales';
import { tokenPair } from '@/lib/tokens';
import { BODY, DISPLAY, MONO, followX, h, logo, svgUri, type Node } from '@/lib/og/atomy';

export type FormatKey = 'pion' | 'poziom';

export const FORMATS: Record<FormatKey, { width: number; height: number; label: string; use: string }> = {
  pion: { width: 1080, height: 1350, label: 'pion', use: 'Instagram, Facebook, X' },
  poziom: { width: 1200, height: 675, label: 'poziom', use: 'X, LinkedIn, prezentacje' },
};

/**
 * Skala pliku względem układu: PNG ma dwa razy więcej pikseli w każdym wymiarze niż `FORMATS`, bo przy 1×
 * tekst (kontury bez hintingu) wychodził miękki na ekranach o dużej gęstości pikseli i po kompresji w serwisach
 * społecznościowych. Układ, adresy plików i atrybuty width/height zostają w wymiarach `FORMATS`.
 */
export const SCALE = 2;

/** Wymiary pobieranego pliku w pikselach, np. „2160×2700”. */
export const fileSize = (f: FormatKey) => `${FORMATS[f].width * SCALE}×${FORMATS[f].height * SCALE}`;

export type ThemeKey = 'jasny' | 'ciemny';

export interface Palette { bg: string; ink: string; muted: string; line: string; blue: string; tint: string; bar: string; soft: string; bad: string; amber: string }

const palette = (night: boolean): Palette => {
  const t = (name: string) => tokenPair(name)[night ? 1 : 0];
  // jasna: białe tło jak obrazki OG; ciemna: tło strony w trybie nocnym (--bg)
  return { bg: night ? t('bg') : '#fff', ink: t('ink'), muted: t('muted'), line: t('line'), blue: t('blue'), tint: t('blue-50'), bar: t('chart'), soft: t('chart-soft'), bad: t('bad'), amber: t('amber') };
};

export const THEMES: Record<ThemeKey, { label: string; colors: Palette }> = {
  jasny: { label: 'jasna', colors: palette(false) },
  ciemny: { label: 'ciemna', colors: palette(true) },
};

/* ---------- Geometria (jawne wymiary: Satori nie przekaże szerokości flex do pasków) ---------- */
export const G = {
  pion: { padX: 72, padY: 64, title: 60, measure: 18, rowH: 200, label: 24, sub: 15, num: 150, numW: 250, labelW: 250, bar: 28, url: 18, src: 14, qr: 92 },
  poziom: { padX: 56, padY: 44, title: 38, measure: 14, rowH: 96, label: 20, sub: 12, num: 80, numW: 170, labelW: 250, bar: 20, url: 14, src: 11, qr: 60 },
};

/**
 * Szerokość tekstu w px, szacowana z szerokości glifów Inter Tight Light (w em, z odstępem
 * -0.05em jak w liczbach) — Satori nie zmierzy tekstu przed układem, a kolumna liczb musi mieć
 * stałą szerokość, żeby paski zaczynały się w jednej linii.
 */
const GLYPH_EM: Record<string, number> = { '1': 0.36, ',': 0.24, '.': 0.24, ' ': 0.24, '%': 0.8 };
export const textWidth = (text: string, size: number) => [...text].reduce((w, ch) => w + (GLYPH_EM[ch] ?? 0.58) - 0.05, 0) * size;

/**
 * Kod QR prowadzący do strony (SVG jako <img>, bo Satori nie rysuje ścieżek inline). Zawsze ciemne
 * moduły na białym: odwróconego kodu nie odczyta część skanerów, więc na ciemnej grafice
 * kod dostaje białe pole z marginesem. `ecc` — poziom korekcji błędów: M domyślnie, L przy dłuższym adresie
 * (mniej modułów, więc większe — grafika z porównywarki).
 */
export function qr(url: string, size: number, night: boolean, ecc: 'L' | 'M' = 'M'): Node {
  const svg = renderSVG(url, { ecc, border: 0, blackColor: THEMES.jasny.colors.ink, whiteColor: '#ffffff' });
  const img = h('img', { src: svgUri(svg), width: size, height: size });
  const pad = Math.round(size / 12);
  return night ? h('div', { style: { padding: pad, background: '#fff' } }, img) : img;
}

/** Flaga kraju (SVG z ui/flags, 4:3) o szerokości `w` w ramce 1 px w kolorze linii — biały pas (Polska) nie znika w tle. */
export function flagBox(svg: string, w: number, C: Palette): Node {
  const hh = Math.round((w * 3) / 4);
  return h('div', { style: { width: w, height: hh, flexShrink: 0, border: `1px solid ${C.line}` } },
    h('img', { src: svgUri(svg), width: w - 2, height: hh - 2 }));
}

/**
 * Strona, z której grafika pochodzi: adres w stopce (`route`), kod QR (`qrRoute`, domyślnie ten sam; `qrEcc` — poziom
 * korekcji, zob. qr), język i konto X.
 */
export interface FrameSource {
  route: string;
  qrRoute?: string;
  qrEcc?: 'L' | 'M';
  locale?: Locale;
  handle: string;
}

/** Część grafiki, którą rysuje rama; `quote` i `solo` tylko zmieniają nagłówek (cytat bez tytułu, tytuł w kolumnie). */
export interface FrameItem {
  title: string;
  titleAccent?: string;
  titleAccentTone?: 'bad' | 'blue';
  quote?: unknown;
  solo?: unknown;
  measure: string;
  sources: string;
  /** rozmiar pisma źródeł, gdy domyślny (`G[f].src`) nie mieści ich w jednej linii (grafika z porównywarki) */
  sourcesSize?: number;
}

/**
 * Paleta na kobaltowym tle (styl „jedna liczba” w wersji jasnej): biały tekst, drobny w bieli 92% — min. 4,5:1.
 * Pozostałe kolory jak w wersji jasnej.
 */
export const COBALT: Palette = {
  ...THEMES.jasny.colors, bg: THEMES.jasny.colors.blue, ink: '#fff', muted: 'rgba(255,255,255,.92)', line: 'rgba(255,255,255,.45)', blue: '#fff',
};

/** Nagłówek z tytułem: logo, tytuł z dopiskiem i miara. `o` — odstępy nad tytułem i nad miarą oraz rozmiary tytułu i miary, gdy układ potrzebuje innych. */
export function frameHead(i: FrameItem, f: FormatKey, C: Palette, o: { title: number; measure: number; size?: number; measureSize?: number } = f === 'pion' ? { title: 52, measure: 18 } : { title: 22, measure: 10 }): Node {
  const g = G[f];
  const titleStyle = { marginTop: o.title, fontFamily: DISPLAY, fontWeight: 400, fontSize: o.size ?? g.title, lineHeight: 1.04, letterSpacing: '-0.04em', color: C.ink };
  return h('div', { style: { flexDirection: 'column' } },
    logo(C),
    i.titleAccent
      ? h('div', { style: { ...titleStyle, flexWrap: 'wrap', ...(i.solo && f === 'pion' ? { flexDirection: 'column' as const } : {}) } }, h('span', { style: { marginRight: '0.25em' } }, typo(i.title)), h('span', { style: { color: i.titleAccentTone === 'blue' ? C.blue : C.bad } }, typo(i.titleAccent)))
      : h('div', { style: titleStyle }, typo(i.title)),
    h('div', { style: { marginTop: o.measure, fontFamily: MONO, fontSize: o.measureSize ?? g.measure, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.blue } }, typo(i.measure)));
}

/** Stopka: adres strony, „Obserwuj na X”, źródła i kod QR (`night` — na ciemnym albo kolorowym tle QR dostaje białe pole). */
export function frameFoot(set: FrameSource, i: FrameItem, f: FormatKey, C: Palette, night: boolean): Node {
  const g = G[f];
  const pion = f === 'pion';
  // adres z `site` w astro.config — ten sam, z którego Astro buduje adresy kanoniczne
  const pageUrl = new URL(set.route, import.meta.env.SITE).href;
  const qrUrl = set.qrRoute ? new URL(set.qrRoute, import.meta.env.SITE).href : pageUrl;
  return h('div', { style: { alignItems: 'center', justifyContent: 'space-between', paddingTop: pion ? 20 : 12, borderTop: `1px solid ${C.ink}`, fontFamily: MONO } },
    h('div', { style: { flexDirection: 'column', paddingRight: 24 } },
      h('span', { style: { fontSize: g.url, color: C.ink } }, pageUrl.replace(/^https:\/\/|\/$/g, '')),
      followX(C, g.src + 2, set.handle, { marginTop: pion ? 8 : 5 }, set.locale),
      h('span', { style: { marginTop: pion ? 8 : 5, fontSize: i.sourcesSize ?? g.src, lineHeight: 1.4, color: C.muted } }, typo(i.sources))),
    h('div', { style: { flexShrink: 0 } }, qr(qrUrl, night ? g.qr - 2 * Math.round(g.qr / 12) : g.qr, night, set.qrEcc)));
}

/**
 * Rama wspólna dla wszystkich stylów: logo, tytuł i miara — treść — adres strony, „Obserwuj na X”, źródła i kod QR.
 * `colors` — paleta inna niż w motywie (COBALT); kod QR ma wtedy białe pole jak w wersji ciemnej.
 */
export function frame(set: FrameSource, i: FrameItem, f: FormatKey, theme: ThemeKey, body: Node, colors?: Palette): Node {
  const { width, height } = FORMATS[f];
  const C = colors ?? THEMES[theme].colors;
  const g = G[f];
  const pion = f === 'pion';

  return h('div', { style: { width, height, padding: `${g.padY}px ${g.padX}px`, background: C.bg, flexDirection: 'column', justifyContent: 'space-between', fontFamily: BODY } },
    // cytat nie ma tytułu: bohaterem jest wypowiedź, nad nią tylko logo i etykieta w jednym wierszu
    i.quote
      ? h('div', { style: { alignItems: 'center', justifyContent: 'space-between', paddingBottom: pion ? 28 : 18, borderBottom: `1px solid ${C.line}` } },
          logo(C),
          h('span', { style: { fontFamily: MONO, fontSize: g.measure, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.muted } }, typo(i.measure)))
      : frameHead(i, f, C),
    body,
    frameFoot(set, i, f, C, theme === 'ciemny' || !!colors));
}
