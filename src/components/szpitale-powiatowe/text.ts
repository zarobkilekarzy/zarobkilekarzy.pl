/** Napisy obu map w dwóch językach — wspólne dla serwera (.astro) i przeglądarki. Nazwy miejscowości zostają po polsku. */
import type { Locale } from '@/i18n/locales';
import { formatEN, formatPL, plural } from '@/lib/format';
import { TOWNS, type tally } from './area';

type Tally = ReturnType<typeof tally>;

const pl = {
  pick: 'Sprawdź miejscowość',
  pickEmpty: 'Wybierz albo dotknij punktu',
  area: {
    to: ['do Sanoka', 'do Leska', 'do Ustrzyk Dolnych'],
    legend: { same: 'ani minuty dłużej', upTo15: 'do 15 minut dłużej', more: 'ponad 15 minut dłużej' },
    question: 'Które szpitale działają?',
    zoomIn: 'Przybliż mapę',
    zoomOut: 'Oddal mapę',
    credit: '© autorzy OpenStreetMap',
    wheel: (key: string) => `${key} + kółko przybliża mapę`,
    /** ta sama nazwa w dwóch miejscach: dopisek, do którego szpitala jest bliżej */
    repeated: (name: string, minutes: number, town: string) => `${name} (${minutes} min do szpitala: ${town})`,
    places: (n: number) => `${n} ${plural(n, ['miejscowość', 'miejscowości', 'miejscowości'])}`,
    most: (max: number) => `Najwięcej: o\u00a0${max}\u00a0min dłużej.`,
    allOpen: 'W tym wariancie działają wszystkie trzy szpitale.',
    open: (towns: string[]) => `${towns.length === 1 ? 'Działa' : 'Działają'}: ${towns.join(' i ')}.`,
    lastOne: 'Żeby go wyłączyć, włącz najpierw inny.',
    card: (name: string, extra: number) => (extra <= 0 ? `${name}: bez zmiany.` : `${name}: ${Math.round(extra) < 1 ? 'niecałą minutę' : `o ${Math.round(extra)} min`} dłużej niż do najbliższego z\u00a0trzech.`),
    aria: (towns: string[], s: Tally) => `Mapa powiatów sanockiego, leskiego i bieszczadzkiego. Wariant: ${towns.length === 1 ? 'działa' : 'działają'} ${towns.join(', ')}. Z ${s.all} miejscowości ${s.same} nie ma dalej ani o minutę, ${s.upTo15} ma do 15 minut dłużej, a ${s.more} ponad 15 minut dłużej.`,
  },
  net: {
    /** licznik: `n` i `km` to gotowe znaczniki <b> */
    count: (n: string, total: number, km: string) => `${n} z ${total} szpitali ma następny najwyżej ${km} dalej`,
    range: 'Odległość do następnego szpitala',
    value: (km: number, n: number, total: string) => `${km} km: ${n} z ${total} szpitali`,
    aria: (km: number, n: number, total: string) => `Mapa Polski z ${total} szpitalami I stopnia i okręgiem ${km} km wokół każdego. Następny szpital najwyżej ${km} km dalej ma ${n} z nich.`,
    inside: 'ma następny szpital w tej odległości',
    outside: 'ma dalej',
    answer: (name: string, count: number, km: number, next: string) => {
      const many = count > 1 ? ` (${count} ${plural(count, ['szpital', 'szpitale', 'szpitali'])} I stopnia)` : '';
      return `${name}${many}: ${km < 0.05 ? 'następny szpital z sieci jest w tej samej gminie' : `do następnego szpitala z sieci jest ${formatPL(km, 0)} km w linii prostej (${next})`}.`;
    },
  },
};

const en: typeof pl = {
  pick: 'Check a place',
  pickEmpty: 'Choose or tap a point',
  area: {
    to: TOWNS.map((t) => `to ${t}`),
    legend: { same: 'not a minute longer', upTo15: 'up to 15 minutes longer', more: 'over 15 minutes longer' },
    question: 'Which hospitals are open?',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    credit: '© OpenStreetMap contributors',
    wheel: (key) => `${key} + scroll to zoom the map`,
    repeated: (name, minutes, town) => `${name} (${minutes} min to the hospital in ${town})`,
    places: (n) => `${n} ${n === 1 ? 'place' : 'places'}`,
    most: (max) => `At most: ${max}\u00a0min longer.`,
    allOpen: 'In this variant all three hospitals are open.',
    open: (towns) => `Open: ${towns.join(' and ')}.`,
    lastOne: 'To switch it off, switch another on first.',
    card: (name, extra) => (extra <= 0 ? `${name}: no change.` : `${name}: ${Math.round(extra) < 1 ? 'less than a minute' : `${Math.round(extra)} min`} longer than to the nearest of the three.`),
    aria: (towns, s) => `Map of the Sanok, Lesko and Bieszczady counties. Variant: open in ${towns.join(', ')}. Of ${s.all} places, ${s.same} are not a minute further away, ${s.upTo15} are up to 15 minutes further and ${s.more} more than 15 minutes further.`,
  },
  net: {
    count: (n, total, km) => `${n} of ${total} hospitals have another one no more than ${km} away`,
    range: 'Distance to the next hospital',
    value: (km, n, total) => `${km} km: ${n} of ${total} hospitals`,
    aria: (km, n, total) => `Map of Poland with ${total} first-level hospitals and a ${km} km circle around each. ${n} of them have another hospital no more than ${km} km away.`,
    inside: 'has another hospital within this distance',
    outside: 'the next one is further away',
    answer: (name, count, km, next) => {
      const many = count > 1 ? ` (${count} first-level hospitals)` : '';
      return `${name}${many}: ${km < 0.05 ? 'the next network hospital is in the same municipality' : `the next network hospital is ${formatEN(km, 0)} km away in a straight line (${next})`}.`;
    },
  },
};

export const MAP_TEXT: Record<Locale, typeof pl> = { pl, en };
