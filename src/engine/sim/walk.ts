// Andar pelo pátio: bloco livre, caminho mais curto e passo com colisão. Puro: recebe o tempo que passou e devolve a posição. Regra: docs/regras/mundo/ferro-velho.md
import { type Cell, type Facing, isFree, YARD } from '../content/yard.ts';
import { sqrtDet } from '../math.ts';

/** Blocos por segundo; e meia largura e meia altura do corpo no chão, em blocos. */
export const SPEED = 4.5, BODY = { x: 0.3, y: 0.2 };
/** Posição dos pés, em blocos. O meio do bloco (3, 2) é (3.5, 2.5). */
export interface Spot { x: number; y: number }
export const middle = ({ x, y }: Cell): Spot => ({ x: x + 0.5, y: y + 0.5 });
export const cellOf = ({ x, y }: Spot): Cell => ({ x: Math.floor(x), y: Math.floor(y) });

const AROUND = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
/** O caminho mais curto até o mais perto de `goals`, sem o bloco de partida; null se não há. Em diagonal só com os dois lados livres: ninguém corta quina. */
export function pathTo(from: Cell, goals: readonly Cell[]): Cell[] | null {
  const key = (x: number, y: number) => y * YARD.cols + x, cost = new Map([[key(from.x, from.y), 0]]), back = new Map<number, Cell>(), open: Cell[] = [from];
  const wanted = new Set(goals.filter((g) => isFree(g.x, g.y)).map((g) => key(g.x, g.y)));
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (cost.get(key(open[i].x, open[i].y))! < cost.get(key(open[best].x, open[best].y))!) best = i;
    const [c] = open.splice(best, 1), here = cost.get(key(c.x, c.y))!;
    if (wanted.has(key(c.x, c.y))) {
      const out: Cell[] = [];
      for (let at: Cell | undefined = c; at && !(at.x === from.x && at.y === from.y); at = back.get(key(at.x, at.y))) out.unshift(at);
      return out;
    }
    for (const [dx, dy] of AROUND) {
      const x = c.x + dx, y = c.y + dy, next = here + (dx && dy ? 14 : 10);
      if (!isFree(x, y) || (dx && dy && !(isFree(x, c.y) && isFree(c.x, y))) || next >= (cost.get(key(x, y)) ?? Infinity)) continue;
      if (!cost.has(key(x, y))) open.push({ x, y });
      cost.set(key(x, y), next);
      back.set(key(x, y), c);
    }
  }
  return null;
}
/** O bloco livre mais perto deste ponto: é para lá que se anda ao tocar num lugar fechado. */
export function nearestFree(x: number, y: number): Cell {
  let best: Cell = { x: 0, y: 0 }, far = Infinity;
  for (let j = 0; j < YARD.rows; j++) for (let i = 0; i < YARD.cols; i++) {
    const d = (i + 0.5 - x) * (i + 0.5 - x) + (j + 0.5 - y) * (j + 0.5 - y);
    if (d < far && isFree(i, j)) [best, far] = [{ x: i, y: j }, d];
  }
  return best;
}

const fits = (x: number, y: number) => [-1, 1].every((a) => [-1, 1].every((b) => isFree(Math.floor(x + a * BODY.x), Math.floor(y + b * BODY.y))));
/** Para que lado olha quem anda por (dx, dy). O lado ganha da subida no empate: a vista de lado conta melhor o passo. */
export const facingOf = (dx: number, dy: number): Facing => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
/** Anda na direção pedida e desliza na parede. Quem vem reto e raspa numa quina escorrega para o meio do bloco em que está: a porta da direita tem um bloco só. Em pedaços pequenos: depois de uma aba parada, um passo só atravessaria a parede. */
export function walk(at: Spot, dx: number, dy: number, ms: number): Spot {
  const long = sqrtDet(dx * dx + dy * dy);
  if (!long) return at;
  let { x, y } = at, left = (SPEED * Math.min(ms, 1000)) / 1000;
  while (left > 0) {
    const now = Math.min(left, 0.1), nx = x + (dx / long) * now, ny = y + (dy / long) * now, middle = (v: number) => Math.floor(v) + 0.5, ease = (v: number) => v + Math.sign(middle(v) - v) * Math.min(now, Math.abs(middle(v) - v));
    if (!dy && !fits(nx, y) && fits(nx, middle(y))) y = ease(y);
    else if (!dx && !fits(x, ny) && fits(middle(x), ny)) x = ease(x);
    if (dx && fits(nx, y)) x = nx;
    if (dy && fits(x, ny)) y = ny;
    left -= now;
  }
  return { x, y };
}
/** Segue o caminho. Chegou ao fim: `path` vazio. `face` null: não saiu do lugar. */
export function follow(at: Spot, path: readonly Cell[], ms: number): { at: Spot; path: readonly Cell[]; face: Facing | null } {
  let { x, y } = at, left = (SPEED * ms) / 1000, rest = path, face: Facing | null = null;
  while (left > 0 && rest.length) {
    const to = middle(rest[0]), dx = to.x - x, dy = to.y - y, far = sqrtDet(dx * dx + dy * dy);
    if (far > 1e-6) face = facingOf(dx, dy);
    if (far <= left) [x, y, rest, left] = [to.x, to.y, rest.slice(1), left - far];
    else [x, y, left] = [x + (dx / far) * left, y + (dy / far) * left, 0];
  }
  return { at: { x, y }, path: rest, face };
}
