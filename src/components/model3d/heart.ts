/** Scena serca: cewnik dochodzi do zwężenia, balonik się rozpręża; przy lekach cewnik się cofa, a zwężenie zostaje. */
import mesh from '@/assets/serce/serce.json';
import meshUrl from '@/assets/serce/serce.bin?url';
import { HEART } from '@/lib/model3d/specs';
import type { Scene } from './engine';

/** stan: [jak daleko doszedł cewnik, ile zostało zwężenia] */
export const scene: Scene = {
  spec: HEART, mesh, meshUrl,
  // serce, przedsionki, tętnice wieńcowe, aorta, pień płucny, cewnik, balonik
  colors: {
    day: ['c9ced8', 'b9c0cd', '1b2436', 'e3e6ec', 'd3d8e1', '2664ec', '2664ec'],
    night: ['5b667d', '4e596f', 'eef2f8', '8490a6', '6d7991', '6e9bff', '6e9bff'],
  },
  begin: [0, 1],
  options: [
    { target: [1, 0], timing: [[0, 2200], [2300, 3100]] },
    { target: [0, 1], timing: [[500, 1700], [0, 500]] },
  ],
  draw(brush, [catheter]) {
    brush.solid(0, mesh.catheterStart);
    // Cewnik biegnie wewnątrz naczyń: przesunięty o 15 mm do widza wygrywa ze ścianą naczynia, a za sercem tylko prześwituje
    brush.tool(mesh.catheterStart, mesh.indices, catheter, 0.28, 0.015);
  },
};
