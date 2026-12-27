import { BENCH, type GameState, NAME_MAX } from '../../engine/types/schema.ts';

const int = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const U32 = 0xffffffff;

export function isGameState(x: unknown): x is GameState {
  if (typeof x !== 'object' || x === null) return false;
  const s = x as Record<keyof GameState, any>;
  return (
    typeof s.id === 'string' && /^[\w-]{1,64}$/.test(s.id) && // sem ':', que separa a partida da cópia na chave do banco
    typeof s.name === 'string' && s.name.trim() !== '' && s.name.length <= NAME_MAX &&
    int(s.worldSeed, 0, U32) &&
    Array.isArray(s.world) && s.world.length === 4 && s.world.every((v) => int(v, 0, U32)) &&
    int(s.day, 1, Number.MAX_SAFE_INTEGER) &&
    int(s.testBlock?.x, 0, BENCH.cols - 1) && int(s.testBlock?.y, 0, BENCH.rows - 1) && int(s.testBlock?.turns, 0, 3)
  );
}
