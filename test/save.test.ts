import { crc32 as nodeCrc32 } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { visitOf } from '../src/engine/content/clients.ts';
import { whole } from '../src/engine/content/objects.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { Sfc32Stream } from '../src/engine/rng/prng.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { drawOffers } from '../src/engine/sim/orders.ts';
import { trigger, valveCenter } from '../src/engine/sim/salvage.ts';
import { newGame, shelve } from '../src/engine/sim/worldState.ts';
import { deleteGame, listGames, loadGame, saveGame } from '../src/persistence/idb/atomicStore.ts';
import { MIGRATIONS, SAVE_VERSION, seal, type SaveEnvelope } from '../src/persistence/migrations/registry.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import type { GameState, Peca } from '../src/engine/types/schema.ts';
import { crc32 } from '../src/sharing/binary/crc32.ts';
import { fakeIdb } from './fakeIdb.ts';
import { fake, opened, stocked } from './helpers.ts';

let box: ReturnType<typeof fakeIdb>['box'];
beforeEach(() => {
  const fake = fakeIdb();
  box = fake.box;
  vi.stubGlobal('indexedDB', fake.indexedDB);
});
afterEach(() => vi.unstubAllGlobals());

const game = { ...stocked('g1', 'Oficina São João', 42), salvage: whole(1) };
const copy = (key: string) => box.stored.get(key) as SaveEnvelope<typeof game>;
/** O que a versão 4 trouxe, numa partida que não tinha dinheiro nem Balcão. */
const COUNTER = { money: 150, debt: 0, client: null, visits: [], queue: [], sales: [], met: [], today: { earned: 0, spent: 0, debtPaid: 0, sold: 0, bought: 0 }, lineageLedger: [], offers: [], order: null, filled: 0, repairs: 0, scrap: [], fitted: [] };
/** O que a versão 5 trouxe: as encomendas e a nave. */
const OFFICE = { offers: [], order: null, filled: 0, repairs: 0, scrap: [], fitted: [] };
/** Como a versão 5 gravava: um lugar só, e peça sem nível tecnológico. */
const flat = <G extends Pick<GameState, 'stock'>>(g: G) => { const { scrap, fitted, ...rest } = g as G & GameState; return { ...rest, stock: g.stock.map(({ place, ...o }) => { const { tecnologia, ...peca } = o.peca; return { ...o, peca }; }) }; };
/** E o que a versão 6 faz com isso: tudo na prateleira, menos o que está na bancada, cada lugar com vagas seguidas. */
const placedIn = (g: Pick<GameState, 'stock' | 'bench'>) => { const next = { bag: 0, shelf: 0 }; return [...g.stock].sort((a, b) => a.slot - b.slot).map((o) => { const place = g.bench.some((b) => b.id === o.peca.id) ? 'bag' as const : 'shelf' as const; return { ...o, place, slot: next[place]++ }; }); };
/** A mesma partida como a versão 3 gravava. */
const older = (now: GameState) => { const g = flat(now) as GameState, { offers, order, filled, repairs, money, debt, client, visits, queue, sales, met, today, lineageLedger, salvage, ...rest } = g, { seed, secret, ...object } = salvage!; return { ...rest, salvage: object }; };
/** A partida com a primeira peça na vaga `30 + x`: um estado diferente para cada número. */
const at = (x: number) => shelve(game, 'p1', 30 + x);

it('CRC32 igual ao do Node', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  for (const s of ['', 'a', 'ação €', 'x'.repeat(5000)]) expect(crc32(new TextEncoder().encode(s))).toBe(nodeCrc32(s));
});

describe('gravação A/B', () => {
  it('alterna as cópias, sempre pedindo escrita garantida', async () => {
    for (let i = 1; i <= 3; i++) await saveGame(at(i), i * 100);
    expect([copy('g1:A').revision, copy('g1:B').revision]).toEqual([3, 2]);
    expect(box.writes).toEqual(['strict', 'strict', 'strict']);
    expect(await loadGame('g1')).toMatchObject({ game: at(3), recovered: false });
  });

  it('duas gravações juntas não perdem revisão nem caem na mesma cópia', async () => {
    await Promise.all([saveGame(at(1), 1), saveGame(at(2), 2)]);
    expect([copy('g1:A').revision, copy('g1:B').revision]).toEqual([1, 2]);
    expect((await loadGame('g1')).game).toEqual(at(2));
  });

  it.each(['payload', 'revision', 'savedAtUtcMs', 'crc32', 'saveVersion'] as const)('cópia mais nova com %s alterado: usa a outra, avisa, e a próxima gravação cai na estragada', async (field) => {
    await saveGame(at(1), 1);
    await saveGame(at(2), 2); // B, a mais nova
    box.stored.set('g1:B', { ...copy('g1:B'), [field]: field === 'payload' ? at(7) : 99 });
    expect(await loadGame('g1')).toMatchObject({ game: at(1), recovered: true });
    await saveGame(at(3), 3);
    expect(copy('g1:A').payload).toEqual(at(1));
    expect(await loadGame('g1')).toMatchObject({ game: at(3), recovered: false });
  });

  it('as duas estragadas: erro claro, e a partida continua na lista', async () => {
    box.stored.set('g1:A', 'lixo').set('g1:B', null);
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'CORRUPT' });
    expect(await listGames()).toMatchObject([{ id: 'g1', problem: 'CORRUPT' }]);
  });

  it('partida que não existe', async () => expect(loadGame('nada')).rejects.toMatchObject({ code: 'MISSING' }));

  it('save de versão mais nova: não abre, não usa a cópia velha e não é tocado', async () => {
    await saveGame(at(1), 1);
    box.stored.set('g1:B', seal({ ...at(5), extra: 1 }, 2, 2, SAVE_VERSION + 1));
    const before = structuredClone(box.stored);
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'NEWER' });
    await expect(saveGame(at(2), 3)).rejects.toMatchObject({ code: 'NEWER' });
    expect(box.stored).toEqual(before);
    expect(await listGames()).toMatchObject([{ id: 'g1', name: game.name, problem: 'NEWER' }]);
  });
});

describe('migração', () => {
  const real = { ...MIGRATIONS };
  afterEach(() => void Object.assign(MIGRATIONS, real));

  it('save da versão 1, com o bloco de teste, abre com a bancada e a prateleira vazias', async () => {
    const { nextId, stock, bench, joints, salvage, opened: _, unlocked, ...rest } = older(game);
    box.stored.set('g1:A', seal({ ...rest, testBlock: { x: 3, y: 2, turns: 0 } }, 1, 1, 1));
    const opened = (await loadGame('g1')).game;
    expect(opened).toEqual({ ...rest, nextId: 1, stock: [], bench: [], joints: [], salvage: whole(1, 1, true), opened: 1, unlocked: 1, ...COUNTER });
    expect(await listGames()).toMatchObject([{ id: 'g1', name: game.name, day: 1 }]);
  });

  it('save da versão 2 guarda peças, bancada e juntas, e ganha a Pistola para desmontar', async () => {
    const { salvage, opened, unlocked, ...rest } = older(at(3));
    box.stored.set('g1:A', seal(rest, 1, 1, 2));
    expect((await loadGame('g1')).game).toEqual({ ...rest, stock: placedIn(at(3)), salvage: whole(1, 1, true), opened: 1, unlocked: 1, ...COUNTER });
  });

  it('save da versão 3 ganha dinheiro e fila, e o objeto aberto mantém o fio-gatilho, a válvula e o segredo', async () => {
    const now = opened(4, 7, at(3)), before = older({ ...now, salvage: { ...now.salvage!, loose: ['13.1'], found: true } });
    box.stored.set('g1:A', seal(before, 1, 1, 3));
    const next = (await loadGame('g1')).game;
    expect(next).toEqual({ ...before, stock: placedIn(now), salvage: { ...before.salvage, seed: 7, secret: true }, ...COUNTER });
    // A chave de antes era v1|bench|<semente>|<peça>|<quantos abriu>.
    const rng = Sfc32Stream.fromDomain('v1|bench|42|peca.16|7');
    expect(trigger(next)).toBe(['16.1', '16.2', '16.3'][rng.nextInt(3)]);
    expect(valveCenter(next, '16.4')).toBe((35 + Sfc32Stream.fromDomain('v1|bench|42|peca.16|7').nextInt(51)) / 100);
  });

  it('criação e fusão da versão 3 entram no livro de linhagem, e o save abre', async () => {
    const s = game.stock[0].peca, baked = { ...s, blueprint_id: 'BAKED', id: 'p30' } as Peca, fused = { ...fake('p31', { temp: 40, brilho: 30 }, { volatilidade: 20 }) };
    const extra = [baked, fused].map((peca, i) => ({ peca, place: 'bag' as const, slot: 30 + i, day: 1, pinned: false }));
    box.stored.set('g1:A', seal(older({ ...game, nextId: 40, stock: [...game.stock, ...extra] }), 1, 1, 3));
    const ledger = (await loadGame('g1')).game.lineageLedger;
    expect(ledger).toEqual([
      { id: 'p30', kind: 'BAKED', name: baked.nome, day: 1, origin: 'ORIG_ORBITAL', parents: [] },
      { id: 'p31', kind: 'FUSED', name: fused.nome, day: 1, origin: 'ORIG_SONDA', parents: [], anomaly: 'ANOM_SINGUL' },
    ]);
  });

  it('save da versão 4 abre sem encomenda e com a nave por consertar, e recebe ofertas na próxima manhã', async () => {
    const { offers, order, filled, repairs, ...before } = flat({ ...game, unlocked: 3 as const });
    box.stored.set('g1:A', seal(before, 1, 1, 4));
    const next = (await loadGame('g1')).game;
    expect(next).toEqual({ ...before, stock: placedIn(game), ...OFFICE });
    expect(closeDay(next).offers).toHaveLength(2);
  });

  it('save da versão 5: mais de 36 peças na bancada, o que passa da mochila volta para a prateleira, com as juntas; nível sai da tabela congelada', async () => {
    const small = Array.from({ length: 40 }, (_, i) => ({ peca: newPart('peca.02', `p${i + 1}`), place: 'shelf' as const, slot: i * 2, day: 1, pinned: i === 3 }));
    const bench = small.map((o, i) => ({ id: o.peca.id, x: i % 8, y: Math.floor(i / 8), turns: 0 as const })), tie = (a: number, b: number) => ({ peca_a_id: `p${a}`, socket_a_id: 'L00', peca_b_id: `p${b}`, socket_b_id: 'O00', tipo_acabamento: 'SOLDA_LIMPA' as const });
    box.stored.set('g1:A', seal(flat({ ...game, nextId: 41, stock: small, bench, joints: [tie(1, 2), tie(36, 37), tie(38, 39)] }), 1, 1, 5));
    const next = (await loadGame('g1')).game, of = (place: string) => next.stock.filter((o) => o.place === place);
    expect([of('bag').length, of('shelf').map((o) => o.peca.id), next.bench.length, next.joints]).toEqual([36, ['p37', 'p38', 'p39', 'p40'], 36, [tie(1, 2)]]);
    expect([of('bag').map((o) => o.slot), next.stock.every((o) => o.peca.tecnologia === 60), next.stock[3].pinned]).toEqual([Array.from({ length: 36 }, (_, i) => i), true, true]);
  });

  it('na migração, criação e fundida ficam com a média das peças que o resumo lembra, ou 50', async () => {
    const nome = (chave: string) => ({ tipo: 'chave' as const, chave }), summary = (...l: string[]) => l.map((c) => ({ nome: nome(c), origem_principal: 'ORIG_ORBITAL' }));
    const s = game.stock[0].peca, laudo = { vector: s.atributos_base, reactions: [], parts: 2, idle: 0, value: 115, origins: 1, fused: 0, depth: 0, discount: 0, instability: 1 };
    const pecas = [{ ...s, id: 'p30', blueprint_id: 'BAKED', laudo, pecas_consumidas_resumo: summary('peca.01', 'peca.23') }, { ...s, id: 'p31', blueprint_id: 'BAKED', laudo, pecas_consumidas_resumo: summary('fundida.R16') }] as unknown as Peca[];
    box.stored.set('g1:A', seal(flat({ ...game, nextId: 40, stock: pecas.map((peca, i) => ({ peca, place: 'bag' as const, slot: i, day: 1, pinned: false })) }), 1, 1, 5));
    const l = (await loadGame('g1')).game.stock.map((o) => o.peca);
    expect(l.map((p) => [p.tecnologia, (p as { laudo?: { tech: number } }).laudo!.tech])).toEqual([[58, 58], [50, 50]]);
  });

  it('a tabela congelada da versão 6 é a do catálogo de hoje', () => {
    const all = MIGRATIONS[5](flat(game)) as unknown as GameState;
    expect(all.stock.map((o) => o.peca.tecnologia)).toEqual(game.stock.map((o) => o.peca.tecnologia));
  });

  it('encomenda e nave inventadas são recusadas, uma regra por vez', () => {
    const offers = drawOffers({ unlocked: 6, worldSeed: 1 }, 2), [a, b] = offers, office = (more: object) => ({ ...game, unlocked: 6, ...more }), mod = (more: object) => office({ order: { ...a, modules: [{ ...a.modules[0], ...more }, a.modules[1], a.modules[2]] } });
    const done = (n: number) => ({ ...a, modules: a.modules.map((m, i) => ({ ...m, done: i < n })) }), rules = (r: object) => mod({ rules: [{ ...a.modules[0].rules[0], ...r }, a.modules[0].rules[1]] });
    for (const g of [office({ offers }), office({ order: a }), office({ order: done(2) }), office({ filled: 9, repairs: 3 }), rules({ attr: 'temp', value: -100 })]) expect(isGameState(g)).toBe(true);
    const bad: object[] = [
      office({ offers: [a] }), office({ offers: [a, a] }), office({ offers: [a, b, b] }), office({ offers: [done(1), b] }), office({ offers, order: a }), office({ offers: undefined }), office({ order: undefined }), office({ order: done(3) }),
      office({ order: { ...a, theme: 'castelo' } }), office({ order: { ...a, bonus: 0 } }), office({ order: { ...a, modules: a.modules.slice(1) } }), mod({ pay: 0 }), mod({ pay: 1.5 }), mod({ done: 'sim' }), mod({ rules: [a.modules[0].rules[0]] }),
      rules({ attr: 'sorte' }), rules({ op: '>' }), rules({ value: 101 }), rules({ value: 1.5 }), rules({ attr: 'brilho', value: -1 }), office({ filled: -1 }), office({ repairs: 4 }), office({ repairs: undefined }),
    ];
    for (const g of bad) expect(isGameState(g), JSON.stringify(g, (k, v) => (k === 'stock' ? undefined : v)).slice(0, 400)).toBe(false);
  });

  it('dinheiro, visita, venda e laudo inventados são recusados', () => {
    const visit = visitOf('novato'), made = newPart('peca.01', 'p1'), laudo = { vector: made.atributos_base, reactions: ['R12' as const], parts: 2, idle: 0, value: 115, origins: 2, fused: 0, depth: 0, discount: 0.05, instability: 12, tech: 45 };
    const baked = { ...made, blueprint_id: 'BAKED' as const, laudo }, withPart = (peca: object) => ({ ...game, stock: [{ ...game.stock[0], peca }], bench: [], joints: [] });
    const ok: object[] = [game, { ...game, client: visit }, { ...game, visits: [visit, { ...visitOf('caminhoneiro'), kind: 'sell', offer: whole(2, 3), ask: 340 }], unlocked: 2 }, { ...game, queue: [{ ...whole(1, 3), found: true, secret: true }] }, withPart(baked)];
    for (const g of ok) expect(isGameState(g), JSON.stringify(g).slice(0, 200)).toBe(true);
    const bad: object[] = [
      { ...game, money: -1 }, { ...game, money: 1.5 }, { ...game, debt: NaN }, { ...game, client: { ...visit, client: 'rei' } }, { ...game, client: { ...visit, patience: -1 } }, { ...game, client: { ...visit, round: 3 } }, { ...game, client: { ...visit, mood: 300 } },
      { ...game, client: { ...visit, kind: 'sell' } }, { ...game, client: visit, visits: [visit] }, { ...game, visits: undefined }, { ...game, client: { ...visit, usedTools: ['torch'] } },
      { ...game, queue: [{ ...whole(1), loose: ['02.1'] }] }, { ...game, unlocked: 1, queue: [whole(2)] }, { ...game, salvage: { ...whole(1), seed: 0 } }, { ...game, salvage: { ...whole(1), secret: 'sim' } },
      { ...game, sales: [[1, 2]] }, { ...game, sales: Array(13).fill(made.atributos_base) }, { ...game, met: ['novato', 'novato'] }, { ...game, met: ['rei'] }, { ...game, today: { earned: 1 } },
      { ...game, lineageLedger: [{ id: 'p1' }] }, withPart({ ...made, laudo }), withPart({ ...baked, laudo: { ...laudo, value: -5 } }), withPart({ ...baked, laudo: { ...laudo, vector: [1] } }), withPart({ ...baked, laudo: { ...laudo, reactions: ['R99'] } }), withPart({ ...baked, laudo: { ...laudo, idle: 3 } }),
    ];
    for (const g of bad) expect(isGameState(g), JSON.stringify(g, (k, v) => (k === 'stock' ? undefined : v)).slice(0, 300)).toBe(false);
  });

  it('abre o save antigo, guarda a cópia pre-v antes de gravar e só uma vez', async () => {
    MIGRATIONS[SAVE_VERSION - 1] = ({ title, ...rest }) => ({ ...rest, name: title });
    const { name, ...rest } = at(4), old = seal({ ...rest, title: name }, 8, 1, SAVE_VERSION - 1);
    box.stored.set('g1:A', old).set('g1:B', { ...old, revision: 7 });
    expect((await loadGame('g1')).game).toEqual(at(4));
    await saveGame(at(5), 2);
    await saveGame(at(6), 3);
    expect(box.stored.get(`g1:pre-v${SAVE_VERSION - 1}`)).toEqual(old);
    expect((await loadGame('g1')).game).toEqual(at(6));
    expect(await listGames()).toHaveLength(1);
  });

  it('sem o passo da migração, o save antigo fica como está', async () => {
    delete MIGRATIONS[SAVE_VERSION - 1];
    box.stored.set('g1:A', seal(at(4), 1, 1, SAVE_VERSION - 1));
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'CORRUPT' });
  });
});

describe('aparelho', () => {
  it('uma transação derrubada se recupera; duas seguidas viram erro', async () => {
    box.abort = 1;
    await saveGame(at(1), 1);
    expect(copy('g1:A').revision).toBe(1);
    box.abort = 2;
    await expect(saveGame(at(2), 2)).rejects.toMatchObject({ code: 'FAILED' });
    expect((await loadGame('g1')).game).toEqual(at(1));
  });

  it('disco cheio avisa e não perde o que já estava salvo', async () => {
    await saveGame(at(1), 1);
    box.full = true;
    await expect(saveGame(at(2), 2)).rejects.toMatchObject({ code: 'NO_SPACE' });
    expect((await loadGame('g1')).game).toEqual(at(1));
  });
});

describe('várias partidas', () => {
  it('não se misturam; a lista vem da mais recente para a mais antiga', async () => {
    const other = newGame('g2', 'Outra', 7);
    await saveGame(at(1), 100);
    await saveGame(other, 300);
    await saveGame(at(2), 200);
    expect(await listGames()).toEqual([
      { id: 'g2', name: 'Outra', day: 1, savedAt: 300 },
      { id: 'g1', name: game.name, day: 1, savedAt: 200 },
    ]);
  });

  it('apagar leva todas as cópias da partida, e só dela', async () => {
    await saveGame(newGame('g12', 'Vizinha', 7), 1);
    await saveGame(at(1), 1);
    await saveGame(at(2), 2);
    box.stored.set('g1:pre-v0', {});
    await deleteGame('g1');
    expect([...box.stored.keys()]).toEqual(['g12:A']);
  });
});
