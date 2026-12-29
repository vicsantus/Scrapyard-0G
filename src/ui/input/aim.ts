// Onde a ponta está e o que ela alcança. Serve aos dois lados da bancada.
import type { Spot } from '../../engine/content/objects.ts';
import { BLOCK, type Point, raise, type View } from '../canvas/workbenchRenderer.ts';

/** `LIFT` em px CSS e `RISE`, quanto a peça leva para subir, em ms: docs/regras/tecnico/mobile.md. `SLIP`, em px CSS: até onde vai o salto do começo do arraste, que só vale depois da folga do toque.
 * O resto, em pixels lógicos: até onde a ponta gruda e o toque acerta. */
export const LIFT = 52, RISE = 110, SLIP = 16, CATCH = { mouse: 8, touch: 14 }, TAP = { mouse: 10, touch: 18 };

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const reach = (touch: boolean, of: { mouse: number; touch: number }) => of[touch ? 'touch' : 'mouse'];
/** No toque, a ponta fica acima do dedo. `part`: quanto da subida já aconteceu. */
export const tipPoint = (p: Point, touch: boolean, v: View, part = 1): Point => (touch ? raise(p, v, (LIFT / v.unit) * part) : p);
export const toBlocks = ({ bench }: View, p: Point): Point => ({ x: (p.x - bench.x) / BLOCK, y: (p.y - bench.y) / BLOCK });

/** Quanto `p` avançou entre dois pontos, e a que distância está da reta. */
export function along(from: Spot, to: Spot, p: Point): { d: number; off: number; length: number } {
  const length = distance(from, to), dx = (to.x - from.x) / length, dy = (to.y - from.y) / length, d = (p.x - from.x) * dx + (p.y - from.y) * dy, on = Math.max(0, Math.min(length, d));
  return { d, off: distance(p, { x: from.x + dx * on, y: from.y + dy * on }), length };
}
/** O mesmo numa linha com curvas. Entre dois trechos igualmente perto, vale o mais adiante. */
export function alongPath(path: readonly Spot[], p: Point): { d: number; off: number; length: number } {
  let best = { d: 0, off: Infinity }, before = 0;
  path.slice(1).forEach((to, i) => {
    const s = along(path[i], to, p);
    if (s.off <= best.off + 1e-9) best = { d: before + Math.max(0, Math.min(s.length, s.d)), off: s.off };
    before += s.length;
  });
  return { ...best, length: before };
}
/** O ponto a `d` blocos do começo. */
export function pointOn(path: readonly Spot[], d: number): Spot {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], length = distance(a, b);
    if (d <= length || i === path.length - 1) { const k = Math.min(1, d / length); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    d -= length;
  }
  return path[0];
}

/** Raio da cabeça do parafuso, em blocos: pegando nela, vale o deslize vertical; em volta, o círculo. */
const HEAD = 9 / BLOCK;
/** Transforma o arraste em voltas, positivas no sentido do relógio. Na vertical, 2 blocos são uma volta, e subir é contra o relógio. */
export function createSpin(center: Point, start: Point) {
  let last = start, slide = distance(start, center) < HEAD;
  return (tip: Point): number => {
    // Quem pega no meio e faz um círculo não quer deslizar.
    if (slide && Math.abs(tip.x - start.x) > 0.45) slide = false;
    const from = last;
    last = tip;
    if (slide) return (tip.y - from.y) / 2;
    if (Math.min(distance(tip, center), distance(from, center)) < 0.15) return 0; // colado no centro, o ângulo pula
    const angle = Math.atan2(tip.y - center.y, tip.x - center.x) - Math.atan2(from.y - center.y, from.x - center.x);
    return (((angle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / (2 * Math.PI);
  };
}
