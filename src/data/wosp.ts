/**
 * Finały Wielkiej Orkiestry Świątecznej Pomocy — „kwota zebrana” według fundacji (ostateczna, ogłaszana w marcu po
 * wyciągach bankowych). To darowizny prywatne, nie środki NFZ. Używane jako jednostka skali (infografika
 * „Jedna lipcowa podwyżka płac kosztuje NFZ … Finałów WOŚP”, zestaw `ustawa-podwyzkowa`).
 *
 * Kwoty sprawdzone na stronie fundacji 15.12.2026. Pełna seria finałów 1–34 (1–18 w USD) jest w researchu, nie tutaj.
 */

export const LINKS = {
  /** zestawienie fundacji: cel, kwota deklarowana i kwota zebrana każdego finału */
  finals: 'https://www.wosp.org.pl/aktualnosci/ile-pieniedzy-zebrala-wosp-w-ciagu-30-lat',
  /** rozliczenia i sprawozdania finansowe fundacji */
  settlements: 'https://www.wosp.org.pl/fundacja/wazne/rozliczenia',
} as const;

export interface WospFinal {
  /** numer finału */
  no: number;
  /** rok finału (styczeń) */
  year: number;
  /** kwota zebrana, zł */
  amount: number;
}

export const FINALS: WospFinal[] = [
  { no: 33, year: 2025, amount: 289_068_047.77 },
  { no: 34, year: 2026, amount: 263_477_929.83 },
];

/** Finał z danego roku. */
export const wospFinal = (year: number): WospFinal => {
  const f = FINALS.find((x) => x.year === year);
  if (!f) throw new Error(`Brak finału WOŚP z ${year} r.`);
  return f;
};
