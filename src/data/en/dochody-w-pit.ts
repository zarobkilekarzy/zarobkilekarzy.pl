// SPDX-License-Identifier: CC-BY-NC-SA-4.0
/**
 * Wersja angielska modułu src/data/dochody-w-pit.ts: te same liczby (importowane), angielskie nazwy
 * 59 specjalizacji (tłumaczenie zbioru na CC BY-NC-SA 4.0, więc na tej samej licencji). Kwoty dotyczą 2025 r. (zeznania PIT), więc euro po średnim kursie NBP z 2025 r.;
 * płace GUS z maja 2026 r. — po kursie z buildu. Treść: src/content/en/articles/doctor-income-tax-returns.mdx.
 * Brak nazwy dla specjalizacji z modułu polskiego zatrzymuje build.
 */
import { BOTTOM as BOTTOM_PL, ROWS as ROWS_PL, SPREAD as SPREAD_PL, TOP as TOP_PL, type PitRow } from '@/data/dochody-w-pit';
import { getRatesFor } from '@/i18n/rates';
import { chartRates } from '@/i18n/money';

export { LINKS, SOURCE, PEOPLE, BY_FORM, NO_SCALE, MULTI_FORM, SMALLEST, flatShare } from '@/data/dochody-w-pit';

const NAMES: Record<string, string> = {
  'Endokrynologia ginekologiczna i rozrodczość': 'Gynaecological endocrinology and reproductive medicine',
  Neurochirurgia: 'Neurosurgery',
  Kardiochirurgia: 'Cardiac surgery',
  'Chirurgia naczyniowa': 'Vascular surgery',
  'Chirurgia onkologiczna': 'Surgical oncology',
  Urologia: 'Urology',
  'Chirurgia plastyczna': 'Plastic surgery',
  'Chirurgia klatki piersiowej': 'Thoracic surgery',
  'Radiologia i diagnostyka obrazowa': 'Radiology and diagnostic imaging',
  'Anestezjologia i intensywna terapia': 'Anaesthesiology and intensive care',
  'Ortopedia i traumatologia narządu ruchu': 'Orthopaedics and traumatology',
  'Transplantologia kliniczna': 'Clinical transplantology',
  'Radioterapia onkologiczna': 'Radiation oncology',
  'Ginekologia onkologiczna': 'Gynaecological oncology',
  'Medycyna ratunkowa': 'Emergency medicine',
  Gastroenterologia: 'Gastroenterology',
  'Otorynolaryngologia dziecięca': 'Paediatric otorhinolaryngology',
  'Medycyna nuklearna': 'Nuclear medicine',
  'Chirurgia ogólna': 'General surgery',
  Patomorfologia: 'Pathomorphology',
  Kardiologia: 'Cardiology',
  'Onkologia kliniczna': 'Clinical oncology',
  Hematologia: 'Haematology',
  'Chirurgia dziecięca': 'Paediatric surgery',
  Angiologia: 'Angiology',
  'Chirurgia szczękowo-twarzowa': 'Maxillofacial surgery',
  Endokrynologia: 'Endocrinology',
  Neonatologia: 'Neonatology',
  'Gastroenterologia dziecięca': 'Paediatric gastroenterology',
  Nefrologia: 'Nephrology',
  'Kardiologia dziecięca': 'Paediatric cardiology',
  Okulistyka: 'Ophthalmology',
  Ortodoncja: 'Orthodontics',
  Otorynolaryngologia: 'Otorhinolaryngology',
  'Położnictwo i ginekologia': 'Obstetrics and gynaecology',
  Neurologia: 'Neurology',
  'Endokrynologia i diabetologia dziecięca': 'Paediatric endocrinology and diabetology',
  'Medycyna pracy': 'Occupational medicine',
  'Nefrologia dziecięca': 'Paediatric nephrology',
  'Psychiatria dzieci i młodzieży': 'Child and adolescent psychiatry',
  Psychiatria: 'Psychiatry',
  'Dermatologia i wenerologia': 'Dermatology and venereology',
  Diabetologia: 'Diabetology',
  'Audiologia i foniatria': 'Audiology and phoniatrics',
  'Choroby płuc': 'Pulmonology',
  Alergologia: 'Allergology',
  'Choroby zakaźne': 'Infectious diseases',
  Reumatologia: 'Rheumatology',
  'Choroby wewnętrzne': 'Internal medicine',
  'Medycyna rodzinna': 'Family medicine',
  'Medycyna sportowa (cywilna)': 'Sports medicine (civilian)',
  'Chirurgia stomatologiczna': 'Oral surgery',
  Pediatria: 'Paediatrics',
  'Neurologia dziecięca': 'Paediatric neurology',
  'Rehabilitacja medyczna': 'Medical rehabilitation',
  'Stomatologia dziecięca': 'Paediatric dentistry',
  Periodontologia: 'Periodontology',
  'Protetyka stomatologiczna': 'Prosthodontics',
  'Stomatologia zachowawcza z endodoncją': 'Conservative dentistry with endodontics',
};

/** Angielska nazwa specjalizacji z zestawienia MF. */
export const nameEn = (pl: string) => {
  const en = NAMES[pl];
  if (!en) throw new Error(`[en/dochody-w-pit] brak angielskiej nazwy specjalizacji: ${pl}`);
  return en;
};

const translate = (row: PitRow): PitRow => ({ ...row, name: nameEn(row.name) });

export const ROWS: readonly PitRow[] = ROWS_PL.map(translate);
export const TOP = translate(TOP_PL);
export const BOTTOM = translate(BOTTOM_PL);

const named = <T extends { name: string }>(x: T): T => ({ ...x, name: nameEn(x.name) });
export const SPREAD = {
  top: { min: named(SPREAD_PL.top.min), max: named(SPREAD_PL.top.max) },
  bottom: { min: named(SPREAD_PL.bottom.min), max: named(SPREAD_PL.bottom.max) },
};

/** kursy do podpisów wykresów i tabel w złotych: PIT za 2025 r. i płace GUS z maja 2026 r. */
export const r2025 = await getRatesFor(2025);
export const r2026 = await getRatesFor(2026);
export const CHART_RATES = chartRates([r2025]);
export const CHART_RATES_GUS = chartRates([r2025, r2026]);
