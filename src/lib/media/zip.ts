/**
 * Archiwum ZIP składane w buildzie, bez zależności: deflate i CRC-32 z node:zlib (Node ≥ 22.2).
 * Używają go paczki plików z danymi (pages/media/dane/[plik].zip.ts): CSV + README.txt.
 *
 * Format: lokalne nagłówki, katalog centralny i rekord końcowy (PKWARE APPNOTE 4.3), bez ZIP64 —
 * wystarcza do 4 GB i 65 535 plików. Nazwy w UTF-8 (bit 11). Data plików jest stała (`date`),
 * więc ten sam wkład daje ten sam plik bajt w bajt.
 */
import { crc32, deflateRawSync } from 'node:zlib';

export interface ZipEntry {
  /** ścieżka w archiwum, z ukośnikami, np. „folder/plik.csv” */
  name: string;
  data: string | Uint8Array;
}

/** Data i godzina w zapisie MS-DOS (czas lokalny bez strefy — tu UTC). */
function dosTime(d: Date) {
  const time = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | Math.floor(d.getUTCSeconds() / 2);
  const date = ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  return { time, date };
}

export function zip(entries: ZipEntry[], date: Date): Uint8Array<ArrayBuffer> {
  const { time, date: day } = dosTime(date);
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const raw = typeof entry.data === 'string' ? Buffer.from(entry.data, 'utf8') : Buffer.from(entry.data);
    const packed = deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // wersja potrzebna do rozpakowania: 2.0 (deflate)
    local.writeUInt16LE(0x0800, 6); // nazwa w UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, packed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // utworzone przez: 2.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    // pola 30–41: dodatkowe dane, komentarz, dysk, atrybuty — zera
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + packed.length;
  }

  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  return new Uint8Array(Buffer.concat([...locals, directory, end]));
}
