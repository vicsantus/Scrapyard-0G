// A terra do pátio: lascas deitadas, em faixas duras de cor, do marrom claro do meio ao roxo das bordas. Fora da grade de propósito: num ladrilho de 32 px, a repetição aparece.
import { Sfc32Stream } from '../../engine/rng/prng.ts';
import { ink } from '../canvas/palette.ts';
import type { Sprite } from '../canvas/sprites.ts';

/** Do escuro ao claro. `light` escolhe entre eles, de 0 a 4. */
const SOIL = [ink('#271c31'), ink('#442d3d'), ink('#6e4b48'), ink('#905e49'), ink('#a77b62')], GLINT = ink('#c9a17c'), GRIT = ink('#4a5d73');
export type Loose = 'stone' | 'pebbles' | 'mound' | 'plate' | 'oil';
/** O tamanho de cada desenho. */
const LOOSE: Record<Loose, [w: number, h: number]> = { stone: [12, 10], pebbles: [14, 9], mound: [18, 10], plate: [18, 11], oil: [16, 10] };

/** Ruído suave de 0 a 1, com uma ondulação a cada `cell` px. */
function waves(rng: Sfc32Stream, w: number, h: number, cell: number) {
  const cols = Math.ceil(w / cell) + 2, grid = Array.from({ length: cols * (Math.ceil(h / cell) + 2) }, () => rng.nextInt(1000) / 999), ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), u = ease(x / cell - i), v = ease(y / cell - j), at = (a: number, b: number) => grid[(j + b) * cols + i + a];
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
}
/** Pinta tudo de uma vez. `light`: a claridade do lugar, de 0 a 4. `shaded`: está na sombra dura de alguma coisa? O mesmo `seed` dá sempre o mesmo chão. */
export function paintGround(w: number, h: number, seed: string, light: (x: number, y: number) => number, shaded: (x: number, y: number) => boolean): Sprite {
  const rng = Sfc32Stream.fromDomain(`v1|ground|${seed}`), broad = waves(rng, w, h, 110), fine = waves(rng, w, h, 34), px = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 2) for (let x = -rng.nextInt(6); x < w;) {
    const long = 3 + rng.nextInt(6), cx = Math.max(0, x + long / 2), luck = rng.nextInt(260), tone = light(cx, y) + (broad(cx, y) - 0.5) * 1.9 + (fine(cx, y) - 0.5) * 1.1 + (rng.nextInt(100) - 50) / 130;
    const at = Math.max(0, Math.min(4, Math.round(tone))), color = luck < 3 && at > 2 ? GLINT : luck < 5 && at > 1 ? GRIT : luck < 16 ? SOIL[Math.max(0, at - 1)] : SOIL[at];
    for (let i = Math.max(0, x); i < Math.min(w, x + long); i++) for (let j = y; j < Math.min(h, y + 2); j++) px[j * w + i] = shaded(i, j) ? SOIL[at > 1 ? 1 : 0] : color;
    x += long;
  }
  return { w, h, px };
}
/** Pedras, placas e óleo, um longe do outro. `clear`: cabe uma coisa com este canto e este tamanho? */
export function scatter(w: number, h: number, seed: string, clear: (x: number, y: number, w: number, h: number) => boolean): { kind: Loose; x: number; y: number }[] {
  const rng = Sfc32Stream.fromDomain(`v1|loose|${seed}`), kinds = Object.keys(LOOSE) as Loose[], out: { kind: Loose; x: number; y: number }[] = [];
  for (let i = 0; i < (w * h) / 2600; i++) {
    const kind = kinds[rng.nextInt(kinds.length)], x = rng.nextInt(w), y = rng.nextInt(h);
    if (clear(x, y, ...LOOSE[kind]) && out.every((q) => Math.hypot(q.x - x, q.y - y) > 26)) out.push({ kind, x, y });
  }
  return out;
}
