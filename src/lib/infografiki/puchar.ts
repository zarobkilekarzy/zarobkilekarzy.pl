/** Puchar za miejsce 1–3: infografika „podium” (render.ts) i tabela rekordów (rekordy/RecordTable). */

/** Złoto, srebro, brąz: jasny, główny i ciemny odcień — te same w obu motywach. */
export const METAL = [['#F7D372', '#E5AE2B', '#B27C0B'], ['#DDE2EA', '#B4BCCB', '#7F899C'], ['#E0AE84', '#C08450', '#8A5729']];

/** Cyfra na pucharze: zawsze ciemna, bo metal jest jasny w obu motywach. */
export const CUP_INK = '#040B1B';

export const CUP_VIEWBOX = '0 0 200 220';

/** Kształty pucharu w układzie CUP_VIEWBOX, bez cyfry. */
export const cupShapes = ([light, mid, dark]: string[]): string =>
  `<path d="M52 34H22c-4 0-6 3-6 7 0 34 17 57 48 62M148 34h30c4 0 6 3 6 7 0 34-17 57-48 62" fill="none" stroke="${mid}" stroke-width="13" stroke-linecap="round"/><path d="M46 12h108v52c0 42-22 72-54 72S46 106 46 64z" fill="${mid}"/><path d="M46 12h30v52c0 34 8 60 24 72-32 0-54-30-54-72z" fill="${light}"/><rect x="38" y="4" width="124" height="16" rx="5" fill="${dark}"/><path d="M90 134h20v28c0 6 6 12 16 16H74c10-4 16-10 16-16z" fill="${dark}"/><rect x="58" y="176" width="84" height="16" rx="3" fill="${mid}"/><rect x="44" y="192" width="112" height="28" rx="3" fill="${dark}"/>`;
