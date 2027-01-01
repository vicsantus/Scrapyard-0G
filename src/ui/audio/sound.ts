// A ponte entre o jogo e quem toca. Antes do primeiro toque, ou num aparelho sem som, tudo aqui não faz nada.
import { onPrefs, prefs } from '../hud/prefs.ts';
import { canBuzz, patternOf } from './buzz.ts';
import { openAudio } from './iosLifecycle.ts';
import { BACKGROUND, createBackground, STEP } from './music.ts';
import { createEngine, type Engine, type Held } from './synthEngine.ts';
import { ATTRIBUTES, FURNACE, GESTURES, type Shot, SHOTS, type Voice } from './voices.ts';

let engine: Engine | null = null, held: readonly Held[] = [];

/** Pede cada som ao Worker, um de cada vez, na ordem. */
function studio() {
  const worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' }), waiting = new Map<number, { done: (x: Float32Array) => void; fail: () => void }>();
  let n = 0;
  worker.onmessage = ({ data }: MessageEvent<{ n: number; out: Float32Array }>) => { waiting.get(data.n)?.done(data.out); waiting.delete(data.n); };
  worker.onerror = () => { for (const w of waiting.values()) w.fail(); waiting.clear(); }; // sem Worker, cada som é calculado na hora de tocar
  return { prepare: (voice: Voice) => new Promise<Float32Array>((done, fail) => { waiting.set(++n, { done, fail }); worker.postMessage({ n, voice }); }), close: () => worker.terminate() };
}

export const sound = {
  /** Espera o primeiro toque e liga tudo. Devolve como desligar. */
  start(): () => void {
    let timer: ReturnType<typeof setInterval> | undefined, maker: ReturnType<typeof studio> | undefined;
    const levels = () => { const { effects, ambience, music } = prefs(); engine?.volume('effects', effects); engine?.volume('ambience', ambience); engine?.volume('music', music); };
    const close = openAudio((ctx) => {
      maker = studio();
      engine = createEngine(ctx, maker.prepare);
      levels();
      // Primeiro o que toca logo, e por último os acordes, que são os mais longos.
      engine.warm([...Object.values(SHOTS), ...Object.values(GESTURES), ...Object.values(ATTRIBUTES).flat().filter((v) => v !== null), FURNACE, BACKGROUND.air, BACKGROUND.bell, ...BACKGROUND.chords]);
      engine.sustain(held);
      const background = createBackground(engine, Math.random);
      timer = setInterval(() => { const p = prefs(); if (ctx.state === 'running' && (p.ambience || p.music)) background.tick(); }, STEP * 1000);
    }), quiet = onPrefs(levels);
    // Todo botão do jogo faz o mesmo clique.
    const click = (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest('button, .button')) sound.cue(['click']); };
    document.addEventListener('click', click, true);
    return () => { clearInterval(timer); maker?.close(); close(); quiet(); document.removeEventListener('click', click, true); engine = null; };
  },
  /** O que aconteceu agora: som, e vibração se a pessoa ligou. */
  cue(list: readonly Shot[]) {
    for (const s of list) {
      engine?.shot(SHOTS[s], Math.random());
      const pattern = patternOf(s, prefs().buzz);
      if (pattern && canBuzz()) navigator.vibrate(pattern);
    }
  },
  /** O que soa em laço enquanto dura: a peça em foco, o gesto ou a criação ligada. */
  sustain(list: readonly Held[]) { held = list; engine?.sustain(list); },
};
