import { describe, expect, it } from 'vitest';
import { patternOf } from '../src/ui/audio/buzz.ts';
import { SHOTS } from '../src/ui/audio/voices.ts';
import { clean, DEFAULTS } from '../src/ui/hud/prefs.ts';

describe('preferências do aparelho', () => {
  it('som ligado em volume médio, vibração desligada, contraste conforme o aparelho', () => expect(DEFAULTS).toEqual({ effects: 80, ambience: 50, music: 40, buzz: 'off', contrast: null, patience: true }));
  it('o que veio estragado do armazenamento volta ao padrão, campo a campo', () => {
    expect([null, 'x', 7, []].map(clean)).toEqual([DEFAULTS, DEFAULTS, DEFAULTS, DEFAULTS]);
    expect(clean({ effects: 200, ambience: -5, music: 'alto', buzz: 'muito', contrast: 1, outro: 1 })).toEqual({ ...DEFAULTS, effects: 100, ambience: 0 });
    expect([clean({ patience: false }).patience, clean({ patience: 'não' }).patience]).toEqual([false, true]);
    expect(clean({ effects: 0, music: 12.4, buzz: 'strong', contrast: false })).toEqual({ ...DEFAULTS, effects: 0, music: 12, buzz: 'strong', contrast: false });
  });
});
describe('vibração', () => {
  it('desligada não vibra; forte dura mais que fraca; o erro pesa mais que o estalo', () => {
    const total = (p: number[] | null) => (p ?? []).reduce((n, v) => n + v, 0);
    for (const s of Object.keys(SHOTS) as (keyof typeof SHOTS)[]) {
      expect(patternOf(s, 'off')).toBeNull();
      const [weak, strong] = [patternOf(s, 'weak'), patternOf(s, 'strong')];
      expect(!weak, s).toBe(!strong);
      if (weak) expect(total(strong), s).toBeGreaterThan(total(weak));
    }
    expect(total(patternOf('error', 'weak'))).toBeGreaterThan(total(patternOf('ratchet', 'weak')));
    expect(patternOf('click', 'strong')).toBeNull();
  });
});
