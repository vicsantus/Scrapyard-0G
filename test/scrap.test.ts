import { describe, expect, it } from 'vitest';
import { LOW, MELTED, SCRAP } from '../src/engine/content/scrap.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { buyFrom, ringBell, sellTo } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { bring } from '../src/engine/sim/salvage.ts';
import { drawScrap, pickUp } from '../src/engine/sim/scrap.ts';
import { isFull, move, newGame, receive } from '../src/engine/sim/worldState.ts';
import { AT, type GameState, type PartId, type Peca, SCRAP_MAX, type Scrap } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';

const game = (seed = 1): GameState => newGame('g', 'x', seed);
/** O que cai em `days` manhãs, em `seeds` partidas. */
const found = (seeds: number, days: number): Scrap[] => Array.from({ length: seeds }, (_, seed) => Array.from({ length: days }, (_, d) => drawScrap({ ...game(seed), unlocked: 6, scrap: [] }, d + 2).scrap)).flat(2);
const parts = (l: readonly Scrap[]) => l.flatMap((x) => ('peca' in x ? [x.peca] : []));
const all = found(40, 30), pecas = parts(all);

describe('a sucata da manhã', () => {
  it('são as 9 peças de nível até 30, de 1 a 2 por dia, e o sorteio se repete', () => {
    expect(LOW.map((id) => Number(id.slice(5)))).toEqual([1, 3, 5, 8, 10, 12, 16, 19, 20]);
    for (let d = 2; d < 30; d++) { const n = parts(drawScrap({ ...game(), scrap: [] }, d).scrap).length; expect(n >= SCRAP.daily[0] && n <= SCRAP.daily[1]).toBe(true); }
    expect(drawScrap(game(), 9)).toEqual(drawScrap(game(), 9));
    expect(drawScrap(game(), 9)).not.toEqual(drawScrap(game(), 10));
    expect(game().scrap.length).toBeGreaterThan(0); // já no Dia 1
  });
  it('metade riscada, 4 em 10 esgotadas, 1 em 10 fundida, sempre a metade do valor', () => {
    const share = (ok: (p: Peca) => boolean) => pecas.filter(ok).length / pecas.length, worn = pecas.filter((p) => p.esgotada);
    expect(share((p) => !p.eh_fundida && p.defeitos.length > 0)).toBeCloseTo(0.5, 1);
    expect(worn.length / pecas.length).toBeCloseTo(0.4, 1);
    expect(share((p) => p.eh_fundida)).toBeCloseTo(0.1, 1);
    for (const p of pecas) {
      if (p.eh_fundida) { expect(MELTED).toContain(p.reacao_falha_origem); continue; }
      const base = newPart(p.blueprint_id as PartId, '');
      expect(p.valor_base).toBe(Math.max(1, Math.round(base.valor_base / 2)));
      expect(p.defeitos.length).toBeLessThanOrEqual(3);
    }
    // Esgotada: metade da força, com o sinal que tinha, e nunca abaixo de 15.
    for (const p of worn) newPart(p.blueprint_id as PartId, '').atributos_base.forEach((v, i) => {
      const now = p.atributos_base[i];
      expect([Math.sign(now), Math.abs(now)]).toEqual([Math.sign(v), v ? Math.max(15, Math.round(Math.abs(v) / 2)) : 0]);
    });
    expect(worn.some((p) => p.atributos_base[AT.gravidade] < 0 || p.atributos_base[AT.energia] < 0 || p.atributos_base[AT.temp] < 0)).toBe(true);
  });
  it('um objeto inteiro a cada 20 dias, mais ou menos: já liberado, com 3 marcas; no Dia 1, nunca', () => {
    const wrecks = all.flatMap((x) => ('object' in x ? [x.object] : []));
    expect(wrecks.length / (40 * 30)).toBeCloseTo(1 / SCRAP.wreck, 1);
    expect(wrecks.every((o) => o.marks.length === SCRAP.marks && !o.loose.length && !o.out.length)).toBe(true);
    for (let seed = 0; seed < 60; seed++) expect(game(seed).scrap.every((x) => 'peca' in x)).toBe(true);
    const day = Array.from({ length: 60 }, (_, d) => drawScrap(game(3), d + 2).scrap).flat().flatMap((x) => ('object' in x ? [x.object.object] : []));
    expect(day.every((o) => o === 1)).toBe(true); // só a Pistola está liberada
  });
  it('cabem 8 coisas: o que chega toma o lugar do mais velho, e tudo passa no validador', () => {
    let s = game(5);
    for (let d = 0; d < 20; d++) s = closeDay(s);
    expect(s.scrap).toHaveLength(SCRAP_MAX);
    expect(new Set(s.scrap.map((x) => x.spot)).size).toBe(SCRAP_MAX);
    expect(Math.min(...s.scrap.map((x) => x.day))).toBeGreaterThan(10);
    expect(isGameState(s)).toBe(true);
  });
});

describe('catar', () => {
  it('a peça vai para a mochila com um id novo, e sai do chão', () => {
    const s = game(), [thing] = s.scrap, next = pickUp(s, thing.spot);
    expect([next.stock.length, next.stock[0].peca.id, next.stock[0].place, next.scrap.length, next.nextId]).toEqual([1, 'p1', 'bag', s.scrap.length - 1, 2]);
    expect(isGameState(next)).toBe(true);
    expect(pickUp(next, thing.spot)).toBe(next);
  });
  it('mochila cheia: a peça fica no chão; com espaço de novo, vem', () => {
    let s = game();
    while (!isFull(s)) s = receive(s, newPart('peca.12', `p${s.nextId}`));
    const { spot } = s.scrap[0];
    expect(pickUp(s, spot)).toBe(s);
    expect(pickUp(move(s, 'p1', 'shelf'), spot).stock).toHaveLength(37);
  });
  it('o objeto vai para a fila, e vale desmontar; fechado, perde 10% por marca, e a Colecionadora o recusa', () => {
    const wreck = all.flatMap((x) => ('object' in x ? [x.object] : []))[0], s: GameState = { ...game(), unlocked: 6, opened: wreck.seed, salvage: null, scrap: [{ spot: 3, day: 1, object: wreck }] }, next = pickUp(s, 3);
    expect([next.queue, next.scrap]).toEqual([[wreck], []]);
    expect(isGameState(next)).toBe(true);
    expect(isGameState(bring(next, 0))).toBe(true);
    const buyer = (client: 'novato' | 'colecionadora') => ({ ...next, client: { ...ringBell({ ...next, visits: [{ client, kind: 'buy' as const, patience: 9, round: 0 as const, usedTools: [], mood: 100 }] }).client! } });
    const clean = (g: GameState) => ({ ...g, queue: [{ ...wreck, marks: [], stripped: [] }] }), most = (g: GameState) => { let at = 0; for (let n = 1; n < 1500; n++) if (sellTo(g, 0, n, true).game.queue.length === 0) at = n; return at; };
    expect(most(buyer('novato')) / most(clean(buyer('novato')))).toBeCloseTo(0.7, 1);
    expect(sellTo(buyer('colecionadora'), 0, 1, true).game.queue).toHaveLength(1);
    expect(sellTo(clean(buyer('colecionadora')), 0, 1, true).game.queue).toHaveLength(0);
    expect(buyFrom(next, 1, true).game).toBe(next);
  });
});
