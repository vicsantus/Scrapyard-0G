import { describe, expect, it } from 'vitest';
import { ECONOMY, visitOf } from '../src/engine/content/clients.ts';
import { whole } from '../src/engine/content/objects.ts';
import { billOf, closeDay, needsHelp } from '../src/engine/sim/day.ts';
import { newGame } from '../src/engine/sim/worldState.ts';
import type { GameState } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { fake, stocked } from './helpers.ts';

const rich: GameState = { ...stocked('g', 'x', 7), money: 500 };
const bare: GameState = { ...newGame('g', 'x', 7), salvage: null, money: 0, visits: [] };

describe('fechar a oficina', () => {
  it('paga a luz, passa o dia, zera o resumo e chama gente nova', () => {
    const s: GameState = { ...rich, client: visitOf('novato'), today: { earned: 90, spent: 10, debtPaid: 5, sold: 1, bought: 1 } }, next = closeDay(s);
    expect([next.day, next.money, next.debt, next.client]).toEqual([2, 500 - ECONOMY.light, 0, null]);
    expect(next.visits).toHaveLength(3);
    expect(next.today).toEqual({ earned: 0, spent: 0, debtPaid: 0, sold: 0, bought: 0 });
    expect(next.stock).toBe(s.stock);
    expect(next.queue).toBe(s.queue);
    expect(isGameState(next)).toBe(true);
    expect(closeDay(structuredClone(s))).toEqual(next);
  });
  it('sem dinheiro para a luz, o que falta vira dívida, e nada fica negativo', () => {
    expect(billOf({ ...rich, money: 25, debt: 10 })).toEqual({ paid: 25, debt: ECONOMY.light - 25 });
    expect(closeDay({ ...rich, money: 25, debt: 10 })).toMatchObject({ money: 0, debt: 10 + ECONOMY.light - 25 });
    expect(closeDay({ ...rich, money: ECONOMY.light })).toMatchObject({ money: 0, debt: 0 });
  });
});

describe('programa de reciclagem do governo', () => {
  it('chega um lote grátis e sem segredo a quem não tem como continuar', () => {
    const next = closeDay(bare);
    expect(needsHelp(bare)).toBe(true);
    expect(next.salvage).toEqual(whole(1, next.opened, false));
    expect(next.opened).toBe(bare.opened + 2 + next.scrap.filter((x) => 'object' in x).length); // o do vendedor do dia, o do lote e, se houver, o estragado no chão
    expect(isGameState(next)).toBe(true);
  });
  it('com o Rádio liberado, vem um ou outro, por sorteio', () => {
    const kinds = new Set(Array.from({ length: 40 }, (_, i) => closeDay({ ...bare, ...newGame('g', 'x', i), salvage: null, money: 0, unlocked: 3 }).salvage!.object));
    expect([...kinds].sort()).toEqual([1, 2]);
  });
  it('não vem para quem tem objeto, criação, peças ou dinheiro', () => {
    const part = (n: number) => ({ peca: fake(`p${n}`, { temp: 40 }), place: 'bag' as const, slot: n, day: 1, pinned: false }), baked = { ...part(1), peca: { ...part(1).peca, blueprint_id: 'BAKED' } } as GameState['stock'][number];
    expect(needsHelp({ ...bare, stock: [part(1), part(2), part(3)] })).toBe(true);
    const cheap = (n: number) => ({ ...part(n), peca: { ...part(n).peca, valor_base: 20 } });
    expect([needsHelp({ ...bare, stock: [1, 2, 3, 4, 5, 6, 7].map(cheap) }), needsHelp({ ...bare, stock: [1, 2, 3, 4, 5, 6, 7, 8].map(cheap) })]).toEqual([true, false]); // sucata catada não tira o lote de ninguém
    for (const more of [{ salvage: whole(1) }, { queue: [whole(1)] }, { stock: [baked] }, { stock: [1, 2, 3, 4].map(part) }, { money: 5000 }] as Partial<GameState>[]) {
      expect(needsHelp({ ...bare, ...more })).toBe(false);
      expect(closeDay({ ...bare, ...more }).salvage).toEqual(more.salvage ?? null);
    }
  });
});
