/** Scena kręgosłupa: w miejsce krążka L4/L5 wchodzi koszyczek, potem śruby i pręty; w drugiej opcji igła podaje do krążka żel. */
import mesh from '@/assets/kregoslup/kregoslup.json';
import meshUrl from '@/assets/kregoslup/kregoslup.bin?url';
import { SPINE } from '@/lib/model3d/specs';
import type { Scene } from './engine';

/** stan: [jak daleko doszła igła, ile żelu jeszcze nie podano, ile implantu już stoi] */
export const scene: Scene = {
  spec: SPINE, mesh, meshUrl,
  // kości, krążki, implant, igła i żel
  colors: { day: ['d9dde5', 'a3adbf', '2664ec', '2664ec'], night: ['66728a', '8d9ab2', '6e9bff', '6e9bff'] },
  fade: [0.95, 0.99, 1.066, 1.106],
  begin: [0, 1, 0],
  options: [
    { target: [0, 1, 1], timing: [[200, 700], [0, 200], [700, 3100]] },
    { target: [1, 0, 0], timing: [[600, 1700], [1700, 3000], [0, 600]] },
  ],
  // implant powstaje od koszyczka (do 0,25 stanu), przez śruby (0,25–0,7), po pręty (0,75–1); żel narasta, gdy igła już stoi
  appears: {
    cage: ([, , implant]) => implant >= 0.2, screws: ([, , implant]) => implant >= 0.9,
    needle: ([needle]) => needle >= 0.5, gel: ([needle, left]) => needle >= 0.95 && left <= 0.5,
  },
  draw(brush, [needle, , implant]) {
    brush.solid(0, mesh.disc);
    if (implant < 0.01) brush.solid(mesh.disc, mesh.implant); // krążek L4/L5: na miejsce koszyczka znika
    brush.tool(mesh.implant, mesh.needle, implant, 0.3);
    brush.tool(mesh.needle, mesh.indices, needle, 0.5);
    if (implant >= 0.01 && implant < 0.3) brush.veil(mesh.disc, mesh.implant, 1 - implant / 0.3);
  },
};
