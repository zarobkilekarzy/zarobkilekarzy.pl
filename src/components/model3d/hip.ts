/** Scena biodra: przed operacją zużyta powierzchnia stawu, po niej w miejsce głowy kości udowej wchodzą panewka, trzpień i główka. */
import mesh from '@/assets/biodro/biodro.json';
import meshUrl from '@/assets/biodro/biodro.bin?url';
import { HIP } from '@/lib/model3d/specs';
import type { Scene } from './engine';

/** stan: [ile widać zużycia, bez znaczenia (nic się nie przesuwa), ile endoprotezy już stoi] */
export const scene: Scene = {
  spec: HIP, mesh, meshUrl,
  // kości, przekrój szyjki, metal, wkładka panewki, główka
  colors: { day: ['d9dde5', 'b9c0cd', '2664ec', 'b7cbf8', '7fa4f7'], night: ['66728a', '8d9ab2', '6e9bff', '41598f', 'b4ccff'] },
  fade: [0.734, 0.768, 0.938, 0.972],
  begin: [0, 1, 0],
  options: [
    { target: [1, 1, 0], timing: [[700, 1700], [0, 1], [0, 700]] },
    { target: [0, 1, 1], timing: [[0, 400], [0, 1], [300, 3100]] },
  ],
  // endoproteza powstaje od panewki (do 0,28 stanu), przez trzpień (0,36–0,74), po główkę (0,88–1)
  appears: { wear: ([wear]) => wear >= 0.5, cup: ([, , implant]) => implant >= 0.2, stem: ([, , implant]) => implant >= 0.65, head: ([, , implant]) => implant >= 0.95 },
  draw(brush, [wear, , implant]) {
    brush.solid(0, mesh.naturalHead);
    if (implant < 0.01) brush.solid(mesh.naturalHead, mesh.implant); // głowa kości udowej: na miejsce endoprotezy znika
    brush.inlay(mesh.implant, mesh.wear, implant, 0.32);
    brush.inlay(mesh.wear, mesh.indices, wear, 0.55);
    if (implant >= 0.01 && implant < 0.3) brush.veil(mesh.naturalHead, mesh.implant, 1 - implant / 0.3);
  },
};
