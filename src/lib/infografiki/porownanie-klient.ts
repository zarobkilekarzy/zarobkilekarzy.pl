/**
 * Grafika z porównywarki rysowana w przeglądarce: Satori (ten sam co w buildzie infografik) zamienia układ
 * z ./porownanie.ts w SVG, a <canvas> — w PNG o rozdzielczości plików z /media/ (SCALE). Moduł ładuje dopiero
 * kliknięcie „Zrób grafikę” (dynamiczny import w skrypcie src/pages/kraje/porownaj.astro): Satori z fontami to ok. 1 MB.
 * Nic nie idzie na serwer — dane z /kraje/porownaj/grafika.json, flagi i fonty to pliki serwisu.
 */
import satori, { type Font } from 'satori';
import interTight300 from '@fontsource/inter-tight/files/inter-tight-latin-300-normal.woff?url';
import interTight300Ext from '@fontsource/inter-tight/files/inter-tight-latin-ext-300-normal.woff?url';
import interTight400 from '@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff?url';
import interTight400Ext from '@fontsource/inter-tight/files/inter-tight-latin-ext-400-normal.woff?url';
import interTight500 from '@fontsource/inter-tight/files/inter-tight-latin-500-normal.woff?url';
import interTight500Ext from '@fontsource/inter-tight/files/inter-tight-latin-ext-500-normal.woff?url';
import plexSans400 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff?url';
import plexSans400Ext from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-ext-400-normal.woff?url';
import plexMono400 from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff?url';
import plexMono400Ext from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-ext-400-normal.woff?url';
import { FORMATS, SCALE, type FormatKey, type ThemeKey } from './rama';
import { buildCompare, compareLayout, type CompareData } from './porownanie';

// te same rodziny co lib/og/render.ts (loadFonts), tylko grubości, których używa rama i układ porównania
const FONT_FILES: [string, Font['weight'], string][] = [
  ['Inter Tight', 300, interTight300], ['Inter Tight Ext', 300, interTight300Ext],
  ['Inter Tight', 400, interTight400], ['Inter Tight Ext', 400, interTight400Ext],
  ['Inter Tight', 500, interTight500], ['Inter Tight Ext', 500, interTight500Ext],
  ['Plex Sans', 400, plexSans400], ['Plex Sans Ext', 400, plexSans400Ext],
  ['Plex Mono', 400, plexMono400], ['Plex Mono Ext', 400, plexMono400Ext],
];

/**
 * Błąd pobierania (brak sieci, kod HTTP) — nazwa `FetchError`, po której skrypt strony odróżnia go od przeglądarki,
 * która nie umie narysować grafiki (np. Safari przed 16 bez WebAssembly przy CSP strony): pierwszy można ponowić.
 */
const fetchError = (url: string, cause: unknown) => Object.assign(new Error(`${url}: ${cause instanceof Error ? cause.message : cause}`), { name: 'FetchError', cause });

const bytes = async (url: string) => {
  const res = await fetch(url).catch((e) => Promise.reject(fetchError(url, e)));
  if (!res.ok) throw fetchError(url, res.status);
  return res;
};

/** Obietnica zapamiętana tylko wtedy, gdy się uda: po błędzie (np. zerwane połączenie) następna próba pobiera od nowa. */
const once = <T>(load: () => Promise<T>) => {
  let p: Promise<T> | undefined;
  return () => (p ??= load().catch((e) => {
    p = undefined;
    throw e;
  }));
};

const loadFonts = once(() => Promise.all(FONT_FILES.map(async ([name, weight, url]): Promise<Font> => ({ name, weight, style: 'normal', data: await (await bytes(url)).arrayBuffer() }))));

export const loadData = once(() => bytes('/kraje/porownaj/grafika.json').then((r) => r.json() as Promise<CompareData>));

// mała flaga przychodzi jako adres data: (lib/flags) — odczyt bez fetch, bo CSP strony nie wpuszcza data: do connect-src
const flags = new Map<string, () => Promise<string>>();
const flagSvg = (url: string) => {
  if (!flags.has(url)) {
    const data = url.match(/^data:image\/svg\+xml(;base64)?,(.*)$/s);
    flags.set(url, once(() => (data ? Promise.resolve(data[1] ? new TextDecoder().decode(Uint8Array.from(atob(data[2]), (c) => c.charCodeAt(0))) : decodeURIComponent(data[2])) : bytes(url).then((r) => r.text()))));
  }
  return flags.get(url)!();
};

/** Grafika jako SVG w wymiarach układu (FORMATS) i dane do podpisu pliku. */
export async function renderCompare(codes: string[], keys: string[], f: FormatKey, theme: ThemeKey) {
  const d = await loadData();
  const svgs = Object.fromEntries(await Promise.all(codes.map(async (c) => [c, await flagSvg(d.countries[c].flag)] as const)));
  const { set, item, compare } = buildCompare(d, codes, keys, svgs);
  const { width, height } = FORMATS[f];
  const svg = await satori(compareLayout(set, item, compare, f, theme) as unknown as Parameters<typeof satori>[0], { width, height, fonts: await loadFonts() });
  return { svg, title: item.title, qrUrl: new URL(set.qrRoute!, location.origin).href };
}

/** SVG → PNG: SCALE razy więcej pikseli w każdym wymiarze, jak pliki infografik z buildu. */
export async function toPng(svg: string, f: FormatKey): Promise<Blob> {
  const { width, height } = FORMATS[f];
  const [w, hh] = [width * SCALE, height * SCALE];
  // wymiary w samym SVG, żeby przeglądarka rysowała wektor w docelowej rozdzielczości, a nie skalowała bitmapę
  const sized = svg.replace(/^<svg width="\d+" height="\d+"/, `<svg width="${w}" height="${hh}"`);
  const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = hh;
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, hh);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
