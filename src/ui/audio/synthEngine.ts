// Quem toca: recebe a lista do que deve soar agora e cuida de entrar, sair e não passar do limite. Aceita qualquer BaseAudioContext: o teste ouve sem alto-falante. Regra: docs/regras/tecnico/mobile.md
import { blank, level, paint, RATE, type Sounding, type Voice } from './voices.ts';

export type Bus = 'effects' | 'ambience' | 'music';
/** Lugares reservados, 8 no total: ninguém rouba a vez de ninguém, e o fundo não some quando a chave estala. `held`: o gesto, ou a peça em foco. */
const ROOM = { held: 3, shots: 2, back: 3 };
export const MOST = ROOM.held + ROOM.shots + ROOM.back;
/** Entrada e saída suaves, em segundos; e o quanto cada toque foge do tom, para dois iguais não soarem iguais. */
const IN = 0.04, OUT = 0.09, STRAY = 0.06;

interface Playing { source: AudioBufferSourceNode; gain: GainNode }
/** `gain` de 0 a 1; `rate`: 1 é o tom da receita, e 2 uma oitava acima. */
export interface Held extends Sounding { gain?: number; rate?: number }

export function createEngine(ctx: BaseAudioContext) {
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

  /** Calculando agora: o trecho, e quantas camadas já tem. */
  const drafts = new Map<Voice, { out: Float32Array; done: number }>(), queue: Voice[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Mais uma camada. Um som inteiro de uma vez faria a tela engasgar no celular. */
  function advance(voice: Voice) {
    if (buffers.has(voice)) return;
    let d = drafts.get(voice);
    if (!d) drafts.set(voice, (d = { out: blank(voice), done: 0 }));
    paint(d.out, voice, d.done++);
    if (d.done < voice.layers.length) return;
    const b = ctx.createBuffer(1, d.out.length, voice.rate ?? RATE);
    b.copyToChannel(level(d.out, voice) as Float32Array<ArrayBuffer>, 0);
    drafts.delete(voice);
    buffers.set(voice, b);
  }
  /** Calculado uma vez e guardado. Se ninguém preparou, calcula já. */
  function bufferOf(voice: Voice): AudioBuffer {
    while (!buffers.has(voice)) advance(voice);
    return buffers.get(voice)!;
  }
  function work() {
    timer = undefined;
    while (queue.length && buffers.has(queue[0])) queue.shift();
    if (!queue.length) return;
    advance(queue[0]);
    timer = setTimeout(work, 12);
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
    return { source, gain };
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
        p.gain.gain.setTargetAtTime(gain, ctx.currentTime, IN);
        p.source.playbackRate.setTargetAtTime(rate, ctx.currentTime, IN);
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
    /** Prepara aos poucos, uma camada de cada vez, na ordem pedida. */
    warm(voices: readonly Voice[]) { queue.push(...voices.filter((v) => !queue.includes(v))); timer ??= setTimeout(work, 0); },
    /** Já dá para tocar sem esperar? Se não, entra na frente da fila. */
    ready(voice: Voice): boolean { if (buffers.has(voice)) return true; if (queue[0] !== voice) queue.unshift(voice); timer ??= setTimeout(work, 0); return false; },
  };
}
export type Engine = ReturnType<typeof createEngine>;
