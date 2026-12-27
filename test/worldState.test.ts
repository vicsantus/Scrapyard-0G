import { describe, expect, it } from 'vitest';
import { cyrb128, Sfc32Stream } from '../src/engine/rng/prng.ts';
import { moveBlock, newGame, rotateBlock } from '../src/engine/sim/worldState.ts';

describe('estado do jogo', () => {
  it('a partida nova nasce no dia 1, com o sorteio do mundo pela chave v1|world|<semente>', () => {
    const s = newGame('abc', 'Oficina 1', 12345);
    expect(s).toMatchObject({ id: 'abc', name: 'Oficina 1', worldSeed: 12345, day: 1 });
    expect(s.world).toEqual(Sfc32Stream.fromDomain('v1|world|12345').snapshot());
    expect(s.world).not.toEqual(cyrb128('v1|world|12345')); // já aquecido
  });

  it('mover e girar devolvem outro estado; fora da grade 8×6 nada muda', () => {
    const s = newGame('abc', 'x', 1);
    expect(moveBlock(s, 7, 5).testBlock).toMatchObject({ x: 7, y: 5 });
    for (const [x, y] of [[8, 0], [-1, 0], [0, 6], [0, -1]]) expect(moveBlock(s, x, y)).toBe(s);
    expect(moveBlock(s, s.testBlock.x, s.testBlock.y)).toBe(s);
    let r = s;
    for (let i = 0; i < 4; i++) r = rotateBlock(r);
    expect(rotateBlock(s).testBlock.turns).toBe(1);
    expect(r.testBlock).toEqual(s.testBlock);
  });
});
