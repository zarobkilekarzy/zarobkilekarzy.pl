/**
 * Zadowolenie z ochrony zdrowia a dostęp i skuteczność leczenia — sekcja /analizy/zadowolenie-z-ochrony-zdrowia/.
 * Pion: wskaźnik OECD (Gallup, 2024; OECD_COUNTRIES). Poziom: dwie miary Eurostatu dla krajów Unii z tego sondażu
 * (bez Bułgarii, Chorwacji, Cypru, Malty i Rumunii, których nie ma w zestawieniu OECD):
 * - hlth_cd_apr (aktualizacja 17.03.2026), 2023: zgony z przyczyn uleczalnych (mortalit=TRT, icd10=TOTAL, unit=RT, sex=T)
 *   na 100 tys. mieszkańców, współczynnik standaryzowany wiekiem, zgony przed 75. rokiem życia,
 * - hlth_silc_08 (aktualizacja 20.10.2026), 2025: niezaspokojona potrzeba badania lekarskiego, osoby 16+, powód „za drogo,
 *   za daleko albo lista oczekujących” (reason=TXP_TFAR_WLIST, quant_inc=TOTAL, sex=T), %; Litwa — dane wstępne (flaga p),
 *   Luksemburg — przerwa w serii (flaga b).
 * Odczyt 12.12.2026 dwiema drogami (API JSON-stat i SDMX 2.1 CSV) — wyniki identyczne; kraje z hubu zgadzają się
 * z src/data/kraje.ts (sprawdza to build niżej). Trend i korelacja — obliczenie redakcji, korelacja nie mówi o przyczynie.
 * Komponent: zadowolenie/LifePanels (panel z własną osią `axis`). EN: src/data/en/zadowolenie-dostep-leczenie.ts.
 */
import { COUNTRIES, country } from '@/data/kraje';
import { OECD_COUNTRIES } from '@/data/zadowolenie-z-ochrony-zdrowia';
import { scatterPanel, type PanelAxis, type ScatterPanel } from '@/data/zadowolenie-dlugosc-zycia';

const EUROSTAT = (code: string) => `https://ec.europa.eu/eurostat/databrowser/view/${code}/default/table?lang=en`;
export const TREATABLE_SOURCE = { label: 'Eurostat, zgony z przyczyn uleczalnych, hlth_cd_apr', href: EUROSTAT('hlth_cd_apr') };
export const UNMET_SOURCE = { label: 'Eurostat, niezaspokojone potrzeby badania lekarskiego, hlth_silc_08', href: EUROSTAT('hlth_silc_08') };

/** Zgony z przyczyn uleczalnych na 100 tys. mieszkańców, 2023 (Eurostat, hlth_cd_apr). */
export const TREATABLE: Record<string, number> = { Austria: 68.46, Belgia: 58.83, Czechy: 107.19, Dania: 66.11, Estonia: 115.79, Finlandia: 68.18, Francja: 58.76, Grecja: 84.11, Hiszpania: 60.18, Holandia: 59.97, Irlandia: 67.62, Litwa: 163.31, Luksemburg: 51.71, 'Łotwa': 189.45, Niemcy: 83.32, Polska: 132.71, Portugalia: 74.24, 'Słowacja': 161.14, 'Słowenia': 66.98, Szwecja: 58.37, 'Węgry': 172.31, 'Włochy': 61.85 };

/** Rezygnacja z badania lekarskiego z powodu kosztu, odległości lub kolejki, % osób 16+, 2025 (Eurostat, hlth_silc_08). */
export const UNMET: Record<string, number> = { Austria: 0.9, Belgia: 0.9, Czechy: 0.3, Dania: 2.9, Estonia: 7.7, Finlandia: 7.8, Francja: 3.7, Grecja: 11.5, Hiszpania: 1.6, Holandia: 0.5, Irlandia: 2.7, Litwa: 3.3, Luksemburg: 1.1, 'Łotwa': 7.6, Niemcy: 1.0, Polska: 2.9, Portugalia: 2.5, 'Słowacja': 1.1, 'Słowenia': 3.2, Szwecja: 2.1, 'Węgry': 1.4, 'Włochy': 2.5 };

// liczby krajów z hubu muszą być te same co w src/data/kraje.ts — inaczej dwie strony podałyby różne wartości;
// kraje Unii spoza sondażu OECD (Bułgaria, Chorwacja, Cypr, Malta, Rumunia) są w hubie, ale nie tutaj
for (const c of COUNTRIES) {
  for (const [key, values] of [['treatable', TREATABLE], ['unmet', UNMET]] as const) {
    const hub = c.code === 'EU' ? null : c.eurostat[key];
    if (hub !== null && c.name in values && values[c.name] !== hub) throw new Error(`${c.name}, ${key}: ${values[c.name]} tu, ${hub} w src/data/kraje.ts`);
  }
}

/** Średnie Unii i rezygnacja z powodu samej kolejki — z hubu krajów (te same zbiory i lata). */
const eu = country('EU').eurostat;
const pl = country('PL').eurostat;
export const EU_TREATABLE = eu.treatable!;
export const EU_UNMET = eu.unmet!;
export const EU_UNMET_WAIT = eu.unmetWait!;
export const PL_UNMET_WAIT = pl.unmetWait!;

/** Wyniki OECD tylko dla krajów z wartością Eurostatu; kraj Eurostatu spoza sondażu OECD to błąd w danych. */
const rowsFor = (values: Record<string, number>) => {
  const missing = Object.keys(values).filter((n) => !OECD_COUNTRIES.some(([name]) => name === n));
  if (missing.length) throw new Error(`Kraje bez wyniku OECD: ${missing.join(', ')}`);
  return OECD_COUNTRIES.filter(([n]) => n in values);
};

const withAxis = <K extends string>(panel: ScatterPanel<K>, axis: PanelAxis, subjectSide: 'left' | 'right'): ScatterPanel<K> => {
  const over = panel.points.filter((p) => p.x > axis.max || p.x < axis.min);
  if (over.length) throw new Error(`Poza osią ${axis.min}–${axis.max}: ${over.map((p) => p.name).join(', ')}`);
  return { ...panel, axis, subjectSide };
};

export const ACCESS_PANELS: ScatterPanel<'treatable' | 'unmet'>[] = [
  // podpis Polski z lewej: z prawej zasłaniałby Litwę i Słowację
  withAxis(scatterPanel('treatable', 'Zgony z przyczyn uleczalnych', 'Eurostat, 2023 · im mniej, tym lepiej', rowsFor(TREATABLE), TREATABLE, 'zgony z przyczyn uleczalnych'), {
    min: 0, max: 200, ticks: [0, 50, 100, 150, 200], last: '200', unit: ' na 100 tys.', decimals: 1,
    title: 'zgony do uniknięcia leczeniem na 100 tys. mieszkańców →', caption: 'Kraje: odsetek zadowolonych i zgony z przyczyn uleczalnych na 100 tys. mieszkańców',
  }, 'left'),
  // podpis Polski z prawej: z lewej nachodziłby na podpis linii 50%
  withAxis(scatterPanel('unmet', 'Rezygnacja z wizyty u lekarza', 'Eurostat, 2025 · im mniej, tym lepiej', rowsFor(UNMET), UNMET, 'rezygnacja z badania lekarskiego'), {
    min: 0, max: 12, ticks: [0, 3, 6, 9, 12], last: '12%', unit: '%', decimals: 1,
    title: 'rezygnujący z powodu kosztu, odległości lub kolejki →', caption: 'Kraje: odsetek zadowolonych i odsetek rezygnujących z badania lekarskiego',
  }, 'right'),
];

export const accessPanel = (key: 'treatable' | 'unmet') => ACCESS_PANELS.find((p) => p.key === key)!;

/** Kraje z wyższą wartością miary niż Polska (gorszym wynikiem), od najwyższej. */
export const worseThanPoland = (key: 'treatable' | 'unmet') => {
  const { points, subject } = accessPanel(key);
  const pl = points.find((p) => p.name === subject)!;
  return points.filter((p) => p.x > pl.x).sort((a, b) => b.x - a.x);
};
