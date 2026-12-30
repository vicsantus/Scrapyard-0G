import { describe, expect, it } from 'vitest';
import { bring } from '../src/engine/sim/salvage.ts';
import { newGame } from '../src/engine/sim/worldState.ts';
import type { GameState, ObjectId } from '../src/engine/types/schema.ts';
import { createEar, type Heard, type Look } from '../src/ui/audio/ear.ts';
import { CLICKS } from '../src/ui/audio/gestures.ts';

const open = (n: ObjectId): GameState => bring({ ...newGame('g', 'x', 1), salvage: null, unlocked: 6 }, n);
const quiet: Look = { active: null, flame: null, bead: null, dial: null };
const doing = (id: string, x: number, more = {}): Look => ({ ...quiet, active: { id, at: { x: 0, y: 0 }, tip: { x, y: 1 }, progress: 0, strain: 0, ...more } });
/** Um segundo de gesto, a 60 quadros. */
function second(g: GameState, look: (k: number) => Look): Heard[] { const ear = createEar(); return Array.from({ length: 60 }, (_, i) => ear(g, look(i / 60), (i * 1000) / 60)); }

describe('o que a mão está fazendo, para o som', () => {
  it('sem gesto, nada', () => expect(second(open(1), () => quiet).every((x) => !x.doing && !x.clicks)).toBe(true));
  it('o corte segue a velocidade da ponta, e parado se cala', () => {
    const fast = second(open(3), (k) => doing('09.1', k * 2)).at(-1)!, slow = second(open(3), (k) => doing('09.1', k * 0.5)).at(-1)!, still = second(open(3), () => doing('09.1', 1)).at(-1)!;
    expect([fast, slow].map((x) => x.doing!.kind)).toEqual(['cut', 'cut']);
    expect((fast.doing as { speed: number }).speed).toBeCloseTo(2, 0);
    expect((slow.doing as { speed: number }).speed).toBeCloseTo(0.5, 0);
    expect(still.doing).toBeNull();
  });
  it('a chave estala uma vez a cada pedaço de volta, nos dois lados da bancada', () => {
    for (const look of [(k: number) => doing('03.1', 1, { progress: k }), (k: number) => ({ ...quiet, dial: { at: { x: 0, y: 0 }, progress: k, strain: 0 } })]) {
      const all = second(open(1), look), clicks = all.reduce((n, x) => n + x.clicks, 0);
      expect(all[5].doing).toEqual({ kind: 'screw' });
      expect(Math.abs(clicks - 2 * CLICKS)).toBeLessThanOrEqual(2);
    }
  });
  it('cabeça espanada é corte; crosta do tesouro é polidor; e em Segurar, sem mover, o avanço vale como movimento', () => {
    const g = open(1), chewed = { ...g, salvage: { ...g.salvage!, stripped: ['03.1' as const] } };
    expect(second(chewed, (k) => doing('03.1', k)).at(-1)!.doing!.kind).toBe('cut');
    expect(second(g, (k) => doing('peca.01', k)).at(-1)!.doing!.kind).toBe('polish');
    expect(second(open(5), (k) => doing('19.1', 1, { progress: k * 0.45 })).at(-1)!.doing!.kind).toBe('polish');
  });
  it('válvula, núcleo, peça viva e solda dizem o que o som precisa, e a tensão vai junto', () => {
    expect(second(open(2), () => doing('06.1', 1, { strain: 70, valve: { at: 0.5, center: 0.52, band: 0.1 } })).at(-1)).toMatchObject({ doing: { kind: 'valve', off: 0 }, strain: 70 });
    expect((second(open(2), () => doing('06.1', 1, { valve: { at: 0.2, center: 0.5, band: 0.1 } })).at(-1)!.doing as { off: number }).off).toBeCloseTo(0.25);
    expect(second(open(6), () => doing('23.1', 1)).at(-1)!.doing).toEqual({ kind: 'core', heat: 'cold' });
    expect(second(open(3), () => doing('12.1', 1, { progress: 0.4 })).at(-1)!.doing).toEqual({ kind: 'living', calm: 0.4 });
    expect(second(open(1), () => ({ ...quiet, bead: {}, flame: { pace: 'fast' as const } })).at(-1)!.doing).toEqual({ kind: 'weld', pace: 'fast' });
    expect(second(open(1), () => ({ ...quiet, flame: { pace: 'good' as const } })).at(-1)!.doing).toBeNull(); // procurando a linha, ainda sem solda
  });
});
