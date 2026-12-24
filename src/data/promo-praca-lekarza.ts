/**
 * Grafiki promocyjne przewodnika „Jak zostać lekarzem w Polsce” (po angielsku, z kodem QR do wersji EN):
 * kafle do pobrania na dole artykułu (`blocks/PromoGraphics`). Teza na grafikach: „Around 1 in 10 doctors
 * reports over PLN 1 million (€235,000) a year” — liczona niżej z tych samych danych co `/dane/dochody-w-pit/`.
 */
import allRoads from '@/assets/promo/praca-lekarza/all-roads.png';
import boardingPass from '@/assets/promo/praca-lekarza/boarding-pass.png';
import doctorsWanted from '@/assets/promo/praca-lekarza/doctors-wanted.png';
import thisCoat from '@/assets/promo/praca-lekarza/this-coat.jpg';
import kursy from '@/data/kurs-nbp-roczne.json';
import { PEOPLE, ROWS, SOURCE } from '@/data/dochody-w-pit';

export const PROMO_PLN = 1_000_000;
/** w euro po średnim kursie NBP z roku danych; na grafikach w dół, do 5 tys. */
export const PROMO_EUR = Math.floor(PROMO_PLN / kursy.years[`${SOURCE.year}` as '2025'].EUR / 5000) * 5000;

/**
 * Udział osób powyżej progu — SZACUNEK: źródło podaje tylko decyle w specjalizacjach. Między sąsiednimi decylami
 * interpolacja logarytmiczna, powyżej D9 ogon Pareto wyznaczony przez D8 i D9.
 */
const shareAbove = (d: readonly number[], limit: number) => {
  const k = d.findIndex((v) => v > limit);
  if (k < 0) return 0.1 * (d[8] / limit) ** (Math.log(2) / Math.log(d[8] / d[7]));
  if (k === 0) return 1 - (0.1 * limit) / d[0];
  return 1 - (k + Math.log(limit / d[k - 1]) / Math.log(d[k] / d[k - 1])) / 10;
};
export const PROMO_SHARE = ROWS.reduce((acc, row) => acc + row.count.total * shareAbove(row.d, PROMO_PLN), 0) / PEOPLE;
if (PROMO_EUR !== 235_000 || PROMO_SHARE < 0.09 || PROMO_SHARE > 0.11)
  throw new Error(`[promo-praca-lekarza] grafiki nieaktualne: ponad ${PROMO_PLN} zł (${PROMO_EUR} €) wykazuje szacunkowo ${(PROMO_SHARE * 100).toFixed(1)}%`);

const claim = 'Around one in ten doctors reports over PLN 1 million (€235,000) a year. QR code to the guide.';
export const PROMO = [
  { src: boardingPass, title: 'Your next stop is Poland', file: 'zarobkilekarzy-boarding-pass.png', alt: `Boarding pass from anywhere to Poland for “Dr. You”, with flight routes on a map. ${claim}` },
  { src: thisCoat, title: 'This coat is waiting for you', file: 'zarobkilekarzy-this-coat.jpg', alt: `White coat on a hanger with a “Dr. You” badge. ${claim}` },
  { src: doctorsWanted, title: 'Doctors wanted', file: 'zarobkilekarzy-doctors-wanted.png', alt: `Map of Poland with a “Doctors wanted” sign. ${claim}` },
  { src: allRoads, title: 'All roads lead to Poland', file: 'zarobkilekarzy-all-roads.png', alt: `Four roads leading to Poland: EU diploma, LEW exam, nostrification, minister’s consent. ${claim}` },
];
