/**
 * Grafika z porównywarki krajów (/kraje/porownaj/, od 17.12.2026). Kraje w kolumnach (2–4, z flagą), w wierszach
 * punkty porównywarki wybrane przez czytelnika (do COMPARE_LIMIT): liczba dużą cyfrą z paskiem pod nią — skala od zera,
 * wspólna w wierszu, jeden kolor dla wszystkich krajów (żaden nie jest wyróżniony) — albo zasada krótką frazą.
 * Rama infografik z ./rama.ts. Treść składa się sama (compareItem): tytuł z nazw krajów, miara z liczbą punktów i datą
 * danych, źródła z wybranych wierszy — bez pól do wpisania, żeby grafika z logo serwisu nie niosła cudzej tezy.
 * Rysuje ją przeglądarka (./porownanie-klient.ts, skrypt strony porównywarki), więc moduł jest bez Node.
 */
import { typo } from '@/lib/format';
import { BODY, DISPLAY, MONO, h, type Node } from '@/lib/og/atomy';
import { FORMATS, G, THEMES, flagBox, frame, textWidth, type FormatKey, type FrameItem, type FrameSource, type ThemeKey } from './rama';

export interface CompareCountry {
  name: string;
  /** SVG flagi z ui/flags */
  flagSvg: string;
}

export interface CompareCell {
  text: string;
  /** długość paska 0–1 wobec największej wartości w wierszu; tylko wiersze liczbowe */
  bar?: number;
  /** brak liczby albo opisu: tekst mniejszy i szary, bez paska */
  gap?: boolean;
}

export interface CompareRow {
  label: string;
  /** źródło i rok (wersaliki, mono) — przy liczbach */
  sub?: string;
  /** liczba z paskiem; bez tego — zasada (krótka fraza) */
  numeric: boolean;
  cells: CompareCell[];
}

export interface Compare {
  countries: CompareCountry[];
  rows: CompareRow[];
}

/** Najwięcej punktów na grafice: w poziomie mieszczą się cztery wiersze. */
export const COMPARE_LIMIT: Record<FormatKey, number> = { pion: 6, poziom: 4 };
/** Od tylu wierszy w pionie układ gęstnieje (mniejsze liczby i odstępy). */
const DENSE_FROM = 5;

/** Plex Mono: każdy znak ma 0,6 em szerokości — z tego szerokość linii źródeł. */
const MONO_EM = 0.6;
/** Najmniejsze pismo źródeł, zanim linia się złamie (px układu; PNG ma dwa razy więcej). */
const SOURCES_MIN = { pion: 11, poziom: 9 };

const CG = {
  pion: { labelW: 260, padL: 18, padL4: 14, padR: 10, colName: 34, colName4: 28, flagW: 40, flagGap: 12, headPad: 16, label: 21, labelDense: 19, sub: 12, big: 56, bigDense: 46, val: 24, val4: 20, gap: 18, bar: 10, barGap: 14, barGapDense: 10, padY: 22, padYDense: 14 },
  poziom: { labelW: 250, padL: 18, padL4: 16, padR: 10, colName: 22, colName4: 22, flagW: 28, flagGap: 8, headPad: 8, label: 15, labelDense: 15, sub: 9, big: 32, bigDense: 32, val: 16, val4: 15, gap: 13, bar: 6, barGap: 7, barGapDense: 7, padY: 10, padYDense: 10 },
};

export function compareLayout(set: FrameSource, i: FrameItem, c: Compare, f: FormatKey, theme: ThemeKey): Node {
  const C = THEMES[theme].colors;
  const g = CG[f];
  const n = c.countries.length;
  const dense = c.rows.length >= DENSE_FROM;
  const inner = FORMATS[f].width - 2 * G[f].padX;
  const colW = Math.floor((inner - g.labelW) / n);
  const padL = n === 4 ? g.padL4 : g.padL;
  const avail = colW - padL - g.padR;
  // przy czterech krajach w pionie flaga nad nazwą, inaczej obok
  const stackHead = f === 'pion' && n === 4;
  const cell = (style: Record<string, string | number>, ...children: (Node | false | undefined)[]) =>
    h('div', { style: { width: colW, flexShrink: 0, paddingLeft: padL, paddingRight: g.padR, ...style } }, ...children);

  // flagi w jednej linii: przy flagach nad nazwą wyrównanie do góry (dłuższa nazwa łamie się w dół)
  const header = h('div', { style: { alignItems: stackHead ? 'flex-start' : 'flex-end', paddingBottom: g.headPad } },
    h('div', { style: { width: g.labelW, flexShrink: 0 } }),
    ...c.countries.map((k) => cell(stackHead ? { flexDirection: 'column', alignItems: 'flex-start' } : { alignItems: 'center' },
      h('div', { style: stackHead ? { marginBottom: 10 } : { marginRight: g.flagGap } }, flagBox(k.flagSvg, g.flagW, C)),
      h('span', { style: { fontFamily: DISPLAY, fontWeight: 400, fontSize: n === 4 ? g.colName4 : g.colName, lineHeight: 1.05, letterSpacing: '-0.03em', color: C.ink } }, typo(k.name)))));

  const row = (r: CompareRow) => {
    // jedna wielkość cyfr w wierszu: największa, przy której najdłuższa liczba mieści się w kolumnie
    const base = dense ? g.bigDense : g.big;
    const widest = Math.max(...r.cells.filter((x) => !x.gap).map((x) => textWidth(x.text, 1)), 0.01);
    const big = Math.min(base, Math.floor(avail / widest));
    const value = (x: CompareCell) =>
      x.gap
        ? h('span', { style: { fontFamily: BODY, fontSize: g.gap, lineHeight: 1.25, color: C.muted } }, typo(x.text))
        : r.numeric
          ? h('div', { style: { flexDirection: 'column' } },
              h('span', { style: { fontFamily: DISPLAY, fontWeight: 300, fontSize: big, lineHeight: 1, letterSpacing: '-0.04em', color: C.ink } }, x.text),
              h('div', { style: { marginTop: dense ? g.barGapDense : g.barGap, width: Math.max(6, Math.round((x.bar ?? 0) * avail)), height: g.bar, background: C.bar } }))
          : h('span', { style: { fontFamily: BODY, fontSize: n === 4 ? g.val4 : g.val, lineHeight: 1.2, color: C.ink } }, typo(x.text));
    const padY = dense ? g.padYDense : g.padY;
    return h('div', { style: { paddingTop: padY, paddingBottom: padY, borderTop: `1px solid ${C.line}` } },
      h('div', { style: { width: g.labelW, flexShrink: 0, flexDirection: 'column', justifyContent: 'center', paddingRight: 16 } },
        h('span', { style: { fontFamily: BODY, fontSize: dense ? g.labelDense : g.label, lineHeight: 1.2, color: C.ink } }, typo(r.label)),
        r.sub && h('span', { style: { marginTop: f === 'pion' ? 6 : 3, fontFamily: MONO, fontSize: g.sub, lineHeight: 1.3, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted } }, typo(r.sub))),
      ...r.cells.map((x) => cell({ flexDirection: 'column', justifyContent: 'center' }, value(x))));
  };

  // źródła w jednej linii (jak w infografikach z /media/): przy wielu źródłach mniejsze pismo, nie druga linia.
  // Miejsce: szerokość treści bez kodu QR i odstępu 24 px przed nim (rama.ts, stopka).
  const sourcesW = inner - G[f].qr - 24;
  const sourcesSize = Math.max(SOURCES_MIN[f], Math.min(G[f].src, Math.floor(sourcesW / (MONO_EM * typo(i.sources).length))));
  return frame(set, { ...i, sourcesSize }, f, theme, h('div', { style: { flexDirection: 'column', width: inner, borderBottom: `1px solid ${C.line}` } }, header, ...c.rows.map(row)));
}

/** „Polska, Niemcy i Czechy”; średnia Unii w środku tytułu małą literą i bez łamania przed „UE-27”. */
export const compareTitle = (names: string[]) => {
  const parts = names.map((name, k) => (k > 0 && name.startsWith('Średnia') ? `ś${name.slice(1)}` : name).replace(/ (?=UE)/, '\u00a0'));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} i ${parts.at(-1)}` : parts[0];
};

/** Treść ramy: tytuł z nazw krajów, miara z liczbą punktów i datą danych, źródła w jednej linii. */
export function compareItem(names: string[], rows: number, points: number, date: string, sources: string): FrameItem {
  return {
    title: compareTitle(names),
    measure: `Porównywarka krajów · ${rows} z ${points} punktów · stan ${date}`,
    sources,
  };
}

/* ---------- Dane z porównywarki (/kraje/porownaj/grafika.json) → grafika ---------- */

/** Komórka jak w tabeli porównywarki: tekst, wartość do paska i rok liczby; `gap` — brak liczby albo opisu. */
export interface CompareDataCell { t: string; v?: number; y?: number; gap?: true }

export interface CompareData {
  /** data danych do druku, „17.12.2026” */
  date: string;
  /** konto X serwisu do stopki */
  handle: string;
  /** liczba punktów porównywarki */
  points: number;
  /** nazwa jak w nagłówku kolumny i adres pliku flagi */
  countries: Record<string, { name: string; flag: string }>;
  /** wiersze, które można wybrać na grafikę, w kolejności tabeli; `id` — znak punktu w adresie (POINT_IDS) */
  rows: { key: string; id: string; label: string; numeric: boolean; src?: string; year?: number; cells: Record<string, CompareDataCell> }[];
}

/**
 * Grafika dla krajów `codes` (kody jak w adresie, wielkie litery) i punktów `keys`: treść ramy, adres do stopki (kraje)
 * i do kodu QR (kraje i punkty — znaki z POINT_IDS) oraz wiersze. Pasek: wartość wobec największej w wierszu spośród wybranych krajów.
 */
export function buildCompare(data: CompareData, codes: string[], keys: string[], flagSvgs: Record<string, string>) {
  const rows = data.rows.filter((r) => keys.includes(r.key));
  const lower = (list: string[]) => list.map((c) => c.toLowerCase()).join(',');
  const route = `/kraje/porownaj/?kraje=${lower(codes)}`;
  // kod QR: korekcja L — adres z punktami mieści się wtedy w 33 modułach, jak kody grafik z /media/ (M dałoby 37)
  const set: FrameSource = { route, qrRoute: `${route}&punkty=${rows.map((r) => r.id).join('')}`, qrEcc: 'L', handle: data.handle };

  const compare: Compare = {
    countries: codes.map((c) => ({ name: data.countries[c].name, flagSvg: flagSvgs[c] })),
    rows: rows.map((r) => {
      const cells = codes.map((c) => r.cells[c] ?? { t: 'brak danych', gap: true as const });
      const max = Math.max(...cells.map((x) => x.v ?? 0));
      // rok w podpisie: wspólny dla miary albo z liczb wybranych krajów („2021–2024”, gdy różne)
      const years = [...new Set(cells.flatMap((x) => (x.gap || !x.y ? [] : [x.y])))].sort();
      const year = r.year ?? (years.length > 1 ? `${years[0]}–${years.at(-1)}` : years[0]);
      return {
        label: r.label,
        sub: r.numeric ? [r.src, year].filter(Boolean).join(' · ') : undefined,
        numeric: r.numeric,
        cells: cells.map((x) => (x.gap ? { text: x.t, gap: true } : { text: x.t, bar: r.numeric && max > 0 ? (x.v ?? 0) / max : undefined })),
      };
    }),
  };

  // źródła w jednej linii: instytucje z liczb („OECD / Gallup” to dwie), a na stronę odsyłają zasady (każdy kraj ma
  // własne źródło) i liczby z gwiazdką — spoza Eurostatu, z własnym źródłem i rokiem, innym niż w podpisie wiersza
  const srcs = [...new Set(rows.filter((r) => r.numeric && r.src).flatMap((r) => r.src!.split(' / ')))];
  const rules = rows.some((r) => !r.numeric);
  const star = compare.rows.some((r) => r.cells.some((x) => x.text.endsWith('*')));
  const onPage = star && rules ? ' · źródło i rok liczb z * oraz źródła zasad na stronie' : star ? ', źródło i rok liczby na stronie' : rules ? ' · zasady: źródła na stronie' : '';
  const sources = srcs.length
    ? `Źródła: ${srcs.join(', ')}${star ? ' · * spoza Eurostatu' : ''}${onPage}`
    : 'Źródło każdej zasady dla każdego kraju na stronie';

  const item = compareItem(codes.map((c) => data.countries[c].name), rows.length, data.points, data.date, sources);
  return { set, item, compare };
}
