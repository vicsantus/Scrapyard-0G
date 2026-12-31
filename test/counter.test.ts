import { describe, expect, it } from 'vitest';
import { CLIENTS, ECONOMY, visitOf } from '../src/engine/content/clients.ts';
import { OBJECTS, whole } from '../src/engine/content/objects.ts';
import { price, entryOf } from '../src/engine/sim/appraisal.ts';
import { buyFrom, clientPrice, dismiss, drawVisits, equip, floorOf, inspectOffer, limitOf, objectValue, referenceOf, ringBell, sellable, sellTo, withOffer } from '../src/engine/sim/counter.ts';
import { drop, newGame, pin, take } from '../src/engine/sim/worldState.ts';
import { CLIENT_IDS, type ClientId, type GameState, INSPECT, OBJECT_IDS, type ObjectId, type Visit } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { stocked } from './helpers.ts';

const base: GameState = { ...stocked('g', 'x', 7), visits: [], money: 5000 };
const buying = (id: ClientId, more: Partial<Visit> = {}): GameState => ({ ...base, client: { ...visitOf(id), ...more } as Visit });
const selling = (id: ClientId, object: ObjectId = 1, ask = 340, more: Partial<Visit> = {}): GameState => ({ ...base, client: { ...visitOf(id), kind: 'sell', offer: whole(object, 9, true), ask, ...more } as Visit });

describe('visitas', () => {
  it('compra, vende, compra: três clientes diferentes, e quem vende traz só o que já foi liberado', () => {
    let s: GameState = { ...newGame('g', 'x', 3), day: 2 };
    const seen = new Set<string>(), secrets = new Set<boolean>(), moods = new Set<number>();
    for (let i = 0; i < 400; i++) {
      const unlocked = OBJECT_IDS[i % 6], before = s;
      s = { ...s, unlocked, ...drawVisits({ ...s, unlocked }) };
      expect(s.visits.map((v) => v.kind)).toEqual(['buy', 'sell', 'buy']);
      expect(new Set(s.visits.map((v) => v.client)).size).toBe(3);
      expect(s.opened).toBe(before.opened + 1);
      const v = s.visits[1];
      if (v.kind !== 'sell') throw new Error();
      expect(CLIENTS[v.client].brings).toContain(v.offer.object);
      expect(v.offer.object).toBeLessThanOrEqual(unlocked);
      expect(v.offer).toEqual(whole(v.offer.object, s.opened, v.offer.secret));
      const middle = objectValue(v.offer.object) * ECONOMY.ask;
      expect(Math.abs(v.ask - middle)).toBeLessThanOrEqual((middle * ECONOMY.spread) / 100 + 1);
      for (const x of s.visits) { seen.add(`${x.client} ${x.kind}`); if (x.client === 'cientista' && x.kind === 'buy') moods.add(x.mood); else expect(x.mood).toBe(100); }
      secrets.add(v.offer.secret);
      expect(isGameState(s)).toBe(true);
    }
    expect([seen.size, secrets.size]).toEqual([16, 2]);
    expect([Math.min(...moods), Math.max(...moods)]).toEqual([92, 108]);
  });
  it('mesma semente, mesmo dia; e o sorteio anda', () => {
    const s = newGame('g', 'x', 3), a = drawVisits(s);
    expect(drawVisits(structuredClone(s))).toEqual(a);
    expect(drawVisits({ ...s, ...a }).visits).not.toEqual(a.visits);
  });
  it('o sino traz o primeiro da fila e o anota; com alguém no balcão, ou sem ninguém, nada', () => {
    const s = newGame('g', 'x', 3), on = ringBell(s);
    expect([on.client?.client, on.visits, on.met]).toEqual(['contrabandista', [], ['contrabandista']]);
    expect(ringBell(on)).toBe(on);
    const off = dismiss(on);
    expect([off.client, off.met]).toEqual([null, ['contrabandista']]);
    expect([ringBell(off), dismiss(off)]).toEqual([off, off]);
  });
});

describe('inspecionar o que o cliente trouxe', () => {
  it('cada ferramenta gasta um ponto, uma vez só, mesmo depois de recarregar', () => {
    const s = selling('novato'), one = equip(s, 'lens', true)!;
    expect([one.client!.patience, one.client!.usedTools]).toEqual([5, ['lens']]);
    expect(equip(one, 'lens', true)).toBe(one);
    expect(equip(structuredClone(one), 'lens', true)!.client!.patience).toBe(5);
    expect(equip(one, 'scale', true)!.client!.patience).toBe(4);
  });
  it('o último ponto é das ofertas; com a paciência desligada, tudo é de graça', () => {
    const s = selling('novato', 1, 340, { patience: 1 });
    expect(equip(s, 'lens', true)).toBeNull();
    expect(equip(s, 'lens', false)!.client).toMatchObject({ patience: 1, usedTools: ['lens'] });
    expect(equip({ ...s, client: { ...s.client!, usedTools: ['lens'] } }, 'lens', true)).not.toBeNull();
  });
  it('quem compra não traz nada para inspecionar', () => { const s = buying('novato'); expect(equip(s, 'lens', true)).toBe(s); });
  it('achar o segredo muda o objeto dele, e nunca o da bancada', () => {
    for (const n of OBJECT_IDS) {
      const s: GameState = { ...selling('novato', n), salvage: whole(2, 3, true) }, { part, tools } = OBJECTS[n].treasure, on = equip(s, tools[0], true)!, found = inspectOffer(on, part, tools[0]);
      expect(withOffer(s).salvage).toEqual(whole(n, 9, true));
      expect(withOffer({ ...s, client: null }).salvage).toBeNull();
      expect(found.client).toMatchObject({ offer: { found: true } });
      expect(found.salvage).toBe(s.salvage);
      expect(inspectOffer(s, part, tools[0])).toBe(s); // ferramenta que não foi paga
      expect(isGameState(found)).toBe(true);
      const bought = buyFrom(found, 340, true);
      expect(bought.game.queue.at(-1)).toMatchObject({ object: n, seed: 9, found: true });
    }
  });
});

describe('vender a ele', () => {
  it.each(CLIENT_IDS)('%s aceita no limite e recusa um crédito acima, nas três rodadas', (id) => {
    for (const round of [0, 1, 2]) {
      const s = buying(id, { round }), limit = limitOf(s, 'p1')!, given = round === 0 ? 0 : round === 1 ? CLIENTS[id].gives[0] : CLIENTS[id].gives[0] + CLIENTS[id].gives[1];
      expect(limit).toBe(Math.max(1, Math.round(clientPrice(id, s.stock[0].peca) * (1 + given))));
      const yes = sellTo(s, 'p1', limit, true), no = sellTo(s, 'p1', limit + 1, true);
      expect([yes.face, yes.game.client, yes.game.money]).toEqual(['smile', null, 5000 + limit]);
      expect(no.face).toBe('sigh');
      expect(no.game.stock).toBe(s.stock);
      expect(no.game.client).toEqual(round === 2 ? null : { ...s.client, round: round + 1, patience: s.client!.patience - 1 });
    }
  });
  it('a cara diz onde se está', () => {
    const s = buying('cultivadora'), limit = limitOf(s, 'p2')!, face = (o: number) => sellTo(s, 'p2', o, true).face;
    expect([face(Math.round(limit * 0.9) - 1), face(Math.round(limit * 0.9)), face(limit), face(Math.round(limit * 1.15)), face(Math.round(limit * 1.15) + 1)]).toEqual(['bright', 'smile', 'smile', 'sigh', 'angry']);
    expect(sellTo(s, 'p2', limit * 3, true).game.client).toMatchObject({ patience: 5, round: 1 });
  });
  it('a paciência acaba e ele vai embora, sem ficar negativa; desligada, valem só as 3 rodadas', () => {
    const angry = (s: GameState, patient: boolean) => sellTo(s, 'p2', 99_999, patient).game;
    expect(angry(buying('contrabandista', { patience: 1 }), true).client).toBeNull();
    expect(angry(buying('contrabandista', { patience: 3 }), true).client).toMatchObject({ patience: 1 });
    let s = buying('contrabandista');
    for (const round of [1, 2]) { s = angry(s, false); expect(s.client).toMatchObject({ round, patience: 3 }); }
    expect(angry(s, false).client).toBeNull();
  });
  it('o humor do Cientista muda o limite, e recarregar não muda o humor', () => {
    const at = (mood: number) => limitOf(buying('cientista', { mood }), 'p2')!;
    expect(at(92)).toBeLessThan(at(100));
    expect(at(108)).toBeGreaterThan(at(100));
  });
  it('só vende o que está na prateleira, sem pino, fora da bancada e que ele aceita', () => {
    const s = buying('contrabandista'), pinned = pin(s, 'p1'), onBench = drop(s, take(s, 'p1')!, 0, 0);
    expect([sellable(s, 'p1'), sellable(pinned, 'p1'), sellable(onBench, 'p1'), sellable(s, 'p99')]).toEqual([true, false, false, false]);
    for (const g of [pinned, onBench]) expect(sellTo(g, 'p1', 1, true)).toEqual({ game: g, face: null });
    const fussy = buying('inspetor'); // a peça 23 tem Radiação 95
    expect([limitOf(fussy, 'p23'), sellTo(fussy, 'p23', 1, true)]).toEqual([null, { game: fussy, face: null }]);
    for (const bad of [0, -5, 1.5, NaN]) expect(sellTo(s, 'p1', bad, true)).toEqual({ game: s, face: null });
    expect(sellTo(base, 'p1', 10, true)).toEqual({ game: base, face: null });
  });
  it('a venda sai da prateleira, entra na saturação e no livro, e abate metade na dívida', () => {
    const record = { id: 'p1', kind: 'BAKED' as const, name: base.stock[0].peca.nome, day: 1, origin: 'ORIG_ORBITAL' as const, parents: [] };
    const s: GameState = { ...buying('contrabandista'), debt: 30, day: 4, lineageLedger: [record], sales: Array(12).fill(base.stock[5].peca.atributos_base) }, limit = limitOf(s, 'p1')!, { game } = sellTo(s, 'p1', limit, true), paid = Math.min(30, Math.ceil(limit / 2));
    expect(game.stock.some((o) => o.peca.id === 'p1')).toBe(false);
    expect([game.debt, game.money]).toEqual([30 - paid, 5000 + limit - paid]);
    expect([game.sales.length, game.sales[0]]).toEqual([12, base.stock[0].peca.atributos_base]);
    expect(game.lineageLedger).toEqual([{ ...record, soldTo: 'contrabandista', soldDay: 4, soldPrice: limit }]);
    expect(game.today).toEqual({ earned: limit, spent: 0, debtPaid: paid, sold: 1, bought: 0 });
    expect(isGameState(game)).toBe(true);
    // a segunda igual vale menos
    const again = { ...game, client: visitOf('contrabandista'), stock: [{ ...base.stock[0] }] };
    expect(limitOf(again, 'p1')!).toBeLessThan(limit);
  });
  it('o objeto fechado sai da fila, e não conta na saturação', () => {
    const s = buying('colecionadora'), limit = limitOf(s, 0)!, { game, face } = sellTo(s, 0, limit, true);
    expect(limit).toBe(Math.round(objectValue(1) * ECONOMY.closed * CLIENTS.colecionadora.cap));
    expect([face, game.queue, game.sales, game.money]).toEqual(['smile', [], [], 5000 + limit]);
    expect(limitOf(s, 4)).toBeNull();
  });
  it('o valor que já aparece é o de referência', () => {
    const s = buying('novato');
    expect(referenceOf(s, 'p1')).toBe(Math.round(price(entryOf(s.stock[0].peca)).preco_final_creditos));
    expect(referenceOf(s, 0)).toBe(Math.round(objectValue(1) * ECONOMY.closed));
  });
});

describe('comprar dele', () => {
  it.each(CLIENT_IDS)('%s aceita no mínimo e recusa um crédito abaixo, nas três rodadas', (id) => {
    for (const round of [0, 1, 2]) {
      const s = selling(id, 1, 340, { round }), floor = floorOf(s)!, yes = buyFrom(s, floor, true), no = buyFrom(s, floor - 1, true);
      expect([yes.face, yes.game.client, yes.game.money, yes.game.queue.length]).toEqual(['smile', null, 5000 - floor, 2]);
      expect(yes.game.today).toEqual({ earned: 0, spent: floor, debtPaid: 0, sold: 0, bought: 1 });
      expect([no.face, no.game.queue]).toEqual(['sigh', s.queue]);
      expect(no.game.client).toEqual(round === 2 ? null : { ...s.client, round: round + 1, patience: s.client!.patience - 1 });
      expect(isGameState(yes.game)).toBe(true);
    }
  });
  it('oferta absurda irrita, a generosa faz os olhos brilharem, e sem dinheiro não há oferta', () => {
    const s = selling('novato', 1, 340, { round: 2 }), floor = floorOf(s)!, face = (o: number) => buyFrom(s, o, true).face;
    expect([face(Math.round(floor * 0.85)), face(Math.round(floor * 0.85) - 1), face(Math.round(floor * 1.1) + 1), face(Math.round(floor * 1.1))]).toEqual(['sigh', 'angry', 'bright', 'smile']);
    const poor = { ...s, money: 100 };
    expect(buyFrom(poor, 101, true)).toEqual({ game: poor, face: null });
    expect(buyFrom(buying('novato'), 10, true).face).toBeNull();
    expect([buyFrom(s, 340, true).game.money, buyFrom(s, 341, true)]).toEqual([base.money - 340, { game: s, face: null }]); // nunca mais do que ele pede
  });
  it('comprar e revender o objeto fechado nunca dá lucro, com nenhum par de clientes', () => {
    for (const from of CLIENT_IDS) for (const to of CLIENT_IDS) for (const n of CLIENTS[from].brings) {
      const cheapest = Math.floor(objectValue(n) * ECONOMY.ask * (1 - ECONOMY.spread / 100)), paid = floorOf(selling(from, n, cheapest, { round: 2 }))!;
      const got = limitOf({ ...buying(to, { round: 2, mood: to === 'cientista' ? 108 : 100 }), queue: [whole(n)] }, 0)!;
      expect(got, `${from} vende o ${n} e ${to} compra`).toBeLessThan(paid);
    }
  });
});

it('as 5 ferramentas de inspeção servem no Balcão', () => {
  let s = selling('cultivadora');
  for (const tool of INSPECT) s = equip(s, tool, true)!;
  expect(s.client).toMatchObject({ patience: 2, usedTools: [...INSPECT] });
});
