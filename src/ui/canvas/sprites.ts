// O desenho como matriz de índices da paleta, e não como imagem: dela saem o giro, a miniatura e o contorno único. Regra: docs/regras/bancada/pixel-art.md
import type { Turns } from '../../engine/types/schema.ts';
import { ink, MASTER } from './palette.ts';

/** `px`: um índice por pixel, linha por linha; 0 é transparente. */
export interface Sprite { w: number; h: number; px: Uint8Array }
const INK = ink('#0d1117');
const RGB = MASTER.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));

const ALL = MASTER.map((_, i) => i + 1);
/** Das cores de `among`, a mais próxima. */
const nearest = (rgb: readonly number[], among: readonly number[]) => { const far = (c: number) => RGB[c - 1].reduce((n, v, k) => n + (v - rgb[k]) ** 2, 0); return among.reduce((a, b) => (far(b) < far(a) ? b : a)); };

/** De RGBA para índices. O PNG só tem cores da paleta, mas o navegador pode mudar um ponto na conta de cor: vale a mais próxima. */
export function toSprite(rgba: ArrayLike<number>, w: number, h: number): Sprite {
  const px = new Uint8Array(w * h), known = new Map<number, number>();
  for (let i = 0; i < px.length; i++) {
    if (rgba[i * 4 + 3] < 128) continue;
    const [r, g, b] = [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]], key = (r << 16) | (g << 8) | b;
    let at = known.get(key);
    if (at === undefined) {
      known.set(key, (at = nearest([r, g, b], ALL)));
    }
    px[i] = at;
  }
  return { w, h, px };
}

/** Gira 90° no sentido do relógio, `turns` vezes, sem perder nem misturar pixel. */
export function turnSprite(s: Sprite, turns: Turns): Sprite {
  for (let k = 0; k < turns; k++) {
    const { w, h, px } = s, out = new Uint8Array(px.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x * h + (h - 1 - y)] = px[y * w + x];
    s = { w: h, h: w, px: out };
  }
  return s;
}

/** Reduz para a prateleira: a média de cada pedaço, trocada pela cor mais próxima das que o desenho já tem. */
export function shrink(s: Sprite, w: number, h: number): Sprite {
  const px = new Uint8Array(w * h), used = [...new Set(s.px)].filter(Boolean);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [x0, x1, y0, y1] = [(x * s.w) / w, ((x + 1) * s.w) / w, (y * s.h) / h, ((y + 1) * s.h) / h].map(Math.floor), sum = [0, 0, 0];
    let full = 0, all = 0;
    for (let j = y0; j < Math.max(y1, y0 + 1); j++) for (let i = x0; i < Math.max(x1, x0 + 1); i++) { const c = s.px[j * s.w + i]; all++; if (c) { full++; RGB[c - 1].forEach((v, k) => (sum[k] += v)); } }
    if (full * 2 >= all) px[y * w + x] = nearest(sum.map((v) => v / full), used);
  }
  return { w, h, px };
}

/** Junta desenhos num só, na ordem: o de trás primeiro. */
export function compose(w: number, h: number, layers: readonly { sprite: Sprite; x: number; y: number }[]): Sprite {
  const px = new Uint8Array(w * h);
  for (const { sprite, x, y } of layers) for (let j = 0; j < sprite.h; j++) for (let i = 0; i < sprite.w; i++) {
    const c = sprite.px[j * sprite.w + i];
    if (c && x + i >= 0 && y + j >= 0 && x + i < w && y + j < h) px[(y + j) * w + x + i] = c;
  }
  return { w, h, px };
}

/** Um contorno de 1 px em volta do conjunto inteiro, por fora. Entre peças encostadas não há linha: elas são uma engenhoca só. */
export function outlined(s: Sprite, color = INK): Sprite {
  const { w, h } = s, px = s.px.slice(), full = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && s.px[y * w + x] !== 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) px[y * w + x] = color;
  return { w, h, px };
}

/** Cor de cada índice, em ABGR; o 0 é transparente. */
export const LUT = new Uint32Array([0, ...RGB.map(([r, g, b]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0)]);
/** A imagem pronta para o canvas. `swap`: `de>para`, separados por vírgula: troca de cor sem redesenhar. */
export function toCanvas({ w, h, px }: Sprite, swap = ''): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d')!, image = ctx.createImageData(w, h), out = new Uint32Array(image.data.buffer), lut = LUT.slice();
  for (const pair of swap ? swap.split(',') : []) { const [from, to] = pair.split('>').map(Number); lut[from] = LUT[to]; }
  for (let i = 0; i < px.length; i++) out[i] = lut[px[i]];
  ctx.putImageData(image, 0, 0);
  return canvas;
}
