/**
 * Mapa „Obsada rezydentur według województw” (jesień 2026) dla analizy o pustych miejscach
 * specjalizacyjnych: warstwa „Wszystkie specjalizacje” i po jednej na każdą dziedzinę z rezydenturami
 * (wybór z listy — PolandMap `picker`). Dane: data/puste-miejsca-specjalizacyjne.ts (REGIONS,
 * REGION_FIELDS). Kontrakt warstwy: lib/mapa/types.
 *
 * Dwa zestawy z tych samych liczb: `puste-miejsca` (polski) i `puste-miejsca-en` (tłumaczenie
 * /en/analysis/empty-specialist-training-places/, nazwy dziedzin z data/en/puste-miejsca-specjalizacyjne.ts).
 * Identyfikatory warstw w obu językach z polskich nazw dziedzin.
 */
import { formatDate, formatDateIn, formatEN, formatPL, slug, typo } from '@/lib/format';
import { geo, regionByName } from '@/lib/mapa/geo';
import { homogeneityP } from '@/lib/mapa/stat';
import type { MapSet, RegionLayer } from '@/lib/mapa/types';
import { AUTUMN_2026, EXPECTED_RANGE, FIELDS_2026, LINKS, REGION_FIELDS, REGIONS, regionFill } from '@/data/puste-miejsca-specjalizacyjne';
import { fieldEn, regionEn } from '@/data/en/puste-miejsca-specjalizacyjne';

/** Wspólna skala wszystkich warstw — po przełączeniu ten sam kolor znaczy to samo; ostatnia klasa = komplet. */
const EDGES = [50, 70, 90, 100];
const terytOf = (name: (typeof REGIONS)[number]['name']) => regionByName.get(name)!.teryt;
const counts = (values: number[], n: number) =>
  Array.from({ length: n }, (_, k) => values.filter((v) => (k === 0 || v >= EDGES[k - 1]) && (k === EDGES.length || v < EDGES[k])).length);

/** Napisy mapy w jednym języku. */
interface MapText {
  set: string;
  /** zapis liczb */
  num: (n: number, decimals?: number) => string;
  /** typografia (polska: twarde spacje po spójnikach) */
  typo: (s: string) => string;
  /** nazwa dziedziny na mapie i liście wyboru */
  field: (pl: string) => string;
  region: (pl: string) => string;
  /** sortowanie listy wyboru */
  collator: string;
  title: string;
  labels: string[];
  sources: RegionLayer['sources'];
  caption: string;
  allLabel: string;
  allAlt: string;
  summary: (filled: string, total: string) => string;
  rankingAll: string;
  noteAll: (min: string, max: string, significant: boolean) => string;
  tipMeta: (filled: number, rez: number, pct: string) => string;
  tipExpected: string;
  tip2025: string;
  of: (a: number, b: number) => string;
  groups: [dental: string, medical: string];
  fieldAlt: (name: string) => string;
  rankingField: (name: string) => string;
  noteNon: (filled: string, total: string) => string;
  noteNoNon: string;
  noteWithout: (n: number) => string;
  noteSmall: string;
  tipField: (name: string, filled: number, rez: number, pct: string) => string;
  tipNon: string;
}

const PL: MapText = {
  set: 'puste-miejsca',
  num: formatPL,
  typo,
  field: (n) => n,
  region: (n) => n.charAt(0).toUpperCase() + n.slice(1),
  collator: 'pl',
  title: 'Obsadzone rezydentury, jesień 2026',
  labels: ['poniżej 50%', '50–70%', '70–90%', '90–99%', 'komplet (100%)'],
  sources: [
    { label: 'Źródło', name: 'CMKP, wykaz miejsc i ostateczna lista zakwalifikowanych, jesień 2026', href: LINKS.qualified2026, detail: 'liczenie własne' },
    { label: 'Granice', name: `${geo.source.name}, ${geo.source.publisher}`, href: geo.source.url, detail: `stan ${formatDate(new Date(geo.source.asOf))}` },
  ],
  caption: 'Po dwóch etapach naboru, bez trzeciego (349 rezydentur priorytetowych bez podziału na województwa). Obsadzone = lekarze zakwalifikowani na liście ostatecznej.',
  allLabel: 'Wszystkie specjalizacje',
  allAlt: 'Mapa województw: odsetek miejsc rezydenckich obsadzonych jesienią 2026 r. Te same liczby są w rankingu obok mapy.',
  summary: (filled, total) => `rezydentur obsadzonych w kraju (${filled} z ${total})`,
  rankingAll: 'Obsadzone rezydentury według województw',
  noteAll: (min, max, significant) =>
    `Gdyby każda dziedzina obsadzała się w województwie tak jak w kraju, obsada wyniosłaby wszędzie <b>od ${min} do ${max}%</b>.` +
    (significant ? ' Różnice między województwami są znacznie większe niż przypadkowe.' : ''),
  tipMeta: (filled, rez, pct) => `${filled} z ${rez} rezydentur obsadzonych (${pct})`,
  tipExpected: 'przy krajowej obsadzie dziedzin',
  tip2025: 'jesień 2025',
  of: (a, b) => `${a} z ${b}`,
  groups: ['Dziedziny lekarsko-dentystyczne', 'Dziedziny lekarskie'],
  fieldAlt: (name) => `Mapa województw: odsetek rezydentur w dziedzinie ${name.toLowerCase()} obsadzonych jesienią 2026 r. Te same liczby są w rankingu obok mapy.`,
  rankingField: (name) => `Obsadzone rezydentury: ${name.toLowerCase()}`,
  noteNon: (filled, total) => `Miejsca pozarezydenckie: <b>${filled} z ${total}</b> obsadzonych.`,
  noteNoNon: 'Miejsc pozarezydenckich nie było.',
  noteWithout: (n) => `W ${n} ${n === 1 ? 'województwie' : 'województwach'} nie było rezydentur w tej dziedzinie (szare).`,
  noteSmall: 'Przy kilku miejscach w województwie jedno przyjęcie zmienia odsetek o kilkanaście punktów i więcej.',
  tipField: (name, filled, rez, pct) => `${name}: ${filled} z ${rez} rezydentur obsadzonych (${pct})`,
  tipNon: 'miejsca pozarezydenckie',
};

const EN: MapText = {
  set: 'puste-miejsca-en',
  num: formatEN,
  typo: (s) => s,
  field: fieldEn,
  region: regionEn,
  collator: 'en',
  title: 'Residency places filled, autumn 2026',
  labels: ['below 50%', '50–70%', '70–90%', '90–99%', 'all filled (100%)'],
  sources: [
    { label: 'Source', name: 'CMKP, list of places and final list of qualified doctors, autumn 2026', href: LINKS.qualified2026, detail: 'our count' },
    { label: 'Boundaries', name: `National Register of Boundaries (${geo.source.name}), ${geo.source.publisher}`, href: geo.source.url, detail: `as of ${formatDateIn(new Date(geo.source.asOf), 'en')}` },
  ],
  caption: 'After two stages of recruitment, without the third (349 priority residency places, not broken down by voivodeship). Filled = doctors qualified on the final list.',
  allLabel: 'All specialties',
  allAlt: 'Map of voivodeships: share of residency places filled in autumn 2026. The same figures are in the ranking next to the map.',
  summary: (filled, total) => `of residency places filled nationwide (${filled} of ${total})`,
  rankingAll: 'Residency places filled by voivodeship',
  noteAll: (min, max, significant) =>
    `If every field filled its places in each voivodeship as it does nationwide, the fill rate would be <b>${min} to ${max}%</b> everywhere.` +
    (significant ? ' The differences between voivodeships are much larger than chance would explain.' : ''),
  tipMeta: (filled, rez, pct) => `${filled} of ${rez} residency places filled (${pct})`,
  tipExpected: 'at the national fill rate of its fields',
  tip2025: 'autumn 2025',
  of: (a, b) => `${a} of ${b}`,
  groups: ['Dental fields', 'Medical fields'],
  fieldAlt: (name) => `Map of voivodeships: share of residency places in ${name.toLowerCase()} filled in autumn 2026. The same figures are in the ranking next to the map.`,
  rankingField: (name) => `Residency places filled: ${name.toLowerCase()}`,
  noteNon: (filled, total) => `Non-residency places: <b>${filled} of ${total}</b> filled.`,
  noteNoNon: 'There were no non-residency places.',
  noteWithout: (n) => `In ${n} ${n === 1 ? 'voivodeship' : 'voivodeships'} there were no residency places in this field (grey).`,
  noteSmall: 'With only a few places in a voivodeship, one admission changes the share by a dozen or more points.',
  tipField: (name, filled, rez, pct) => `${name}: ${filled} of ${rez} residency places filled (${pct})`,
  tipNon: 'non-residency places',
};

const p = homogeneityP(REGIONS.map((r) => ({ k: r.filled, n: r.rez })));
const total = AUTUMN_2026.residency;

function build(t: MapText): MapSet {
  /** Odsetek na mapie bez przeskoku klasy przy zaokrągleniu (49,6% nie może wyglądać jak „50%” w klasie „poniżej 50%”). */
  const shown = (v: number) => {
    const r = Math.round(v);
    return `${t.num(EDGES.some((e) => v < e && r >= e) ? Math.floor(v) : r)}%`;
  };
  const scale = (values: number[]) => ({ title: t.title, edges: EDGES, labels: t.labels, counts: counts(values, t.labels.length) });
  const caption = t.typo(t.caption);

  const all: RegionLayer = {
    kind: 'regions',
    id: 'obsada',
    label: t.allLabel,
    alt: t.allAlt,
    scale: scale(REGIONS.map(regionFill)),
    summary: { value: `${t.num((100 * total.filled) / total.offered)}%`, text: t.typo(t.summary(t.num(total.filled), t.num(total.offered))) },
    ranking: { title: t.rankingAll, max: 100 },
    note: t.typo(t.noteAll(t.num(EXPECTED_RANGE.min), t.num(EXPECTED_RANGE.max), p < 0.001)),
    caption,
    sources: t.sources,
    regions: REGIONS.map((r) => {
      const v = regionFill(r);
      return {
        teryt: terytOf(r.name),
        value: v,
        display: shown(v),
        exact: `${t.num(v, 1)}%`,
        detail: t.of(r.filled, r.rez),
        tip: {
          title: t.region(r.name),
          meta: t.typo(t.tipMeta(r.filled, r.rez, `${t.num(v, 1)}%`)),
          rows: [
            [t.tipExpected, `${t.num(r.expected, 1)}%`],
            [t.tip2025, `${t.num((100 * r.y2025[1]) / r.y2025[0], 1)}%`],
          ],
        },
      };
    }),
  };

  /** Warstwa jednej dziedziny: województwa bez rezydentur w tej dziedzinie zostają szare. */
  function fieldLayer(plName: string): RegionLayer | null {
    const f = FIELDS_2026.find((x) => x.name === plName)!;
    if (!f.rez) return null;
    const name = t.field(plName);
    const cells = REGION_FIELDS.find((x) => x.name === plName)!.cells.map((c, i) => ({ ...c, region: REGIONS[i].name, fill: c.rez ? (100 * c.rezFilled) / c.rez : NaN }));
    const withRez = cells.filter((c) => c.rez > 0);
    const without = cells.length - withRez.length;
    const small = withRez.some((c) => c.rez < 5);
    const v = (100 * f.rezFilled) / f.rez;
    const note = [f.non ? t.noteNon(t.num(f.nonFilled), t.num(f.non)) : t.noteNoNon, without ? t.noteWithout(without) : '', small ? t.noteSmall : ''].filter(Boolean).join(' ');
    return {
      kind: 'regions',
      id: `d-${slug(plName)}`,
      label: name,
      group: f.dental ? t.groups[0] : t.groups[1],
      alt: t.fieldAlt(name),
      scale: scale(withRez.map((c) => c.fill)),
      summary: { value: shown(v), text: t.typo(t.summary(t.num(f.rezFilled), t.num(f.rez))) },
      ranking: { title: t.rankingField(name), max: 100 },
      note: t.typo(note),
      caption,
      sources: t.sources,
      regions: withRez.map((c) => ({
        teryt: terytOf(c.region),
        value: c.fill,
        display: shown(c.fill),
        exact: `${t.num(c.fill, 1)}%`,
        detail: t.of(c.rezFilled, c.rez),
        tip: {
          title: t.region(c.region),
          meta: t.typo(t.tipField(name, c.rezFilled, c.rez, `${t.num(c.fill, 1)}%`)),
          rows: c.non ? [[t.tipNon, t.of(c.nonFilled, c.non)]] : [],
        },
      })),
    };
  }

  const byField = [...FIELDS_2026]
    .sort((a, b) => t.field(a.name).localeCompare(t.field(b.name), t.collator))
    .map((f) => fieldLayer(f.name))
    .filter((l): l is RegionLayer => l !== null);

  return { id: t.set, layers: [all, ...byField] };
}

export const pusteMiejscaMap = build(PL);
export const pusteMiejscaMapEn = build(EN);
