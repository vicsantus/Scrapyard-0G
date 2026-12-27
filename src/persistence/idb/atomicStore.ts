import type { GameState } from '../../engine/types/schema.ts';
import { SAVE_VERSION, SaveFailure, type SaveEnvelope, seal, unseal } from '../migrations/registry.ts';
import { run } from './driver.ts';

export interface GameInfo { id: string; name?: string; day?: number; savedAt: number; problem?: 'CORRUPT' | 'NEWER' }
type Slot = 'A' | 'B';
type Good = ReturnType<typeof unseal>;

/** Qual das duas cópias vale e em qual se grava. A mais nova que estiver boa nunca é a sobrescrita. */
function choose(raw: Record<Slot, unknown>) {
  const good: Partial<Record<Slot, Good>> = {};
  let damaged = false;
  for (const slot of ['A', 'B'] as const) {
    if (raw[slot] === undefined) continue;
    try {
      good[slot] = unseal(raw[slot]);
    } catch (e) {
      // Uma cópia mais nova que o app vale pelas duas: abrir a velha faria perder o que a nova tem.
      if ((e as SaveFailure).code === 'NEWER') return { problem: 'NEWER' as const, future: raw[slot] as SaveEnvelope };
      damaged = true;
    }
  }
  const { A, B } = good, newest: Slot = !A || (B && B.env.revision > A.env.revision) ? 'B' : 'A', best = good[newest];
  if (!best) return { problem: damaged ? ('CORRUPT' as const) : ('MISSING' as const) };
  return { best, damaged, target: newest === 'A' ? ('B' as const) : ('A' as const) };
}

export async function saveGame(game: GameState, now: number): Promise<void> {
  await run('readwrite', (store) => {
    const a = store.get(`${game.id}:A`), b = store.get(`${game.id}:B`);
    let newer = false;
    // Ler e gravar na mesma transação: duas gravações juntas entram em fila e não caem na mesma cópia.
    b.onsuccess = () => {
      const { best, target, problem } = choose({ A: a.result, B: b.result });
      if (problem === 'NEWER') return void (newer = true);
      if (best && best.env.saveVersion < SAVE_VERSION) store.put(best.env, `${game.id}:pre-v${best.env.saveVersion}`);
      store.put(seal(game, (best?.env.revision ?? 0) + 1, now), `${game.id}:${target ?? 'A'}`);
    };
    return () => {
      if (newer) throw new SaveFailure('NEWER');
    };
  });
}

/** `recovered`: uma das cópias estava estragada e a outra foi usada. `env` é o que o backup leva. */
export async function loadGame(id: string): Promise<{ game: GameState; env: SaveEnvelope; recovered: boolean }> {
  const { best, damaged, problem } = await run('readonly', (store) => {
    const a = store.get(`${id}:A`), b = store.get(`${id}:B`);
    return () => choose({ A: a.result, B: b.result });
  });
  if (!best) throw new SaveFailure(problem!);
  return { ...best, recovered: damaged };
}

/** Da mais recente para a mais antiga. Partida com problema continua na lista: nada some calado. */
// shortcut: lê todas as partidas inteiras; guardar nome, dia e data à parte quando um save passar de 1 MB.
export async function listGames(): Promise<GameInfo[]> {
  const rows = await run('readonly', (store) => {
    const keys = store.getAllKeys(), values = store.getAll();
    return () => keys.result.map((k, i) => [String(k), values.result[i]] as const);
  });
  const games = new Map<string, Record<Slot, unknown>>();
  for (const [key, value] of rows) {
    const [id, slot] = key.split(':');
    if (slot === 'A' || slot === 'B') games.set(id, { ...(games.get(id) ?? { A: undefined, B: undefined }), [slot]: value });
  }
  return [...games]
    .map(([id, raw]): GameInfo => {
      const { best, problem, future } = choose(raw);
      if (best) return { id, name: best.game.name, day: best.game.day, savedAt: best.env.savedAtUtcMs };
      if (problem !== 'NEWER') return { id, savedAt: 0, problem: 'CORRUPT' };
      const name = (future!.payload as { name?: unknown } | null)?.name;
      return { id, name: typeof name === 'string' ? name : undefined, savedAt: future!.savedAtUtcMs, problem };
    })
    .sort((a, b) => b.savedAt - a.savedAt);
}

export async function deleteGame(id: string): Promise<void> {
  await run('readwrite', (store) => {
    const keys = store.getAllKeys();
    keys.onsuccess = () => keys.result.forEach((k) => String(k).startsWith(`${id}:`) && store.delete(k));
    return () => {};
  });
}
