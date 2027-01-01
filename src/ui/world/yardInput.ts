// Teclado, mouse e dedo no pátio viram "ande para lá" ou "use isto". Não toca no DOM.
import { type Cell, MAP, type StationId, stationAt } from '../../engine/content/yard.ts';
import { B, TALL } from './scenery.ts';

export type Target = { station: StationId } | { spot: number } | { x: number; y: number };
/** O menor alvo de toque, em px CSS. */
const TOUCH = 44;
/** `id`: a estação, ou o número do lugar da sucata. */
interface Box { id: StationId | number; x: number; y: number; w: number; h: number }
/** Os blocos vizinhos da mesma estação, numa caixa só. A sucata tem várias. */
const BOXES: readonly Box[] = (() => {
  const seen = new Set<string>(), out: Box[] = [];
  MAP.forEach((l, y) => [...l].forEach((_, x) => {
    const id = stationAt(x, y);
    if (!id || seen.has(`${x},${y}`)) return;
    const open = [[x, y]], xs: number[] = [], ys: number[] = [];
    seen.add(`${x},${y}`);
    for (const [i, j] of open) {
      xs.push(i); ys.push(j);
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (stationAt(a, b) === id && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); open.push([a, b]); }
    }
    const left = Math.min(...xs), top = Math.min(...ys);
    out.push({ id, x: left * B, y: top * B - TALL[id], w: (Math.max(...xs) - left + 1) * B, h: (Math.max(...ys) - top + 1) * B + TALL[id] });
  }));
  return out;
})();
/** O meio de cada estação, em px do mapa: onde vai a seta. */
export const centerOf = (id: StationId) => { const b = BOXES.find((q) => q.id === id)!; return { x: b.x + b.w / 2, y: b.y }; };
/** O que há neste ponto do mapa, em px de arte. `unit`: px CSS por px de arte. Alvo pequeno cresce até os 44 px do dedo. `loose`: onde há sucata solta; ela ganha do casco atrás dela. */
export function targetAt(x: number, y: number, unit: number, loose: readonly (Cell & { spot: number })[] = []): Target {
  const boxes = [...BOXES, ...loose.map((c): Box => ({ id: c.spot, x: c.x * B, y: c.y * B, w: B, h: B }))], min = TOUCH / unit, holds = (b: Box) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h, size = (b: Box) => b.w * b.h;
  const grown = (b: Box): Box => { const w = Math.max(b.w, min), h = Math.max(b.h, min); return { ...b, x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h }; };
  const [exact] = boxes.filter(holds).sort((a, b) => size(a) - size(b));
  const [near] = boxes.filter((b) => holds(grown(b))).sort((a, b) => size(a) - size(b));
  const hit = exact && near && size(near) < size(exact) ? near : (exact ?? near); // o sino, pequeno, ganha do balcão que o cerca
  return hit ? (typeof hit.id === 'number' ? { spot: hit.id } : { station: hit.id }) : { x: x / B, y: y / B };
}

const MOVES: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
/** `typing`: a tecla é do elemento com o foco. `command`: Ctrl, Alt ou Cmd. */
export interface KeyPress { key: string; repeat: boolean; typing: boolean; command: boolean }
export function createKeys() {
  const held = new Set<string>();
  return {
    /** `move`: uma tecla de andar desceu. */
    down({ key, repeat, typing, command }: KeyPress): 'move' | 'use' | 'menu' | null {
      const k = key.toLowerCase();
      if (typing || command) return null;
      if (k in MOVES) { held.add(k); return 'move'; }
      return repeat ? null : k === 'escape' ? 'menu' : k === 'e' || k === 'enter' || k === ' ' ? 'use' : null;
    },
    up(key: string) { held.delete(key.toLowerCase()); },
    /** Saiu da janela: nenhuma tecla continua apertada. */
    clear() { held.clear(); },
    way: () => [...held].reduce((n, k) => ({ x: n.x + MOVES[k][0], y: n.y + MOVES[k][1] }), { x: 0, y: 0 }),
  };
}
