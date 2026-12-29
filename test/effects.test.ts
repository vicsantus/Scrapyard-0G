import { describe, expect, it } from 'vitest';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import type { AtributoId } from '../src/engine/types/schema.ts';
import { type Body, feed, shake, specks } from '../src/ui/canvas/effects.ts';
import { CHANNELS, createFluid } from '../src/ui/canvas/fluid.ts';
import { MASTER } from '../src/ui/canvas/palette.ts';
import { vector } from './helpers.ts';

const body = (attrs: Partial<Record<AtributoId, number>>): Body => ({ id: 'x', x: 3, y: 2, w: 1, h: 1, attrs: vector(attrs) });
const over = (b: Body, f: (time: number) => number) => Math.max(...Array.from({ length: 80 }, (_, i) => f(i * 55)));
/** Quantos canais a peça acende na simulação, e com que força, depois de um segundo. */
function smoke(b: Body) {
  const f = createFluid();
  for (let i = 0; i < 22; i++) { feed(f, [b], () => 0.5); f.step(); }
  return Object.fromEntries(CHANNELS.map((c) => { let sum = 0; for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) sum += f.at(c, x, y); return [c, sum]; }).filter(([, v]) => (v as number) > 0.01)) as Record<string, number>;
}

describe('sinais na peça', () => {
  const drawn: AtributoId[] = ['energia', 'gravidade', 'radiacao', 'umidade', 'barulho', 'brilho', 'magnetismo', 'fedor', 'vivo'];
  it('abaixo de 15 não aparece nada; em cada faixa aparece mais que na anterior', () => {
    for (const a of drawn) {
      const count = (v: number) => over(body({ [a]: v }), (time) => specks(body({ [a]: v }), time).length);
      expect(count(10), a).toBe(0);
      expect(count(20), a).toBeGreaterThan(0);
      expect(count(60), a).toBeGreaterThan(count(20));
      expect(count(90), a).toBeGreaterThan(count(60));
    }
  });
  it('os dois lados de energia e gravidade se distinguem', () => {
    for (const a of ['energia', 'gravidade'] as const) expect(specks(body({ [a]: 90 }), 500)).not.toEqual(specks(body({ [a]: -90 }), 500));
  });
  it('só cores da paleta, em pixel inteiro, perto da peça', () => {
    for (const id of PARTS) for (const time of [0, 333, 1234]) for (const s of specks({ ...body({}), attrs: newPart(id, 'x').atributos_base }, time)) {
      expect(MASTER).toContain(s.color);
      expect([s.x, s.y, s.w, s.h].every(Number.isInteger)).toBe(true);
      expect(s.x > 96 - 24 && s.x < 128 + 24 && s.y > 64 - 24 && s.y < 96 + 24, `${id} ${JSON.stringify(s)}`).toBe(true);
    }
  });
  it('a vibração treme em pixel inteiro, mais quanto mais forte', () => {
    const moved = (v: number) => Array.from({ length: 200 }, (_, i) => shake(vector({ vibracao: v }), i * 40)).filter(({ dx, dy }) => dx || dy).length;
    expect([moved(10), moved(20) > 0, moved(60) > moved(20), moved(90) > moved(60)]).toEqual([0, true, true, true]);
  });
});

describe('fogo e fumaça da peça', () => {
  it('cada atributo acende o canal dele, mais forte com valor maior', () => {
    for (const [a, channel] of [['temp', 'fire'], ['fumaca', 'smoke'], ['fedor', 'stench']] as const) {
      const [low, high] = [45, 95].map((v) => smoke(body({ [a]: v })));
      expect(Object.keys(high)).toEqual([channel]);
      expect(high[channel]).toBeGreaterThan(low[channel] ?? 0);
      expect(smoke(body({ [a]: 10 }))).toEqual({});
    }
    expect(Object.keys(smoke(body({ temp: -90 })))).toEqual(['cold']);
  });
  it('com brasa no desenho, o fogo sai dela e sobe por cima da peça; o resto da peça segue sendo obstáculo', () => {
    const f = createFluid(), b: Body = { ...body({ temp: 90 }), w: 2, vents: [{ x: 14, y: 3 }] };
    for (let i = 0; i < 30; i++) { feed(f, [b], () => 0.5); f.step(); }
    expect(f.at('fire', 24 + 14, 16 + 3)).toBeGreaterThan(0.5);
    expect(f.at('fire', 24 + 14, 16 + 1)).toBeGreaterThan(0);
    for (let x = 24; x < 24 + 16; x++) if (x !== 24 + 14) expect(f.at('fire', x, 16 + 2)).toBe(0);
  });
  it('peça quente e molhada solta vapor, e não fogo', () => expect(Object.keys(smoke(body({ temp: 80, umidade: 80 })))).toEqual(['steam']));
  it('nada atravessa a peça vizinha', () => {
    const f = createFluid(), wall: Body = { ...body({}), id: 'y', y: 1 };
    for (let i = 0; i < 60; i++) { feed(f, [body({ temp: 95 }), wall], () => 0.5); f.step(); }
    for (let y = 9; y < 15; y++) for (let x = 25; x < 31; x++) expect(f.at('fire', x, y)).toBe(0);
  });
});
