import { Sfc32Stream } from '../rng/prng.ts';
import { BENCH, type GameState, type Turns } from '../types/schema.ts';

export function newGame(id: string, name: string, worldSeed: number): GameState {
  return { id, name, worldSeed, world: Sfc32Stream.fromDomain(`v1|world|${worldSeed}`).snapshot(), day: 1, testBlock: { x: 3, y: 2, turns: 0 } };
}

/** Fora da grade, ou na mesma casa, devolve o próprio estado: quem chama sabe que nada mudou. */
export function moveBlock(s: GameState, x: number, y: number): GameState {
  const inside = x >= 0 && y >= 0 && x < BENCH.cols && y < BENCH.rows;
  return !inside || (x === s.testBlock.x && y === s.testBlock.y) ? s : { ...s, testBlock: { ...s.testBlock, x, y } };
}

export function rotateBlock(s: GameState): GameState {
  return { ...s, testBlock: { ...s.testBlock, turns: ((s.testBlock.turns + 1) % 4) as Turns } };
}
