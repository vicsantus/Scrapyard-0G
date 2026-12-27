import type { RngState128 } from '../types/schema.ts';
import { cyrb128, Sfc32Stream } from './prng.ts';

/** Tabela de docs/regras/tecnico/prng-relogio.md: estado, 4 primeiros nextU32 e 6 primeiros nextInt(24). */
export const VECTORS: { key: string; state: RngState128; u32: number[]; int24: number[] }[] = [
  { key: 'v1|world|12345', state: [0x4951167f, 0x15330479, 0xb7d17e13, 0x05986fe2], u32: [0x28b03d51, 0x8c143b1d, 0xfe693b70, 0x7339fd38], int24: [1, 5, 8, 16, 0, 6] },
  { key: 'v1|daily|2026-12-27|lote|0', state: [0xb2812f06, 0xe25e3cb0, 0x6f56019a, 0xc4258bfb], u32: [0x573e12b3, 0xb979ab49, 0xabe986b0, 0x49c04b7a], int24: [19, 1, 0, 18, 17, 16] },
  { key: 'v1|daily|2026-12-27|lote|1', state: [0x739f57d9, 0xe6e1bbc3, 0xb10b2a11, 0xc6b587a1], u32: [0xde2901b9, 0x5a3079be, 0x93d1e22f, 0x6fe27af8], int24: [17, 14, 23, 8, 11, 21] },
  { key: 'v1|weekly|2026-W52|lote|0', state: [0xcddf2d28, 0x56f44b14, 0xd3710d9a, 0x8ead3a8b], u32: [0xbd1f5949, 0x2924786a, 0x7583b921, 0x556842bd], int24: [1, 18, 1, 21, 4, 15] },
];

/** Este aparelho sorteia igual aos outros? A tela Opções mostra a resposta. */
export function vectorsPass(): boolean {
  return VECTORS.every(({ key, state, u32, int24 }) => {
    const a = Sfc32Stream.fromDomain(key), b = Sfc32Stream.fromDomain(key), seed = cyrb128(key);
    return state.every((v, i) => v === seed[i]) && u32.every((v) => v === a.nextU32()) && int24.every((v) => v === b.nextInt(24));
  });
}
