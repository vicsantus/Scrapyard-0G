// Só + - × ÷, que dão o mesmo bit em todo navegador. Regra: docs/regras/tecnico/prng-relogio.md
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
export const sum = (l: readonly number[]) => l.reduce((s, x) => s + x, 0);
export const dot = (a: readonly number[], b: readonly number[]) => sum(a.map((x, i) => x * b[i]));
/** Ordem crua de texto: `localeCompare` muda com o aparelho. */
export const compare = <T extends string | number>(a: T, b: T) => (a < b ? -1 : a > b ? 1 : 0);

export function tanhDet(x: number): number {
  const y = clamp(x, -10, 10) / 32;
  let t = (y * (15 + y * y)) / (15 + 6 * y * y);
  for (let i = 0; i < 5; i++) t = (2 * t) / (1 + t * t);
  return t;
}
export function sqrtDet(x: number): number {
  if (x <= 0) return 0;
  let g = Math.max(1, x);
  for (let i = 0; i < 32; i++) {
    const n = (g + x / g) / 2;
    if (n === g) break;
    g = n;
  }
  return g;
}
export function powInt(base: number, n: number): number {
  let r = 1;
  for (let i = 0; i < n; i++) r *= base;
  return r;
}

const norm = (v: readonly number[]) => sqrtDet(dot(v, v));
/** Semelhança de direção, de 0 a 1. Vetor zerado não se parece com nada. */
export function cosine(a: readonly number[], b: readonly number[]): number {
  const n = norm(a) * norm(b);
  return n ? Math.max(0, dot(a, b) / n) : 0;
}
