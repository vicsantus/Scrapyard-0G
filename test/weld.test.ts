import { describe, expect, it } from 'vitest';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { advance, benchSockets, finishOf, seams, startBead, WELD } from '../src/engine/sim/weld.ts';
import type { Conexao, Posicionada } from '../src/engine/types/schema.ts';
import { at } from './helpers.ts';

/** Passa a ponta por `length` blocos: cada trecho é [até onde, segundos], com um evento a cada `step` ms. */
function draw(length: number, legs: [number, number][], step = 16) {
  let b = startBead(length, 0), t = 0, d = 0;
  for (const [to, seconds] of legs) {
    const from = d, begin = t, ms = seconds * 1000;
    while (t < begin + ms) {
      t = Math.min(begin + ms, t + step);
      d = from + ((to - from) * (t - begin)) / ms;
      b = advance(b, d, t);
      if (b.done) return finishOf(b);
    }
  }
  return finishOf(b);
}

describe('ritmo da solda', () => {
  it.each<[string, number, [number, number][], string | null]>([
    ['bom, em 1 bloco', 1, [[1, 1]], 'SOLDA_LIMPA'],
    ['bom, em 2 blocos', 2, [[2, 2]], 'SOLDA_LIMPA'],
    ['rápido demais', 1, [[1, 0.3]], 'SOLDA_TORTA'],
    ['devagar demais', 1, [[1, 3]], 'SOLDA_TORTA'],
    ['para 5 segundos no meio', 1, [[0.5, 0.5], [0.5, 5], [1, 0.5]], 'SOLDA_TORTA'],
    ['metade boa, metade correndo', 1, [[0.5, 0.5], [1, 0.1]], 'SOLDA_TORTA'],
    ['uma parada curta passa', 2, [[1, 1], [1, 0.2], [2, 1]], 'SOLDA_LIMPA'],
    ['solta antes de 1/4', 1, [[0.24, 0.24]], null],
    ['solta depois de 1/4', 1, [[0.26, 0.26]], 'SOLDA_TORTA'],
    ['solta perto do fim', 1, [[0.9, 0.9]], 'SOLDA_TORTA'],
    ['95% já completa', 1, [[0.96, 0.96]], 'SOLDA_LIMPA'],
  ])('%s', (_, length, legs, finish) => {
    // 60, 120 e 1000 eventos por segundo dão o mesmo resultado
    for (const step of [16, 8, 1]) expect(draw(length, legs, step), `${step} ms`).toBe(finish);
  });

  it('70% passa e 69% não, na distância e no tempo', () => {
    const bead = (good: number, total: number) => ({ ...startBead(1, 0), at: 1, done: true, goodDistance: good, goodTime: good * 1000, last: { d: 1, t: total * 1000 } });
    expect(finishOf(bead(0.7, 1))).toBe('SOLDA_LIMPA');
    expect(finishOf(bead(0.69, 1))).toBe('SOLDA_TORTA');
    expect(finishOf({ ...bead(1, 1), goodTime: 690 })).toBe('SOLDA_TORTA');
  });

  it('voltar com a ponta não desfaz nem conta de novo', () => {
    let b = startBead(1, 0);
    b = advance(b, 0.5, 500);
    b = advance(b, 0.2, 600);
    expect(b.at).toBe(0.5);
  });

  it('a chama diz o ritmo: boa, rápida ou lenta, inclusive parada', () => {
    const pace = (d: number, ms: number) => advance(startBead(2, 0), d, ms).pace;
    expect([pace(0.1, 100), pace(0.5, 100), pace(0.01, 100), pace(0, 100)]).toEqual(['good', 'fast', 'slow', 'slow']);
  });
});

describe('onde dá para soldar', () => {
  const m = (pecas: Posicionada[], conexoes: Conexao[] = []) => ({ pecas_posicionadas: pecas, conexoes });
  const names = (l: ReturnType<typeof seams>) => l.map((s) => `${s.a.id}:${s.a.socket}-${s.b.id}:${s.b.socket}`);

  it('frente a frente: a linha é a borda de 1 bloco', () => {
    const [s] = seams(m([at(2, 0, 0), at(4, 1, 0)]), WELD.reach).filter((x) => x.facing);
    expect(s).toMatchObject({ a: { id: 'p2', socket: 'L00' }, b: { id: 'p4', socket: 'O00' }, from: { x: 1, y: 0 }, to: { x: 1, y: 1 }, length: 1 });
  });

  it('socket ocupado não aceita outra junta', () => {
    const pecas = [at(2, 0, 0), at(4, 1, 0)], joined = m(pecas, facingJoints(pecas));
    expect(names(seams(joined, WELD.wire)).some((n) => n.includes('p2:L00') || n.includes('p4:O00'))).toBe(false);
    expect(benchSockets(joined).filter((s) => s.used).map((s) => s.id + s.socket).sort()).toEqual(['p2L00', 'p4O00']);
  });

  it('o alcance vale no limite exato e acaba logo acima', () => {
    const between = (gap: number, reach: number) => names(seams(m([at(2, 0, 0), at(4, 1 + gap, 0)]), reach)).includes('p2:L00-p4:O00');
    expect([between(2, WELD.reach), between(3, WELD.reach), between(4, WELD.wire), between(5, WELD.wire)]).toEqual([true, false, true, false]);
    // em diagonal: 1.5 para o lado e 1.5 para baixo dá 2.12
    expect(names(seams(m([at(2, 0, 0), at(5, 2, 1)]), WELD.reach))).toContain('p2:L00-p5:N00');
    expect(names(seams(m([at(2, 0, 0), at(5, 2, 2)]), WELD.reach))).not.toContain('p2:L00-p5:N00');
  });

  it('nunca liga a peça nela mesma', () => expect(seams(m([at(23, 3, 3)]), WELD.wire)).toEqual([]));
});
