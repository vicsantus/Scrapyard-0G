import { describe, expect, it } from 'vitest';
import { CLIENTS, ECONOMY } from '../src/engine/content/clients.ts';
import { type Level, MODULES, REPAIRS, REWARD, THEMES, wantOf } from '../src/engine/content/orders.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { drawVisits, ringBell } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { accept, canRepair, deliver, drawOffers, fitPart, fits, gaps, inOrder, installs, meets, quit, readings, repair, themesAt } from '../src/engine/sim/orders.ts';
import { move, newGame, pin } from '../src/engine/sim/worldState.ts';
import { type AtributoId, type GameState, type Order, type Peca, type Rule, THEME_IDS } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { isTrap, LEVELS, rawParts, sample } from '../tools/encomendas.ts';
import { fake, stocked, vector } from './helpers.ts';

const rule = (attr: AtributoId, op: Rule['op'], value: number): Rule => ({ attr, op, value });
/** Uma criação guardada, com o laudo dela. */
const made = (id: string, attrs: Partial<Record<AtributoId, number>>): Peca =>
  ({ ...fake(id, attrs), blueprint_id: 'BAKED', laudo: { vector: vector(attrs), reactions: [], parts: 2, idle: 0, value: 100, origins: 1, fused: 0, depth: 0, discount: 0, instability: 0, tech: 50 } }) as Peca;
const order: Order = { theme: 'estufa', bonus: 500, modules: [[rule('umidade', '>=', 60), rule('vivo', '<=', 10)], [rule('brilho', '>=', 70), rule('radiacao', '<=', 10)], [rule('energia', '<=', -60), rule('temp', '<=', 10)]].map((rules, i) => ({ rules, pay: 100 * (i + 1), done: false })) };
const shelf = (...pecas: Peca[]): GameState => ({ ...stocked('g', 'x', 7), nextId: 50, money: 1000, order, stock: pecas.map((peca, slot) => ({ peca, place: 'bag', slot, day: 1, pinned: false })), lineageLedger: pecas.map((p) => ({ id: p.id, kind: 'BAKED', name: p.nome, day: 1, origin: 'ORIG_ORBITAL', parents: [] })) });
const wet = made('p30', { umidade: 60, vivo: 10 }), lamp = made('p31', { brilho: 80 }), drain = made('p32', { energia: -70 });

describe('o que serve', () => {
  it('no limite serve, e um ponto fora diz quanto falta ou quanto passou', () => {
    const [a] = order.modules;
    expect(gaps(a.rules, wet)).toEqual([]);
    expect(gaps(a.rules, made('p1', { umidade: 59, vivo: 11 }))).toEqual([{ attr: 'umidade', op: '>=', by: 1 }, { attr: 'vivo', op: '<=', by: 1 }]);
    expect(gaps([rule('energia', '<=', -60)], made('p1', { energia: -52 }))).toEqual([{ attr: 'energia', op: '<=', by: 8 }]);
  });
  it('a conta usa o número inteiro que a tela mostra, também no meio negativo', () => {
    expect(readings(made('p1', { energia: -60.5, umidade: 59.5, temp: -0.2 })).slice(0, 5)).toEqual([0, -60, 0, 0, 60]);
    expect(gaps([rule('energia', '<=', -60)], made('p1', { energia: -59.6 }))).toEqual([]);
  });
  it('lê o laudo, e não os 3 atributos que a peça guardou', () => {
    const p = { ...made('p1', { brilho: 80, radiacao: 12 }), atributos_base: vector({ brilho: 80 }) } as Peca;
    expect(gaps(order.modules[1].rules, p)).toEqual([{ attr: 'radiacao', op: '<=', by: 2 }]);
  });
});

describe('entregar', () => {
  it('paga o módulo, tira a peça da prateleira e anota quem levou; o mercado não satura', () => {
    const s = shelf(wet, lamp), next = deliver(s, 'p30', 0);
    expect([next.money, next.today.earned, next.today.sold, next.filled]).toEqual([1100, 100, 1, 0]);
    expect(next.stock.map((o) => o.peca.id)).toEqual(['p31']);
    expect(next.order!.modules.map((m) => m.done)).toEqual([true, false, false]);
    expect(next.lineageLedger[0]).toMatchObject({ soldTo: THEMES.estufa.client, soldDay: s.day, soldPrice: 100 });
    expect(next.sales).toBe(s.sales);
    expect(isGameState(next)).toBe(true);
    expect(deliver(next, 'p31', 0)).toBe(next); // o módulo já foi
  });
  it('a última paga também o bônus e fecha a encomenda; metade vai para a dívida', () => {
    const s = [[ 'p30', 0], ['p31', 1], ['p32', 2]].reduce((g, [id, at]) => deliver(g, id as string, at as number), { ...shelf(wet, lamp, drain), debt: 150 });
    expect([s.order, s.filled, s.today.earned, s.today.debtPaid, s.debt, s.money]).toEqual([null, 1, 1100, 150, 0, 1000 + 1100 - 150]);
    expect(s.lineageLedger[2].soldPrice).toBe(300);
    expect(isGameState(s)).toBe(true);
  });
  it('recusa peça bruta, com pino, na bancada, que não serve, ou módulo que não há', () => {
    const raw = { ...fake('p33', { brilho: 90 }), blueprint_id: 'peca.14' } as Peca, s = shelf(wet, raw), pinned = pin(s, 'p30'), out = { ...s, bench: [{ id: 'p30', x: 0, y: 0, turns: 0 as const }] };
    for (const [g, id, at] of [[s, 'p33', 1], [pinned, 'p30', 0], [out, 'p30', 0], [s, 'p30', 1], [s, 'p30', 7], [s, 'p99', 0], [{ ...s, order: null }, 'p30', 0]] as const) { expect(fits(g, id, at)).toBe(false); expect(deliver(g, id, at)).toBe(g); }
  });
  it('a peça fundida serve', () => {
    const s = shelf(fake('p34', { brilho: 90 }, { volatilidade: 40 }));
    expect([fits(s, 'p34', 1), deliver(s, 'p34', 1).money]).toEqual([true, 1200]);
  });
});

describe('ofertas', () => {
  const ready: GameState = { ...newGame('g', 'x', 7), unlocked: 2, money: 900 };
  it('chegam de manhã, depois do Rádio: duas, de temas diferentes, iguais com a mesma semente', () => {
    expect(closeDay({ ...ready, unlocked: 1 }).offers).toEqual([]);
    const next = closeDay(ready);
    expect(next.offers.map((o) => o.theme).sort()).toEqual(['cabine', 'oficina']);
    expect(closeDay(structuredClone(ready)).offers).toEqual(next.offers);
    expect(isGameState(next)).toBe(true);
    expect(closeDay({ ...ready, worldSeed: 8 }).offers).not.toEqual(next.offers);
  });
  it('ficam até a escolha, e não vêm outras com encomenda aberta; quem visita o Balcão não muda', () => {
    const one = closeDay(ready), two = closeDay(one), open = accept(one, 1);
    expect(two.offers).toBe(one.offers);
    expect([open.order, open.offers]).toEqual([one.offers[1], []]);
    expect(closeDay(open)).toMatchObject({ order: one.offers[1], offers: [] });
    expect(closeDay(open).visits).toEqual(two.visits);
    expect([accept(open, 0), accept(one, 2)]).toEqual([open, one]);
  });
  it('desistir não custa nada, e na manhã seguinte há outras', () => {
    const open = accept(closeDay(ready), 0), free = quit(open);
    expect([free.order, free.money, quit(free)]).toEqual([null, open.money, free]);
    expect(closeDay(free).offers).toHaveLength(2);
  });
  it('em 300 sorteios por nível: 3 módulos do tema, no máximo 2 da mesma coisa, e o segundo só se faltar outra', () => {
    for (const level of LEVELS) for (let day = 1; day <= 300; day++) {
      const offers = drawOffers({ unlocked: level, worldSeed: level }, day);
      expect(new Set(offers.map((o) => o.theme)).size).toBe(2);
      for (const { theme, modules, bonus } of offers) {
        const specs = modules.map((m) => MODULES[level].find((x) => x.rules === m.rules)!), wants = specs.map(wantOf), all = new Set(MODULES[level].map(wantOf).filter((w) => THEMES[theme].wants.includes(w)));
        expect([new Set(specs).size, new Set(wants).size]).toEqual([3, Math.min(3, all.size)]);
        // Uma entrega rende menos que o Balcão, e a encomenda completa, mais.
        const prices = specs.map((x) => x.price), total = prices.reduce((a, b) => a + b);
        modules.forEach((m, i) => expect(m.pay).toBeLessThan(prices[i]));
        expect(modules.reduce((a, m) => a + m.pay, bonus)).toBeGreaterThan(total * 1.15);
      }
    }
  });
});

describe('a tabela de módulos, no motor de verdade', () => {
  it.each(LEVELS)('nível %i: nenhuma peça bruta resolve, a armadilha existe, e há mais de uma receita', (level: Level) => {
    const raw = rawParts(level), builds = sample(level, 700);
    for (const { rules, price } of MODULES[level]) {
      const name = JSON.stringify(rules), good = builds.filter((b) => meets(rules, b.values));
      expect(isTrap(rules, raw), name).toBe(true);
      expect(new Set(good.map((b) => b.recipe)).size, name).toBeGreaterThanOrEqual(2);
      expect(price).toBeGreaterThan(0);
    }
  });
  it('todo tema aparece em algum nível, e todo nível tem 2 temas ou mais', () => {
    for (const level of LEVELS) expect(themesAt(level).length, `nível ${level}`).toBeGreaterThanOrEqual(2);
    expect(THEME_IDS.filter((id) => !LEVELS.some((l) => themesAt(l).includes(id)))).toEqual([]);
    for (const id of THEME_IDS) expect(CLIENTS[THEMES[id].client]).toBeDefined();
    expect(REWARD.pay + REWARD.bonus).toBeCloseTo(1.2);
  });
  it('inOrder: um de cada, depois um segundo de cada, e nunca um terceiro', () => {
    const [a, b, c] = MODULES[2], l = inOrder([a, b, c, ...MODULES[2].filter((m) => wantOf(m) === 'brilho>=')]);
    expect(l.map(wantOf)).toEqual(['temp>=', 'brilho>=', 'temp>=']);
  });
});

describe('a nave', () => {
  const rich: GameState = { ...stocked('g', 'x', 7), money: 9000, filled: 1 }, [hull] = REPAIRS;
  it('cada item é entregue e pago por vez; com a lista e as encomendas completas, consertar é grátis', () => {
    expect([canRepair(rich), installs(rich, 'p8', 0), installs(rich, 'p7', 0), fitPart(rich, 'p7', 0)]).toEqual([false, true, false, rich]);
    const s = fitPart(rich, 'p8', 0);
    expect([s.fitted, s.money, s.today.spent, s.stock.some((o) => o.peca.id === 'p8'), isGameState(s)]).toEqual([[0], 9000 - hull.fee, hull.fee, false, true]);
    expect([canRepair(s), canRepair({ ...s, filled: 0 }), repair({ ...s, filled: 0 }).repairs]).toEqual([true, false, 0]);
    const done = repair(s);
    expect([done.repairs, done.fitted, done.money, canRepair(done)]).toEqual([1, [], s.money, false]);
    const poor = { ...rich, money: hull.fee - 1 };
    expect([installs(poor, 'p8', 0), fitPart(poor, 'p8', 0)]).toEqual([true, poor]);
  });
  it('a peça da lista tem de estar inteira, na mochila, sem pino e fora da bancada', () => {
    const marred = (change: Partial<Peca>): GameState => ({ ...rich, stock: rich.stock.map((o) => (o.peca.id === 'p8' ? { ...o, peca: { ...o.peca, ...change } as Peca } : o)) });
    for (const s of [marred({ defeitos: ['RISCO_LIXA'] }), marred({ esgotada: true }), pin(rich, 'p8'), move(rich, 'p8', 'shelf'), { ...rich, bench: [{ id: 'p8', x: 0, y: 0, turns: 0 as const }] }]) expect([installs(s, 'p8', 0), fitPart(s, 'p8', 0)]).toEqual([false, s]);
  });
  it('a criação da lista aceita defeito e peça fundida, e tem de cumprir as três exigências', () => {
    const rules = REPAIRS[2].items[1], want = { brilho: 75, energia: -30, fumaca: 20 }, lights = (peca: Peca): GameState => ({ ...rich, stock: [{ peca, place: 'bag', slot: 0, day: 1, pinned: false }], filled: 3, repairs: 2, nextId: 50 });
    expect('rules' in rules && rules.rules).toHaveLength(3);
    const good = made('p30', want), scratched = { ...good, defeitos: ['GAMBIARRA'] } as Peca, melted = { ...fake('p30', want, { volatilidade: 20 }) };
    for (const p of [good, scratched, melted]) expect(installs(lights(p), 'p30', 1)).toBe(true);
    for (const p of [made('p30', { ...want, brilho: 74 }), made('p30', { ...want, energia: -31 }), made('p30', { ...want, fumaca: 21 }), fake('p30', want)]) expect(installs(lights(p), 'p30', 1)).toBe(false);
    expect(canRepair(fitPart(lights(good), 'p30', 1))).toBe(false); // falta a Lâmpada
  });
  it('pronta, não aceita um quarto reparo, e traz um comprador a mais por dia', () => {
    const s: GameState = { ...rich, filled: 4, repairs: 3 };
    expect([canRepair(s), repair(s)]).toEqual([false, s]);
    const next = closeDay(s);
    expect(next.visits.map((v) => v.kind)).toEqual(['buy', 'sell', 'buy', 'buy']);
    expect(new Set(next.visits.map((v) => v.client)).size).toBe(4);
    expect([isGameState(next), isGameState(ringBell(next))]).toEqual([true, true]);
    expect(drawVisits({ ...s, repairs: 2 }).visits).toEqual(next.visits.slice(0, 3));
    expect(ECONOMY.light).toBeLessThan(REPAIRS[0].fee);
  });
});
