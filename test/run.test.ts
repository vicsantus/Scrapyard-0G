import { describe, expect, it } from 'vitest';
import type { Resultado } from '../src/engine/types/schema.ts';
import { frameAt, REST_MS, type Run, TICK_MS } from '../src/ui/hud/run.ts';

const active = (id: string) => [{ reacao_id: 'R01', pecas_envolvidas_ids: [id] }];
const result = { ticks_ate_resolucao: 3, historico_instabilidade: [20, 35, 60, 90], historico_reacoes: [[], active('p1'), active('p2')] } as unknown as Resultado;
const run: Run = { before: null as never, result, start: 1000 };

describe('os ticks na tela', () => {
  it('começa na instabilidade de antes do primeiro tick', () => expect(frameAt(run, 1000)).toEqual({ tick: 0, instability: 20, reactions: [], over: false }));
  it('4 por segundo, com as reações de cada tick', () => {
    expect(TICK_MS).toBe(250);
    expect(frameAt(run, 1000 + 2 * TICK_MS)).toEqual({ tick: 2, instability: 60, reactions: active('p1'), over: false });
  });
  it('para no último, descansa um instante e acaba', () => {
    expect(frameAt(run, 1000 + 3 * TICK_MS)).toEqual({ tick: 3, instability: 90, reactions: active('p2'), over: false });
    expect(frameAt(run, 1000 + 3 * TICK_MS + REST_MS)).toMatchObject({ tick: 3, over: true });
  });
  it('relógio que ainda não chegou não quebra', () => expect(frameAt(run, 0).tick).toBe(0));
});
