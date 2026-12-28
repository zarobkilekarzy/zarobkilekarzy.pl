/**
 * Szablon obrazka OG (rodzina A „Okładka”, 1200×630): logo, etykieta, tytuł, lead, stopka
 * i media po prawej (zdjęcie / karta liczby / mapa / wykres / logo / brak). Satori → SVG (tekst jako krzywe) → sharp → PNG.
 *
 * Pułapki Satori:
 * - fonty: statyczne WOFF z @fontsource (pliki z Fonts API Astro są zmienne),
 * - podzbiór latin-ext musi być osobną rodziną („… Ext”) w jawnym stosie, inaczej giną ł/ż/ą/ę,
 * - div z więcej niż jednym dzieckiem wymaga display: flex, a wymiary liczymy jako border-box (robi to h()).
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import satori, { type Font } from 'satori';
import sharp from 'sharp';
import tokensCss from '@/styles/tokens.css?raw';
import { BODY, DISPLAY, MONO, followX as followXAtom, h, iconUri, logo as logoAtom, type Child, type Node, type Style } from './atomy';
import { site } from '@/data/navigation';
import { formatPL, typo } from '@/lib/format';
import { raw } from '@/lib/images';
import { svgToPng } from '@/lib/svg-png';
import { geo } from '@/lib/mapa/geo';
import { toneOfClass } from '@/lib/mapa/layout';
import { renderMapSvg, staticColors } from '@/lib/mapa/svg';
import { tokenColor } from '@/lib/tokens';
import { GEOMETRY, frameLines, polyline } from '@/lib/siatka';
import type { OgCover } from '@/types';
import { overlays } from '@/data/nakladki';
import type { Accuracy, OgDots, OgStamp, OgStat } from '@/types';
import type { Locale } from '@/i18n/locales';
import { NARROW_TITLE_MAX, OG_HEIGHT, OG_WIDTH, type OgEntry, type OgMedia, type OgSpec } from './presets';
import { INTER_TIGHT_400 } from './szerokosci';

const PAD_X = 64;
const PAD_Y = 56;
const GAP = 56;
const MEDIA_W = 470;
const MEDIA_H = OG_HEIGHT - 2 * PAD_Y;
const TEXT_W = OG_WIDTH - 2 * PAD_X - MEDIA_W - GAP; // kolumna tekstu obok mediów
const WIDE_W = OG_WIDTH - 2 * PAD_X; // tytuł bez mediów: cała szerokość

export { BODY, DISPLAY, MONO, h, type Node };

/* ---------- Tokeny: jedno źródło prawdy z src/styles/tokens.css ---------- */
// Klocki oznaczone `export` dzieli z tym szablonem szablon infografik (lib/infografiki/render.ts).
// Obrazki OG są zawsze jasne: z light-dark(dzień, noc) bierzemy wartość dzienną (Satori nie zna light-dark)
const lightOf = (value: string) =>
  value.replace(/light-dark\(((?:[^(),]|\([^()]*\))+),(?:[^()]|\([^()]*\))+\)/g, '$1').trim();
const token = (name: string) => {
  // kotwica na początku wiersza (jak lib/tokens): nazwy tokenów padają też w komentarzach („--chart: słupek…”)
  const value = tokensCss.match(new RegExp(`^\\s*--${name}:\\s*([^;]+);`, 'm'))?.[1].trim();
  if (!value) throw new Error(`[og] brak tokenu --${name} w tokens.css`);
  return lightOf(value);
};
export const C = {
  blue: token('blue'),
  blue50: token('blue-50'),
  blue700: token('blue-700'),
  ink: token('ink'),
  text: token('text'),
  muted: token('muted'),
  line: token('line'),
  amber: token('amber'),
  amberBg: token('amber-bg'),
};
const SHADOW = token('shadow-photo').split(/,(?![^(]*\))/)[0]; // Satori: jeden cień

/* ---------- Fonty (ładowane raz) ---------- */
const resolveModule = createRequire(path.join(process.cwd(), 'package.json')).resolve;

const family = (name: string, pkg: string, weights: Font['weight'][]) =>
  weights.flatMap((weight) =>
    (['latin', 'latin-ext'] as const).map(async (subset): Promise<Font> => ({
      name: subset === 'latin' ? name : `${name} Ext`,
      weight,
      style: 'normal',
      data: await readFile(resolveModule(`@fontsource/${pkg}/files/${pkg}-${subset}-${weight}-normal.woff`)),
    })),
  );

let fonts: Promise<Font[]> | undefined;
export const loadFonts = () =>
  (fonts ??= Promise.all([
    ...family('Inter Tight', 'inter-tight', [300, 400, 500]),
    ...family('Plex Sans', 'ibm-plex-sans', [400, 600]),
    ...family('Plex Mono', 'ibm-plex-mono', [400, 500]),
  ]));

/* ---------- Zdjęcia: plik źródłowy z src/assets, kadr i desaturacja w sharp ---------- */
// Publiczne API zamiast prywatnego ImageMetadata.fsPath: dopasowanie po src do importów z src/assets
const assets = import.meta.glob<ImageMetadata>('/src/assets/**/*.{jpg,jpeg,png,webp,avif,svg}', { eager: true, import: 'default' });

function sourceFile(img: ImageMetadata): string {
  const key = Object.keys(assets).find((k) => raw(assets[k]).src === img.src);
  if (!key) throw new Error(`[og] obrazek spoza src/assets: ${img.src}`);
  return path.join(process.cwd(), key);
}

const photoCache = new Map<string, Promise<{ src: string; bleed: number }>>();

/**
 * Kadr jak object-fit: cover + object-position, w skali szarości jak na stronie (ui/Photo); ilustracja (`color`) zostaje w kolorze.
 * `overhang` (og.overhang): lewy pas pliku leży poza ramką — wraca jako `bleed` (px obrazka) i PNG z przezroczystością;
 * ramka zaczyna się tuż za pasem, więc w poziomie kadr odcina się tylko z prawej.
 */
function photoUri(tracked: ImageMetadata, position: string, color = false, overhang = 0): Promise<{ src: string; bleed: number }> {
  const img = raw(tracked);
  const key = `${img.src}|${position}|${color}|${overhang}`;
  if (!photoCache.has(key)) {
    photoCache.set(key, (async () => {
      if (img.width - overhang < MEDIA_W || img.height < MEDIA_H) console.warn(`[og] zdjęcie ${img.src} mniejsze niż ramka ${MEDIA_W}×${MEDIA_H}`);
      const scale = Math.max(MEDIA_W / (img.width - overhang), MEDIA_H / img.height);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const bleed = Math.round(overhang * scale);
      const [px = 50, py = 50] = position.split(/\s+/).map((p) => parseFloat(p));
      const crop = sharp(sourceFile(img))
        .resize(w, h)
        .extract({ left: bleed ? 0 : Math.round(((w - MEDIA_W) * px) / 100), top: Math.round(((h - MEDIA_H) * py) / 100), width: MEDIA_W + bleed, height: MEDIA_H });
      const toned = color ? crop : crop.grayscale().linear(1.05, -6); // ≈ contrast(1.05)
      const buf = await (bleed ? toned.png() : toned.jpeg({ quality: 85 })).toBuffer();
      return { src: `data:image/${bleed ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`, bleed };
    })());
  }
  return photoCache.get(key)!;
}

/* ---------- Reguły typograficzne ---------- */
/**
 * Rozmiar tytułu wg długości. Przy ręcznych podziałach krój rośnie do szerokości najdłuższego
 * wiersza (≈0,46 em/znak), ale nie maleje poniżej progu z długości — za długi wiersz się zawinie.
 */
function titleSize(title: string, wide: boolean): number {
  const tiers = wide ? [[24, 104], [44, 88], [70, 72], [Infinity, 60]] : [[18, 80], [34, 70], [56, 60], [80, 52], [Infinity, 46]];
  const byLength = tiers.find(([max]) => title.length <= max)![1];
  const lines = title.split('\n');
  if (lines.length === 1) return byLength;
  const longest = Math.max(...lines.map((l) => l.length));
  const fit = Math.floor((wide ? WIDE_W : TEXT_W) / (longest * 0.46));
  return Math.max(byLength, Math.min(wide ? 104 : 80, fit));
}

/** Słowa, którymi nie kończymy wiersza tytułu: krótkie przyimki i spójniki idą do następnego wiersza. */
const NO_LINE_END = new Set([
  'a', 'i', 'o', 'u', 'w', 'z', 'do', 'na', 'od', 'po', 'za', 'ze', 'we', 'ku', 'że', 'by', 'bo', 'co', 'to', 'bez', 'dla', 'nad', 'pod',
  'przy', 'przez', 'oraz', 'lub', 'czy', 'ale', 'jak', 'nie', 'gdy', 'kto', 'an', 'the', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'with',
]);
/** Słowo bez znaków interpunkcji, małymi literami; przy słowach sklejonych twardą spacją — ostatnie. */
const bareWord = (item: string) => item.split('\u00A0').at(-1)!.toLowerCase().replace(/[^\p{L}]/gu, '');
const TITLE_TRACKING = -0.04; // letterSpacing tytułu w layout()
const wordWidth = (word: string, size: number) =>
  size * [...word].reduce((s, ch) => s + (INTER_TIGHT_400[ch] ?? INTER_TIGHT_400.n) / 1000 + TITLE_TRACKING, 0);

/**
 * Podział tytułu bez ręcznych `\n` na wiersze według szerokości z metryk fontu, jak `text-wrap: balance` nagłówków strony
 * (base.css). Sam flex-wrap łamie zachłannie: zostawiał krótki wiersz między dłuższymi („Dochody lekarzy / w PIT / według
 * specjalizacji.”), krótkie słowo na końcu wiersza, a sklejone dwa ostatnie słowa (noWidow) wystawały poza kolumnę.
 * Spośród podziałów, w których każdy wiersz mieści się w kolumnie, wybieramy: najmniej wierszy, potem bez krótkiego słowa
 * na końcu wiersza, potem z podziałem po dwukropku albo myślniku, potem najrówniejsze wiersze z karą za wiersz krótszy
 * od obu sąsiadów (zob. balancedBreaks). Gdy zmieszczenie w kolumnie wymaga więcej wierszy, niż dałoby łamanie zachłanne
 * (sklejone słowa wystawały), krój maleje najwyżej o 10%, aż wierszy będzie tyle samo. Metryki zgadzają się z Satori 0.67
 * co do kilku pikseli (średnio −0,6 px na słowo), stąd zapas 1 px. Gdy nic się nie mieści (bardzo długie słowo), zostaje
 * zwykły flex-wrap.
 */
function fitTitle(title: string, size: number, width: number): { text: string; size: number } {
  const words = title.split(' ');
  if (words.length < 3 || words.length > 18) return { text: title, size };
  const best = balancedBreaks(words, size, width);
  if (!best) return { text: title, size };
  let pick = { ends: best, size };
  const greedy = greedyLineCount(title, size, width);
  if (best.length > greedy) {
    for (let s = size - 1; s >= Math.ceil(size * 0.9); s--) {
      const ends = balancedBreaks(words, s, width);
      if (ends && ends.length <= greedy) {
        pick = { ends, size: s };
        break;
      }
    }
  }
  return { text: pick.ends.map((e, i) => words.slice(i ? pick.ends[i - 1] : 0, e).join(' ')).join('\n'), size: pick.size };
}

const titleEnd = (title: string) => (/[.?!…]$/.test(title) ? '' : '.'); // titleLines dopisuje kropkę

/** Liczba wierszy, które dałby sam flex-wrap w titleLines: dwa ostatnie słowa sklejone (noWidow), margines słowa wlicza się do wiersza. */
function greedyLineCount(title: string, size: number, width: number): number {
  const items = noWidow(title).split(' ');
  const gap = 0.2 * size; // marginRight słowa w titleLines
  let x = 0;
  let lines = 1;
  items.forEach((item, i) => {
    const outer = wordWidth(i === items.length - 1 ? item + titleEnd(title) : item, size) + (i < items.length - 1 ? gap : 0);
    if (x > 0 && x + outer > width) {
      lines++;
      x = 0;
    }
    x += outer;
  });
  return lines;
}

/**
 * Najlepszy podział słów na wiersze nie szersze niż kolumna (indeksy końców wierszy) albo nic, gdy słowo się nie mieści.
 * Koszt porównywany po kolei: liczba wierszy, wiersze kończące się krótkim słowem, podziały po dwukropku albo myślniku
 * (im więcej, tym lepiej), nierówność. Nierówność to suma kwadratów luzu wszystkich wierszy (przy stałej liczbie wierszy
 * najmniejsza, gdy są równe) plus kwadrat tego, o ile wiersz środkowy jest krótszy od krótszego z sąsiadów.
 */
function balancedBreaks(words: string[], size: number, width: number): number[] | undefined {
  const end = titleEnd(words.join(' '));
  const w = words.map((word, i) => wordWidth(i === words.length - 1 ? word + end : word, size));
  const gap = 0.2 * size;
  const max = width - 1;
  const lineWidth = (a: number, b: number) => w.slice(a, b).reduce((s, x) => s + x, 0) + gap * (b - a - 1);
  let best: { cost: number[]; ends: number[] } | undefined;
  const better = (a: number[], b: number[]) => {
    const i = a.findIndex((x, k) => x !== b[k]);
    return i >= 0 && a[i] < b[i];
  };
  const walk = (start: number, ends: number[]) => {
    if (start === words.length) {
      const starts = [0, ...ends.slice(0, -1)];
      const widths = starts.map((a, i) => lineWidth(a, ends[i]));
      const shortEnds = ends.slice(0, -1).filter((e) => NO_LINE_END.has(bareWord(words[e - 1]))).length;
      const phrase = ends.slice(0, -1).filter((e) => /[:—–]$/.test(words[e - 1])).length;
      const slack = widths.reduce((s, l) => s + ((max - l) / size) ** 2, 0);
      const lonely = widths.slice(1, -1).reduce((s, l, i) => s + (Math.max(0, Math.min(widths[i], widths[i + 2]) - l) / size) ** 2, 0);
      const cost = [ends.length, shortEnds, -phrase, slack + lonely];
      if (!best || better(cost, best.cost)) best = { cost, ends };
      return;
    }
    for (let e = start + 1; e <= words.length && lineWidth(start, e) <= max; e++) walk(e, [...ends, e]);
  };
  walk(0, []);
  return best?.ends;
}

/** Bez wdowy: dwa ostatnie słowa razem (gdy wierszy jest więcej niż dwa słowa, żeby nie zablokować łamania). */
const noWidow = (text: string) => (text.split(' ').length > 2 ? text.replace(/ (\S+)$/, '\u00A0$1') : text);

/**
 * Wiersze tytułu; końcowy znak w kolorze akcentu jak w ui/Heading (brak znaku = dopisana kropka).
 * Słowa są osobnymi elementami flex-wrap: tylko tak Satori stawia kolorowy znak zaraz za ostatnim
 * słowem zawiniętego wiersza. Dzielimy po zwykłych spacjach, więc twarde spacje z typo() sklejają sierotki.
 */
function titleLines(title: string, redact?: string): Child[] {
  const [, body, end] = title.match(/^(.*?)([.?!…]?)$/s)!;
  const lines = body.split('\n');
  return lines.map((line, i) => {
    const isLast = i === lines.length - 1;
    const words = (isLast ? noWidow(line) : line).split(' ');
    const last = words.pop()!;
    const tail = isLast ? h('span', { style: { color: C.blue } }, end || '.') : null;
    return h('div', { style: { flexWrap: 'wrap' } },
      ...words.map((w) => h('span', { style: { marginRight: '0.2em' } }, w)),
      tail ? h('div', { style: redact ? { alignItems: 'flex-end' } : {} }, redact ? redacted(last, redact) : last, tail) : h('span', {}, last));
  });
}

/**
 * Słowo zaczernione jak w udostępnionym dokumencie: pasek ma szerokość słowa (to samo słowo w przezroczystym
 * kolorze), w prawym dolnym rogu identyfikator, który je zastępuje.
 */
const redacted = (word: string, id: string) =>
  // niższy niż wiersz, żeby nie zahaczał o przecinek z wiersza wyżej
  h('div', { style: { position: 'relative', lineHeight: 0.84, background: C.ink, color: 'transparent', marginRight: '0.06em' } },
    word,
    h('div', { style: { position: 'absolute', right: 18, bottom: 12, fontFamily: MONO, fontSize: 22, letterSpacing: '0.02em', lineHeight: 1, color: '#fff', opacity: 0.85 } }, id));

/** „1 358 placówek” → pogrubiona liczba + reszta (jak ui/Badge). */
const splitBadge = (text: string): [string | undefined, string] => {
  const m = text.match(/^([~><]?[\d\s\u00A0,.]*\d)\s(.+)$/);
  return m ? [m[1], m[2]] : [undefined, text];
};

/* ---------- Atomy ---------- */
/** Logo; kolory domyślnie dzienne — ciemne infografiki podają nocne (lib/infografiki/render.ts). */
export const logo = (c: Pick<typeof C, 'ink' | 'muted' | 'blue'> = C) => logoAtom(c);

/** „Obserwuj @konto na [logo X]” — dyskretna linia w stopce obrazków OG i infografik; po angielsku „Follow … on”. */
export const followX = (c: Pick<typeof C, 'ink' | 'muted'>, size: number, style: Style = {}, locale: Locale = 'pl') =>
  followXAtom(c, size, site.twitter, style, locale);

const eyebrow = (text: string) =>
  h('div', { style: { alignItems: 'center', fontFamily: MONO, fontWeight: 500, fontSize: 16, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.blue } },
    h('div', { style: { width: 10, height: 10, marginRight: 12, background: C.blue } }),
    text);

const FLAGS: Record<Locale, Record<Accuracy, string>> = { pl: { exact: 'Dokładna', est: 'Szacunek' }, en: { exact: 'Exact', est: 'Estimate' } };

const flag = (accuracy: Accuracy, locale: Locale = 'pl') =>
  h('div', {
    style: {
      padding: '5px 8px', fontFamily: MONO, fontWeight: 500, fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase',
      background: accuracy === 'exact' ? C.blue50 : C.amberBg,
      color: accuracy === 'exact' ? C.blue700 : C.amber,
    },
  }, FLAGS[locale][accuracy]);

/** Stopka; linia „Obserwuj” po prawej, a przy wąskiej kolumnie (obok zdjęcia lub liczby) w osobnym wierszu. */
const footer = ({ text, flags }: NonNullable<OgSpec['footer']>, wide: boolean, locale: Locale = 'pl') =>
  h('div', { style: { flexDirection: 'column', paddingTop: 20, borderTop: `1px solid ${C.line}`, fontFamily: MONO, fontSize: 15, color: C.muted } },
    h('div', { style: { alignItems: 'center', gap: 10 } },
      h('span', { style: { marginRight: flags ? 6 : 0 } }, typo(text)),
      flags && [flag('exact', locale), flag('est', locale)],
      wide && followX(C, 15, { marginLeft: 'auto' }, locale)),
    !wide && followX(C, 15, { marginTop: 12 }, locale));

/** Ramka z narożnymi uchwytami i cieniem (ui/Photo frame). */
const frame = (...children: Child[]) =>
  h('div', { style: { position: 'relative', flexShrink: 0, width: MEDIA_W, height: MEDIA_H, boxShadow: SHADOW } },
    ...children,
    h('div', { style: { position: 'absolute', top: -4, left: -4, width: 9, height: 9, background: C.blue } }),
    h('div', { style: { position: 'absolute', right: -4, bottom: -4, width: 9, height: 9, background: C.blue } }));

/* ---------- Media ---------- */
async function photo(m: Extract<OgMedia, { kind: 'photo' }>) {
  const [strong, rest] = m.badge ? splitBadge(typo(m.badge)) : [];
  const { src, bleed } = await photoUri(m.src, m.position, m.color, m.overhang);
  return frame(
    // z pasem poza ramką obrazek wychodzi w lewo za ramkę; cień ramki zostaje pod samym kadrem
    h('img', { src, width: MEDIA_W + bleed, height: MEDIA_H, ...(bleed && { style: { position: 'absolute', top: 0, left: -bleed } }) }),
    m.badge && h('div', { style: { position: 'absolute', right: 14, bottom: 14, alignItems: 'center', padding: '15px 20px 15px 18px', background: C.blue, color: '#fff', fontFamily: BODY, fontSize: 18 } },
      m.icon && h('img', { src: iconUri(m.icon, '#fff'), width: 24, height: 24, style: { marginRight: 12 } }),
      strong && h('span', { style: { fontWeight: 600, marginRight: 6 } }, strong),
      rest ?? ''));
}

function stat(s: OgStat, locale: Locale = 'pl') {
  const [, prefix = '', value = s.value] = s.value.match(/^([~><]?)\s*(.+)$/) ?? [];
  const len = value.length;
  const size = len <= 2 ? 200 : len <= 4 ? 168 : len <= 6 ? 128 : 96;
  return frame(
    h('div', { style: { flexDirection: 'column', width: '100%', height: '100%', padding: '34px 36px 36px', background: C.blue, color: '#fff' } },
      s.label && h('div', { style: { fontFamily: MONO, fontWeight: 500, fontSize: 15, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.75)' } }, s.label),
      h('div', { style: { flexDirection: 'column', marginTop: 'auto' } },
        h('div', { style: { alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 300, fontSize: size, lineHeight: 0.82, letterSpacing: '-0.05em' } },
          prefix && h('span', { style: { fontSize: size * 0.5, marginRight: 4, color: 'rgba(255,255,255,.6)' } }, prefix),
          value,
          s.unit && h('span', { style: { marginLeft: 14, fontFamily: BODY, fontWeight: 400, fontSize: 30, letterSpacing: 0, color: 'rgba(255,255,255,.85)' } }, typo(s.unit))),
        s.desc && h('div', { style: { marginTop: 22, fontFamily: DISPLAY, fontSize: 22, lineHeight: 1.3, letterSpacing: '-0.01em', color: 'rgba(255,255,255,.92)' } }, typo(s.desc)),
        (s.accuracy || s.source) && h('div', { style: { alignItems: 'center', gap: 12, marginTop: 24, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,.3)', fontFamily: MONO, fontSize: 14, color: 'rgba(255,255,255,.75)' } },
          s.accuracy && flag(s.accuracy, locale),
          s.source && typo(s.source)))));
}

/**
 * Mapa tym samym rendererem co strona (lib/mapa/svg), bez ramki — wprost na tle; pod nią legenda klas.
 * W ciemnej wersji kropka legendy stoi na krążku w kolorze województw, bo jasne odcienie giną na bieli.
 */
function map(m: Extract<OgMedia, { kind: 'map' }>) {
  const theme = m.theme ?? 'jasny';
  const src = `data:image/svg+xml;base64,${Buffer.from(renderMapSvg([m.layer], { theme, active: m.layer.id, labels: false })).toString('base64')}`;
  const { seq, base, missing } = staticColors(theme === 'ciemny');
  const color = (cls: number | null) => (cls == null ? missing : seq[toneOfClass(cls, m.layer.scale)]);
  const dot = (classes: (number | null)[]) =>
    h('div', { style: { alignItems: 'center', height: 22, marginRight: 9, padding: theme === 'ciemny' ? '0 5px' : 0, borderRadius: 11, background: theme === 'ciemny' ? base : 'transparent' } },
      ...classes.map((cls, i) => h('div', { style: { width: 12, height: 12, marginLeft: i ? 3 : 0, borderRadius: '50%', background: color(cls) } })));
  return h('div', { style: { flexDirection: 'column', justifyContent: 'center', flexShrink: 0, width: MEDIA_W, height: MEDIA_H } },
    h('img', { src, width: MEDIA_W, height: Math.round((MEDIA_W * geo.height) / geo.width) }),
    m.legend && h('div', { style: { flexWrap: 'wrap', gap: '8px 22px', marginTop: 20, fontFamily: BODY, fontSize: 16, color: C.text } },
      ...m.legend.map(([cls, label]) => h('div', { style: { alignItems: 'center' } }, dot(Array.isArray(cls) ? cls : [cls]), typo(label)))));
}

/** Wiersze z paskami we wspólnej skali od zera, jak w infografikach: wyróżniony wiersz w kobalcie, reszta w łupku. */
function bars(b: Extract<OgMedia, { kind: 'bars' }>) {
  const max = b.max ?? Math.max(...b.rows.map((r) => r.value));
  // przy 5–6 wierszach układ gęsty (jak GD w infografikach); do 4 wierszy bez zmian
  const dense = b.rows.length > 4;
  const [gap, labelSize, valueSize, barH] = dense ? [18, 18, 42, 10] : [26, 20, 56, 14];
  return h('div', { style: { flexDirection: 'column', justifyContent: 'center', flexShrink: 0, width: MEDIA_W, height: MEDIA_H } },
    b.head && h('div', { style: { paddingBottom: 14, borderBottom: `1px solid ${C.line}`, fontFamily: MONO, fontWeight: 500, fontSize: 15, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.muted } }, typo(b.head)),
    ...b.rows.map((r) =>
      h('div', { style: { flexDirection: 'column', paddingTop: gap } },
        h('div', { style: { alignItems: 'flex-end', justifyContent: 'space-between' } },
          h('div', { style: { flexDirection: 'column', paddingBottom: 4, paddingRight: 16 } },
            h('span', { style: { fontSize: labelSize, lineHeight: 1.25, color: C.ink } }, typo(r.label)),
            r.sub && h('span', { style: { marginTop: 4, fontFamily: MONO, fontWeight: 500, fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase', color: r.marked ? C.blue : C.muted } }, typo(r.sub))),
          h('div', { style: { alignItems: 'baseline', flexShrink: 0, fontFamily: DISPLAY, fontWeight: 300, fontSize: valueSize, lineHeight: 0.9, letterSpacing: '-0.045em', color: r.marked ? C.blue : C.ink } },
            r.display ?? formatPL(r.value),
            b.unit && h('span', { style: { marginLeft: 4, fontSize: Math.round(valueSize * 0.5), letterSpacing: 0 } }, b.unit))),
        h('div', { style: { width: Math.max(2, Math.round((r.value / max) * MEDIA_W)), height: barH, marginTop: dense ? 9 : 12, background: r.marked ? C.blue : tokenColor('chart', false) } }))));
}

/**
 * Wykresy strony jeden pod drugim (np. symulator: nabór → wynik). Linie i pola zostają w SVG,
 * a podpisy <text> stają się tekstem Satori w tym samym miejscu — SVG w <img> nie zna krojów serwisu.
 */
const LABEL = 13;
const BIG_LABEL = 26;
const TEXT_RE = /<text class="([^"]*)" x="([^"]+)" y="([^"]+)"(?: text-anchor="([^"]+)")?>([^<]*)<\/text>/g;

function panel({ head, svg, height }: Extract<OgMedia, { kind: 'panels' }>['panels'][number]) {
  const labels = [...svg.matchAll(TEXT_RE)].map(([, cls, x, y, anchor = 'start', text]) => {
    const left = parseFloat(x);
    const big = cls.includes('c-label--big');
    const size = big ? BIG_LABEL : LABEL;
    const pos: Style = anchor === 'end' ? { right: MEDIA_W - left } : anchor === 'middle' ? { left: left - 60, width: 120, justifyContent: 'center' } : { left };
    return h('div', {
      style: {
        position: 'absolute', top: Math.round(parseFloat(y) - size * 0.85), ...pos,
        fontFamily: big ? DISPLAY : MONO, fontSize: size, lineHeight: 1, letterSpacing: big ? '-0.03em' : 0, whiteSpace: 'nowrap',
        color: cls.includes('c-label--blue') ? C.blue : cls.includes('c-label--strong') ? C.ink : C.muted,
      },
    }, text.replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
  });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg.replace(TEXT_RE, '')).toString('base64')}`;
  return h('div', { style: { flexDirection: 'column' } },
    head && h('div', { style: { paddingBottom: 12, fontFamily: MONO, fontWeight: 500, fontSize: 15, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.muted } }, typo(head)),
    h('div', { style: { position: 'relative', width: MEDIA_W, height } },
      h('img', { src, width: MEDIA_W, height }),
      ...labels));
}

const panels = (m: Extract<OgMedia, { kind: 'panels' }>) =>
  h('div', { style: { flexDirection: 'column', justifyContent: 'center', gap: 30, flexShrink: 0, width: MEDIA_W, height: MEDIA_H } },
    ...m.panels.map(panel));

/**
 * Logo partii wprost na białej karcie, bez ramki i cienia. Każde logo ma tę samą powierzchnię (neutralność, jak karty
 * w barometr/PartyList): szerokie są niższe, wysokie węższe. 'serwis' = logo serwisu w miejscu logo partii (wzór),
 * 'znak' = sam znak serwisu.
 */
const LOGO_AREA = 63000;
const LOGO_MAX_W = 380;
/* Flagi krajów (hub /kraje/): ściana dużych flag — trzy przesunięte kolumny, które wychodzą poza kadr u góry,
   na dole i z prawej. Pierwsza flaga z listy (Polska) stoi w środku w kobaltowej ramce, reszta wypełnia kolumny po kolei. */
const FLAG_FILES = import.meta.glob<string>('/src/components/ui/flags/*.svg', { query: '?raw', import: 'default', eager: true });
const FLAG_W = 170;
const FLAG_H = 128;
const FLAG_GAP = 16;
const FLAG_X0 = 19; // lewa krawędź ściany względem kolumny mediów
const FLAG_TOPS = [-74, -130, -97]; // góra pierwszej flagi w kolumnie względem kolumny mediów (kadr zaczyna się na -PAD_Y)
const FLAG_MARK = 5; // grubość ramki wyróżnionej flagi

const FLAG_ONE_W = 440; // jedna flaga (opis kraju): 4:3 na środku kolumny mediów
const FLAG_ONE_H = 330;

async function flags(m: Extract<OgMedia, { kind: 'flags' }>) {
  if (m.flags.length === 1) {
    const svg = FLAG_FILES[`/src/components/ui/flags/${m.flags[0]}.svg`];
    if (!svg) throw new Error(`[og] brak flagi src/components/ui/flags/${m.flags[0]}.svg`);
    const w = FLAG_ONE_W - 2, hh = FLAG_ONE_H - 2;
    const buf = await sharp(Buffer.from(svg), { density: 300 }).resize(w * 2, hh * 2, { fit: 'fill' }).png().toBuffer();
    return h('div', { style: { flexShrink: 0, width: MEDIA_W, height: MEDIA_H, alignItems: 'center', justifyContent: 'center' } },
      h('div', { style: { width: FLAG_ONE_W, height: FLAG_ONE_H, border: `1px solid ${C.line}`, boxShadow: SHADOW } },
        h('img', { src: `data:image/png;base64,${buf.toString('base64')}`, width: w, height: hh })));
  }
  const [marked, ...rest] = m.flags.slice(0, 15);
  const order = [...rest.slice(0, 7), marked, ...rest.slice(7)]; // 5 + 5 + 5, wyróżniona w środku środkowej kolumny
  const tiles = await Promise.all(
    order.map(async (code, i) => {
      const svg = FLAG_FILES[`/src/components/ui/flags/${code}.svg`];
      if (!svg) throw new Error(`[og] brak flagi src/components/ui/flags/${code}.svg`);
      const on = code === marked;
      const edge = on ? FLAG_MARK : 1;
      const w = FLAG_W - 2 * edge, hh = FLAG_H - 2 * edge;
      // SVG rasteryzujemy dwa razy gęściej niż kafel, żeby krawędzie pasów były ostre
      const buf = await sharp(Buffer.from(svg), { density: 300 }).resize(w * 2, hh * 2, { fit: 'fill' }).png().toBuffer();
      const col = Math.floor(i / 5), row = i % 5;
      return h('div', { style: { position: 'absolute', left: FLAG_X0 + col * (FLAG_W + FLAG_GAP), top: FLAG_TOPS[col] + row * (FLAG_H + FLAG_GAP), width: FLAG_W, height: FLAG_H, border: `${edge}px solid ${on ? C.blue : C.line}` } },
        h('img', { src: `data:image/png;base64,${buf.toString('base64')}`, width: w, height: hh }));
    }),
  );
  return h('div', { style: { position: 'relative', flexShrink: 0, width: MEDIA_W, height: MEDIA_H } }, ...tiles);
}

const LOGO_MAX_H = 220;

/** Logo partii o zadanej powierzchni, w ramce maxW × maxH. */
async function equalAreaLogo(logo: ImageMetadata, area: number, maxW: number, maxH: number) {
  const { width, height } = raw(logo);
  const ratio = width / height;
  let w = Math.sqrt(area * ratio);
  let hh = w / ratio;
  const fit = Math.min(1, maxW / w, maxH / hh);
  w = Math.round(w * fit);
  hh = Math.round(hh * fit);
  // SVG rasteryzujemy gęściej, żeby krawędzie były ostre także po skalowaniu w górę
  const buf = await sharp(sourceFile(logo), { density: 300 }).resize(w * 2, hh * 2, { fit: 'inside' }).png().toBuffer();
  return h('img', { src: `data:image/png;base64,${buf.toString('base64')}`, width: w, height: hh });
}

/** Logo serwisu w miejscu logo partii (wzór): znak `icon` px, napis `size` px. */
const serviceLogo = (icon: number, size: number) =>
  h('div', { style: { alignItems: 'center', fontFamily: DISPLAY, fontWeight: 500, fontSize: size, letterSpacing: '-0.03em', color: C.ink } },
    h('img', { src: iconUri('logo', C.blue), width: icon, height: icon, style: { marginRight: Math.round(icon * 0.35) } }),
    'zarobkilekarzy',
    h('span', { style: { color: C.muted } }, '.pl'));

async function partyLogo(m: Extract<OgMedia, { kind: 'logo' }>) {
  // 'serwis': proporcje jak na stronie wzoru (barometr-polityczny/[id]: znak 40 px, napis 28 px), ×1,6
  const inner =
    m.logo === 'znak' ? h('img', { src: iconUri('logo', C.blue), width: 300, height: 300 })
    : m.logo === 'serwis' ? serviceLogo(64, 45)
    : await equalAreaLogo(m.logo, LOGO_AREA, LOGO_MAX_W, LOGO_MAX_H);
  return h('div', { style: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: MEDIA_W, height: MEDIA_H } }, inner);
}

/**
 * Porównanie dwóch partii (barometr) — układ na całą kartę: logo serwisu, etykieta i tytuł, pod nimi dwa loga o tej
 * samej powierzchni z nazwami, rozdzielone skośnym pasem z „vs” (jak cięcie ekranu wyboru postaci, ale spokojnie:
 * obie połówki białe, bo loga partii zawsze stoją na białym). Stopka: lead po lewej, tekst stopki po prawej.
 * Bez dat i stanów odpowiedzi — na OG nic, co się zmienia.
 */
const VS = { top: 246, bottom: 522, xTop: 640, xBottom: 560, band: 12, area: 30000, maxW: 290, maxH: 118, half: 480 };

async function versus(spec: OgSpec, sides: Extract<OgMedia, { kind: 'versus' }>['sides']): Promise<Node> {
  const { top, bottom, xTop, xBottom, band } = VS;
  const cut = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}"><polygon points="${xTop - band / 2},${top} ${xTop + band / 2},${top} ${xBottom + band / 2},${bottom} ${xBottom - band / 2},${bottom}" fill="${C.ink}"/></svg>`;
  const logos = await Promise.all(sides.map((s) => (s.logo === 'serwis' ? serviceLogo(40, 28) : equalAreaLogo(s.logo, VS.area, VS.maxW, VS.maxH))));
  // środki połówek na ¼ i ¾ szerokości; pas przechodzi między nimi
  const side = (i: number) =>
    h('div', { style: { position: 'absolute', left: OG_WIDTH * (i ? 0.75 : 0.25) - VS.half / 2, top: top + 8, width: VS.half, height: bottom - top - 16, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
      h('div', { style: { height: VS.maxH + 10, alignItems: 'center', justifyContent: 'center' } }, logos[i]),
      h('div', { style: { marginTop: 22, maxWidth: VS.half - 40, justifyContent: 'center', textAlign: 'center', fontFamily: DISPLAY, fontWeight: 400, fontSize: 32, lineHeight: 1.1, letterSpacing: '-0.03em', color: C.ink } }, typo(sides[i].name)));
  const mark = 72;
  return h('div', { style: { position: 'relative', width: OG_WIDTH, height: OG_HEIGHT, background: '#fff', fontFamily: BODY, color: C.text } },
    h('img', { src: `data:image/svg+xml;base64,${Buffer.from(cut).toString('base64')}`, width: OG_WIDTH, height: OG_HEIGHT, style: { position: 'absolute', top: 0, left: 0 } }),
    h('div', { style: { position: 'absolute', left: PAD_X, top: PAD_Y } }, logo()),
    h('div', { style: { position: 'absolute', left: PAD_X, top: 124, flexDirection: 'column' } },
      spec.eyebrow && eyebrow(spec.eyebrow),
      h('div', { style: { flexDirection: 'column', marginTop: 14, fontFamily: DISPLAY, fontWeight: 400, fontSize: 52, lineHeight: 1, letterSpacing: '-0.035em', color: C.ink } },
        ...titleLines(typo(spec.title)))),
    side(0),
    side(1),
    h('div', { style: { position: 'absolute', left: OG_WIDTH / 2 - mark / 2, top: (top + bottom) / 2 - mark / 2, width: mark, height: mark, alignItems: 'center', justifyContent: 'center', background: C.ink, color: '#fff', fontFamily: MONO, fontWeight: 500, fontSize: 26, letterSpacing: '0.02em' } }, 'vs'),
    h('div', { style: { position: 'absolute', left: PAD_X, right: PAD_X, top: bottom + 30, paddingTop: 20, borderTop: `1px solid ${C.line}`, justifyContent: 'space-between', fontFamily: MONO, fontSize: 16, color: C.muted } },
      h('div', {}, typo(spec.lead ?? '')),
      spec.footer && h('div', {}, typo(spec.footer.text))));
}

/**
 * Grafika z kropek (lib/siatka, motyw „combo”) w kolumnie mediów: litery maski to kropki w kolorach z `codes`,
 * `.` to plus tła. Rysowana jako SVG w <img>; pod nią legenda kolorów (mapa kraju).
 */
function dots(m: Extract<OgMedia, { kind: 'dots' }>) {
  // rysunek dotykający brzegu (np. mapa kraju) dostaje pole marginesu z każdej strony, jak piktogramy
  const edge = (l: string) => /[^.]/.test(l);
  const touches = edge(m.mask[0]) || edge(m.mask[m.mask.length - 1]) || m.mask.some((l) => edge(l[0] ?? '.') || edge(l.at(-1) ?? '.'));
  const w = Math.max(...m.mask.map((l) => l.length));
  const mask = touches ? frameLines(m.mask, w + 2, m.mask.length + 2) : m.mask;
  const cols = Math.max(...mask.map((l) => l.length)), rows = mask.length;
  const legendH = m.legend ? 44 + 30 * m.legend.length : 0;
  const cell = Math.floor(Math.min(MEDIA_W / cols, (MEDIA_H - legendH) / rows));
  const W = cols * cell, H = rows * cell;
  const arm = cell * GEOMETRY.arm, rOn = cell * GEOMETRY.on, rMid = cell * GEOMETRY.mid;
  const color = (c: OgDots['codes'][string]['color']) => token(c);
  let plus = '', marks = '';
  mask.forEach((line, r) => [...line.padEnd(cols, '.')].forEach((ch, c) => {
    const x = c * cell + cell / 2, y = r * cell + cell / 2;
    const code = m.codes[ch];
    if (code) marks += `<circle cx="${x}" cy="${y}" r="${code.size === 'on' ? rOn : rMid}" fill="${color(code.color)}"/>`;
    else plus += `M${x} ${y - arm}v${2 * arm}M${x - arm} ${y}h${2 * arm}`;
  }));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path d="${plus}" stroke="${C.blue}" stroke-opacity=".4" stroke-width="${(cell * GEOMETRY.stroke).toFixed(2)}" fill="none"/>${marks}</svg>`;
  return h('div', { style: { flexDirection: 'column', justifyContent: 'center', alignItems: 'center', flexShrink: 0, width: MEDIA_W, height: MEDIA_H } },
    h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: W, height: H }),
    m.legend && h('div', { style: { flexDirection: 'column', alignSelf: 'stretch', gap: 10, marginTop: 24, fontFamily: BODY, fontSize: 17, color: C.text } },
      ...m.legend.map(({ code, label }) => h('div', { style: { alignItems: 'center' } },
        h('div', { style: { width: 14, height: 14, marginRight: 12, borderRadius: '50%', background: color(m.codes[code].color) } }),
        typo(label)))));
}

/**
 * Pieczątki jak ui/Stamp: podwójna ramka (obwódka cienka na zewnątrz), wersaliki, lekki obrót,
 * pod napisem skala z kropek (`level` z `max` zapalonych, reszta plusy). Jedna — duża na środku;
 * kilka — jedna pod drugą, na przemian przesunięte i obrócone, jak przybite na kolejnych kartach.
 */
const STAMP_TILT = [-3, 2.5, -1.5, 3];

function stampScale(level: number, max: number, cell: number, color: string) {
  const arm = cell * GEOMETRY.arm, r = cell * GEOMETRY.on;
  let plus = '', marks = '';
  for (let i = 0; i < max; i++) {
    const x = i * cell + cell / 2, y = cell / 2;
    if (i < level) marks += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
    else plus += `M${x} ${y - arm}v${2 * arm}M${x - arm} ${y}h${2 * arm}`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${max * cell} ${cell}"><path d="${plus}" stroke="${color}" stroke-opacity=".4" stroke-width="${(cell * GEOMETRY.stroke).toFixed(2)}" fill="none"/>${marks}</svg>`;
  return h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: max * cell, height: cell });
}

function stamp({ label, kicker, level, max = 7, tone = 'blue' }: OgStamp, k: number, tilt: number) {
  const color = tone === 'muted' ? C.ink : C.blue;
  return h('div', { style: { padding: 6 * k, border: `${Math.max(1, Math.round(1.2 * k))}px solid ${color}`, transform: `rotate(${tilt}deg)`, color } },
    h('div', { style: { flexDirection: 'column', alignItems: 'flex-start', gap: 10 * k, padding: `${12 * k}px ${18 * k}px ${13 * k}px`, border: `${Math.round(2.5 * k)}px solid ${color}` } },
      kicker && h('div', { style: { fontFamily: MONO, fontWeight: 500, fontSize: Math.round(12 * k), letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.8 } }, typo(kicker)),
      h('div', { style: { fontFamily: DISPLAY, fontWeight: 500, fontSize: Math.round(22 * k), lineHeight: 1.1, letterSpacing: '0.05em', textTransform: 'uppercase' } }, noWidow(typo(label))),
      level !== undefined && stampScale(level, max, Math.round(15 * k), color)));
}

function stamps({ stamps: list }: Extract<OgMedia, { kind: 'stamps' }>) {
  const single = list.length === 1;
  const k = single ? 1.9 : 1.15;
  return h('div', { style: { flexDirection: 'column', justifyContent: 'center', alignItems: single ? 'center' : 'stretch', gap: 30, flexShrink: 0, width: MEDIA_W, height: MEDIA_H } },
    ...list.map((s, i) => h('div', { style: { justifyContent: single ? 'center' : i % 2 ? 'flex-end' : 'flex-start', paddingLeft: single ? 0 : 12, paddingRight: single ? 0 : 12 } },
      stamp(s, k, STAMP_TILT[i % STAMP_TILT.length]))));
}

/**
 * Okładka na cały kadr (obrazek domyślny, wg propozycji motywu siatki): 40×21 pól po 30 px, tytuł na środku
 * pustego pola, w narożnikach krzyże medyczne złożone z kropek i dwa fragmenty zapisu EKG.
 */
const COVER_COLS = 40;
const COVER_ROWS = 21;
/** puste pole pod tytułem: kolumny i wiersze siatki (włącznie) */
const COVER_FIELD = { c0: 7, c1: 32, r0: 6, r1: 14 };

/** Siatka okładki dla ozdoby z nakładki sezonowej (src/data/nakladki.ts → `og`). Pola to klucze „kolumna,wiersz”. */
export interface CoverGrid {
  cols: number;
  rows: number;
  cell: number;
  field: typeof COVER_FIELD;
  /** pola z kropką znaku okładki */
  lit: ReadonlySet<string>;
  night: boolean;
  locale: Locale;
}
/** Co ozdoba zmienia: znaki do zdjęcia, pola bez plusa, własne SVG nad siatką i życzenia (środek wiersza `y` w px). */
export interface CoverDecor {
  drop?: readonly string[];
  bare?: ReadonlySet<string>;
  svg?: string;
  greeting?: { text: string; color: string; y: number };
}
export type CoverDecorator = (grid: CoverGrid) => CoverDecor;
/** Ozdoba białego obrazka z nakładki sezonowej: SVG na cały kadr, nakładane na gotowy obrazek. */
export type PageDecorator = (width: number, height: number) => string;

function coverMarks(): Set<string> {
  const lit = new Set<string>();
  const cross = (cx: number, cy: number, s = 1) => {
    for (let i = -s; i <= s; i++) { lit.add(`${cx + i},${cy}`); lit.add(`${cx},${cy + i}`); }
  };
  cross(2, 2); cross(37, 3, 2); cross(5, 17, 2); cross(35, 18);
  for (const k of ['0,0', '1,0', '0,1', '39,20', '38,20', '39,19']) lit.add(k);
  for (const k of polyline([[22, 3], [24, 3], [25, 4], [26, 0], [27, 5], [28, 3], [31, 3]])) lit.add(k);
  for (const k of polyline([[10, 19], [13, 19], [14, 18], [15, 19], [18, 19]])) lit.add(k);
  return lit;
}

function cover(c: OgCover, decorate?: CoverDecorator, locale: Locale = 'pl'): Node {
  const night = c.theme === 'ciemny';
  const col = (name: string) => tokenColor(name, night);
  const cell = OG_WIDTH / COVER_COLS;
  const lit = coverMarks();
  const decor = decorate?.({ cols: COVER_COLS, rows: COVER_ROWS, cell, field: COVER_FIELD, lit, night, locale }) ?? {};
  for (const key of decor.drop ?? []) lit.delete(key);
  const { c0, c1, r0, r1 } = COVER_FIELD;
  let plus = '', marks = '';
  for (let r = 0; r < COVER_ROWS; r++) for (let q = 0; q < COVER_COLS; q++) {
    const x = q * cell + cell / 2, y = r * cell + cell / 2;
    if (lit.has(`${q},${r}`)) marks += `<circle cx="${x}" cy="${y}" r="${cell * GEOMETRY.on}" fill="${col('blue')}"/>`;
    else if ((q < c0 || q > c1 || r < r0 || r > r1) && !decor.bare?.has(`${q},${r}`)) plus += `M${x} ${y - cell * GEOMETRY.arm}v${2 * cell * GEOMETRY.arm}M${x - cell * GEOMETRY.arm} ${y}h${2 * cell * GEOMETRY.arm}`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}"><path d="${plus}" stroke="${col('blue')}" stroke-opacity=".4" stroke-width="${(cell * GEOMETRY.stroke).toFixed(2)}" fill="none"/>${marks}${decor.svg ?? ''}</svg>`;
  const line = (text: string, color: string) =>
    h('div', { style: { fontFamily: DISPLAY, fontWeight: 500, fontSize: 76, lineHeight: 1.05, letterSpacing: '-0.03em', color } }, typo(text));
  return h('div', { style: { position: 'relative', width: OG_WIDTH, height: OG_HEIGHT, background: col('bg') } },
    h('img', { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: OG_WIDTH, height: OG_HEIGHT, style: { position: 'absolute', top: 0, left: 0 } }),
    h('div', { style: { position: 'absolute', top: 0, left: 0, width: OG_WIDTH, height: OG_HEIGHT, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
      line(c.lines[0], col('ink')),
      line(c.lines[1], col('blue')),
      h('div', { style: { marginTop: 28, fontFamily: MONO, fontSize: 19, letterSpacing: '0.08em', textTransform: 'uppercase', color: col('text') } }, c.label)),
    decor.greeting && h('div', { style: { position: 'absolute', top: decor.greeting.y - 30, left: 0, width: OG_WIDTH, height: 60, alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontWeight: 500, fontSize: 46, letterSpacing: '-0.02em', color: decor.greeting.color } }, decor.greeting.text));
}

/* ---------- Szablon ---------- */
async function layout(spec: OgSpec, route: string): Promise<Node> {
  const wide = spec.media.kind === 'none';
  const title = typo(spec.title);
  const fitted = title.includes('\n') ? { text: title, size: titleSize(title, wide) } : fitTitle(title, titleSize(title, wide), wide ? WIDE_W : TEXT_W);
  if (!wide && !title.includes('\n') && title.length > NARROW_TITLE_MAX) console.warn(`[og] ${route}: tytuł ma ${title.length} znaków — skróć go albo ustaw og.title`);
  // Lead tylko przy krótkim tytule, żeby całość mieściła się w kadrze (chyba że strona prosi o niego wprost)
  const showLead = spec.lead && (spec.leadAlways || (title.split('\n').length <= 3 && title.length <= (wide ? 48 : 34)));

  return h('div', { style: { width: OG_WIDTH, height: OG_HEIGHT, padding: `${PAD_Y}px ${PAD_X}px`, background: '#fff', fontFamily: BODY, color: C.text } },
    h('div', { style: { flexDirection: 'column', flex: 1, minWidth: 0, paddingRight: wide ? 0 : GAP } },
      logo(),
      h('div', { style: { flexDirection: 'column', marginTop: 'auto', marginBottom: 'auto', paddingTop: 24, paddingBottom: 24 } },
        spec.eyebrow && eyebrow(spec.eyebrow),
        h('div', { style: { flexDirection: 'column', marginTop: spec.eyebrow ? 26 : 0, maxWidth: wide ? WIDE_W : '100%', fontFamily: DISPLAY, fontWeight: 400, fontSize: fitted.size, lineHeight: 1, letterSpacing: '-0.04em', color: C.ink } },
          ...titleLines(fitted.text, spec.redact)),
        showLead && h('div', { style: { marginTop: 24, maxWidth: wide ? 820 : '100%', fontSize: 21, lineHeight: 1.5 } }, noWidow(typo(spec.lead!)))),
      spec.footer && footer(spec.footer, wide, spec.locale)),
    spec.media.kind === 'photo' ? await photo(spec.media) : spec.media.kind === 'stat' ? stat(spec.media.stat, spec.locale) : spec.media.kind === 'map' ? map(spec.media) : spec.media.kind === 'bars' ? bars(spec.media) : spec.media.kind === 'panels' ? panels(spec.media) : spec.media.kind === 'logo' ? await partyLogo(spec.media) : spec.media.kind === 'dots' ? dots(spec.media) : spec.media.kind === 'stamps' ? stamps(spec.media) : spec.media.kind === 'flags' ? await flags(spec.media) : null);
}

/** PNG 1200×630 z paletą 8-bit: zdjęcia B&W + kolory marki mieszczą się w niej bez widocznej straty. */
export async function renderOg(entry: OgEntry): Promise<Buffer> {
  if (entry.file) return sharp(sourceFile(entry.file)).resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover' }).png({ palette: true, quality: 90, compressionLevel: 9 }).toBuffer();

  const spec = entry.spec!;
  // ozdoba z nakładki sezonowej: szukana po id wśród wszystkich nakładek (datę sprawdził już preset)
  const decor = spec.decor ? overlays.find((o) => o.og?.id === spec.decor)?.og : undefined;
  const tree = spec.cover ? cover(spec.cover, decor?.cover, spec.locale) : spec.media.kind === 'versus' ? await versus(spec, spec.media.sides) : await layout(spec, entry.route);
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width: OG_WIDTH, height: OG_HEIGHT, fonts: await loadFonts() });
  return svgToPng(svg, { overlay: !spec.cover && decor?.page ? decor.page(OG_WIDTH, OG_HEIGHT) : undefined });
}
