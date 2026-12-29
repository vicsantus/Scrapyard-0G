// O que se aperta com a ferramenta: cabeça de parafuso, pino e volante. Feitos por conta, e não de PNG, porque giram.
import type { Tip } from '../../engine/types/schema.ts';
import { ink, type MasterColor } from './palette.ts';
import type { Sprite } from './sprites.ts';

type Tones = readonly [light: MasterColor, middle: MasterColor, dark: MasterColor];
const TONES: Record<Tip | 'pin' | 'chewed' | 'wheel', Tones> = {
  hex: ['#7890a8', '#4a5d73', '#2e3c4e'], cross: ['#eb9a5a', '#c0623a', '#7a3b24'], tri: ['#eef5fa', '#bdf3ff', '#7890a8'],
  pin: ['#fff0b0', '#ffc93d', '#b3802b'], chewed: ['#7890a8', '#4a5d73', '#2e3c4e'], wheel: ['#ff6a3a', '#c6322f', '#6e1a2a'],
};
const INK = ink('#0d1117');
/** Passos de um giro inteiro: com menos o parafuso parece pular. */
export const STEPS = 24;

/** Uma peça redonda de raio `r`, com luz de cima e da esquerda. `carve` recebe o ponto já girado e diz a cor do que está escavado ali. */
function round(r: number, tones: Tones, step: number, carve: (u: number, v: number, q: number) => number | null): Sprite {
  const size = 2 * r + 2, px = new Uint8Array(size * size), [light, middle, dark] = tones.map(ink), a = (2 * Math.PI * step) / STEPS, cos = Math.cos(a), sin = Math.sin(a);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x + 0.5 - r - 1, dy = y + 0.5 - r - 1, q = Math.hypot(dx, dy);
    if (q > r + 0.9) continue;
    px[y * size + x] = q > r ? INK : carve(dx * cos + dy * sin, dy * cos - dx * sin, q) ?? (q < r - 1.6 ? middle : dx + dy < -1.5 ? light : dx + dy > 1.5 ? dark : middle);
  }
  return { w: size, h: size, px };
}

/** A distância do meio num sextavado: cresce igual para os 6 lados. */
const six = (u: number, v: number) => Math.max(Math.abs(v), Math.abs(u) * 0.866 + Math.abs(v) * 0.5);
const HOLES: Record<Exclude<Tip, 'hex'>, (u: number, v: number) => boolean> = {
  cross: (u, v) => (Math.abs(u) < 1.1 && Math.abs(v) < 4.4) || (Math.abs(v) < 1.1 && Math.abs(u) < 4.4),
  tri: (u, v) => [0, 1, 2].some((k) => { const a = (k * 2 * Math.PI) / 3 - Math.PI / 2; return Math.hypot(u - 3 * Math.cos(a), v - 3 * Math.sin(a)) < 1.5; }),
};
/** `step`: quanto já girou, em passos. A sextavada é uma porca sobre a arruela, com um risco de tinta: sem ele o giro não se veria. */
export const headOf = (tip: Tip, step: number): Sprite => round(7, TONES[tip], step, (u, v) => {
  if (tip !== 'hex') return HOLES[tip](u, v) ? (tip === 'tri' ? ink('#2577b5') : INK) : null;
  const d = six(u, v);
  return d > 5.2 ? null : d > 4.2 ? INK : Math.abs(v) < 0.8 && u > 0 ? ink('#c6322f') : ink(d > 3 ? '#eef5fa' : '#aebfce');
});
/** Espanada: a fenda virou um buraco mastigado. */
export const chewedOf = (): Sprite => round(7, TONES.chewed, 0, (u, v) => (Math.hypot(u, v) < 3.4 + 1.4 * Math.sin(5 * Math.atan2(v, u)) ? INK : Math.abs(u - v) < 0.7 ? ink('#aebfce') : null));
export const pinOf = (): Sprite => round(5, TONES.pin, 0, () => null);
/** Aro, quatro raios e o miolo de bronze. Entre os raios se vê o que está atrás. */
export const wheelOf = (step: number): Sprite =>
  round(9, TONES.wheel, step, (u, v, q) => (q < 2.6 ? ink(q < 1.4 ? '#fff0b0' : '#b3802b') : q > 6.2 || Math.min(Math.abs(u), Math.abs(v)) < 1.1 ? null : q > 5.4 || Math.min(Math.abs(u), Math.abs(v)) < 2 || q < 3.6 ? INK : 0));
