// A alavanca puxada: que tick mostrar em cada instante. O resultado já está pronto; aqui só se conta o tempo.
import type { GameState, ReacaoAtiva, Resultado } from '../../engine/types/schema.ts';

/** `REST_MS`: o último tick fica um instante na tela antes do laudo. */
export const TICK_MS = 250, REST_MS = 600;

export interface Run {
  /** A bancada como estava: na fusão, a partida já mudou quando a animação começa. */
  before: GameState;
  result: Resultado;
  /** Hora de performance.now(). */
  start: number;
}

export function frameAt({ result, start }: Run, now: number): { tick: number; instability: number; reactions: readonly ReacaoAtiva[]; over: boolean } {
  const last = result.ticks_ate_resolucao, tick = Math.max(0, Math.min(last, Math.floor((now - start) / TICK_MS)));
  return { tick, instability: result.historico_instabilidade[tick], reactions: tick ? result.historico_reacoes[tick - 1] : [], over: now - start >= last * TICK_MS + REST_MS };
}
