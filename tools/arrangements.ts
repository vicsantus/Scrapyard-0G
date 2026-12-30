// Montagens do catálogo para o terminal e para os testes: todos os arranjos de poucas peças, ou um sorteio.
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { facingJoints, lay, problem } from '../src/engine/sim/grid.ts';
import { Sfc32Stream } from '../src/engine/rng/prng.ts';
import { BENCH, type Direcao, type Peca, type Posicionada } from '../src/engine/types/schema.ts';

export const part = (n: number) => newPart(PARTS[n - 1], `p${String(n).padStart(2, '0')}`);
export const stream = (key: string) => Sfc32Stream.fromDomain(`v1|tools|${key}`);

const SPINS = [0, 90, 180, 270] as const, STEP: Record<Direcao, [number, number]> = { N: [0, -1], L: [1, 0], S: [0, 1], O: [-1, 0] };
const BACK: Record<Direcao, Direcao> = { N: 'S', S: 'N', L: 'O', O: 'L' };
const cellKeys = (q: Posicionada) => lay(q).cells.map((c) => `${c.x},${c.y}`);

/** Todas as formas de encostar `peca` nas que já estão postas, com sockets frente a frente. Pode sair da bancada. */
function dockings(placed: readonly Posicionada[], peca: Peca): Posicionada[] {
  const taken = new Set(placed.flatMap(cellKeys)), out: Posicionada[] = [];
  for (const q of placed) for (const rotacao_graus of SPINS) {
    const spun = lay({ peca, grid_x: 0, grid_y: 0, rotacao_graus });
    for (const s of lay(q).sockets) for (const t of spun.sockets) {
      if (t.direcao !== BACK[s.direcao]) continue;
      const next = { peca, grid_x: s.x + STEP[s.direcao][0] - t.x, grid_y: s.y + STEP[s.direcao][1] - t.y, rotacao_graus };
      if (!cellKeys(next).some((k) => taken.has(k))) out.push(next);
    }
  }
  return out;
}

/** Leva a montagem para o canto da bancada; null se ela não couber. */
function fit(placed: readonly Posicionada[]): Posicionada[] | null {
  const cells = placed.flatMap((q) => lay(q).cells), x = Math.min(...cells.map((c) => c.x)), y = Math.min(...cells.map((c) => c.y));
  if (Math.max(...cells.map((c) => c.x)) - x >= BENCH.cols || Math.max(...cells.map((c) => c.y)) - y >= BENCH.rows) return null;
  return placed.map((q) => ({ ...q, grid_x: q.grid_x - x, grid_y: q.grid_y - y }));
}

/** O que distingue dois arranjos: as células e os canais dos dois lados de cada junta. */
function shape(pecas: readonly Posicionada[]): string {
  const channels = (id: string, socket: string) => pecas.find((q) => q.peca.id === id)!.peca.sockets_locais.find((s) => s.socket_id === socket)!.canais_suportados;
  return JSON.stringify([pecas.map(cellKeys), facingJoints(pecas).map((c) => [channels(c.peca_a_id, c.socket_a_id), channels(c.peca_b_id, c.socket_b_id)])]);
}

/** Todos os arranjos diferentes das peças, cada uma ligada por socket a outra. O mesmo arranjo girado conta uma vez. Cresce muito rápido: use até 3 peças. */
export function arrangements(ids: readonly number[]): Posicionada[][] {
  const parts = [...ids].sort((a, b) => a - b).map(part), seen = new Map<string, Posicionada[]>();
  const grow = (placed: Posicionada[], rest: Peca[]) => {
    if (!rest.length) {
      const ready = fit([...placed].sort((a, b) => (a.peca.id < b.peca.id ? -1 : 1)));
      if (ready && !seen.has(shape(ready))) seen.set(shape(ready), ready);
    }
    rest.forEach((peca, i) => dockings(placed, peca).forEach((q) => grow([...placed, q], rest.filter((_, k) => k !== i))));
  };
  grow([{ peca: parts[0], grid_x: 0, grid_y: 0, rotacao_graus: 0 }], parts.slice(1));
  return [...seen.values()];
}

/** Um arranjo sorteado das peças; null se a tentativa não couber na bancada. */
export function randomArrangement(pecas: readonly Peca[], rng: Sfc32Stream): Posicionada[] | null {
  const placed: Posicionada[] = [], rest = [...pecas];
  while (rest.length) {
    const [peca] = rest.splice(rng.nextInt(rest.length), 1);
    const spots = placed.length ? dockings(placed, peca) : [{ peca, grid_x: 0, grid_y: 0, rotacao_graus: 0 as const }];
    if (!spots.length) return null;
    placed.push(spots[rng.nextInt(spots.length)]);
  }
  const ready = fit(placed);
  return ready && !problem({ pecas_posicionadas: ready, conexoes: [] }) ? ready : null;
}

/** `n` peças diferentes do catálogo, encostadas ao acaso. */
export function randomBuild(n: number, rng: Sfc32Stream): Posicionada[] {
  for (;;) {
    const ids = new Set<number>();
    while (ids.size < n) ids.add(1 + rng.nextInt(PARTS.length));
    const build = randomArrangement([...ids].map(part), rng);
    if (build) return build;
  }
}
