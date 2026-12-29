// O que cada atributo faz aparecer em volta da peça, em 3 faixas: "você vê antes de medir". Regra: docs/regras/bancada/sinais-atributos.md
// Partícula não guarda estado: é conta da hora, então recarregar ou pular quadro não muda nada. O que flui de verdade vai para fluid.ts.
import { AT, type AtributoId, type VetorAtributos12D } from '../../engine/types/schema.ts';
import { FLUID, type Channel, type Fluid } from './fluid.ts';
import type { MasterColor } from './palette.ts';

/** Uma peça à vista, em blocos. `vents`: as casas da simulação, dentro dela, por onde sai o fogo. */
export interface Body { id: string; x: number; y: number; w: number; h: number; attrs: VetorAtributos12D; vents?: readonly { x: number; y: number }[] }
/** Retângulo em pixels de arte, a partir do canto da bancada. */
export interface Speck { x: number; y: number; w: number; h: number; color: MasterColor }

/** A faixa do motor: 0 não aparece; 1, 2 e 3 são baixo, médio e alto. */
const level = (v: number) => { const size = Math.abs(v); return size >= 75 ? 3 : size >= 40 ? 2 : size >= 15 ? 1 : 0; };
/** Número fixo de 0 a 1 para cada grão: espalha sem sortear. */
const grain = (n: number, salt: number) => { const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
const saltOf = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 97;

export function specks({ id, x, y, w, h, attrs }: Body, time: number): Speck[] {
  const out: Speck[] = [], salt = saltOf(id), left = x * 32, top = y * 32, wide = w * 32, tall = h * 32;
  const put = (color: MasterColor, px: number, py: number, sw = 1, sh = sw) => void out.push({ x: Math.round(px), y: Math.round(py), w: sw, h: sh, color });
  const at = (a: AtributoId) => attrs[AT[a]], cycle = (k: number, ms: number) => (time / ms + grain(k, salt)) % 1;
  /** Um ponto na borda da caixa, `t` de 0 a 1 em volta dela, `out` pixels para fora. */
  const rim = (t: number, away: number) => {
    const d = t * 2 * (wide + tall);
    if (d < wide) return { x: left + d, y: top - away };
    if (d < wide + tall) return { x: left + wide - 1 + away, y: top + d - wide };
    if (d < 2 * wide + tall) return { x: left + 2 * wide + tall - d, y: top + tall - 1 + away };
    return { x: left - away, y: top + 2 * (wide + tall) - d };
  };

  // Brilho: anéis duros, um por faixa, cada vez mais ralos.
  const glow = level(at('brilho'));
  for (let ring = 1; ring <= glow; ring++) for (let k = 0, n = (glow === 1 ? 4 : 10 + 4 * glow) * (w + h); k < n; k += ring) {
    // Cantos arredondados: um retângulo de pontos pareceria seleção.
    const a = (2 * Math.PI * k) / n, bend = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v)) * 0.93;
    put(ring === 1 ? '#fff0b0' : '#ffc93d', left + wide / 2 + (wide / 2 + ring * 3) * bend(Math.cos(a)), top + tall / 2 + (tall / 2 + ring * 3) * bend(Math.sin(a)));
  }

  // Energia: positiva salta em faíscas para fora; negativa puxa riscos escuros para dentro.
  const power = level(at('energia'));
  for (let k = 0; k < power * 2 - 1; k++) {
    const c = cycle(k, 900 - 200 * power), p = rim(grain(k + Math.floor(time / (900 - 200 * power) + grain(k, salt)), salt + 7), at('energia') > 0 ? 1 + c * 6 : 7 - c * 6);
    if (at('energia') > 0) { put(k % 2 ? '#4cc3f0' : '#ffc93d', p.x, p.y, 2, 1); if (power > 1) put('#eef5fa', p.x + 1, p.y - 1); }
    else { put('#3a2a5e', p.x, p.y, 2); if (power > 1) put('#7c52c8', p.x, p.y); }
  }
  // Gravidade: positiva derruba poeira na borda de cima; negativa a põe em órbita.
  const pull = level(at('gravidade'));
  for (let k = 0; k < pull * 3; k++) {
    if (at('gravidade') > 0) { const c = cycle(k, 700); put('#7890a8', left + grain(k, salt + 1) * wide, top - 12 * (1 - c * c)); }
    else { const a = 2 * Math.PI * (k / (pull * 3) + time / 6000); put('#cfa6ff', left + wide / 2 + (wide / 2 + 6) * Math.cos(a), top + tall / 2 + (tall / 2 + 5) * Math.sin(a)); }
  }
  // Radiação: chuvisco verde e branco, que troca de lugar sem trajeto.
  const rad = level(at('radiacao')), frame = Math.floor(time / 110);
  for (let k = 0; k < [0, 1, 4, 11][rad]; k++) put(k % 3 ? '#c3e46a' : '#eef5fa', left - 2 + grain(k + frame * 13, salt) * (wide + 3), top - 2 + grain(k + frame * 17, salt + 3) * (tall + 3));
  // Umidade: gota que cai da borda de baixo, e a poça.
  const wet = level(at('umidade'));
  for (let k = 0; k < wet * 2 - 1; k++) { const c = cycle(k, 2600 - 600 * wet); put('#4cc3f0', left + 4 + grain(k, salt + 5) * (wide - 8), top + tall - 1 + 9 * c * c, 1, 2); }
  if (wet > 1) put('#2577b5', left + wide / 2 - 4 * wet, top + tall + 9, 8 * wet, 1);
  // Barulho: ondas ao lado da peça.
  const noise = level(at('barulho'));
  for (let k = 0; k < noise; k++) { const c = cycle(0, 900) * 4 + k * 4, tone: MasterColor = k ? '#aebfce' : '#eef5fa'; put(tone, left + wide + 2 + c, top + tall / 2 - 2 - k, 1, 4 + 2 * k); if (noise > 1) put(tone, left - 3 - c, top + tall / 2 - 2 - k, 1, 4 + 2 * k); }
  // Magnetismo: limalha em pé na borda.
  const mag = level(at('magnetismo'));
  for (let k = 0; k < mag * 6; k++) { const p = rim(grain(k, salt + 9), 1); put('#4a5d73', p.x, p.y - 1, 1, k % 2 ? 2 : 3); }
  // Fedor: moscas de 1 pixel.
  const stink = level(at('fedor'));
  for (let k = 0; k < [0, 1, 2, 4][stink]; k++) { const a = time / (260 + 60 * k) + k * 2.1; put('#0d1117', left + wide / 2 + (wide / 2 + 3) * Math.sin(a * 0.7), top + tall / 3 + 9 * Math.sin(a * 1.3)); }
  // Vivo: veias que acendem em sequência.
  const alive = level(at('vivo'));
  for (let k = 0; k < alive * 3; k++) if ((Math.floor(time / 180) + k) % 6 < 3 || k < alive) { const p = rim(grain(k, salt + 11), -3); put('#c9577f', p.x, p.y, 2, 1); }
  return out;
}

/** O tremor da vibração, em pixel inteiro: em rajadas, contínuo, e contínuo de até 2 pixels. */
export function shake(attrs: VetorAtributos12D, time: number): { dx: number; dy: number } {
  const v = level(attrs[AT.vibracao]), tick = Math.floor(time / [0, 80, 80, 40][v]);
  if (!v || (v === 1 && time % 2000 > 300)) return { dx: 0, dy: 0 };
  if (v === 2 && tick % 2) return { dx: 0, dy: 0 };
  return { dx: tick % 4 < 2 ? 1 : -1, dy: v === 3 && tick % 3 === 0 ? 1 : 0 };
}

const CELLS = 32 / FLUID.cell;
/** Põe na simulação as peças, que são obstáculo, e o que cada uma solta pela borda. `random`: o tremeluzir da chama. */
export function feed(fluid: Fluid, bodies: readonly Body[], random: () => number) {
  fluid.clearWalls();
  for (const b of bodies) for (let y = b.y * CELLS; y < (b.y + b.h) * CELLS; y++) for (let x = b.x * CELLS; x < (b.x + b.w) * CELLS; x++) if (x >= 0 && y >= 0 && x < FLUID.cols && y < FLUID.rows) fluid.wall(Math.floor(x), Math.floor(y), true);
  for (const b of bodies) {
    // A brasa abre caminho até a borda de cima: a chama lambe a peça em vez de nascer no ar.
    for (const v of b.vents ?? []) for (let y = 0; y <= v.y; y++) if (b.x * CELLS + v.x < FLUID.cols && b.y * CELLS + y < FLUID.rows) fluid.wall(b.x * CELLS + v.x, b.y * CELLS + y, false);
  }
  for (const b of bodies) {
    const at = (a: AtributoId) => b.attrs[AT[a]], from = b.x * CELLS, wide = b.w * CELLS;
    /** `share`: que pedaço da borda solta, no meio dela. */
    const vent = (channel: Channel, value: number, row: number, share: number, shift = 0) => {
      if (!level(value)) return;
      const n = Math.max(1, Math.round(wide * share * (0.4 + Math.abs(value) / 170))), start = Math.round(from + (wide - n) / 2 + shift * wide);
      for (let x = start; x < start + n; x++) fluid.emit(channel, x, row, (Math.abs(value) / 100) * (0.75 + 0.25 * random()));
    };
    const above = b.y * CELLS - 1, below = (b.y + b.h) * CELLS, hot = at('temp'), damp = at('umidade');
    if (hot > 0 && damp >= 40) vent('steam', hot, above, 0.5);
    else if (hot >= 40 && b.vents?.length) for (const v of b.vents) fluid.emit('fire', from + v.x, b.y * CELLS + v.y, (hot / 100) * (0.75 + 0.25 * random()));
    else if (hot >= 40) vent('fire', hot, above, 0.6);
    if (hot < 0) vent('cold', hot, below, 0.8);
    vent('smoke', at('fumaca'), above, 0.35, 0.25);
    vent('stench', at('fedor'), above, 0.35, -0.25);
  }
}
