// Aritmética estrita de 32 bits, igual em todo navegador. Regra e vetores: docs/regras/tecnico/prng-relogio.md
import type { RngState128 } from '../types/schema.ts';

export function cyrb128(str: string): RngState128 {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 = (h1 ^ h2 ^ h3 ^ h4) >>> 0;
  return [h1, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export class Sfc32Stream {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  private constructor(state: RngState128) {
    [this.a, this.b, this.c, this.d] = state;
  }

  static fromDomain(domainKey: string): Sfc32Stream {
    const rng = new Sfc32Stream(cyrb128(domainKey));
    for (let i = 0; i < 15; i++) rng.nextU32(); // Warm-up recomendado (PractRand)
    return rng;
  }

  static fromState(state: RngState128): Sfc32Stream {
    return new Sfc32Stream(state);
  }

  snapshot(): RngState128 {
    return [this.a >>> 0, this.b >>> 0, this.c >>> 0, this.d >>> 0];
  }

  nextU32(): number {
    let a = this.a | 0, b = this.b | 0, c = this.c | 0, d = this.d | 0;
    const t = ((a + b) | 0) + d | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + t | 0;
    this.a = a; this.b = b; this.c = c; this.d = d;
    return t >>> 0;
  }

  /** Inteiro uniforme sem viés de módulo em [0, maxExclusive - 1] (rejection sampling) */
  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    const bound = maxExclusive >>> 0;
    const threshold = (-bound >>> 0) % bound;
    let r: number;
    do { r = this.nextU32(); } while (r < threshold);
    return r % bound;
  }

  /** Aproximação de curva em sino 100% inteira (Irwin-Hall ordem 4, zero Math.log/cos) */
  nextBellInt(min: number, max: number): number {
    const span = max - min;
    const sum = this.nextInt(span + 1) + this.nextInt(span + 1)
              + this.nextInt(span + 1) + this.nextInt(span + 1);
    return min + ((sum + 2) >> 2);
  }
}
