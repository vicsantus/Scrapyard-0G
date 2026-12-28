import { compare, sqrtDet } from '../math.ts';
import { BENCH, type Canal, type Conexao, type Direcao, type Montagem, type MontagemInvalida, type Peca, type Posicionada, type SocketLocal, type TipoAcabamento } from '../types/schema.ts';

interface Cell { x: number; y: number }
/** Socket já na grade: `x` e `y` são da bancada, e `direcao` conta o giro. */
interface Socket extends SocketLocal, Cell {}
export interface Laid { cells: Cell[]; sockets: Socket[] }

const TURN: Direcao[] = ['N', 'L', 'S', 'O'];
const STEP: Record<Direcao, [number, number]> = { N: [0, -1], L: [1, 0], S: [0, 1], O: [-1, 0] };
const opposite = (d: Direcao) => TURN[(TURN.indexOf(d) + 2) % 4];

/** Células e sockets de uma peça na bancada, já girados no sentido do relógio. */
export function lay({ peca, grid_x, grid_y, rotacao_graus }: Posicionada): Laid {
  let cells = peca.forma_celulas.map((c) => ({ x: c.dx, y: c.dy }));
  let sockets: Socket[] = peca.sockets_locais.map((s) => ({ ...s, x: s.dx, y: s.dy }));
  for (let i = 0; i < rotacao_graus / 90; i++) {
    const h = Math.max(...cells.map((c) => c.y));
    const turn = <T extends Cell>(c: T): T => ({ ...c, x: h - c.y, y: c.x });
    cells = cells.map(turn);
    sockets = sockets.map((s) => ({ ...turn(s), direcao: TURN[(TURN.indexOf(s.direcao) + 1) % 4] }));
  }
  const place = <T extends Cell>(c: T): T => ({ ...c, x: c.x + grid_x, y: c.y + grid_y });
  return { cells: cells.map(place).sort((a, b) => a.y - b.y || a.x - b.x), sockets: sockets.map(place) };
}

const meets = (a: Socket, b: Socket) => b.direcao === opposite(a.direcao) && a.x + STEP[a.direcao][0] === b.x && a.y + STEP[a.direcao][1] === b.y;
/** Uma junta para cada par de sockets frente a frente. */
export function facingJoints(pecas: readonly Posicionada[], finish: (a: Peca, b: Peca) => TipoAcabamento = () => 'SOLDA_LIMPA'): Conexao[] {
  const laid = pecas.map(lay), out: Conexao[] = [];
  pecas.forEach(({ peca: a }, i) => pecas.slice(i + 1).forEach(({ peca: b }, k) => {
    for (const s of laid[i].sockets) for (const t of laid[i + 1 + k].sockets)
      if (meets(s, t)) out.push({ peca_a_id: a.id, socket_a_id: s.socket_id, peca_b_id: b.id, socket_b_id: t.socket_id, tipo_acabamento: finish(a, b) });
  }));
  return out;
}

/** O primeiro problema da montagem, ou null. */
export function problem({ pecas_posicionadas: pecas, conexoes }: Montagem): MontagemInvalida | null {
  if (!pecas.length) return 'EMPTY';
  if (new Set(pecas.map((q) => q.peca.id)).size < pecas.length) return 'SAME_ID';
  const taken = new Set<string>();
  for (const { x, y } of pecas.flatMap((q) => lay(q).cells)) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= BENCH.cols || y >= BENCH.rows) return 'OUTSIDE';
    if (taken.has(`${x},${y}`)) return 'OVERLAP';
    taken.add(`${x},${y}`);
  }
  const used = new Set<string>();
  for (const c of conexoes) {
    if (c.peca_a_id === c.peca_b_id) return 'BAD_JOINT';
    for (const [id, socket] of [[c.peca_a_id, c.socket_a_id], [c.peca_b_id, c.socket_b_id]]) {
      const key = JSON.stringify([id, socket]), exists = pecas.some((q) => q.peca.id === id && q.peca.sockets_locais.some((s) => s.socket_id === socket));
      if (!exists || used.has(key)) return 'BAD_JOINT';
      used.add(key);
    }
  }
  return null;
}

/** Junta entre as peças `i` e `j` da bancada pronta. */
export interface Joint { i: number; j: number; finish: TipoAcabamento; channels: Canal[]; sides: [Canal[], Canal[]] }
/** Montagem pronta para a conta: tudo por índice, na ordem das peças. */
export interface Bench { parts: Peca[]; cells: Cell[][]; joints: Joint[]; gaps: { distance: number; occlusion: number }[][] }

/** Células de uma reta de Bresenham, sem as pontas. */
function between(a: Cell, b: Cell): Cell[] {
  const dx = Math.abs(b.x - a.x), dy = -Math.abs(b.y - a.y), sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y), out: Cell[] = [];
  let e = dx + dy, { x, y } = a;
  for (;;) {
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x += sx; }
    if (e2 <= dx) { e += dx; y += sy; }
    if (x === b.x && y === b.y) return out;
    out.push({ x, y });
  }
}

export function prepare({ pecas_posicionadas, conexoes }: Montagem): Bench {
  // O `id` fica fora de propósito: ele é sorteado, e a mesma montagem tem de dar o mesmo resultado.
  const placed = [...pecas_posicionadas].sort((a, b) =>
    compare(a.peca.blueprint_id, b.peca.blueprint_id) || compare(a.peca.linhagem.hash_linhagem, b.peca.linhagem.hash_linhagem) || a.grid_y - b.grid_y || a.grid_x - b.grid_x);
  const parts = placed.map((q) => q.peca), cells = placed.map((q) => lay(q).cells);
  const shields = parts.map((p) => p.tags_material.includes('BLINDADO') || p.tags_material.includes('ISOLANTE'));

  const gap = (i: number, j: number) => {
    let best = Infinity, from = cells[i][0], to = cells[j][0];
    // As células já vêm por linha e coluna: no empate fica a primeira.
    for (const a of cells[i]) for (const b of cells[j]) {
      const d = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
      if (d < best) { best = d; from = a; to = b; }
    }
    const path = best > 1 ? between(from, to) : [];
    const blocked = cells.some((l, n) => n !== i && n !== j && shields[n] && l.some((c) => path.some((p) => p.x === c.x && p.y === c.y)));
    return { distance: sqrtDet(best), occlusion: blocked ? 0.25 : 1 };
  };
  const gaps: Bench['gaps'] = parts.map(() => []);
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) gaps[i][j] = gaps[j][i] = gap(i, j);

  const joints = conexoes.map((c): Joint & { key: string } => {
    const end = (id: string, socket: string) => {
      const n = parts.findIndex((p) => p.id === id);
      return { n, socket, channels: parts[n].sockets_locais.find((s) => s.socket_id === socket)!.canais_suportados };
    };
    const [a, b] = [end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id)].sort((x, y) => x.n - y.n);
    return { i: a.n, j: b.n, finish: c.tipo_acabamento, channels: a.channels.filter((x) => b.channels.includes(x)), sides: [a.channels, b.channels], key: a.socket + b.socket };
  }).sort((a, b) => a.i - b.i || a.j - b.j || compare(a.key, b.key));
  return { parts, cells, joints, gaps };
}

/** Caixa que envolve as peças, pela metade e no máximo 3×3: a forma da peça nova. */
export function bakedSize(cells: readonly Cell[]): { w: number; h: number } {
  const half = (l: number[]) => Math.min(3, Math.ceil((Math.max(...l) - Math.min(...l) + 1) / 2));
  return { w: half(cells.map((c) => c.x)), h: half(cells.map((c) => c.y)) };
}
