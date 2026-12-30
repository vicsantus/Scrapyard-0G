import { describe, expect, it } from 'vitest';
import { createBackground, STEP } from '../src/ui/audio/music.ts';
import { createEngine, MOST } from '../src/ui/audio/synthEngine.ts';
import { GESTURES, render, SHOTS, soundsOf } from '../src/ui/audio/voices.ts';
import { vector } from './helpers.ts';

/** Um AudioContext de mentira: conta o que toca. O de verdade é ouvido em e2e/sons.spec.ts. */
function fake() {
  const param = () => { const p = { value: 0, setTargetAtTime: (v: number) => ((p.value = v), p), setValueAtTime: (v: number) => ((p.value = v), p), linearRampToValueAtTime: (v: number) => ((p.value = v), p), cancelScheduledValues: () => p }; return p; };
  const node = (more = {}) => ({ connect: (n: unknown) => n, disconnect() {}, gain: param(), ...more });
  const playing = new Set<object>(), ctx = {
    currentTime: 0, sampleRate: 48000, state: 'running', destination: node(),
    createGain: () => node(), createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }), createDelay: () => node({ delayTime: param() }), createBiquadFilter: () => node({ frequency: param(), Q: param(), type: '' }),
    createBuffer: (_: number, length: number, rate: number) => ({ duration: length / rate, length, copyToChannel() {} }),
    createBufferSource() {
      let end = Infinity;
      const s = node({ buffer: null as { duration: number } | null, loop: false, playbackRate: param(), onended: null as (() => void) | null, start() { playing.add(s); if (!s.loop) end = ctx.currentTime + s.buffer!.duration / s.playbackRate.value; }, stop(at = 0) { end = Math.min(end, at); }, check() { if (ctx.currentTime >= end && playing.delete(s)) s.onended?.(); } }) as ReturnType<typeof node> & { buffer: { duration: number } | null; loop: boolean; playbackRate: ReturnType<typeof param>; onended: (() => void) | null; check(): void };
      return s;
    },
  };
  return { ctx: ctx as unknown as BaseAudioContext, playing, go(seconds: number) { ctx.currentTime += seconds; for (const s of [...playing]) (s as { check(): void }).check(); } };
}
const loud = vector({ temp: 90, barulho: 80, vibracao: 70, fedor: 60, vivo: 50 });

describe('quem toca', () => {
  it('nunca passa de 8 vozes, com fundo, criação e muitos acontecimentos juntos', () => {
    const { ctx, playing, go } = fake(), e = createEngine(ctx), back = createBackground(e, () => 0.5);
    for (let i = 0; i < 400; i++) {
      back.tick();
      e.sustain(i % 50 < 25 ? soundsOf(loud) : [{ key: 'cut', voice: GESTURES.cut }, { key: 'rough', voice: GESTURES.rough }]);
      e.shot(SHOTS.reaction); e.shot(SHOTS.ratchet);
      expect(e.voices()).toBeLessThanOrEqual(MOST);
      go(0.1);
    }
    expect(MOST).toBe(8);
    expect(playing.size).toBeLessThanOrEqual(MOST + 6); // as que saem ainda somem aos poucos
  });
  it('o mesmo som continua, sem recomeçar; o que saiu da lista para', () => {
    const { ctx, playing, go } = fake(), e = createEngine(ctx), list = soundsOf(vector({ temp: 90, barulho: 80 }));
    e.sustain(list);
    const [first] = playing;
    e.sustain(list);
    expect([playing.size, playing.has(first)]).toEqual([2, true]);
    e.sustain([]);
    go(2);
    expect([playing.size, e.voices()]).toEqual([0, 0]);
  });
  it('o que foi pedido antes chega pronto; o que não foi é calculado na hora', async () => {
    let asked = 0;
    const { ctx, playing } = fake(), e = createEngine(ctx, async (v) => (asked++, render(v)));
    expect([e.ready(GESTURES.core), e.ready(GESTURES.core)]).toEqual([false, false]);
    await Promise.resolve(); await Promise.resolve();
    expect([e.ready(GESTURES.core), asked]).toEqual([true, 1]);
    e.shot(SHOTS.error);
    expect([playing.size, asked]).toEqual([1, 1]);
  });
  it('volume 0 cala, e 100 é o máximo', () => {
    const { ctx } = fake(), e = createEngine(ctx);
    expect([e.volume('effects', 0), e.volume('effects', 100)]).toEqual([0, 1]);
    expect(e.volume('music', 50)).toBeLessThan(0.5); // o ouvido não é linear
  });
  it('a música tem silêncio entre os acordes, e não repete o último', async () => {
    const { ctx, go } = fake(), e = createEngine(ctx), seen: number[] = [];
    let n = 0;
    const back = createBackground(e, () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647), (chord) => seen.push(chord));
    for (let i = 0; i < 1200; i++) { back.tick(); go(STEP); await Promise.resolve(); }
    expect(seen.length).toBeGreaterThan(15);
    expect(seen.slice(1).every((c, i) => c !== seen[i])).toBe(true);
    expect(new Set(seen).size).toBeGreaterThan(3);
  });
});
