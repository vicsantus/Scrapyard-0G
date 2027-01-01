// O som de cada coisa, em receitas: nenhum arquivo de áudio. Cada receita vira um trecho curto, calculado aqui e tocado em laço. Não toca no DOM: test/voices.test.ts ouve por conta.
// O que cada atributo deve lembrar está em docs/regras/bancada/sinais-atributos.md. A faixa muda o ritmo e o timbre, e não só o volume.
import { ATTRS, type AtributoId, type ClientId, type VetorAtributos12D } from '../../engine/types/schema.ts';

/** Amostras por segundo. Metade do comum: nada aqui passa de 8 kHz, e o Android calcula em metade do tempo. */
export const RATE = 22050;

/** Uma camada: um tom, ou um ruído filtrado. Tempo em segundos, altura em Hz. */
export interface Layer {
  wave: 'sine' | 'triangle' | 'square' | 'saw' | 'low' | 'band' | 'high';
  hz: number; gain: number;
  /** Só no ruído: o quanto o filtro aperta. */
  q?: number;
  /** De quanto em quanto tempo bate, e quanto dura cada batida. Sem isto, é contínuo. */
  every?: number; length?: number;
  /** Quanto a batida foge da hora, de 0 a 1; e quanto depois do começo ela vem. */
  loose?: number; after?: number;
  /** A altura desliza até aqui em cada batida. `swell`: a batida cresce e corta, como sucção. */
  to?: number; swell?: boolean;
  /** Que parte da batida é subida, de 0 a 1: entra devagar, em vez de bater. */
  rise?: number;
  /** O volume (`beat`) ou a altura (`bend`) vai e volta: [vezes por segundo, quanto]. */
  beat?: readonly [number, number]; bend?: readonly [number, number];
}
/** `loud`: a força média do trecho. `once`: toca uma vez, e não em laço. `rate`: amostras por segundo, se não for `RATE`. */
export interface Voice { seconds: number; loud: number; layers: readonly Layer[]; once?: true; rate?: number }

const NOISE = ['low', 'band', 'high'];
/** O mesmo ruído sempre: a receita dá sempre o mesmo som. */
function white(n: number, seed: number) { const out = new Float32Array(n); let s = seed | 1; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; out[i] = (s >>> 0) / 2 ** 31 - 1; } return out; }
/** Passa o ruído por um filtro. Dá duas voltas no trecho e guarda a segunda, para o fim emendar no começo. */
function sift(x: Float32Array, kind: string, hz: number, q: number, rate: number) {
  const w = (2 * Math.PI * hz) / rate, cos = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a, b = kind === 'low' ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : kind === 'high' ? [(1 + cos) / 2, -1 - cos, (1 + cos) / 2] : [a, 0, -a], out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < x.length; i++) { const y = (b[0] * x[i] + b[1] * x1 + b[2] * x2 + 2 * cos * y1 - (1 - a) * y2) / a0; [x2, x1, y2, y1] = [x1, x[i], y1, y]; out[i] = y; }
  return out;
}
const SHAPE: Record<string, (turn: number) => number> = { sine: (p) => Math.sin(2 * Math.PI * p), triangle: (p) => 1 - 4 * Math.abs(p - 0.5), square: (p) => (p < 0.5 ? 0.7 : -0.7), saw: (p) => 2 * p - 1 };

/** Soma uma camada. No laço, tudo cabe um número inteiro de vezes, e a batida que passa do fim continua no começo. */
function paint(out: Float32Array, { seconds, layers, once, rate = RATE }: Voice, index: number) {
  const l = layers[index], n = out.length, whole = (hz: number) => (once ? hz : Math.max(1, Math.round(hz * seconds)) / seconds), TAU = 2 * Math.PI;
  const noise = NOISE.includes(l.wave) ? sift(white(n, 7919 * (index + 1)), l.wave, l.hz, l.q ?? 0.8, rate) : null, shape = SHAPE[l.wave];
  const [beatHz, beat] = l.beat ?? [0, 0], [bendHz, bend] = l.bend ?? [0, 0], bt = l.every ? beatHz : whole(beatHz || 1), bd = l.every ? bendHz : whole(bendHz || 1);
  if (!l.every) {
    const hz = whole(l.hz);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      out[i] += l.gain * (beat ? 1 - beat * (0.5 - 0.5 * Math.cos(TAU * bt * t)) : 1) * (noise ? noise[i] : shape(p));
      p += (bend ? hz * (1 + bend * Math.sin(TAU * bd * t)) : hz) / rate;
      if (p >= 1) p -= 1;
    }
    return;
  }
  const count = Math.max(1, once ? Math.floor(seconds / l.every) : Math.round(seconds / l.every)), gap = once ? l.every : seconds / count, loose = l.loose ?? 0, luck = white(count * 2, 104729 * (index + 1)), size = Math.round((l.length ?? 0.1) * rate), slide = (l.to ?? l.hz) - l.hz, edge = Math.min(60, size / 4);
  for (let k = 0; k < count; k++) {
    const start = Math.round(((k + loose * 0.45 * luck[k * 2]) * gap + (l.after ?? 0)) * rate), force = l.gain * (1 - loose * 0.35 * (1 + luck[k * 2 + 1]));
    let p = 0;
    for (let i = 0; i < size; i++) {
      const at = start + i, u = i / size;
      if (once && (at < 0 || at >= n)) continue;
      const j = once ? at : ((at % n) + n) % n, t = i / rate;
      let env = l.swell ? u * u : l.rise ? Math.sin((Math.PI / 2) * Math.min(1, u / l.rise, (1 - u) / (1 - l.rise))) ** 2 : Math.exp(-4.5 * u);
      if (i < edge) env *= i / edge;
      else if (size - i < edge) env *= (size - i) / edge;
      if (beat) env *= 1 - beat * (0.5 - 0.5 * Math.cos(TAU * bt * t));
      out[j] += force * env * (noise ? noise[j] : shape(p));
      p += ((l.hz + slide * u) * (bend ? 1 + bend * Math.sin(TAU * bd * t) : 1)) / rate;
      if (p >= 1) p -= 1;
    }
  }
}
/** Calcula o trecho. A força média manda, e o pico só segura para não estourar. */
export function render(voice: Voice): Float32Array {
  const { seconds, loud, layers, once, rate = RATE } = voice, out = new Float32Array(Math.round(seconds * rate)), n = out.length;
  layers.forEach((_, i) => paint(out, voice, i));
  let sum = 0, top = 1e-9;
  for (const v of out) { sum += v * v; top = Math.max(top, Math.abs(v)); }
  const k = Math.min(loud / Math.sqrt(sum / n), 0.85 / top);
  for (let i = 0; i < n; i++) out[i] *= once && n - 1 - i < 200 ? (k * (n - 1 - i)) / 200 : k;
  return out;
}

const loop = (seconds: number, loud: number, ...layers: Layer[]): Voice => ({ seconds, loud, layers });
const shot = (seconds: number, loud: number, ...layers: Layer[]): Voice => ({ seconds, loud, layers: layers.map((l) => ({ every: seconds, length: seconds, ...l })), once: true });

/** Os lados de cada atributo: três deles têm os dois. */
export const POLES = ['temp+', 'temp-', 'energia+', 'energia-', 'gravidade+', 'gravidade-', 'radiacao', 'umidade', 'fumaca', 'barulho', 'brilho', 'magnetismo', 'vibracao', 'fedor', 'vivo'] as const;
export type Pole = (typeof POLES)[number];
/** Baixo, médio e alto. */
export const ATTRIBUTES: Record<Pole, readonly [Voice | null, Voice, Voice]> = {
  // Metal que estala ao dilatar; chiado de chapa quente; fornalha.
  'temp+': [
    loop(3, 0.02, { wave: 'sine', hz: 1900, to: 1500, gain: 1, every: 1.5, length: 0.06, loose: 0.8 }, { wave: 'triangle', hz: 2700, gain: 0.4, every: 1, length: 0.03, loose: 0.9 }),
    loop(3, 0.045, { wave: 'band', hz: 2300, q: 0.6, gain: 1, beat: [0.7, 0.5] }, { wave: 'sine', hz: 1700, to: 1400, gain: 0.35, every: 0.6, length: 0.05, loose: 0.9 }),
    loop(3, 0.1, { wave: 'low', hz: 420, q: 0.9, gain: 1.6, beat: [5, 0.5] }, { wave: 'band', hz: 1000, q: 0.5, gain: 0.7, beat: [2.3, 0.6] }),
  ],
  // Sopro seco; gelo que estala; zumbido criogênico.
  'temp-': [
    loop(4, 0.014, { wave: 'high', hz: 5200, gain: 1, beat: [0.5, 0.95] }),
    loop(3, 0.035, { wave: 'sine', hz: 3300, to: 3900, gain: 1, every: 0.55, length: 0.16, loose: 0.9 }, { wave: 'sine', hz: 4700, gain: 0.5, every: 0.75, length: 0.1, loose: 0.9 }, { wave: 'high', hz: 5200, gain: 0.12 }),
    loop(3, 0.06, { wave: 'sine', hz: 2600, gain: 1, bend: [0.67, 0.004] }, { wave: 'sine', hz: 2613, gain: 0.9 }, { wave: 'high', hz: 6000, gain: 0.35, beat: [1, 0.6] }),
  ],
  // Rede elétrica; transformador; arco de alta tensão.
  'energia+': [
    loop(2, 0.022, { wave: 'square', hz: 120, gain: 0.6 }, { wave: 'sine', hz: 360, gain: 0.5 }),
    loop(2, 0.05, { wave: 'saw', hz: 120, gain: 0.6, beat: [60, 0.5] }, { wave: 'band', hz: 3600, q: 0.8, gain: 0.7, beat: [60, 0.9] }),
    loop(3, 0.1, { wave: 'high', hz: 2200, gain: 1.6, every: 0.16, length: 0.07, loose: 1 }, { wave: 'saw', hz: 120, gain: 0.45, beat: [30, 0.8] }, { wave: 'square', hz: 1800, to: 500, gain: 0.6, every: 0.42, length: 0.09, loose: 1 }),
  ],
  // Relé faminto; dreno; sucção.
  'energia-': [
    loop(3, 0.02, { wave: 'square', hz: 900, gain: 1, every: 1.5, length: 0.02 }, { wave: 'square', hz: 700, gain: 0.8, every: 1.5, length: 0.02, after: 0.11 }),
    loop(3, 0.05, { wave: 'saw', hz: 330, to: 130, gain: 1, every: 1, length: 0.85 }),
    loop(3, 0.095, { wave: 'band', hz: 620, q: 1.4, gain: 2, every: 0.5, length: 0.5, swell: true }, { wave: 'saw', hz: 160, to: 90, gain: 0.7, every: 0.5, length: 0.5, swell: true }),
  ],
  // Baque; madeira que range; tremor de terra.
  'gravidade+': [
    loop(4, 0.05, { wave: 'triangle', hz: 260, to: 100, gain: 1, every: 2, length: 0.3 }, { wave: 'low', hz: 1100, gain: 1.4, every: 2, length: 0.06 }),
    loop(3, 0.075, { wave: 'saw', hz: 290, to: 220, gain: 1, every: 1.5, length: 0.6, bend: [34, 0.12], loose: 0.3 }, { wave: 'triangle', hz: 180, gain: 0.3 }),
    loop(3, 0.17, { wave: 'triangle', hz: 74, gain: 0.7, beat: [2.7, 0.7] }, { wave: 'low', hz: 460, q: 0.8, gain: 2.4, beat: [3.3, 0.6] }, { wave: 'saw', hz: 111, gain: 0.5, beat: [2.7, 0.7] }),
  ],
  // Oco; assobio de ar; ressonância que flutua.
  'gravidade-': [
    loop(4, 0.018, { wave: 'sine', hz: 440, to: 520, gain: 1, every: 2, length: 0.5 }, { wave: 'sine', hz: 1180, gain: 0.25, every: 2, length: 0.25 }),
    loop(4, 0.035, { wave: 'sine', hz: 820, gain: 1, bend: [0.5, 0.09], beat: [0.25, 0.5] }, { wave: 'band', hz: 900, q: 3, gain: 0.5 }),
    loop(4, 0.07, { wave: 'sine', hz: 660, gain: 1, beat: [1.5, 0.95] }, { wave: 'sine', hz: 990, gain: 0.8, beat: [2, 0.95] }, { wave: 'sine', hz: 1326, gain: 0.6, beat: [2.5, 0.95], bend: [0.5, 0.01] }),
  ],
  // Contador Geiger, cada vez mais depressa.
  radiacao: [
    loop(4, 0.012, { wave: 'high', hz: 1800, gain: 1, every: 1.3, length: 0.012, loose: 1 }),
    loop(3, 0.03, { wave: 'high', hz: 1800, gain: 1, every: 0.21, length: 0.012, loose: 1 }),
    loop(3, 0.08, { wave: 'high', hz: 1800, gain: 1, every: 0.035, length: 0.014, loose: 1 }),
  ],
  // Superfície úmida; pingo; goteira com borbulho.
  umidade: [
    loop(4, 0.014, { wave: 'band', hz: 560, q: 3, gain: 1, every: 1.33, length: 0.4, swell: true, loose: 0.5 }, { wave: 'sine', hz: 520, to: 1000, gain: 0.3, every: 1.33, length: 0.08, after: 0.45, loose: 0.5 }),
    loop(4, 0.035, { wave: 'sine', hz: 900, to: 1900, gain: 1, every: 1, length: 0.12, loose: 0.3 }, { wave: 'sine', hz: 1400, to: 2300, gain: 0.35, every: 1, length: 0.08, after: 0.14, loose: 0.3 }),
    loop(3, 0.075, { wave: 'sine', hz: 380, to: 900, gain: 1, every: 0.12, length: 0.09, loose: 1 }, { wave: 'sine', hz: 1000, to: 2100, gain: 0.9, every: 0.3, length: 0.1, loose: 0.6 }, { wave: 'band', hz: 700, q: 1, gain: 0.35 }),
  ],
  // Sopro; chiado de escape; assobio de vapor.
  fumaca: [
    loop(4, 0.014, { wave: 'band', hz: 1300, q: 0.7, gain: 1, beat: [0.25, 0.9] }),
    loop(3, 0.045, { wave: 'band', hz: 3400, q: 1.6, gain: 1, beat: [1.33, 0.85] }),
    loop(3, 0.09, { wave: 'sine', hz: 1750, gain: 0.5, bend: [6, 0.02] }, { wave: 'sine', hz: 2190, gain: 0.35, bend: [5, 0.02] }, { wave: 'band', hz: 2900, q: 0.7, gain: 1 }),
  ],
  // Murmúrio de máquina; batida de metal; estrondo estridente.
  barulho: [
    loop(3, 0.034, { wave: 'triangle', hz: 170, gain: 0.8, beat: [4, 0.6] }, { wave: 'square', hz: 340, gain: 0.4, beat: [4, 0.8] }),
    loop(3, 0.07, { wave: 'square', hz: 320, to: 230, gain: 1, every: 0.5, length: 0.14 }, { wave: 'sine', hz: 1270, gain: 0.6, every: 0.5, length: 0.2 }, { wave: 'band', hz: 1600, gain: 0.8, every: 0.5, length: 0.04 }),
    loop(3, 0.13, { wave: 'square', hz: 780, gain: 0.8, bend: [3.33, 0.22] }, { wave: 'saw', hz: 1040, gain: 0.4, bend: [3.33, 0.22] }, { wave: 'band', hz: 1500, gain: 0.8, every: 0.15, length: 0.08 }),
  ],
  // O baixo é silêncio óptico; lâmpada fluorescente; lâmpada de arco.
  brilho: [
    null,
    loop(2, 0.025, { wave: 'sine', hz: 2000, gain: 1, beat: [100, 0.8] }, { wave: 'square', hz: 100, gain: 0.25 }),
    loop(2, 0.06, { wave: 'sine', hz: 3500, gain: 1, bend: [7, 0.006] }, { wave: 'sine', hz: 5250, gain: 0.6, beat: [100, 0.6] }, { wave: 'square', hz: 100, gain: 0.35, beat: [50, 0.8] }),
  ],
  // Clique; "clack" de ímã; indução com estalos.
  magnetismo: [
    loop(4, 0.014, { wave: 'sine', hz: 2400, gain: 1, every: 2, length: 0.05 }, { wave: 'square', hz: 1200, gain: 0.4, every: 2, length: 0.012 }),
    loop(3, 0.045, { wave: 'square', hz: 620, to: 420, gain: 1, every: 1, length: 0.05 }, { wave: 'sine', hz: 1450, gain: 0.7, every: 1, length: 0.3, after: 0.01 }),
    loop(3, 0.13, { wave: 'saw', hz: 200, gain: 0.8, bend: [1.33, 0.12] }, { wave: 'square', hz: 620, to: 420, gain: 0.9, every: 0.6, length: 0.06, loose: 0.5 }),
  ],
  // Rajadas, como o tremor na tela; motor desbalanceado; matraca.
  vibracao: [
    loop(4, 0.03, { wave: 'saw', hz: 230, gain: 0.8, every: 2, length: 0.5, beat: [22, 1] }, { wave: 'low', hz: 800, gain: 1, every: 2, length: 0.5, beat: [22, 1] }),
    loop(3, 0.06, { wave: 'saw', hz: 150, gain: 1, beat: [11, 0.95] }, { wave: 'band', hz: 600, q: 1, gain: 0.5, beat: [11, 0.95] }),
    loop(3, 0.12, { wave: 'band', hz: 900, q: 1.2, gain: 2, every: 0.0625, length: 0.045, loose: 0.3 }, { wave: 'square', hz: 180, to: 120, gain: 0.9, every: 0.0625, length: 0.05 }),
  ],
  // Química úmida; mosca e fermentação; bolhas estourando com enxame.
  fedor: [
    loop(4, 0.014, { wave: 'band', hz: 1900, q: 6, gain: 1, beat: [1.5, 0.95] }, { wave: 'sine', hz: 480, to: 620, gain: 0.25, every: 1.33, length: 0.08, loose: 1 }),
    loop(4, 0.04, { wave: 'saw', hz: 235, gain: 1, bend: [1.75, 0.14], beat: [0.5, 0.75] }),
    loop(3, 0.08, { wave: 'saw', hz: 250, gain: 0.55, bend: [2.33, 0.16] }, { wave: 'saw', hz: 317, gain: 0.45, bend: [3, 0.13] }, { wave: 'sine', hz: 720, to: 260, gain: 1.4, every: 0.2, length: 0.07, loose: 1 }),
  ],
  // Coração dormente; respiração úmida com pulso; gorjeio e coração forte.
  vivo: [
    loop(3.2, 0.045, { wave: 'triangle', hz: 260, to: 150, gain: 1, every: 1.6, length: 0.17 }, { wave: 'triangle', hz: 215, to: 130, gain: 0.7, every: 1.6, length: 0.17, after: 0.26 }, { wave: 'low', hz: 700, gain: 0.7, every: 1.6, length: 0.05 }),
    loop(3, 0.05, { wave: 'band', hz: 620, q: 1.1, gain: 1.1, beat: [0.67, 1] }, { wave: 'triangle', hz: 210, to: 120, gain: 1, every: 1, length: 0.16 }, { wave: 'triangle', hz: 180, to: 100, gain: 0.7, every: 1, length: 0.16, after: 0.22 }),
    loop(3, 0.14, { wave: 'triangle', hz: 280, to: 120, gain: 1.2, every: 0.5, length: 0.14 }, { wave: 'triangle', hz: 200, to: 100, gain: 0.8, every: 0.5, length: 0.14, after: 0.16 }, { wave: 'sine', hz: 900, to: 1700, gain: 0.7, every: 0.75, length: 0.16, loose: 0.6, bend: [28, 0.08] }, { wave: 'saw', hz: 110, gain: 0.3, beat: [24, 1] }),
  ],
};

/** O que soa enquanto se faz o gesto. `rough` entra por cima quando a tensão passa do alerta; `hum` toma o lugar de `whistle` na faixa certa da válvula. */
export const GESTURES = {
  cut: loop(2, 0.08, { wave: 'band', hz: 3300, q: 0.7, gain: 1, beat: [23, 0.4] }, { wave: 'saw', hz: 210, gain: 0.25 }),
  weld: loop(2, 0.07, { wave: 'square', hz: 150, gain: 0.5, beat: [50, 0.4] }, { wave: 'band', hz: 2100, q: 0.8, gain: 0.8, beat: [15, 0.5] }),
  polish: loop(2, 0.06, { wave: 'band', hz: 1700, q: 0.7, gain: 1, beat: [5, 0.7] }, { wave: 'high', hz: 5000, gain: 0.3 }),
  purr: loop(2, 0.1, { wave: 'saw', hz: 155, gain: 0.8, beat: [22, 1] }, { wave: 'low', hz: 700, gain: 0.8, beat: [22, 1] }),
  core: loop(2, 0.08, { wave: 'triangle', hz: 330, gain: 1 }, { wave: 'sine', hz: 495, gain: 0.6, beat: [2, 0.4] }, { wave: 'sine', hz: 990, gain: 0.2 }),
  whistle: loop(2, 0.05, { wave: 'sine', hz: 1500, gain: 0.8, bend: [6, 0.03] }, { wave: 'band', hz: 2400, q: 1, gain: 0.7 }),
  hum: loop(2, 0.12, { wave: 'triangle', hz: 220, gain: 1 }, { wave: 'triangle', hz: 330, gain: 0.7 }, { wave: 'sine', hz: 440, gain: 0.5, beat: [2, 0.3] }),
  rough: loop(2, 0.09, { wave: 'saw', hz: 97, gain: 0.8, beat: [31, 0.9] }, { wave: 'band', hz: 1250, q: 0.6, gain: 1, beat: [17, 0.8] }),
} satisfies Record<string, Voice>;
export type Gesture = keyof typeof GESTURES;

/** Espera antes do murmúrio: deixa o sino, ou a reação, soar na frente. */
const LEAD = 0.28;
/** Uma voz sem palavras. Cada sílaba: quando começa, de que altura a que altura desliza, e quanto dura. `breath`: o ar que sai junto. */
const speech = (loud: number, wave: Layer['wave'], syllables: readonly (readonly [at: number, hz: number, to: number, length: number])[], more: Partial<Layer> = {}, breath?: { hz: number; gain: number }): Voice => {
  const at = (after: number, length: number) => ({ after: LEAD + after, length, rise: 0.25 }), [last, , , tail] = syllables[syllables.length - 1];
  return shot(LEAD + last + tail + 0.05, loud, ...syllables.flatMap(([when, hz, to, length]): Layer[] => [{ wave, hz, to, gain: 1, ...at(when, length), ...more }, ...(breath ? [{ wave: 'band' as const, hz: breath.hz, q: 1.2, gain: breath.gain, ...at(when, length) }] : [])]));
};
/** A voz de cada cliente: o timbre e o ritmo dizem quem é, antes de ler. */
export const SPEECH: Record<ClientId, Voice> = {
  // Grave e apressado, pelo rádio.
  caminhoneiro: speech(0.08, 'saw', [[0, 150, 128, 0.14], [0.17, 165, 118, 0.2]], {}, { hz: 1900, gain: 0.9 }),
  // Longa, alta e descendo, com tremor de ópera.
  colecionadora: speech(0.06, 'triangle', [[0, 560, 590, 0.2], [0.24, 640, 430, 0.55]], { bend: [6, 0.02] }),
  // Cochicho: só ar.
  contrabandista: speech(0.055, 'band', [[0, 2600, 2600, 0.07], [0.1, 1900, 1900, 0.06], [0.19, 3000, 3000, 0.09], [0.32, 2200, 2200, 0.12]], { q: 1.4 }),
  // Mansa, subindo, com folha que roça.
  cultivadora: speech(0.055, 'sine', [[0, 392, 440, 0.32], [0.36, 494, 523, 0.42]], { beat: [7, 0.8] }, { hz: 5200, gain: 0.45 }),
  // Três batidas iguais, de carimbo.
  inspetor: speech(0.07, 'square', [[0, 196, 190, 0.1], [0.2, 196, 190, 0.1], [0.4, 185, 165, 0.16]]),
  // Voz que falha para cima.
  novato: speech(0.06, 'triangle', [[0, 440, 520, 0.1], [0.13, 700, 990, 0.16]], { bend: [13, 0.06] }),
  // Risadinha elétrica.
  cientista: speech(0.055, 'saw', [[0, 520, 600, 0.06], [0.08, 590, 680, 0.06], [0.16, 660, 760, 0.06], [0.24, 740, 850, 0.06], [0.32, 830, 620, 0.16]], { bend: [31, 0.05] }),
  // Escorrega de um tom a outro, sem parar.
  revendedor: speech(0.065, 'saw', [[0, 220, 330, 0.26], [0.27, 330, 196, 0.36]], { beat: [14, 0.3] }),
};

/** O que toca uma vez. */
export const SHOTS = {
  ...SPEECH,
  ratchet: shot(0.05, 0.09, { wave: 'square', hz: 1500, to: 900, gain: 0.7, length: 0.02 }, { wave: 'high', hz: 2500, gain: 1, length: 0.012 }),
  pick: shot(0.12, 0.05, { wave: 'triangle', hz: 420, to: 640, gain: 1 }),
  drop: shot(0.2, 0.08, { wave: 'triangle', hz: 240, to: 110, gain: 1 }, { wave: 'low', hz: 900, gain: 1, length: 0.05 }),
  snap: shot(0.16, 0.1, { wave: 'square', hz: 900, to: 600, gain: 0.7, length: 0.03 }, { wave: 'sine', hz: 1800, gain: 0.8, length: 0.14, after: 0.02 }),
  /** Sucata puxada da terra: areia, e um tinido de lata. */
  scoop: shot(0.4, 0.08, { wave: 'band', hz: 900, gain: 1.1, length: 0.16 }, { wave: 'triangle', hz: 520, to: 380, gain: 0.8, length: 0.12, after: 0.12 }, { wave: 'sine', hz: 1560, gain: 0.25, length: 0.2, after: 0.14 }),
  shelve: shot(0.25, 0.07, { wave: 'triangle', hz: 330, to: 200, gain: 1, length: 0.12 }, { wave: 'band', hz: 1200, gain: 0.7, length: 0.06 }, { wave: 'triangle', hz: 280, gain: 0.5, length: 0.1, after: 0.1 }),
  turn: shot(0.09, 0.07, { wave: 'square', hz: 700, gain: 0.6, length: 0.02 }, { wave: 'square', hz: 950, gain: 0.6, length: 0.02, after: 0.04 }),
  screw: shot(0.4, 0.08, { wave: 'sine', hz: 2100, gain: 1, length: 0.12 }, { wave: 'sine', hz: 2600, gain: 0.7, length: 0.12, after: 0.13 }, { wave: 'sine', hz: 2350, gain: 0.4, length: 0.1, after: 0.24 }),
  seam: shot(0.45, 0.1, { wave: 'band', hz: 1800, gain: 1.2, length: 0.12 }, { wave: 'triangle', hz: 520, to: 380, gain: 0.8, length: 0.4 }),
  wire: shot(0.18, 0.1, { wave: 'high', hz: 2600, gain: 1, length: 0.025 }, { wave: 'square', hz: 1300, to: 500, gain: 0.5, length: 0.05 }),
  pin: shot(0.3, 0.08, { wave: 'sine', hz: 1650, gain: 1, length: 0.28 }, { wave: 'square', hz: 800, gain: 0.5, length: 0.02 }),
  valve: shot(0.7, 0.08, { wave: 'band', hz: 2200, q: 0.7, gain: 1.2, length: 0.65 }, { wave: 'triangle', hz: 440, to: 220, gain: 0.5, length: 0.4 }),
  core: shot(0.8, 0.08, { wave: 'sine', hz: 440, to: 880, gain: 1, length: 0.5 }, { wave: 'sine', hz: 1320, gain: 0.5, length: 0.45, after: 0.3 }),
  living: shot(0.6, 0.07, { wave: 'sine', hz: 620, to: 860, gain: 1, length: 0.25, bend: [18, 0.06] }, { wave: 'sine', hz: 860, to: 700, gain: 0.8, length: 0.3, after: 0.26, bend: [18, 0.06] }),
  crust: shot(0.7, 0.07, { wave: 'sine', hz: 1760, gain: 1, length: 0.6 }, { wave: 'sine', hz: 2637, gain: 0.6, length: 0.5, after: 0.08 }),
  weld: shot(0.6, 0.08, { wave: 'high', hz: 3000, gain: 0.8, length: 0.35 }, { wave: 'sine', hz: 880, gain: 0.8, length: 0.45, after: 0.08 }),
  patch: shot(0.3, 0.09, { wave: 'band', hz: 2800, q: 0.7, gain: 1.2, length: 0.28, swell: true }),
  tear: shot(0.5, 0.1, { wave: 'band', hz: 900, q: 0.6, gain: 1.4, length: 0.35 }, { wave: 'square', hz: 260, to: 90, gain: 0.7, length: 0.3 }),
  error: shot(0.55, 0.13, { wave: 'square', hz: 330, to: 140, gain: 0.8, length: 0.4 }, { wave: 'band', hz: 1500, q: 0.5, gain: 1.4, length: 0.16 }, { wave: 'saw', hz: 247, to: 105, gain: 0.5, length: 0.4 }),
  treasure: shot(1.4, 0.08, { wave: 'sine', hz: 880, gain: 0.8, length: 0.6 }, { wave: 'sine', hz: 1109, gain: 0.8, length: 0.6, after: 0.14 }, { wave: 'sine', hz: 1319, gain: 0.8, length: 0.6, after: 0.28 }, { wave: 'sine', hz: 1760, gain: 0.8, length: 0.8, after: 0.42 }),
  finished: shot(1.3, 0.08, { wave: 'triangle', hz: 440, gain: 0.8, length: 0.5 }, { wave: 'triangle', hz: 554, gain: 0.7, length: 0.5, after: 0.16 }, { wave: 'triangle', hz: 659, gain: 0.8, length: 0.8, after: 0.32 }),
  bring: shot(0.7, 0.1, { wave: 'triangle', hz: 180, to: 80, gain: 1.2, length: 0.4 }, { wave: 'low', hz: 1200, gain: 1.4, length: 0.12 }, { wave: 'sine', hz: 1300, gain: 0.3, length: 0.35, after: 0.12 }),
  power: shot(0.9, 0.11, { wave: 'square', hz: 420, gain: 0.8, length: 0.04 }, { wave: 'saw', hz: 110, to: 440, gain: 0.7, length: 0.8, after: 0.05, swell: true }),
  reaction: shot(0.7, 0.08, { wave: 'sine', hz: 660, to: 990, gain: 1, length: 0.3 }, { wave: 'sine', hz: 1485, gain: 0.6, length: 0.45, after: 0.16 }),
  stable: shot(1.2, 0.08, { wave: 'triangle', hz: 330, gain: 0.8, length: 1 }, { wave: 'triangle', hz: 495, gain: 0.7, length: 1, after: 0.1 }, { wave: 'sine', hz: 660, gain: 0.7, length: 0.95, after: 0.2 }),
  pulse: shot(1.3, 0.09, { wave: 'triangle', hz: 330, gain: 1, length: 0.35 }, { wave: 'triangle', hz: 311, gain: 1, length: 0.35, after: 0.35 }, { wave: 'triangle', hz: 330, gain: 0.8, length: 0.4, after: 0.7 }),
  fused: shot(2.2, 0.17, { wave: 'low', hz: 900, q: 0.6, gain: 2, length: 1.6 }, { wave: 'saw', hz: 220, to: 45, gain: 0.9, length: 1.4 }, { wave: 'high', hz: 2500, gain: 0.8, length: 0.3 }, { wave: 'sine', hz: 2300, to: 1900, gain: 0.25, length: 1.2, after: 0.5 }),
  // O Balcão. O sino de mesa, moedas no metal, a porta de aço que desce, e as 4 caras.
  bell: shot(1, 0.07, { wave: 'sine', hz: 1568, gain: 1, length: 0.9 }, { wave: 'sine', hz: 4240, gain: 0.5, length: 0.4 }, { wave: 'sine', hz: 1568, gain: 0.8, length: 0.7, after: 0.16 }, { wave: 'high', hz: 5000, gain: 0.5, length: 0.015 }),
  coins: shot(0.55, 0.07, { wave: 'sine', hz: 3520, gain: 1, length: 0.12 }, { wave: 'sine', hz: 4700, gain: 0.8, length: 0.14, after: 0.07 }, { wave: 'sine', hz: 3950, gain: 0.9, length: 0.16, after: 0.15 }, { wave: 'sine', hz: 5280, gain: 0.7, length: 0.26, after: 0.24 }, { wave: 'band', hz: 2600, q: 0.8, gain: 0.5, length: 0.05 }),
  shutter: shot(0.9, 0.1, { wave: 'band', hz: 1500, q: 0.7, gain: 1.2, length: 0.62, beat: [19, 0.9], rise: 0.3 }, { wave: 'saw', hz: 330, to: 170, gain: 0.35, length: 0.6, beat: [19, 0.9], rise: 0.3 }, { wave: 'triangle', hz: 210, to: 90, gain: 1.4, length: 0.25, after: 0.62 }, { wave: 'low', hz: 1300, gain: 1.3, length: 0.08, after: 0.62 }),
  // O reparo da nave: a chapa que encosta, a solda e um acorde que sobe.
  repair: shot(1.5, 0.09, { wave: 'triangle', hz: 210, to: 120, gain: 1.2, length: 0.22 }, { wave: 'band', hz: 1800, q: 0.7, gain: 1, length: 0.12 }, { wave: 'high', hz: 3200, gain: 0.6, length: 0.4, after: 0.18, beat: [24, 0.7] }, { wave: 'triangle', hz: 392, gain: 0.8, length: 0.9, after: 0.5 }, { wave: 'triangle', hz: 587, gain: 0.7, length: 0.85, after: 0.6 }, { wave: 'sine', hz: 784, gain: 0.8, length: 0.75, after: 0.72 }),
  bright: shot(0.7, 0.07, { wave: 'triangle', hz: 784, gain: 0.8, length: 0.2 }, { wave: 'triangle', hz: 988, gain: 0.8, length: 0.2, after: 0.08 }, { wave: 'triangle', hz: 1175, gain: 0.8, length: 0.2, after: 0.16 }, { wave: 'sine', hz: 1568, gain: 1, length: 0.44, after: 0.24 }),
  smile: shot(0.45, 0.065, { wave: 'triangle', hz: 523, gain: 1, length: 0.2 }, { wave: 'triangle', hz: 659, gain: 1, length: 0.32, after: 0.12 }),
  sigh: shot(0.6, 0.05, { wave: 'band', hz: 1100, q: 0.8, gain: 1, length: 0.55, rise: 0.25 }, { wave: 'sine', hz: 480, to: 300, gain: 0.45, length: 0.5, rise: 0.2 }),
  angry: shot(0.45, 0.1, { wave: 'saw', hz: 185, to: 150, gain: 1, length: 0.16, beat: [40, 0.6] }, { wave: 'saw', hz: 174, to: 120, gain: 1, length: 0.24, after: 0.18, beat: [40, 0.6] }, { wave: 'square', hz: 523, to: 440, gain: 0.3, length: 0.14 }),
  // O pátio: o passo no aço tine e o na terra arrasta; abrir é um trinco, sair é ele ao contrário.
  stepSteel: shot(0.16, 0.035, { wave: 'triangle', hz: 420, to: 260, gain: 1, length: 0.06 }, { wave: 'sine', hz: 1900, gain: 0.3, length: 0.11 }, { wave: 'low', hz: 1400, gain: 0.8, length: 0.03 }),
  stepDirt: shot(0.14, 0.035, { wave: 'low', hz: 900, gain: 1.4, length: 0.05 }, { wave: 'band', hz: 2400, q: 0.7, gain: 0.7, length: 0.09, after: 0.02, rise: 0.4 }),
  open: shot(0.26, 0.06, { wave: 'triangle', hz: 520, to: 780, gain: 1, length: 0.09 }, { wave: 'low', hz: 1600, gain: 0.9, length: 0.04 }, { wave: 'sine', hz: 1180, gain: 0.5, length: 0.14, after: 0.08 }),
  leave: shot(0.24, 0.055, { wave: 'triangle', hz: 700, to: 430, gain: 1, length: 0.1 }, { wave: 'low', hz: 1300, gain: 0.9, length: 0.05, after: 0.07 }),
  click: shot(0.05, 0.05, { wave: 'triangle', hz: 900, to: 600, gain: 1, length: 0.04 }),
} satisfies Record<string, Voice>;
/** A fornalha do pátio, em laço: o ronco baixo e o estalo da lenha. Quem regula o volume é a distância. */
export const FURNACE: Voice = { seconds: 2.4, loud: 0.06, layers: [{ wave: 'low', hz: 420, gain: 1.6, beat: [2.5, 0.35] }, { wave: 'band', hz: 1100, q: 0.6, gain: 0.5, beat: [5, 0.6] }, { wave: 'high', hz: 3200, gain: 0.9, every: 0.4, length: 0.025, loose: 0.9 }] };
export type Shot = keyof typeof SHOTS;

/** Um som em laço: `key` diz se é o mesmo de antes, que então só muda de volume. */
export interface Sounding { key: string; voice: Voice }
/** O que uma peça, ou uma criação ligada, toca: os atributos mais fortes, no máximo 3. */
export function soundsOf(attrs: VetorAtributos12D): Sounding[] {
  return ATTRS.map((a: AtributoId, i) => ({ v: attrs[i], pole: (i < 3 ? `${a}${attrs[i] < 0 ? '-' : '+'}` : a) as Pole })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).flatMap(({ v, pole }) => {
    const size = Math.abs(v), level = size >= 75 ? 3 : size >= 40 ? 2 : size >= 15 ? 1 : 0, voice = level ? ATTRIBUTES[pole][level - 1] : null;
    return voice ? [{ key: `${pole} ${level}`, voice }] : [];
  }).slice(0, 3);
}
