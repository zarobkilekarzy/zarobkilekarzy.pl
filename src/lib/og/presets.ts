/**
 * Presety obrazków OG: dane strony → specyfikacja do renderu.
 * Kaskada: preset typu strony ← nadpisanie `og` ← własny plik `og.image`.
 * Nowy typ strony = nowa funkcja presetu; szablon (render.ts) i endpoint zostają bez zmian.
 */
import type { ImageMetadata } from 'astro';
import type { IconName } from '@/icons';
import type { OgCover, OgDots, OgOverride, OgPage, OgStat } from '@/types';
import { PICTOGRAMS, type PictogramName } from '@/lib/siatka/piktogramy';
import { ekgLines, frameLines } from '@/lib/siatka';
import { articleHref, getFootnotes, readingMinutes, sectionOf, type Article } from '@/lib/content';
import { formatDate, formatDateIn, plural } from '@/lib/format';
import type { Locale } from '@/i18n/locales';
import { SECTIONS_EN, enHref, esHref, type Translated, type TranslatedEs } from '@/i18n/translations';
import { activeOverlays } from '@/data/nakladki';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
/** Najdłuższy tytuł (bez ręcznych podziałów), który mieści się w kolumnie obok mediów. */
export const NARROW_TITLE_MAX = 80;

export type OgMedia =
  | { kind: 'photo'; src: ImageMetadata; position: string; badge?: string; icon?: IconName; color?: boolean; overhang?: number }
  | { kind: 'stat'; stat: OgStat }
  | ({ kind: 'map' } & NonNullable<OgPage['map']>)
  | ({ kind: 'bars' } & NonNullable<OgPage['bars']>)
  | { kind: 'panels'; panels: NonNullable<OgPage['panels']> }
  | { kind: 'logo'; logo: NonNullable<OgPage['logo']> }
  | ({ kind: 'dots' } & OgDots)
  | { kind: 'stamps'; stamps: NonNullable<OgPage['stamps']> }
  | { kind: 'flags'; flags: NonNullable<OgPage['flags']> }
  | { kind: 'versus'; sides: NonNullable<OgPage['versus']> }
  | { kind: 'none' };

/** Gotowa specyfikacja obrazka — wejście szablonu. */
export interface OgSpec {
  /** „\n” = ręczny podział wiersza */
  title: string;
  eyebrow?: string;
  lead?: string;
  footer?: { text: string; flags?: boolean };
  /** lead bez względu na długość tytułu */
  leadAlways?: boolean;
  media: OgMedia;
  /** okładka na cały kadr — szablon pomija wtedy tytuł, media i stopkę */
  cover?: OgCover;
  /** ozdoba z aktywnej nakładki sezonowej (src/data/nakladki.ts → `og.id`): na okładce `og.cover`, na białych
   * obrazkach `og.page`; zmienia wersję obrazka (?v=), więc serwisy pobierają go na nowo */
  decor?: string;
  /** identyfikator na zaczernionym ostatnim słowie tytułu (OgPage.redact) */
  redact?: string;
  /** język stałych napisów szablonu („Obserwuj”/„Follow”, etykiety dokładności); domyślnie polski */
  locale?: Locale;
}

/** Obrazek jednej trasy: generowany ze `spec` albo gotowy plik (`file`). */
export interface OgEntry {
  route: string;
  /** og:image:alt */
  alt: string;
  spec?: OgSpec;
  file?: ImageMetadata;
}

/** Wartości domyślne z presetu, zanim nałożymy nadpisanie. */
interface Defaults {
  title: string;
  eyebrow?: string;
  lead?: string;
  photo?: ImageMetadata;
  position?: string;
  badge?: string;
  icon?: IconName;
  footer?: OgSpec['footer'];
  map?: OgPage['map'];
  bars?: OgPage['bars'];
  panels?: OgPage['panels'];
  logo?: OgPage['logo'];
  dots?: OgDots;
  stamps?: OgPage['stamps'];
  flags?: OgPage['flags'];
  versus?: OgPage['versus'];
  leadAlways?: boolean;
  redact?: string;
  locale?: Locale;
}

/** Siatka z kropek w kolumnie mediów (470×518): 20×22 pola po ~23 px. */
const DOT_COLS = 20;
const DOT_ROWS = 22;

/** Piktogram albo uderzenie EKG z kropek na polu z plusów — grafika wybrana wprost (`og.pictogram`). */
const pictogramDots = (name: PictogramName | 'ekg'): OgDots =>
  name === 'ekg'
    ? { mask: ekgLines(DOT_COLS, DOT_ROWS), codes: { '#': { size: 'on', color: 'blue' } } }
    : { mask: frameLines(PICTOGRAMS[name], DOT_COLS, DOT_ROWS), codes: { '#': { size: 'on', color: 'blue' }, o: { size: 'mid', color: 'blue' } } };

/** Skróty, po których kropka nie kończy zdania („500 tys. CAD”, „art. 27a”; „approx. PLN”, „print No. 3157”). */
const ABBR: Record<Locale, RegExp> = {
  pl: /(?:^|\s)(?:tys|mln|mld|ok|r|art|ust|pkt|nr|dr|prof|np|tj|m\.in|ds|godz|min)\.$/i,
  en: /(?:^|\s)(?:approx|no|nos|art|e\.g|i\.e|etc|vs|dr|prof|bn|cf|para|pp?|st)\.$/i,
};

/** Pierwsze zdanie tekstu albo nic, gdy jest dłuższe niż 120 znaków (lepiej brak leadu niż ucięty). */
export function firstSentence(text: string, locale: Locale = 'pl'): string | undefined {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„“])/);
  let out = parts.shift() ?? '';
  while (parts.length && ABBR[locale].test(out)) out += ` ${parts.shift()}`;
  return out.length <= 120 ? out : undefined;
}

/** id ozdoby OG z nakładki, która dziś działa (np. świąteczna) */
const overlayDecor = () => activeOverlays().find((o) => o.og)?.og?.id;

function compose(route: string, d: Defaults, o: OgOverride & { cover?: OgCover } = {}): OgEntry {
  const title = o.title ?? d.title;
  // porównanie: same nazwy partii są na obrazku tylko jako logo i podpis — w tekście alternatywnym wprost
  const alt = title.replace(/\s*\n\s*/g, ' ') + (d.versus ? `: ${d.versus[0].name} i ${d.versus[1].name}` : '');
  if (o.image) return { route, alt, file: o.image };

  const photo = o.illustration ?? o.photo ?? d.photo;
  const mode = o.media ?? 'auto';
  // piktogram zabiera kolumnę mediów — za długi tytuł zostaje na całą szerokość, bez niego
  const fitsNarrow = title.includes('\n') || title.length <= NARROW_TITLE_MAX;
  const dots = d.dots ?? (o.pictogram && fitsNarrow ? pictogramDots(o.pictogram) : undefined);
  // obrazek domyślny jest bez ilustracji: grafikę ma tylko strona, która ją sobie wybrała
  const kind = mode === 'auto' ? (d.redact ? 'none' : d.versus ? 'versus' : o.stat ? 'stat' : photo ? 'photo' : d.map ? 'map' : d.bars ? 'bars' : d.panels ? 'panels' : d.logo ? 'logo' : d.stamps ? 'stamps' : d.flags ? 'flags' : dots ? 'dots' : 'none') : mode;

  let media: OgMedia = { kind: 'none' };
  if (kind === 'stat' && o.stat) {
    media = { kind: 'stat', stat: o.stat };
  } else if (kind === 'map' && d.map) {
    media = { kind: 'map', ...d.map };
  } else if (kind === 'bars' && d.bars) {
    media = { kind: 'bars', ...d.bars };
  } else if (kind === 'panels' && d.panels) {
    media = { kind: 'panels', panels: d.panels };
  } else if (kind === 'dots' && dots) {
    media = { kind: 'dots', ...dots };
  } else if (kind === 'stamps' && d.stamps) {
    media = { kind: 'stamps', stamps: d.stamps };
  } else if (kind === 'flags' && d.flags) {
    media = { kind: 'flags', flags: d.flags };
  } else if (kind === 'versus' && d.versus) {
    media = { kind: 'versus', sides: d.versus };
  } else if (kind === 'logo' && d.logo) {
    media = { kind: 'logo', logo: d.logo };
  } else if (kind === 'photo' && o.illustration) {
    media = { kind: 'photo', src: o.illustration, position: o.position ?? '50% 50%', color: true };
  } else if (kind === 'photo' && photo) {
    const badge = o.badge === false ? undefined : (o.badge ?? d.badge);
    // pas poza ramką ma tylko plik podany wprost w `og.photo`, nie okładka
    const overhang = photo === o.photo ? o.overhang : undefined;
    media = { kind: 'photo', src: photo, position: o.position ?? d.position ?? '50% 50%', badge, icon: d.icon, ...(overhang && { overhang }) };
  } else if (kind !== 'none') {
    console.warn(`[og] ${route}: media „${kind}” bez danych (og.${kind === 'photo' ? 'photo / og.illustration' : 'stat'}) — obrazek bez mediów`);
  }

  return {
    route,
    alt,
    spec: {
      title,
      eyebrow: o.eyebrow ?? d.eyebrow,
      lead: o.lead === false ? undefined : (o.lead ?? d.lead),
      footer: d.footer,
      leadAlways: d.leadAlways,
      redact: d.redact,
      media,
      cover: o.cover,
      ...(overlayDecor() && { decor: overlayDecor() }),
      ...(d.locale === 'en' && { locale: d.locale }),
    },
  };
}

/**
 * Artykuł: etykieta sekcji, lead = pierwsze zdanie, okładka, stopka z liczbą przypisów i datą.
 * `media` — wykres w miejscu zdjęcia (src/data/og.ts → ogArticleMedia); okładka ma pierwszeństwo.
 */
export function articleOg(article: Article, media: Pick<OgPage, 'bars' | 'panels' | 'dots' | 'stamps' | 'flags' | 'map'> = {}): OgEntry {
  const { title, summary, cover, coverPosition, badge, updated, date, og } = article.data;
  const when = updated ?? date;
  const notes = getFootnotes(article).count;
  const footer = [
    notes > 0 && `${notes} ${plural(notes, ['przypis', 'przypisy', 'przypisów'])}`,
    when && `${updated ? 'aktualizacja' : 'publikacja'} ${formatDate(when)}`,
    article.data.readingTime && `${readingMinutes(article)} min czytania`,
  ]
    .filter(Boolean)
    .join(' · ');

  return compose(
    articleHref(article),
    {
      title,
      eyebrow: sectionOf(article).label,
      lead: firstSentence(summary),
      photo: cover,
      position: coverPosition,
      badge,
      // ta sama ikona co etykieta na okładce w blocks/ArticleFeature
      icon: 'pin',
      footer: { text: footer },
      ...media,
    },
    og,
  );
}

/**
 * Tłumaczenie artykułu (/en/…): tekst i stopka po angielsku, grafika z polskiego oryginału (okładka, piktogram).
 * `media` — wykres z podpisami po angielsku (src/data/en/og.ts); z polskiego `og` przechodzi tylko grafika bez tekstu
 * (zdjęcie, ilustracja, kadr, piktogram), a tekst nadpisuje `og` tłumaczenia.
 */
export function articleOgEn({ article, source }: Translated | TranslatedEs, media: Pick<OgPage, 'bars' | 'panels' | 'dots' | 'stamps' | 'flags' | 'map'> = {}): OgEntry {
  const { updated, date, cover, coverPosition, category } = source.data;
  const when = updated ?? date;
  const notes = getFootnotes(article).count;
  const footer = [
    notes > 0 && `${notes} ${notes === 1 ? 'note' : 'notes'}`,
    when && `${updated ? 'updated' : 'published'} ${formatDateIn(when, 'en')}`,
    `${readingMinutes(article)} min read`,
  ]
    .filter(Boolean)
    .join(' · ');
  const pl = source.data.og ?? {};
  const visual = { photo: pl.photo, illustration: pl.illustration, position: pl.position, overhang: pl.overhang, pictogram: pl.pictogram, ...((pl.media === 'none' || pl.media === 'panels') && { media: pl.media }) };

  return compose(
    article.collection === 'articlesEs' ? esHref({ article, source }) : enHref({ article, source }),
    {
      title: article.data.title,
      eyebrow: SECTIONS_EN[category].label,
      lead: firstSentence(article.data.summary, 'en'),
      photo: cover,
      position: coverPosition,
      icon: 'pin',
      footer: { text: footer },
      locale: 'en',
      ...media,
    },
    { ...visual, ...article.data.og },
  );
}

const PAGE_FOOTER: Record<Locale, string> = { pl: 'Bez emocji, ze źródłami.', en: 'Calmly, with sources.' };

/** Strona spoza kolekcji (src/data/og.ts, src/data/en/og.ts): wszystko podane wprost; stopka domyślnie z hasłem serwisu. */
export function pageOg(route: string, { footer, badgeIcon, map, bars, panels, logo, dots, stamps, flags, versus, leadAlways, redact, ...page }: OgPage, locale: Locale = 'pl'): OgEntry {
  return compose(route, { title: page.title, footer: footer ?? { text: PAGE_FOOTER[locale] }, icon: badgeIcon, map, bars, panels, logo, dots, stamps, flags, versus, leadAlways, redact, locale }, page);
}
