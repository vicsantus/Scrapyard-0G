// Fogo, fumaça, vapor, névoa fria e fedor simulados: "Stable Fluids", de Jos Stam (1999). Só enfeite: não muda número nem save. Não toca no DOM.
// A cada passo, a grade copia o que o vento trouxe (mover) e depois faz sair de cada casa o ar que entrou (equilibrar). É o segundo que enrola a chama.
import { type MasterColor, ink } from './palette.ts';

/** O que se ajusta olhando. `cell`: pixels de arte por casa. */
export const FLUID = {
  cols: 64, rows: 48, cell: 4,
  /** Passos por segundo. */
  rate: 22,
  /** Quantas vezes o ar se acerta por passo. */
  settle: 8,
  /** Reforço do redemoinho. A grade grossa alisa demais sem ele; forte demais desmancha a chama. */
  swirl: 0.07,
  /** Abaixo disto a casa não aparece. */
  seen: 0.12,
} as const;

export const CHANNELS = ['stench', 'cold', 'steam', 'smoke', 'fire'] as const; // na ordem em que se desenham
export type Channel = (typeof CHANNELS)[number];
/** `lift`: quanto sobe por passo; negativo desce. `fade`: o que sobra a cada passo. `colors`: da borda para o miolo. */
const KIND: Record<Channel, { lift: number; fade: number; colors: [MasterColor, MasterColor, MasterColor] }> = {
  stench: { lift: 0.012, fade: 0.975, colors: ['#3f6b38', '#6fa84a', '#c3e46a'] },
  cold: { lift: -0.03, fade: 0.965, colors: ['#2577b5', '#4cc3f0', '#bdf3ff'] },
  steam: { lift: 0.05, fade: 0.95, colors: ['#aebfce', '#aebfce', '#eef5fa'] },
  smoke: { lift: 0.04, fade: 0.975, colors: ['#4a5d73', '#7890a8', '#aebfce'] },
  fire: { lift: 0.07, fade: 0.965, colors: ['#c6322f', '#ff6a3a', '#ffc93d'] },
};
const { cols, rows, cell } = FLUID, W = cols + 2, SIZE = W * (rows + 2), WIDTH = cols * cell;
const field = () => new Float32Array(SIZE);
const index = (x: number, y: number) => x + 1 + W * (y + 1);
/** Ordem de aparecer dos pixels de um quadrado de 2×2: a faixa mais fraca sai pontilhada, e a peça continua à vista. */
const BAYER = [0, 2, 3, 1];

export function createFluid() {
  let u = field(), v = field(), u0 = field(), v0 = field();
  const p = field(), d = field(), curl = field(), wall = new Uint8Array(SIZE), gap = { before: 0, after: 0 };
  /** Só os canais com algo dentro gastam conta. */
  const dye = new Map<Channel, { now: Float32Array; next: Float32Array }>();

  /** Cada casa olha de onde veio o ar dela e copia o que havia lá. */
  function carry(to: Float32Array, from: Float32Array, fade: number): number {
    let most = 0;
    for (let y = 1; y <= rows; y++) for (let x = 1; x <= cols; x++) {
      const k = x + W * y;
      if (wall[k]) { to[k] = 0; continue; }
      const px = Math.max(0.5, Math.min(cols + 0.5, x - u0[k])), py = Math.max(0.5, Math.min(rows + 0.5, y - v0[k])), i = px | 0, j = py | 0, s = px - i, t = py - j, n = i + W * j;
      const value = ((1 - s) * ((1 - t) * from[n] + t * from[n + W]) + s * ((1 - t) * from[n + 1] + t * from[n + W + 1])) * fade;
      to[k] = value;
      if (value > most) most = value;
    }
    return most;
  }
  function measure(): number {
    let sum = 0;
    for (let y = 1; y <= rows; y++) for (let x = 1; x <= cols; x++) {
      const k = x + W * y;
      d[k] = wall[k] ? 0 : -0.5 * (u[k + 1] - u[k - 1] + v[k + W] - v[k - W]);
      sum += Math.abs(d[k]);
    }
    return sum;
  }
  const still = () => { for (let k = 0; k < SIZE; k++) if (wall[k]) u[k] = v[k] = 0; };

  /** O empurrão da casa ao lado. Peça devolve o que recebe: se valesse zero, ela sugaria o ar, e a fumaça sumiria nela em vez de desviar. */
  const push = (n: number, own: number) => (wall[n] ? p[own] : p[n]);

  function wind() {
    for (const [channel, { now }] of dye) { const { lift } = KIND[channel]; for (let k = 0; k < SIZE; k++) v[k] -= now[k] * lift; }
    for (let y = 1; y <= rows; y++) for (let x = 1; x <= cols; x++) { const k = x + W * y; curl[k] = 0.5 * (v[k + 1] - v[k - 1] - u[k + W] + u[k - W]); }
    for (let y = 2; y < rows; y++) for (let x = 2; x < cols; x++) {
      const k = x + W * y, dx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]), dy = Math.abs(curl[k + W]) - Math.abs(curl[k - W]), size = Math.sqrt(dx * dx + dy * dy) + 1e-5;
      u[k] += (FLUID.swirl * dy * curl[k]) / size;
      v[k] -= (FLUID.swirl * dx * curl[k]) / size;
    }
    still();
    [u, u0, v, v0] = [u0, u, v0, v];
    carry(u, u0, 0.995);
    carry(v, v0, 0.995);
    gap.before = measure();
    // Parte do acerto do passo anterior: com as mesmas voltas, sobra menos ar parado.
    for (let n = 0; n < FLUID.settle; n++) for (let y = 1; y <= rows; y++) for (let x = 1; x <= cols; x++) {
      const k = x + W * y;
      if (!wall[k]) p[k] = (d[k] + push(k - 1, k) + push(k + 1, k) + push(k - W, k) + push(k + W, k)) * 0.25;
    }
    for (let y = 1; y <= rows; y++) for (let x = 1; x <= cols; x++) { const k = x + W * y; u[k] -= 0.5 * (push(k + 1, k) - push(k - 1, k)); v[k] -= 0.5 * (push(k + W, k) - push(k - W, k)); }
    still();
    gap.after = measure();
  }

  return {
    /** Solta calor, fumaça ou frio numa casa, de 0 a 1. */
    emit(channel: Channel, x: number, y: number, amount: number) {
      if (x < 0 || y < 0 || x >= cols || y >= rows || amount <= 0 || wall[index(x, y)]) return;
      let c = dye.get(channel);
      if (!c) dye.set(channel, (c = { now: field(), next: field() }));
      c.now[index(x, y)] = Math.min(1, Math.max(c.now[index(x, y)], amount));
    },
    wall(x: number, y: number, on: boolean) { wall[index(x, y)] = on ? 1 : 0; },
    clearWalls: () => void wall.fill(0),
    step() {
      if (!dye.size) return;
      wind();
      u0.set(u);
      v0.set(v);
      for (const [channel, c] of dye) {
        const most = carry(c.next, c.now, KIND[channel].fade);
        [c.now, c.next] = [c.next, c.now];
        if (most < 0.01) dye.delete(channel);
      }
      if (!dye.size) for (const f of [u, v, u0, v0, p]) f.fill(0);
    },
    /** Há algo no ar? Parado, não precisa de quadro. */
    alive: () => dye.size > 0,
    at: (channel: Channel, x: number, y: number) => dye.get(channel)?.now[index(x, y)] ?? 0,
    /** Ar acumulado no último passo, antes e depois de equilibrar. */
    divergence: (when: 'before' | 'after') => gap[when],
    /** Pinta em índices da paleta, 0 onde não há nada. A grade grossa é alisada até 1 pixel e cortada em faixas duras. */
    raster(out: Uint8Array, skip = true) {
      out.fill(0);
      for (const channel of CHANNELS) {
        const now = dye.get(channel)?.now;
        if (!now) continue;
        const [edge, body, core] = KIND[channel].colors.map(ink), { seen } = FLUID;
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const k = index(x, y), a = now[k], b = now[k + 1], c = now[k + W], e = now[k + W + 1];
          if (skip && a <= seen && b <= seen && c <= seen && e <= seen) continue;
          for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) {
            const s = i / cell, t = j / cell, z = (1 - t) * ((1 - s) * a + s * b) + t * ((1 - s) * c + s * e);
            if (z <= seen) continue;
            const at = x * cell + i + WIDTH * (y * cell + j);
            if (z > 0.62) out[at] = core;
            else if (z > 0.38) out[at] = body;
            else if (z > seen + BAYER[(i & 1) + 2 * (j & 1)] * 0.06) out[at] = edge;
          }
        }
      }
    },
  };
}
export type Fluid = ReturnType<typeof createFluid>;
