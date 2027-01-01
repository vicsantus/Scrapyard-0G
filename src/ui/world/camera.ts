// Para onde a câmera olha: segue quem anda, para na borda do mapa e, na oficina, enquadra a oficina inteira. Em px de arte. Regra: docs/regras/tecnico/mobile.md
import { ROOM, YARD } from '../../engine/content/yard.ts';
import type { Spot } from '../../engine/sim/walk.ts';
import { B } from './scenery.ts';

export interface Point { x: number; y: number }
/** A tela, em px de arte, e quanto a barra cobre em cima. */
export interface Lens { w: number; h: number; top: number }
export const inRoom = ({ x, y }: Spot): boolean => x >= ROOM.x && x < ROOM.x + ROOM.w && y >= ROOM.y && y < ROOM.y + ROOM.h;

/** O canto de cima, à esquerda, do que se vê. */
export function aim(at: Spot, { w, h, top }: Lens): Point {
  const room = inRoom(at), x = room ? (ROOM.x + ROOM.w / 2) * B : at.x * B, y = room ? (ROOM.y + ROOM.h / 2) * B : at.y * B - 16;
  const fit = (v: number, min: number, max: number) => (max < min ? (min + max) / 2 : Math.max(min, Math.min(max, v)));
  return { x: fit(x - w / 2, 0, YARD.cols * B - w), y: fit(y - (h - top) / 2 - top, -top, YARD.rows * B - h) };
}
/** Aproxima-se do alvo, metade do que falta a cada 90 ms. Chegou a menos de meio pixel: encosta. */
export function glide(from: Point, to: Point, ms: number): Point {
  const k = 1 - 0.5 ** (ms / 90), go = (a: number, b: number) => (Math.abs(b - a) < 0.5 ? b : a + (b - a) * k);
  return { x: go(from.x, to.x), y: go(from.y, to.y) };
}
