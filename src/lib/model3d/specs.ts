/** Kadry i podpisy modeli 3D (siatki: src/assets/serce, src/assets/kregoslup). */
import heart from '@/assets/serce/serce.json';
import spine from '@/assets/kregoslup/kregoslup.json';
import type { ModelSpec } from './view';

export const HEART: ModelSpec = {
  start: { yaw: 28, pitch: 13 }, center: [0.026, 1.3225, 0.016], halfWidth: 0.084, halfHeight: 0.081, split: 0.47,
  labels: heart.labels, strong: ['narrowing'], narrow: ['aorta', 'narrowing'], ring: 'narrowing',
};
export const SPINE: ModelSpec = {
  start: { yaw: 94, pitch: 10 }, center: [0.004, 1.0285, -0.036], halfWidth: 0.074, halfHeight: 0.082, split: 0.5,
  labels: spine.labels, strong: ['cage', 'screws', 'needle', 'gel'], narrow: ['l4', 'cage', 'screws', 'needle', 'gel'],
};
