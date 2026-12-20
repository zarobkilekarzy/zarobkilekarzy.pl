/**
 * „Lekarz walizkowy” — model do infografiki-kalendarza przy tekście o wieloetatowości (sekcja „Lekarze objazdowi”).
 *
 * Definicja: NFZ, komunikat z 24.09.2026 — specjaliści, którzy przyjeżdżają tylko po to, aby wykonać zabieg
 * i rozliczyć się ze szpitalem, po czym wyjeżdżają, bez gwarancji dalszej opieki nad pacjentem. Od 1.01.2027 r. wybrane
 * zabiegi ortopedyczne, urologiczne i kręgosłupa nie dadzą się rozliczyć w zakresie chirurgia ogólna
 * (zarządzenie Prezesa NFZ 102/2026/DSOZ, § 4 ust. 5).
 *
 * Wyceny: katalog grup 1a (załącznik 1 do tego zarządzenia), wartość punktowa hospitalizacji. Jednej krajowej ceny
 * punktu nie ma — zależy od umowy szpitala z NFZ. 1,92 zł to cena „w niektórych obszarach (np. PSZ)” według wiceprezesa NFZ
 * (Rynek Zdrowia, 24.04.2026), więc przeliczenie na złote jest szacunkiem. Szpitale z sieci dostają ryczałt — kwota to
 * wycena zabiegów w NFZ (przychód szpitala), nie wynagrodzenie lekarza; tego nikt nie publikuje.
 *
 * Model (nie przypadek z dokumentów): ortopeda, cztery szpitale powiatowe, w każdym raz w tygodniu, trzy zabiegi na wizytę.
 */
export const LINKS = {
  notice: 'https://www.nfz.gov.pl/aktualnosci/aktualnosci-centrali/nfz-zmiany-w-chirurgii-i-rozszerzenie-modelu-placenia-za-jakosc-od-2027-r-,9018.html',
  order: 'https://baw.nfz.gov.pl/NFZ/document/44041/Zarzadzenie-102_2026_DSOZ',
  pointPrice: 'https://www.rynekzdrowia.pl/Polityka-zdrowotna/EKG-Wiceszef-NFZ-koszty-ustawy-placowej-w-2026-roku-wyniosa-ponad-70-mld-zl,283636,14.html',
};
export const NOTICE_DATE = '24.09.2026';
export const ORDER = '102/2026/DSOZ';
export const RULE_FROM = '1.01.2027';

/** zł za punkt — szacunek (zob. wyżej) */
export const POINT_PRICE = 1.92;
export const PER_VISIT = 3;
export const WEEKS = 4;

/** dzień tygodnia = szpital; grupa JGP z katalogu 1a i jej wartość punktowa (hospitalizacja) */
export const VISITS = [
  { hospital: 'A', jgp: 'H22', name: 'artroskopia lecznicza', points: 2185 },
  { hospital: 'B', jgp: 'H33', name: 'średni zabieg na kończynie dolnej', points: 4158 },
  { hospital: 'C', jgp: 'H21', name: 'rekonstrukcja artroskopowa', points: 3974 },
  { hospital: 'D', jgp: 'H23', name: 'artroskopia diagnostyczno-lecznicza', points: 1742 },
] as const;

export type Visit = (typeof VISITS)[number];

/** wycena jednej wizyty w złotych (trzy zabiegi) */
export const visitValue = (v: Visit) => PER_VISIT * v.points * POINT_PRICE;
export const PROCEDURES = WEEKS * VISITS.length * PER_VISIT;
export const MONTH_POINTS = WEEKS * VISITS.reduce((s, v) => s + PER_VISIT * v.points, 0);
/** wycena wszystkich zabiegów z kalendarza w złotych */
export const MONTH_VALUE = MONTH_POINTS * POINT_PRICE;
