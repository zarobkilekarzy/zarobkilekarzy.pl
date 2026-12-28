/**
 * SVG z Satori → PNG z paletą 8-bit (obrazki OG i infografiki do pobrania), z pamięcią podręczną między buildami.
 * Satori jest tani (wszystkie obrazki: kilka sekund), a rasteryzacja i kompresja w sharp to większość czasu builda.
 * PNG zależy tylko od SVG, opcji i wersji sharp/libvips, więc plik zapisany pod skrótem tych danych można wziąć
 * z poprzedniego buildu bez zmiany wyniku: zmiana treści, układu, fontów czy Satori zmienia SVG, czyli skrót.
 *
 * Katalog `node_modules/.cache/zl-png`: lokalnie wspólny dla worktree z dowiązanym `node_modules`, czyści go
 * `npm ci`; w CI odtwarza go actions/cache (deploy.yml), a po buildzie zostaje tylko to, czego build użył.
 * Trafienie odświeża datę pliku. Wyłączenie: `ZL_PNG_CACHE=0`.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/** Paleta 8-bit: kolory marki i zdjęcia w skali szarości mieszczą się w niej bez widocznej straty. */
const PNG = { palette: true, quality: 90, compressionLevel: 9 } as const;
const FINE = { ...PNG, quality: 100, effort: 10 } as const;
const DIR = path.join(process.cwd(), 'node_modules/.cache/zl-png');
const { sharp: sharpVersion, vips, rsvg, imagequant, png } = sharp.versions as Record<string, string>;
const ENGINE = [sharpVersion, vips, rsvg, imagequant, png].join('/');
const enabled = process.env.ZL_PNG_CACHE !== '0';

export interface SvgToPngOptions {
  /** gęstość rasteryzacji: 72 = piksel SVG na piksel PNG, 144 = plik dwa razy większy w każdym wymiarze */
  density?: number;
  /** drugi SVG nałożony na całość od lewego górnego rogu (ozdoba nakładki sezonowej) */
  overlay?: string;
  /** nieprzezroczysty obraz z najdokładniejszą paletą: przy wielu nasyconych kolorach zwykła paleta zostawiała barwne plamy */
  fine?: boolean;
}

export async function svgToPng(svg: string, { density = 72, overlay, fine = false }: SvgToPngOptions = {}): Promise<Buffer> {
  const options = fine ? FINE : PNG;
  const render = () => {
    const image = sharp(Buffer.from(svg), { density });
    if (overlay) image.composite([{ input: Buffer.from(overlay), density, left: 0, top: 0 }]);
    return fine ? image.removeAlpha().png(options).toBuffer() : image.png(options).toBuffer();
  };
  if (!enabled) return render();

  const key = createHash('sha256').update(JSON.stringify([ENGINE, options, density, overlay ?? ''])).update('\0').update(svg).digest('hex');
  const file = path.join(DIR, key.slice(0, 2), `${key}.png`);
  const hit = await readFile(file).catch(() => null);
  if (hit) {
    const now = new Date();
    await utimes(file, now, now).catch(() => {});
    return hit;
  }
  const out = await render();
  // zapis przez plik tymczasowy: równoległy build innej sesji nie przeczyta połowy pliku
  const tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true })
    .then(() => writeFile(tmp, out))
    .then(() => rename(tmp, file))
    .catch(() => {});
  return out;
}
