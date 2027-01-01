// Vibração do celular: um pulso curto junto com o som. O navegador não regula a força, então forte é mais longo. No iPhone não existe.
import type { Shot } from './voices.ts';

export type Buzz = 'off' | 'weak' | 'strong';
type Weight = 'tick' | 'soft' | 'firm' | 'hard';
const WEIGHT: Partial<Record<Shot, Weight>> = {
  bell: 'soft', coins: 'soft', shutter: 'firm', repair: 'firm', angry: 'firm',
  ratchet: 'tick', pick: 'tick', turn: 'tick', drop: 'soft', shelve: 'soft', scoop: 'soft', wire: 'soft', pin: 'soft', patch: 'soft', reaction: 'soft', snap: 'firm', screw: 'firm', seam: 'firm', valve: 'firm', core: 'firm', living: 'firm', crust: 'firm', weld: 'firm', treasure: 'firm', finished: 'firm', stable: 'firm', bring: 'firm', power: 'firm', tear: 'hard', error: 'hard', pulse: 'hard', fused: 'hard',
};
/** Vibra, para, vibra, em ms. */
const PULSE: Record<Exclude<Buzz, 'off'>, Record<Weight, number[]>> = { weak: { tick: [6], soft: [12], firm: [15, 30, 15], hard: [35, 30, 35] }, strong: { tick: [12], soft: [25], firm: [25, 40, 25], hard: [70, 40, 70] } };

export function patternOf(shot: Shot, buzz: Buzz): number[] | null { const w = WEIGHT[shot]; return w && buzz !== 'off' ? PULSE[buzz][w] : null; }
/** O Chrome do computador diz que vibra, e não vibra: só vale em aparelho de toque. */
export const canBuzz = () => 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;
