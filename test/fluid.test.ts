import { describe, expect, it } from 'vitest';
import { CHANNELS, createFluid, FLUID } from '../src/ui/canvas/fluid.ts';

const { cols, rows, cell } = FLUID;
/** Uma chama no pé da bancada, por `steps` passos. */
function burn(steps: number, setup = (_: ReturnType<typeof createFluid>) => {}, channel: (typeof CHANNELS)[number] = 'fire') {
  const f = createFluid();
  setup(f);
  for (let i = 0; i < steps; i++) {
    for (let x = 30; x < 34; x++) f.emit(channel, x, channel === 'cold' ? 4 : rows - 4, 1);
    f.step();
  }
  return f;
}
const image = (f: ReturnType<typeof createFluid>, skip = true) => { const out = new Uint8Array(cols * cell * rows * cell); f.raster(out, skip); return out; };
/** Altura média do que há num canal: 0 é o topo. */
const height = (f: ReturnType<typeof createFluid>, channel: (typeof CHANNELS)[number]) => {
  let sum = 0, all = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const v = f.at(channel, x, y); sum += v * y; all += v; }
  return sum / all;
};

describe('fogo e fumaça', () => {
  it('sem fonte não há nada, e o que havia se apaga', () => {
    const f = createFluid();
    f.step();
    expect([f.alive(), image(f).some(Boolean)]).toEqual([false, false]);
    const lit = burn(60);
    expect([lit.alive(), image(lit).some(Boolean)]).toEqual([true, true]);
    for (let i = 0; i < 600; i++) lit.step();
    expect([lit.alive(), image(lit).some(Boolean)]).toEqual([false, false]);
  });
  it('o fogo sobe e o frio desce', () => {
    expect(height(burn(80), 'fire')).toBeLessThan(rows - 12);
    expect(height(burn(80, undefined, 'cold'), 'cold')).toBeGreaterThan(6); // nasceu na linha 4
  });
  it('equilibrar reduz o ar que se acumula', () => {
    const f = burn(60), before = f.divergence('before'), after = f.divergence('after');
    expect(before).toBeGreaterThan(0);
    expect(after).toBeLessThan(before * 0.8);
  });
  it('a peça é obstáculo: nada entra nela, e a fumaça passa pelo lado', () => {
    const inside = Array.from({ length: 48 }, (_, i) => [28 + (i % 8), 32 + (i >> 3)] as const);
    const blocked = burn(120, (q) => inside.forEach(([x, y]) => q.wall(x, y, true)));
    expect(inside.every(([x, y]) => blocked.at('fire', x, y) === 0)).toBe(true);
    let beside = 0;
    for (let y = 32; y < 38; y++) for (let x = 20; x < 44; x++) beside += blocked.at('fire', x, y);
    expect(beside).toBeGreaterThan(0.1); // peça que suga o ar em vez de desviar dá zero
  });
  it('pular o vazio dá a mesma imagem', () => { const f = burn(90); expect(image(f, true)).toEqual(image(f, false)); });
  it('10 mil passos com tudo ligado: nenhum número estoura', () => {
    const f = createFluid();
    for (let i = 0; i < 10_000; i++) {
      CHANNELS.forEach((c, k) => f.emit(c, 6 + k * 12, 10 + ((i + k * 7) % 30), 1));
      f.step();
    }
    for (const c of CHANNELS) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const v = f.at(c, x, y); if (!(v >= 0 && v <= 1)) throw new Error(`${c} em ${x},${y}: ${v}`); }
  }, 30_000);
});
