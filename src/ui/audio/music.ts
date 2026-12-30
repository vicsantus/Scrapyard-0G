// O fundo: o ar da estação, um estalo distante de vez em quando, e a música. Tudo sorteado na hora: nunca se repete igual. Espaço vazio e calmo: poucas notas, longas, com silêncio entre elas.
import type { Engine } from './synthEngine.ts';
import type { Layer, Voice } from './voices.ts';

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** Um acorde: notas que entram uma a uma, devagar, e somem. O celular não toca as graves, então cada uma leva a oitava de cima junto. */
const chord = (...notes: number[]): Voice => ({
  seconds: 15, loud: 0.055, once: true, rate: 11025, // nada nele passa de 2 kHz, e assim custa metade
  layers: notes.flatMap((n, i): Layer[] => {
    const slow = { every: 15, length: 14 - i * 1.6, after: i * 1.6 };
    return [{ wave: 'triangle', hz: hz(n), gain: 0.55, rise: 0.35, ...slow }, { wave: 'sine', hz: hz(n + 12) * 1.002, gain: 0.35, rise: 0.4, ...slow }, { wave: 'sine', hz: hz(n + 24), gain: 0.08, rise: 0.5, ...slow }];
  }),
});
/** Acordes abertos, sem resolver: Ré, Si menor, Sol, Lá, Mi menor. */
const CHORDS: Voice[] = [chord(50, 57, 64, 66), chord(47, 54, 62, 69), chord(43, 55, 59, 66), chord(45, 52, 59, 62), chord(40, 52, 59, 67)];
/** As notas soltas combinam com todos eles: Ré, Mi, Fá sustenido, Lá, Si, em duas oitavas. A receita é um Lá; o resto é tom. */
const BELL: Voice = { seconds: 3.5, loud: 0.035, once: true, layers: [{ wave: 'sine', hz: 880, gain: 1, every: 3.5, length: 3.4 }, { wave: 'sine', hz: 1764, gain: 0.25, every: 3.5, length: 1.6 }, { wave: 'triangle', hz: 440, gain: 0.3, every: 3.5, length: 3 }] };
const NOTES = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83].map((n) => 2 ** ((n - 81) / 12));
/** Ventilação e casco. */
const AIR: Voice = { seconds: 8, loud: 0.05, layers: [{ wave: 'low', hz: 260, q: 0.6, gain: 1.4, beat: [0.25, 0.35] }, { wave: 'triangle', hz: 98, gain: 0.25, beat: [0.5, 0.4] }, { wave: 'band', hz: 620, q: 0.5, gain: 0.3, beat: [0.125, 0.8] }] };
/** Um baque no casco, longe. */
const CLANK: Voice = { seconds: 3, loud: 0.03, once: true, layers: [{ wave: 'sine', hz: 392, to: 380, gain: 1, every: 3, length: 2.6 }, { wave: 'sine', hz: 947, gain: 0.4, every: 3, length: 1.4 }, { wave: 'low', hz: 500, gain: 1.4, every: 3, length: 0.2 }] };
export const BACKGROUND = { air: AIR, clank: CLANK, bell: BELL, chords: CHORDS };

/** Segundos entre duas chamadas de `tick`. */
export const STEP = 0.1;
/** `tick`: chamar a cada `STEP` segundos, com o som ligado. */
export function createBackground(engine: Engine, random: () => number, onChord?: (n: number) => void) {
  const between = (a: number, b: number) => a + (b - a) * random();
  let last = -1, rest = 1, note = 6, clank = 20;
  return {
    tick() {
      engine.behind('air', AIR, 'ambience');
      if ((rest -= STEP) <= 0) {
        const next = (last + 1 + Math.floor(random() * (CHORDS.length - 1))) % CHORDS.length;
        if (engine.ready(CHORDS[last < 0 ? 0 : next]) && engine.behind('chord', CHORDS[last < 0 ? 0 : next], 'music')) { last = last < 0 ? 0 : next; rest = 15 + between(2, 7); onChord?.(last); }
      }
      if ((note -= STEP) <= 0 && engine.behind('far', BELL, 'music', NOTES[Math.floor(random() * NOTES.length)], between(0.4, 1))) note = between(4, 11);
      if ((clank -= STEP) <= 0 && engine.behind('far', CLANK, 'ambience', between(0.8, 1.2), between(0.3, 0.8))) clank = between(25, 70);
    },
  };
}
