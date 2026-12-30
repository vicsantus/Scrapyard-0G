// A economia inteira é de `npm run economia`. Aqui, poucas partidas curtas: o simulador roda, e nada do que ele faz quebra o save.
import { describe, expect, it } from 'vitest';
import { CLIENT_IDS } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { play, type PlayerId, PLAYERS, shares } from '../tools/economia.ts';

describe('economia', () => {
  it.each(Object.keys(PLAYERS) as PlayerId[])('%s: 20 dias sem travar, com um save válido em cada um', (who) => {
    for (const seed of [1, 2]) {
      const r = play(who, seed, 20, (s) => expect(isGameState(s), `dia ${s.day}`).toBe(true));
      expect(r.log).toHaveLength(20);
      expect(r.still).toBeLessThan(5);
    }
  });
  it('a mesma semente joga a mesma partida', () => expect(play('apressado', 5, 10)).toEqual(play('apressado', 5, 10)));
  it('nenhum cliente domina, e todos compram algo melhor que os outros', () => {
    for (const mixed of [false, true]) { const l = shares(900, mixed); for (const id of CLIENT_IDS) { expect(l[id], id).toBeLessThan(0.38); expect(l[id], id).toBeGreaterThan(0.02); } }
  });
});
