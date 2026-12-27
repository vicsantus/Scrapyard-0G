import { BENCH, type TestBlock, type Turns } from '../../engine/types/schema.ts';
import type { Scale } from './viewportScaler.ts';

export const BLOCK = 32;
/** Cores provisórias, todas opacas: o teste de nitidez reprova qualquer cor fora daqui. */
export const PALETTE = { space: '#0d1117', even: '#1b2430', odd: '#212c3a', line: '#3a4a5e', target: '#4fb37a', edge: '#7a3b12', body: '#d9822b', mark: '#ffe2a8' } as const;

type Rect = [x: number, y: number, w: number, h: number];
export interface Point { x: number; y: number }

/** Canto da bancada em pixels lógicos. `top`: até onde a barra de cima cobre. */
export function benchOrigin(s: Scale, top: number): Point {
  return { x: Math.floor((s.w - BENCH.cols * BLOCK) / 2), y: Math.max(Math.floor((s.h - BENCH.rows * BLOCK) / 2), Math.ceil(top)) };
}

export const cellAt = (origin: Point, x: number, y: number): Point => ({ x: Math.floor((x - origin.x) / BLOCK), y: Math.floor((y - origin.y) / BLOCK) });

/** Gira um retângulo dentro do bloco de 32×32, em passos de 90°, sem ctx.rotate(). */
export function turned(r: Rect, turns: Turns): Rect {
  let [x, y, w, h] = r;
  for (let i = 0; i < turns; i++) [x, y, w, h] = [BLOCK - y - h, x, h, w];
  return [x, y, w, h];
}

/** `held`: canto do bloco enquanto está na mão. */
export function drawBench(ctx: CanvasRenderingContext2D, s: Scale, origin: Point, block: TestBlock | null, held: Point | null) {
  const fill = (color: string, x: number, y: number, w: number, h: number) => ((ctx.fillStyle = color), ctx.fillRect(x, y, w, h));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fill(PALETTE.space, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(s.k, 0, 0, s.k, 0, 0);
  ctx.imageSmoothingEnabled = false; // cada redimensionamento religa
  for (let y = 0; y < BENCH.rows; y++)
    for (let x = 0; x < BENCH.cols; x++) {
      const left = origin.x + x * BLOCK, top = origin.y + y * BLOCK;
      fill(PALETTE.line, left, top, BLOCK, BLOCK);
      fill((x + y) % 2 ? PALETTE.odd : PALETTE.even, left + 1, top + 1, BLOCK - 2, BLOCK - 2);
    }
  if (!block) return;
  const home = { x: origin.x + block.x * BLOCK, y: origin.y + block.y * BLOCK };
  const at = held ? { x: Math.round(held.x), y: Math.round(held.y) } : home;
  if (held) {
    const c = cellAt(origin, at.x + BLOCK / 2, at.y + BLOCK / 2);
    if (c.x >= 0 && c.y >= 0 && c.x < BENCH.cols && c.y < BENCH.rows) fill(PALETTE.target, origin.x + c.x * BLOCK, origin.y + c.y * BLOCK, BLOCK, BLOCK);
  }
  const part = (color: string, r: Rect) => {
    const [x, y, w, h] = turned(r, block.turns);
    fill(color, at.x + x, at.y + y, w, h);
  };
  part(PALETTE.edge, [2, 2, 28, 28]);
  part(PALETTE.body, [4, 4, 24, 24]);
  part(PALETTE.mark, [12, 4, 8, 8]); // aponta para onde o bloco está virado
}
