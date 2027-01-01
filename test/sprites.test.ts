import { describe, expect, it } from 'vitest';
import { ink, MASTER } from '../src/ui/canvas/palette.ts';
import { compose, outlined, shrink, type Sprite, toSprite, turnSprite } from '../src/ui/canvas/sprites.ts';

const of = (...rows: string[]): Sprite => ({ w: rows[0].length, h: rows.length, px: Uint8Array.from(rows.join('').split('').map((c) => (c === '.' ? 0 : Number(c)))) });
const text = (s: Sprite) => Array.from({ length: s.h }, (_, y) => [...s.px.slice(y * s.w, (y + 1) * s.w)].map((c) => (c ? String(c) : '.')).join(''));

describe('sprites em índices', () => {
  it('cada cor da paleta vira o índice dela, e um ponto de diferença não muda', () => {
    const rgba = MASTER.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255));
    expect([...toSprite(rgba, MASTER.length, 1).px]).toEqual(MASTER.map(ink));
    expect([...toSprite(rgba.map((v, i) => (i % 4 === 3 ? v : Math.min(255, v + 1))), MASTER.length, 1).px]).toEqual(MASTER.map(ink));
    expect([...toSprite([9, 9, 9, 0], 1, 1).px]).toEqual([0]);
  });
  it('gira no sentido do relógio, e 4 giros voltam ao começo', () => {
    const s = of('123', '4.5');
    expect(text(turnSprite(s, 1))).toEqual(['41', '.2', '53']);
    expect(text(turnSprite(s, 2))).toEqual(['5.4', '321']);
    expect(turnSprite(turnSprite(s, 3), 1)).toEqual(s);
  });
  it('a miniatura só usa cores que já estavam lá', () => {
    expect(text(shrink(of('1122', '1122', '3344', '3354'), 2, 2))).toEqual(['12', '34']);
    const noisy: Sprite = { w: 32, h: 32, px: Uint8Array.from({ length: 1024 }, (_, i) => (i * 7) % 5) };
    for (const size of [16, 10]) expect(shrink(noisy, size, size).px.every((c) => c < 5)).toBe(true);
  });
  it('um contorno só em volta de duas peças encostadas, sem linha no meio', () => {
    const block = of('22', '22'), pair = outlined(compose(6, 4, [{ sprite: block, x: 1, y: 1 }, { sprite: block, x: 3, y: 1 }]));
    expect(text(pair)).toEqual(['.1111.', '122221', '122221', '.1111.']);
  });
});
