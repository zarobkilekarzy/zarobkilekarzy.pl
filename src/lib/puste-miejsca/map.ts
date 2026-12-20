/**
 * Mapa „Obsada rezydentur według województw” (jesień 2026) dla analizy o pustych miejscach
 * specjalizacyjnych: warstwa „Wszystkie specjalizacje” i po jednej na każdą dziedzinę z rezydenturami
 * (wybór z listy — PolandMap `picker`). Dane: data/puste-miejsca-specjalizacyjne.ts (REGIONS,
 * REGION_FIELDS). Kontrakt warstwy: lib/mapa/types.
 */
import { formatDate, formatPL, slug, typo } from '@/lib/format';
import { geo, regionByName } from '@/lib/mapa/geo';
import { homogeneityP } from '@/lib/mapa/stat';
import type { MapSet, RegionLayer } from '@/lib/mapa/types';
import { AUTUMN_2026, EXPECTED_RANGE, FIELDS_2026, LINKS, REGION_FIELDS, REGIONS, regionFill } from '@/data/puste-miejsca-specjalizacyjne';

/** Wspólna skala wszystkich warstw — po przełączeniu ten sam kolor znaczy to samo; ostatnia klasa = komplet. */
const EDGES = [50, 70, 90, 100];
const LABELS = ['poniżej 50%', '50–70%', '70–90%', '90–99%', 'komplet (100%)'];
const TITLE = 'Obsadzone rezydentury, jesień 2026';
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const terytOf = (name: (typeof REGIONS)[number]['name']) => regionByName.get(name)!.teryt;

/** Odsetek na mapie bez przeskoku klasy przy zaokrągleniu (49,6% nie może wyglądać jak „50%” w klasie „poniżej 50%”). */
const shown = (v: number) => {
  const r = Math.round(v);
  return `${formatPL(EDGES.some((e) => v < e && r >= e) ? Math.floor(v) : r)}%`;
};
const counts = (values: number[]) =>
  LABELS.map((_, k) => values.filter((v) => (k === 0 || v >= EDGES[k - 1]) && (k === EDGES.length || v < EDGES[k])).length);

const sources: RegionLayer['sources'] = [
  { label: 'Źródło', name: 'CMKP, wykaz miejsc i ostateczna lista zakwalifikowanych, jesień 2026', href: LINKS.qualified2026, detail: 'liczenie własne' },
  { label: 'Granice', name: `${geo.source.name}, ${geo.source.publisher}`, href: geo.source.url, detail: `stan ${formatDate(new Date(geo.source.asOf))}` },
];
const caption = typo('Po dwóch etapach naboru, bez trzeciego (349 rezydentur priorytetowych bez podziału na województwa). Obsadzone = lekarze zakwalifikowani na liście ostatecznej.');

const p = homogeneityP(REGIONS.map((r) => ({ k: r.filled, n: r.rez })));
const total = AUTUMN_2026.residency;

const all: RegionLayer = {
  kind: 'regions',
  id: 'obsada',
  label: 'Wszystkie specjalizacje',
  alt: 'Mapa województw: odsetek miejsc rezydenckich obsadzonych jesienią 2026 r. Te same liczby są w rankingu obok mapy.',
  scale: { title: TITLE, edges: EDGES, labels: LABELS, counts: counts(REGIONS.map(regionFill)) },
  summary: { value: `${formatPL((100 * total.filled) / total.offered)}%`, text: typo(`rezydentur obsadzonych w kraju (${formatPL(total.filled)} z ${formatPL(total.offered)})`) },
  ranking: { title: 'Obsadzone rezydentury według województw', max: 100 },
  note: typo(
    `Gdyby każda dziedzina obsadzała się w województwie tak jak w kraju, obsada wyniosłaby wszędzie <b>od ${formatPL(EXPECTED_RANGE.min)} do ${formatPL(EXPECTED_RANGE.max)}%</b>.` +
      (p < 0.001 ? ' Różnice między województwami są znacznie większe niż przypadkowe.' : ''),
  ),
  caption,
  sources,
  regions: REGIONS.map((r) => {
    const v = regionFill(r);
    return {
      teryt: terytOf(r.name),
      value: v,
      display: shown(v),
      exact: `${formatPL(v, 1)}%`,
      detail: `${r.filled} z ${r.rez}`,
      tip: {
        title: capitalize(r.name),
        meta: typo(`${r.filled} z ${r.rez} rezydentur obsadzonych (${formatPL(v, 1)}%)`),
        rows: [
          ['przy krajowej obsadzie dziedzin', `${formatPL(r.expected, 1)}%`],
          ['jesień 2025', `${formatPL((100 * r.y2025[1]) / r.y2025[0], 1)}%`],
        ],
      },
    };
  }),
};

/** Warstwa jednej dziedziny: województwa bez rezydentur w tej dziedzinie zostają szare. */
function fieldLayer(name: string): RegionLayer | null {
  const f = FIELDS_2026.find((x) => x.name === name)!;
  if (!f.rez) return null;
  const cells = REGION_FIELDS.find((x) => x.name === name)!.cells.map((c, i) => ({ ...c, region: REGIONS[i].name, fill: c.rez ? (100 * c.rezFilled) / c.rez : NaN }));
  const withRez = cells.filter((c) => c.rez > 0);
  const without = cells.length - withRez.length;
  const small = withRez.some((c) => c.rez < 5);
  const v = (100 * f.rezFilled) / f.rez;
  const note = [
    f.non ? `Miejsca pozarezydenckie: <b>${formatPL(f.nonFilled)} z ${formatPL(f.non)}</b> obsadzonych.` : 'Miejsc pozarezydenckich nie było.',
    without ? `W ${without} ${without === 1 ? 'województwie' : 'województwach'} nie było rezydentur w tej dziedzinie (szare).` : '',
    small ? 'Przy kilku miejscach w województwie jedno przyjęcie zmienia odsetek o kilkanaście punktów i więcej.' : '',
  ].filter(Boolean).join(' ');
  return {
    kind: 'regions',
    id: `d-${slug(name)}`,
    label: name,
    group: f.dental ? 'Dziedziny lekarsko-dentystyczne' : 'Dziedziny lekarskie',
    alt: `Mapa województw: odsetek rezydentur w dziedzinie ${name.toLowerCase()} obsadzonych jesienią 2026 r. Te same liczby są w rankingu obok mapy.`,
    scale: { title: TITLE, edges: EDGES, labels: LABELS, counts: counts(withRez.map((c) => c.fill)) },
    summary: { value: shown(v), text: typo(`rezydentur obsadzonych w kraju (${formatPL(f.rezFilled)} z ${formatPL(f.rez)})`) },
    ranking: { title: `Obsadzone rezydentury: ${name.toLowerCase()}`, max: 100 },
    note: typo(note),
    caption,
    sources,
    regions: withRez.map((c) => ({
      teryt: terytOf(c.region),
      value: c.fill,
      display: shown(c.fill),
      exact: `${formatPL(c.fill, 1)}%`,
      detail: `${c.rezFilled} z ${c.rez}`,
      tip: {
        title: capitalize(c.region),
        meta: typo(`${name}: ${c.rezFilled} z ${c.rez} rezydentur obsadzonych (${formatPL(c.fill, 1)}%)`),
        rows: c.non ? [['miejsca pozarezydenckie', `${c.nonFilled} z ${c.non}`]] : [],
      },
    })),
  };
}

const byField = [...FIELDS_2026]
  .sort((a, b) => a.name.localeCompare(b.name, 'pl'))
  .map((f) => fieldLayer(f.name))
  .filter((l): l is RegionLayer => l !== null);

export const pusteMiejscaMap: MapSet = { id: 'puste-miejsca', layers: [all, ...byField] };
