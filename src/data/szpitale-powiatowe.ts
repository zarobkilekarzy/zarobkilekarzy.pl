/**
 * Artykuł /analizy/szpitale-powiatowe/: sieć szpitali I stopnia, porodówki w Bieszczadach i rachunek dyżuru.
 * Wszystkie liczby modeli liczą się tutaj z założeń, żeby tekst i wykresy się nie rozjechały.
 */
import network from './siec-szpitali.json';
import area from './geo/bieszczady.json';
import { communePoint, geo } from '@/lib/mapa/geo';
import { tally, type Place } from '@/components/szpitale-powiatowe/area';

export const LINKS = {
  psz: 'https://www.nfz.gov.pl/biuletyn-informacji-publicznej-podkarpackiego-ow-nfz/wykaz-szpitali-zakwalifikowanych-do-psz',
  prg: 'https://www.geoportal.gov.pl/pl/dane/panstwowy-rejestr-granic-prg/',
  nfzLesko: 'https://www.nfz.gov.pl/aktualnosci/aktualnosci-centrali/informacja-dotyczaca-statusu-oddzialu-ginekologiczno-polozniczego-w-lesku,8910.html',
  interpelacja: 'https://api.sejm.gov.pl/sejm/term10/interpellations/10572/body',
  zol: 'https://tvn24.pl/rzeszow/lesko-zamiast-porodowki-zaklad-opiekunczo-leczniczy-st9118966',
  bdl: 'https://bdl.stat.gov.pl',
  osrm: 'https://project-osrm.org/',
  osm: 'https://www.openstreetmap.org/copyright',
  nik: 'https://www.nik.gov.pl/plik/id,28082,vp,30905.pdf',
  zpp: 'https://www.zpp.pl/storage/files/2026-04//08462406e31e01f9efb3252bc7e4b9c91626.pdf',
};

/* ---------- sieć: odległość do następnego szpitala ---------- */

type Point = [number, number];
const pointsOf = (level: '1' | '2' | '3'): Point[] =>
  network.levels[level].map((teryt) => {
    const p = communePoint(teryt);
    if (!p) throw new Error(`siec-szpitali.json: brak gminy ${teryt}`);
    return p;
  });
/** Szpitale I stopnia: środki gmin w układzie mapy (lib/mapa/geo). */
export const FIRST_LEVEL = pointsOf('1');
const ALL = [...FIRST_LEVEL, ...pointsOf('2'), ...pointsOf('3')];
/** 1 km w jednostkach mapy */
export const KM = 1000 * geo.projection.scale;
const names: Record<string, string> = network.names;
const TERYT = [...network.levels['1'], ...network.levels['2'], ...network.levels['3']];
/** Dla każdego szpitala I stopnia: odległość (km) do następnego szpitala z sieci i kod TERYT gminy, w której stoi. */
const nearest = FIRST_LEVEL.map((p, i) => {
  let best = { km: Infinity, teryt: '' };
  ALL.forEach((q, j) => {
    const km = Math.hypot(p[0] - q[0], p[1] - q[1]) / KM;
    if (j !== i && km < best.km) best = { km, teryt: TERYT[j]! };
  });
  return best;
});
const within = (km: number) => nearest.filter((d) => d.km <= km).length;
export const NETWORK = { first: FIRST_LEVEL.length, all: ALL.length, within20: within(20), within30: within(30) };

/** Kod miasta: dzielnice Warszawy (1465xx) leżą na mapie w jednym punkcie, więc to jedno miejsce. */
const placeOf = (teryt: string) => (teryt.startsWith('1465') ? '1465' : teryt);

/** Miejsca na mapie Polski: gmina ze szpitalami I stopnia (kilka w jednej gminie = jeden punkt). */
export interface NetworkPlace { name: string; x: number; y: number; count: number; km: number; next: string }
export const NETWORK_PLACES: NetworkPlace[] = [...new Set(network.levels['1'].map(placeOf))]
  .map((place) => {
    const here = network.levels['1'].filter((t) => placeOf(t) === place);
    const teryt = here[0]!;
    const i = network.levels['1'].indexOf(teryt);
    const [x, y] = FIRST_LEVEL[i]!;
    return { name: names[teryt]!, x, y, count: here.length, km: nearest[i]!.km, next: names[nearest[i]!.teryt]! };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'pl'));

/* ---------- Lesko ---------- */

export const YEAR_HOURS = 365 * 24;
/** 74 porody w I połowie 2025 r. (oddział zawieszony od 1.07.2025): 181 dni × 24 h */
export const LESKO = { births: 74, hours: 181 * 24, monthlyCost: 500_000, perBirth: 4_900 };
export const hoursPerBirth = Math.round(LESKO.hours / LESKO.births);
export const breakEven = Math.round(LESKO.monthlyCost / LESKO.perBirth);
/** GUS BDL, urodzenia żywe 2025 według miejsca zamieszkania matki: powiaty sanocki, leski, bieszczadzki */
export const BIRTHS = 410 + 120 + 84;
export const sharedHours = Math.round(YEAR_HOURS / BIRTHS);

/** Miejscowości trzech powiatów z czasami przejazdu do trzech szpitali (OSRM); podział liczy components/szpitale-powiatowe/area.ts. */
export const AREA = area;
export const AREA_PLACES = area.places as Place[];
export const PLACES = tally(AREA_PLACES, [false, true, false]);

/* ---------- przykład: czterech lekarzy, trzy szpitale ---------- */

const WEEKS = 46;
export const FOUR = { work: 4 * 48 * WEEKS, spare: 4 * 48 * WEEKS - YEAR_HOURS };
const visits = (duty: number) => (12 * 60 * WEEKS - duty * YEAR_HOURS) * 2;
/** 12 lekarzy po 60 h tygodniowo, wizyta 30 min: trzy osobne dyżury albo jeden dwuosobowy */
export const VISITS = { separate: visits(3), joint: visits(2) };
export const DUTY_YEAR = YEAR_HOURS * 200;

/** Średnie czekanie w kolejce w długościach wizyty: M/M/c, obciążenie `load` (wzór Erlanga C). */
function wait(c: number, load: number): number {
  const a = c * load;
  let term = 1, sum = 0;
  for (let k = 0; k < c; k++) { sum += term; term *= a / (k + 1); }
  const tail = term / (1 - load);
  return tail / (sum + tail) / (c * (1 - load));
}
export const QUEUE = { separate: wait(1, 0.9), joint: wait(3, 0.9) };

/**
 * Model „o ile mniej szpitali” (obliczenia własne na wykazach NFZ i ludności gmin): z 429 punktów I–III stopnia zdejmujemy kolejno
 * szpitale I stopnia, od tych z najmniejszą liczbą mieszkańców w pobliżu, dopóki nikt nie ma dalej niż 30 km (a kto ma dalej dziś — nie dalej
 * niż dziś). Droga = linia prosta × 1,3. Które szpitale zdjął model, nie podajemy: nie zna budynków, sprzętu ani zespołów.
 */
export const MODEL = {
  before: 429, after: 329,
  avg: [7.8, 9.0], within15: [73.4, 68.2], within30: [97.6, 97.6],
} as const;
