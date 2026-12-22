/** Rachunek mapy trzech powiatów — wspólny dla serwera (AreaMap, tekst artykułu) i przeglądarki (area-client). */

/** [nazwa, x, y, minuty do Sanoka, do Leska, do Ustrzyk Dolnych]; x i y w setkach metrów od Leska */
export type Place = [string, number, number, number, number, number];
/** które szpitale działają: Sanok, Lesko, Ustrzyki Dolne */
export type Open = [boolean, boolean, boolean];
export type Kind = 'same' | 'mid' | 'far';

export const TOWNS = ['Sanok', 'Lesko', 'Ustrzyki Dolne'] as const;
/** „do Sanoka” */
export const TO = ['do Sanoka', 'do Leska', 'do Ustrzyk Dolnych'] as const;

export const timesOf = (p: Place): [number, number, number] => [p[3], p[4], p[5]];

/** Najbliższy działający szpital i o ile minut dłużej niż wtedy, gdy działają wszystkie trzy. */
export function nearestOf(p: Place, open: Open): { to: number; minutes: number; extra: number } {
  const t = timesOf(p);
  let to = -1;
  t.forEach((v, i) => { if (open[i] && (to < 0 || v < t[to]!)) to = i; });
  return { to, minutes: t[to]!, extra: Math.round((t[to]! - Math.min(...t)) * 10) / 10 };
}

export const kindOf = (extra: number): Kind => (extra <= 0 ? 'same' : extra <= 15 ? 'mid' : 'far');

export function tally(places: Place[], open: Open) {
  const out = { all: places.length, same: 0, upTo15: 0, more: 0, max: 0 };
  for (const p of places) {
    const { extra } = nearestOf(p, open);
    const k = kindOf(extra);
    if (k === 'same') out.same++; else if (k === 'mid') out.upTo15++; else out.more++;
    if (extra > out.max) out.max = extra;
  }
  out.max = Math.round(out.max);
  return out;
}

/** Kształt punktu (jednostki: px przy powiększeniu 1): koło, mniejsze koło, kwadrat. */
export const SHAPE: Record<Kind, string> = {
  same: 'M-4.6 0a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0Z',
  mid: 'M-3.8 0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0-7.6 0Z',
  far: 'M-4.2-4.2H4.2V4.2H-4.2Z',
};
