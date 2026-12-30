import { describe, expect, it } from 'vitest';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { AT } from '../src/engine/types/schema.ts';
import { ATTRIBUTES, GESTURES, POLES, RATE, render, SHOTS, soundsOf, SPEECH, type Voice } from '../src/ui/audio/voices.ts';
import { BACKGROUND } from '../src/ui/audio/music.ts';
import { vector } from './helpers.ts';

const rms = (x: Float32Array) => Math.sqrt(x.reduce((n, v) => n + v * v, 0) / x.length), peak = (x: Float32Array) => x.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
/** O que sobra acima de `hz`: dois filtros simples em série. Alto-falante de celular quase não toca abaixo de 300 Hz. */
function above(x: Float32Array, hz: number, rate = RATE) {
  const a = 1 / (1 + (2 * Math.PI * hz) / rate);
  for (let pass = 0; pass < 2; pass++) { const y = new Float32Array(x.length); for (let i = 1; i < x.length; i++) y[i] = a * (y[i - 1] + x[i] - x[i - 1]); x = y; }
  return x;
}
/** O retrato de um som: quanto há em cada altura, e como o volume sobe e desce no tempo. */
function portrait(x: Float32Array) {
  const edges = [150, 300, 600, 1200, 2400, 4800], bands = edges.map((e) => above(x, e)).map(rms), all = rms(x) || 1, step = RATE / 50, env: number[] = [];
  for (let i = 0; i + step <= x.length; i += step) env.push(rms(x.subarray(i, i + step)));
  const mean = env.reduce((n, v) => n + v, 0) / env.length, moves = env.slice(1).filter((v, i) => v > mean * 1.3 && env[i] <= mean * 1.3).length / (x.length / RATE), swing = Math.sqrt(env.reduce((n, v) => n + (v - mean) ** 2, 0) / env.length) / mean;
  return [...bands.map((b) => b / all), Math.log2(1 + moves) / 3, Math.min(1.5, swing)];
}
const apart = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
const sound = (v: Voice) => render(v);
const every = POLES.flatMap((pole) => ATTRIBUTES[pole].map((voice, level) => ({ name: `${pole} ${level + 1}`, pole, level, voice })));

describe('som dos atributos', () => {
  it('são 15 polos em 3 faixas, e só o Brilho baixo é mudo', () => {
    expect([POLES.length, every.length]).toEqual([15, 45]);
    expect(every.filter((e) => !e.voice).map((e) => e.name)).toEqual(['brilho 1']);
  });
  it('nenhum é mudo, nem no alto-falante do celular, nem estoura; e o laço emenda sem estalo', () => {
    for (const { name, voice } of every) if (voice) {
      const x = sound(voice);
      expect(x.every(Number.isFinite), name).toBe(true);
      expect(peak(x), name).toBeLessThanOrEqual(0.9);
      expect(rms(above(x, 300)), name).toBeGreaterThan(0.004);
      let step = 0;
      for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]));
      expect(Math.abs(x[0] - x[x.length - 1]), name).toBeLessThanOrEqual(step * 1.05);
    }
  });
  it('a faixa muda o som, e não só o volume; e nenhum som se parece demais com outro', () => {
    const all = every.filter((e) => e.voice).map((e) => ({ ...e, look: portrait(sound(e.voice!)) })), close: string[] = [];
    for (const a of all) for (const b of all) if (a.name < b.name && apart(a.look, b.look) < (a.pole === b.pole ? 0.2 : 0.12)) close.push(`${a.name} ~ ${b.name}: ${apart(a.look, b.look).toFixed(2)}`);
    expect(close).toEqual([]);
  });
  it('quanto mais alta a faixa, mais forte', () => {
    for (const pole of POLES) { const [low, middle, high] = ATTRIBUTES[pole].map((v) => (v ? rms(sound(v)) : 0)); expect(low < middle && middle < high, `${pole} ${[low, middle, high].map((v) => v.toFixed(3))}`).toBe(true); }
  });
  it('é sempre o mesmo som para a mesma receita', () => expect(sound(ATTRIBUTES.radiacao[2]!)).toEqual(sound(ATTRIBUTES.radiacao[2]!)));
});

describe('o que uma peça toca', () => {
  it('os atributos dela, do mais forte ao mais fraco, no máximo 3', () => {
    for (const id of PARTS) { const list = soundsOf(newPart(id, 'x').atributos_base); expect(list.length, id).toBeGreaterThan(0); expect(list.length).toBeLessThanOrEqual(3); }
    expect(soundsOf(vector({ temp: -80, barulho: 50, brilho: 20, fedor: 10 })).map((s) => s.key)).toEqual(['temp- 3', 'barulho 2']);
    const crowded = vector({}).map(() => 50); crowded[AT.vivo] = 90;
    expect(soundsOf(crowded).map((s) => s.key)[0]).toBe('vivo 3');
    expect(soundsOf(crowded).length).toBe(3);
  });
});

describe('fundo', () => {
  it('ar, baque, sino e acordes: nenhum mudo no celular, nem estoura; o que toca uma vez entra e sai sem estalo', () => {
    const { air, clank, bell, chords } = BACKGROUND;
    for (const [i, voice] of [air, clank, bell, ...chords].entries()) {
      const x = sound(voice);
      expect(x.every(Number.isFinite) && peak(x) <= 0.9, `${i}`).toBe(true);
      expect(rms(above(x, 300, voice.rate)), `${i}`).toBeGreaterThan(0.004);
      if (voice.once) expect([Math.abs(x[0]), peak(x.subarray(-50))].every((v) => v < 0.01), `${i}`).toBe(true);
    }
  });
});

describe('os clientes', () => {
  it('cada um tem a sua voz, e nenhuma se parece com outra nem com as 4 reações', () => {
    const all = [...Object.entries(SPEECH), ...(['bright', 'smile', 'sigh', 'angry'] as const).map((f) => [f, SHOTS[f]] as const)].map(([name, voice]) => ({ name, look: portrait(sound(voice)) })), close: string[] = [];
    for (const a of all) for (const b of all) if (a.name < b.name && apart(a.look, b.look) < 0.12) close.push(`${a.name} ~ ${b.name}: ${apart(a.look, b.look).toFixed(2)}`);
    expect([Object.keys(SPEECH).length, close]).toEqual([8, []]);
  });
  it('falam pouco: um murmúrio de menos de 1.5 s', () => { for (const [name, v] of Object.entries(SPEECH)) expect(v.seconds, name).toBeLessThan(1.5); });
});

describe('gestos e acontecimentos', () => {
  it('nenhum é mudo nem estoura; o de uma vez só termina em silêncio e dura menos de 4 s', () => {
    for (const [name, voice] of [...Object.entries(GESTURES), ...Object.entries(SHOTS)]) {
      const x = sound(voice);
      expect(x.every(Number.isFinite) && peak(x) <= 0.9, name).toBe(true);
      expect(peak(above(x, 300)), name).toBeGreaterThan(0.03);
    }
    for (const [name, voice] of Object.entries(SHOTS)) { const x = sound(voice); expect(x.length / RATE, name).toBeLessThan(4); expect(peak(x.subarray(-50)), name).toBeLessThan(0.01); }
  });
});
