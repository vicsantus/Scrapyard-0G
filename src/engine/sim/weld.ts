// Onde dá para soldar e como a mão foi. Regra e números: docs/regras/bancada/oficio.md
import { sqrtDet } from '../math.ts';
import type { Canal, Direcao, Montagem, TipoAcabamento } from '../types/schema.ts';
import { lay } from './grid.ts';

/** O que se ajusta jogando. Distância em blocos, velocidade em blocos por segundo, janela em ms. */
export const WELD = {
  slow: 0.6, fast: 2, sample: 100,
  /** Parte da distância, e também do tempo, que precisa estar no ritmo. */
  clean: 0.7,
  /** Daqui em diante a solda se completa sozinha. */
  done: 0.95,
  /** Soltar antes disto não solda nada; depois, sai torta. */
  crooked: 0.25,
  /** Alcance do cordão de solda e do arame. */
  reach: 2, wire: 4,
} as const;

export interface End { id: string; socket: string }
export interface Spot { x: number; y: number }
/** `x` e `y` são o meio da aresta, em blocos. */
export interface BenchSocket extends End, Spot { direcao: Direcao; canais: Canal[]; used: boolean }
/** Linha por onde a ponta passa. Entre sockets frente a frente é a borda que as peças dividem. */
export interface Seam { a: End; b: End; from: Spot; to: Spot; length: number; facing: boolean }

const EDGE: Record<Direcao, [number, number]> = { N: [0.5, 0], L: [1, 0.5], S: [0.5, 1], O: [0, 0.5] };

export function benchSockets({ pecas_posicionadas, conexoes }: Montagem): BenchSocket[] {
  const used = (id: string, socket: string) => conexoes.some((c) => (c.peca_a_id === id && c.socket_a_id === socket) || (c.peca_b_id === id && c.socket_b_id === socket));
  return pecas_posicionadas.flatMap((q) => lay(q).sockets.map((s) => ({
    id: q.peca.id, socket: s.socket_id, x: s.x + EDGE[s.direcao][0], y: s.y + EDGE[s.direcao][1], direcao: s.direcao, canais: s.canais_suportados, used: used(q.peca.id, s.socket_id),
  })));
}

/** A linha entre dois sockets, ou null se passa do alcance. */
export function seamOf(a: BenchSocket, b: BenchSocket, reach: number): Seam | null {
  const dx = b.x - a.x, dy = b.y - a.y, square = dx * dx + dy * dy, ends = { a: { id: a.id, socket: a.socket }, b: { id: b.id, socket: b.socket } };
  if (a.id === b.id || square > reach * reach) return null;
  // Dois sockets no mesmo ponto só acontecem frente a frente: as peças não se sobrepõem.
  if (square) return { ...ends, from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y }, length: sqrtDet(square), facing: false };
  const [sx, sy] = a.direcao === 'N' || a.direcao === 'S' ? [0.5, 0] : [0, 0.5];
  return { ...ends, from: { x: a.x - sx, y: a.y - sy }, to: { x: a.x + sx, y: a.y + sy }, length: 1, facing: true };
}

/** Todas as linhas livres até `reach` blocos. */
export function seams(m: Montagem, reach: number): Seam[] {
  const free = benchSockets(m).filter((s) => !s.used);
  return free.flatMap((a, i) => free.slice(i + 1).map((b) => seamOf(a, b, reach)).filter((s) => s !== null));
}

/** Uma solda no meio do caminho. `at` é até onde a ponta já foi, em blocos. */
export interface Bead {
  length: number; start: number; from: number; at: number; done: boolean;
  /** Fim da última janela medida. */
  last: { d: number; t: number };
  goodDistance: number; goodTime: number;
  pace: 'good' | 'fast' | 'slow';
}
/** `from`: onde a ponta pegou a linha. */
export const startBead = (length: number, t: number, from = 0): Bead => ({ length, start: t, from, at: from, done: false, last: { d: from, t }, goodDistance: 0, goodTime: 0, pace: 'good' });

/** A ponta chegou a `d` blocos na hora `t`, em ms. Mede por janela: evento a evento, um mouse rápido daria velocidade zero ou absurda. */
export function advance(b: Bead, d: number, t: number): Bead {
  const at = Math.max(b.at, Math.min(d, b.length)), done = at >= WELD.done * b.length, time = t - b.last.t, distance = at - b.last.d;
  if (time <= 0 || (time < WELD.sample && !done)) return { ...b, at, done };
  const speed = distance / (time / 1000), pace = speed < WELD.slow ? 'slow' : speed > WELD.fast ? 'fast' : 'good', good = pace === 'good';
  return { ...b, at, done, last: { d: at, t }, pace, goodDistance: b.goodDistance + (good ? distance : 0), goodTime: b.goodTime + (good ? time : 0) };
}

/** O acabamento, ou null se a ponta saiu cedo demais para deixar marca. */
export function finishOf(b: Bead): TipoAcabamento | null {
  const path = b.at - b.from;
  if (path < WELD.crooked * b.length) return null;
  const steady = b.goodDistance >= WELD.clean * path && b.goodTime >= WELD.clean * (b.last.t - b.start);
  return b.done && steady ? 'SOLDA_LIMPA' : 'SOLDA_TORTA';
}
