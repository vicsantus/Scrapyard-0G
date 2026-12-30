// Quem toca: recebe a lista do que deve soar agora e cuida de entrar, sair e não passar do limite. Aceita qualquer BaseAudioContext: o teste ouve sem alto-falante. Regra: docs/regras/tecnico/mobile.md
import { RATE, render, type Sounding, type Voice } from './voices.ts';

export type Bus = 'effects' | 'ambience' | 'music';
/** Lugares reservados, 8 no total: ninguém rouba a vez de ninguém, e o fundo não some quando a chave estala. `held`: o gesto, ou a peça em foco. */
const ROOM = { held: 3, shots: 2, back: 3 };
export const MOST = ROOM.held + ROOM.shots + ROOM.back;
/** Entrada e saída suaves, em segundos; e o quanto cada toque foge do tom, para dois iguais não soarem iguais. */
const IN = 0.04, OUT = 0.09, STRAY = 0.06;

interface Playing { source: AudioBufferSourceNode; gain: GainNode; level: number; rate: number }
/** `gain` de 0 a 1; `rate`: 1 é o tom da receita, e 2 uma oitava acima. */
export interface Held extends Sounding { gain?: number; rate?: number }

/** `prepare`: quem calcula os sons pedidos antes da hora. No jogo é o Worker, para a tela não engasgar. */
export function createEngine(ctx: BaseAudioContext, prepare: (voice: Voice) => Promise<Float32Array> = async (v) => render(v)) {
  const squeeze = ctx.createDynamicsCompressor(), master = ctx.createGain(), buffers = new Map<Voice, AudioBuffer>(), held = new Map<string, Playing>(), shots: Playing[] = [], back = new Map<string, Playing>();
  squeeze.connect(master).connect(ctx.destination);
  const buses = Object.fromEntries((['effects', 'ambience', 'music'] as const).map((b) => { const g = ctx.createGain(); g.connect(squeeze); return [b, g]; })) as Record<Bus, GainNode>;
  // O eco é só da música: um atraso que se realimenta, cada volta mais abafada.
  const echo = ctx.createDelay(2), again = ctx.createGain(), dull = ctx.createBiquadFilter();
  echo.delayTime.value = 0.62;
  again.gain.value = 0.46;
  dull.type = 'lowpass';
  dull.frequency.value = 1500;
  echo.connect(dull).connect(again).connect(echo);
  again.connect(squeeze);

  const store = (voice: Voice, x: Float32Array) => { const b = ctx.createBuffer(1, x.length, voice.rate ?? RATE); b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); buffers.set(voice, b); return b; };
  /** Calculado uma vez e guardado. Se ainda não chegou de `prepare`, calcula já. */
  const bufferOf = (voice: Voice) => buffers.get(voice) ?? store(voice, render(voice));
  const asked = new Set<Voice>();
  function warm(voices: readonly Voice[]) {
    for (const v of voices) if (!asked.has(v)) { asked.add(v); void prepare(v).then((x) => { if (!buffers.has(v)) store(v, x); }).catch(() => asked.delete(v)); }
  }
  function play(voice: Voice, out: AudioNode, level: number, rate: number, onEnd?: () => void): Playing {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = bufferOf(voice);
    source.loop = !voice.once;
    source.playbackRate.value = rate;
    gain.gain.value = voice.once ? level : 0;
    if (!voice.once) gain.gain.setTargetAtTime(level, ctx.currentTime, IN);
    source.connect(gain).connect(out);
    source.onended = () => { gain.disconnect(); onEnd?.(); };
    source.start();
    return { source, gain, level, rate };
  }
  function fade({ source, gain }: Playing, time = OUT) {
    gain.gain.setTargetAtTime(0, ctx.currentTime, time);
    source.stop(ctx.currentTime + time * 6);
  }

  return {
    /** O que soa em laço agora. Quem já soava só muda de volume e de tom; quem saiu da lista some aos poucos. */
    sustain(list: readonly Held[]) {
      const want = list.slice(0, ROOM.held);
      for (const [key, p] of held) if (!want.some((h) => h.key === key)) { held.delete(key); fade(p); }
      for (const { key, voice, gain = 1, rate = 1 } of want) {
        const p = held.get(key);
        if (!p) { held.set(key, play(voice, buses.effects, gain, rate)); continue; }
        // A bancada chama isto a cada quadro: só agenda quando muda de fato.
        if (Math.abs(gain - p.level) > 0.02) p.gain.gain.setTargetAtTime((p.level = gain), ctx.currentTime, IN);
        if (Math.abs(rate - p.rate) > 0.01) p.source.playbackRate.setTargetAtTime((p.rate = rate), ctx.currentTime, IN);
      }
    },
    /** Toca uma vez. O terceiro ao mesmo tempo cala o mais velho. `stray`: de 0 a 1, o acaso que muda um pouco o tom. */
    shot(voice: Voice, stray = 0.5, gain = 1) {
      while (shots.length >= ROOM.shots) fade(shots.shift()!, 0.01);
      const p = play(voice, buses.effects, gain, 1 + STRAY * (2 * stray - 1), () => { const i = shots.indexOf(p); if (i >= 0) shots.splice(i, 1); });
      shots.push(p);
    },
    /** O fundo: um som por lugar, e um lugar só volta a tocar quando o anterior termina. Falso: ocupado. */
    behind(place: 'air' | 'chord' | 'far', voice: Voice, bus: Bus, rate = 1, gain = 1): boolean {
      if (back.has(place)) return false;
      const p = play(voice, buses[bus], gain, rate, () => { if (back.get(place) === p) back.delete(place); });
      if (bus === 'music') p.gain.connect(echo);
      back.set(place, p);
      return true;
    },
    /** De 0 a 100. O ouvido não é linear: na metade do controle, um quarto da força. Devolve o ganho. */
    volume(bus: Bus, percent: number): number {
      const g = (Math.max(0, Math.min(100, percent)) / 100) ** 2;
      buses[bus].gain.setTargetAtTime(g, ctx.currentTime, 0.02);
      return g;
    },
    /** Quantas vozes soam, fora as que já estão sumindo. */
    voices: () => held.size + shots.length + back.size,
    /** Pede os sons antes de precisar, na ordem. */
    warm,
    /** Já dá para tocar sem esperar? Se não, fica pedido. */
    ready(voice: Voice): boolean { warm([voice]); return buffers.has(voice); },
  };
}
export type Engine = ReturnType<typeof createEngine>;
