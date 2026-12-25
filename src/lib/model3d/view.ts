/**
 * Kadr modelu 3D — wspólny dla nieruchomego obrazu (HTML z builda) i modelu w przeglądarce, żeby po
 * uruchomieniu nic nie drgnęło. Kąty w stopniach, współrzędne modelu w metrach.
 */
export interface LabelPoint {
  at: number[];
  /** strony, z których punkt widać: obrót co 5°, pochylenie 0/15/30° */
  seen: string[];
  /** podpis tylko przy jednej opcji przełącznika */
  only?: number;
}
export interface ModelSpec {
  start: { yaw: number; pitch: number };
  center: number[];
  /** połowa kadru: przy wysokim polu mieści się cała wysokość modelu, przy wąskim — cała szerokość */
  halfWidth: number;
  halfHeight: number;
  /** od jakiej części szerokości pola podpis stoi po prawej */
  split: number;
  labels: Record<string, LabelPoint>;
  /** podpisy pogrubione */
  strong: string[];
  /** podpisy, które zostają na wąskim ekranie */
  narrow: string[];
  /** podpis z okręgiem zamiast kropki */
  ring?: string;
}
const DISTANCE = 0.62;

export function view(spec: ModelSpec, yaw: number, pitch: number, width: number, height: number) {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, c = spec.center;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const rows = [[ca, 0, -sa], [-sa * sb, cb, -ca * sb], [sa * cb, sb, ca * cb]];
  const shift = rows.map((r) => -(r[0] * c[0] + r[1] * c[1] + r[2] * c[2]));
  shift[2] -= DISTANCE;
  const focal = DISTANCE / Math.max(spec.halfHeight, (spec.halfWidth * height) / width);
  const near = 0.3, far = 1;
  return {
    /** macierze WebGL (kolumnami) */
    camera: [0, 1, 2].flatMap((i) => [rows[0][i], rows[1][i], rows[2][i], 0]).concat(shift, 1),
    projection: [(focal * height) / width, 0, 0, 0, 0, focal, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0],
    /** punkt modelu → piksele pola */
    project(p: number[]) {
      const [x, y, z] = rows.map((r, i) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + shift[i]);
      return { x: width / 2 + ((x / -z) * focal * height) / 2, y: height / 2 - ((y / -z) * focal * height) / 2 };
    },
  };
}

/** Bok kwadratowego obrazu startowego jako część szerokości i wysokości pola (obowiązuje mniejszy). */
export function posterScale({ halfWidth, halfHeight }: ModelSpec) {
  const half = Math.max(halfWidth, halfHeight);
  return { width: half / halfWidth, height: half / halfHeight };
}

/** Czy punkt podpisu widać z tej strony. */
export const isSeen = (seen: string[], yaw: number, pitch: number) =>
  seen[Math.max(0, Math.min(2, Math.round(pitch / 15)))][Math.round((((yaw % 360) + 360) % 360) / 5) % 72] === '1';
