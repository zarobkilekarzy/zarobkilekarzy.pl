import type { ImageMetadata } from 'astro';
import { getUntrackedImage } from 'astro/assets/image-asset';

/**
 * Kopia metadanych obrazka bez śledzenia. W buildzie odczyt `src` importowanego obrazka (wprost,
 * przez spread albo `JSON.stringify`) oznacza oryginał jako „użyty wprost” i Astro kopiuje go do
 * dist/_astro obok wersji zoptymalizowanych — kilka MB nieużywanych JPG. `getUntrackedImage()` (ta sama,
 * której Astro używa w `getImage()`) zwraca kopię bez tego znacznika; poza buildem obrazek jest zwykłym obiektem.
 * Używaj, gdy kod tylko czyta metadane, a obrazek trafia na stronę przez <Image>/<Picture>.
 * Do Astro 7.3 obrazek był Proxy z polem `clone`; od 7.4 śledzi tylko getter `src`.
 */
export const raw = (img: ImageMetadata): ImageMetadata => getUntrackedImage(img);

/**
 * Szerokości wariantów do srcset. Większe od oryginału Astro pomija samo,
 * więc dokładamy szerokość oryginału — największy wariant nie będzie mniejszy niż plik źródłowy.
 */
export const variantWidths = (src: ImageMetadata, widths: number[]) => [...new Set([...widths, raw(src).width])];
