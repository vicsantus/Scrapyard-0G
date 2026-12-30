// Ouve a cena: que gesto está em curso, a que velocidade e com que tensão. O desenho já sabe tudo isso, então o som não precisa entrar nos gestos.
import { OBJECTS } from '../../engine/content/objects.ts';
import { heat, WORK } from '../../engine/sim/work.ts';
import type { GameState } from '../../engine/types/schema.ts';
import type { Dial, Flame } from '../canvas/workbenchRenderer.ts';
import type { StripScene } from '../input/strip.ts';
import { CLICKS, type Doing } from './gestures.ts';

/** O pedaço da cena que faz som. `bead`: há um cordão de solda em curso. */
export interface Look { active: StripScene['active']; flame: Pick<Flame, 'pace'> | null; bead: object | null; dial: Dial | null }
/** `clicks`: quantos dentes da catraca passaram desde o último quadro. */
export interface Heard { doing: Doing | null; strain: number; clicks: number }

/** Abaixo disto, em blocos por segundo, a ponta está parada. `CALM`: em quantos ms a velocidade se acomoda. `CREEP`: em "Segurar" a ponta não anda, e o avanço inteiro vale tantos blocos. */
const STILL = 0.08, CALM = 90, CREEP = 2;

export function createEar() {
  let last: { id: string; x: number; y: number; time: number; progress: number } | null = null, speed = 0;
  return (game: GameState, { active, flame, bead, dial }: Look, time: number): Heard => {
    const id = active?.id ?? (dial ? 'bolt' : null), progress = active?.progress ?? dial?.progress ?? 0, strain = active?.strain ?? dial?.strain ?? 0, tip = active?.tip ?? { x: 0, y: 0 };
    if (!id) { last = null; speed = 0; return { doing: flame && bead ? { kind: 'weld', pace: flame.pace } : null, strain: 0, clicks: 0 }; }
    let clicks = 0;
    if (last?.id === id) {
      const ms = time - last.time, went = Math.max(Math.hypot(tip.x - last.x, tip.y - last.y), Math.abs(progress - last.progress) * CREEP);
      if (ms > 0) speed += (went / (ms / 1000) - speed) * Math.min(1, ms / CALM);
      const teeth = (p: number) => Math.floor(p * WORK.screw.turns * CLICKS);
      clicks = Math.min(1, Math.max(0, teeth(progress) - teeth(last.progress)));
    } else speed = 0;
    last = { id, x: tip.x, y: tip.y, time, progress };
    const f = active && game.salvage ? OBJECTS[game.salvage.object].fixadores.find((x) => x.id === id) : undefined, kind = id === 'bolt' ? 'screw' : f && game.salvage!.stripped.includes(f.id) ? 'seam' : (f?.kind ?? 'crust');
    const moving = (k: 'cut' | 'polish'): Doing | null => (speed > STILL ? { kind: k, speed } : null);
    const doing: Doing | null = kind === 'seam' ? moving('cut') : kind === 'crust' ? moving('polish') : kind === 'screw' ? { kind } : kind === 'core' ? { kind, heat: heat(time) } : kind === 'living' ? { kind, calm: progress }
      : kind === 'valve' && active!.valve ? { kind, off: Math.max(0, Math.abs(active!.valve.at - active!.valve.center) - active!.valve.band / 2) } : null;
    return { doing, strain, clicks: kind === 'screw' ? clicks : 0 };
  };
}
