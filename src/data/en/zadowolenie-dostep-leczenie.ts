/**
 * Wersja angielska modułu src/data/zadowolenie-dostep-leczenie.ts: te same liczby i obliczenia (importowane),
 * tu tylko angielskie nazwy krajów, opisy paneli i podpisy osi.
 */
import { ACCESS_PANELS, worseThanPoland as worseThanPolandPl } from '@/data/zadowolenie-dostep-leczenie';
import type { PanelAxis, ScatterPanel } from '@/data/zadowolenie-dlugosc-zycia';
import { countryEn } from '@/data/en/zadowolenie-z-ochrony-zdrowia';

export { EU_TREATABLE, EU_UNMET, EU_UNMET_WAIT, PL_UNMET_WAIT, TREATABLE, UNMET, accessPanel } from '@/data/zadowolenie-dostep-leczenie';

const EUROSTAT = (code: string) => `https://ec.europa.eu/eurostat/databrowser/view/${code}/default/table?lang=en`;
export const TREATABLE_SOURCE_EN = { label: 'Eurostat, treatable mortality, hlth_cd_apr', href: EUROSTAT('hlth_cd_apr') };
export const UNMET_SOURCE_EN = { label: 'Eurostat, unmet needs for medical examination, hlth_silc_08', href: EUROSTAT('hlth_silc_08') };

const TEXT: Record<'treatable' | 'unmet', { name: string; measure: string; axis: Pick<PanelAxis, 'unit' | 'title' | 'caption'> }> = {
  treatable: {
    name: 'Treatable mortality', measure: 'Eurostat, 2023 · lower is better',
    axis: { unit: ' per 100,000', title: 'deaths avoidable through treatment per 100,000 people →', caption: 'Countries: share satisfied and treatable deaths per 100,000 people' },
  },
  unmet: {
    name: 'Forgoing a doctor’s visit', measure: 'Eurostat, 2025 · lower is better',
    axis: { unit: '%', title: 'forgoing due to cost, distance or waiting list →', caption: 'Countries: share satisfied and share forgoing a medical examination' },
  },
};

export const ACCESS_PANELS_EN: ScatterPanel<'treatable' | 'unmet'>[] = ACCESS_PANELS.map((p) => ({
  ...p,
  name: TEXT[p.key].name,
  measure: TEXT[p.key].measure,
  axis: { ...p.axis!, ...TEXT[p.key].axis },
  subject: countryEn(p.subject),
  points: p.points.map((pt) => ({ ...pt, name: countryEn(pt.name) })),
}));

/** Kraje z wyższą wartością miary niż Polska, od najwyższej — nazwy angielskie. */
export const worseThanPoland = (key: 'treatable' | 'unmet') => worseThanPolandPl(key).map((p) => ({ ...p, name: countryEn(p.name) }));
