/**
 * Najwyższe znane liczby godzin jednego lekarza w jednym szpitalu za jeden rok — infografiki „Podium godzin”
 * i „Jeden lekarz. Jeden szpital. Jeden rok.” przy /mechanizmy/wieloetatowosc/ (PL i EN). Źródła są w przypisach artykułu.
 *
 * To godziny wykazane w dokumentach szpitala, a nie potwierdzony czas pracy: w Braniewie i Bielsku Podlaskim część
 * mogła być liczona w kilku tytułach naraz. Bez liczb wyliczonych z kwoty i stawki (Wadowice 5180, Łosice ok. 6500).
 */
export interface HoursRecord {
  id: 'braniewo' | 'bielsk' | 'polsat' | 'sosnowiec' | 'ostrowiec' | 'warszawa';
  hours: number;
  /** rok, którego dotyczy liczba; brak = źródło go nie podaje */
  year?: number;
}

/** Od najwyższej. */
export const HOURS_RECORDS: HoursRecord[] = [
  { id: 'braniewo', hours: 11577, year: 2024 },
  { id: 'bielsk', hours: 7530, year: 2025 },
  // szpital bez nazwy w reportażu Polsat News (25.10.2026); najpierw podał 7161, po pytaniach poprawił
  { id: 'polsat', hours: 5345 },
  // szpital skorygował 4881 na 4812 w oświadczeniu dla TVN24
  { id: 'sosnowiec', hours: 4812, year: 2023 },
  // wystąpienie pokontrolne starostwa (kontrola 2025 r.); w 2024 r. najwięcej 4345
  { id: 'ostrowiec', hours: 4545, year: 2023 },
  { id: 'warszawa', hours: 3976, year: 2025 },
];

/** Rok przestępny. */
export const DAYS_2024 = 366;
export const HOURS_2024 = DAYS_2024 * 24;
/** Pełny etat w 2024 r. (art. 130 Kodeksu pracy): 251 dni roboczych po 8 godzin, z dniem wolnym za święto w sobotę 6 stycznia. */
export const FULL_TIME_2024 = 251 * 8;
