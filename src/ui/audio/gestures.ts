// Que laço cada gesto toca agora, com que volume e tom. Conta pura: a bancada e a página de sons usam a mesma.
import { type Heat, WORK } from '../../engine/sim/work.ts';
import type { Held } from './synthEngine.ts';
import { type Gesture, GESTURES } from './voices.ts';

/** `speed`: blocos por segundo. `off`: quão longe a válvula está da faixa certa, em voltas do curso; 0 é dentro dela. `calm`: de 0 a 1. */
export type Doing =
  | { kind: 'cut' | 'polish'; speed: number }
  | { kind: 'weld'; pace: 'good' | 'fast' | 'slow' }
  | { kind: 'living'; calm: number }
  | { kind: 'core'; heat: Heat }
  | { kind: 'valve'; off: number }
  | { kind: 'screw' };
/** Estalos da catraca por volta do parafuso. */
export const CLICKS = 12;

const PACE = { slow: 0.62, good: 1, fast: 1.55 }, HEAT: Record<Heat, number> = { cold: 1, warn: 1.33, hot: 1.8 };
const held = (key: Gesture, gain = 1, rate = 1): Held => ({ key, voice: GESTURES[key], gain, rate });

export function gestureSound(d: Doing, strain: number): Held[] {
  const out: Held[] = [];
  if (d.kind === 'cut' || d.kind === 'polish') { const v = Math.min(1, d.speed / 1.2); out.push(held(d.kind, v, 0.85 + 0.25 * Math.min(2, d.speed / 1.5))); }
  if (d.kind === 'weld') out.push(held('weld', d.pace === 'slow' ? 0.8 : 1, PACE[d.pace]));
  if (d.kind === 'living') out.push(held('purr', 0.55 + 0.45 * d.calm, 1.35 - 0.55 * d.calm));
  if (d.kind === 'core') out.push(held('core', 1, HEAT[d.heat]));
  // Perto da faixa o assobio já desce; dentro dela, só o zumbido.
  if (d.kind === 'valve') out.push(d.off === 0 ? held('hum') : held('whistle', 1, 0.75 + Math.min(1, d.off * 1.6)));
  if (strain >= WORK.alert) out.push(held('rough', 0.35 + (0.65 * (strain - WORK.alert)) / (100 - WORK.alert)));
  return out;
}
