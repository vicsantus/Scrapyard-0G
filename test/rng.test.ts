import { describe, expect, it } from 'vitest';
import { cyrb128, Sfc32Stream } from '../src/engine/rng/prng.ts';
import { VECTORS, vectorsPass } from '../src/engine/rng/vectors.ts';

describe('sorteio', () => {
  it.each(VECTORS)('$key bate com a tabela de prng-relogio.md', ({ key, state, u32, int24 }) => {
    expect(cyrb128(key)).toEqual(state);
    const a = Sfc32Stream.fromDomain(key), b = Sfc32Stream.fromDomain(key);
    expect(u32.map(() => a.nextU32())).toEqual(u32);
    expect(int24.map(() => b.nextInt(24))).toEqual(int24);
  });
  it('a função que a tela Opções usa aprova este motor', () => expect(vectorsPass()).toBe(true));

  it('continuar de um snapshot dá a mesma sequência', () => {
    const a = Sfc32Stream.fromDomain('v1|world|7');
    for (let i = 0; i < 10; i++) a.nextU32();
    const b = Sfc32Stream.fromState(JSON.parse(JSON.stringify(a.snapshot())));
    for (let i = 0; i < 50; i++) expect(b.nextU32()).toBe(a.nextU32());
  });

  it('nextBellInt fica entre os limites e puxa para o meio', () => {
    const rng = Sfc32Stream.fromDomain('v1|sino'), seen = Array.from({ length: 4000 }, () => rng.nextBellInt(-10, 10));
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(-10);
    expect(Math.max(...seen)).toBeLessThanOrEqual(10);
    expect(seen.filter((v) => Math.abs(v) <= 5).length).toBeGreaterThan(seen.length * 0.6);
  });
});
