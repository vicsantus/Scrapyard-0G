import { describe, expect, it } from 'vitest';
import { whole } from '../src/engine/content/objects.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { bring, extract, inspect, loosen, polish, strip } from '../src/engine/sim/salvage.ts';
import { drop, join, keep, newGame, pin, receive, shelve, spin, switchOn, take, tear, untie } from '../src/engine/sim/worldState.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import type { FixadorId, GameState, ObjectId, TipoAcabamento } from '../src/engine/types/schema.ts';
import { buyFrom, dismiss, equip, inspectOffer, ringBell, sellTo } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { diffCues, replyCues, runCues } from '../src/ui/audio/cues.ts';
import { ASK, busyDay } from '../e2e/counter.ts';
import { officeDay, OPEN } from '../e2e/office.ts';
import { accept, deliver, fitPart, quit, repair } from '../src/engine/sim/orders.ts';
import { at, opened, stocked } from './helpers.ts';

const open = (n: ObjectId): GameState => opened(n);
const put = (s: GameState, n: number, x: number, y: number) => drop(s, take(s, `p${n}`)!, x, y);
const joined = (s: GameState, finish: TipoAcabamento) => { const [c] = facingJoints([at(4, 2, 2), at(1, 3, 2)]); return join(s, { id: c.peca_a_id, socket: c.socket_a_id }, { id: c.peca_b_id, socket: c.socket_b_id }, finish); };

describe('o que mudou na partida, em som', () => {
  it('nada mudou, ou é outra partida: silêncio', () => {
    const s = open(1);
    expect([diffCues(s, s), diffCues(null, s), diffCues(newGame('outra', 'x', 1), s), diffCues(s, loosen(s, '02.2'))]).toEqual([[], [], [], []]); // o último foi recusado: há um parafuso antes
  });
  it('desmontar: cada fixador tem o seu, e o erro tem um só', () => {
    const cases: [ObjectId, FixadorId[], string][] = [[1, ['03.1'], 'screw'], [1, ['04.1'], 'wire'], [2, ['08.1'], 'seam'], [2, ['06.1'], 'valve'], [3, ['12.1'], 'living'], [5, ['19.1'], 'crust'], [6, ['21.1'], 'pin'], [6, ['23.1'], 'core']];
    for (const [n, ids, cue] of cases) { const s = open(n); expect(diffCues(s, ids.reduce((g, id) => loosen(g, id), s)), cue).toEqual([cue]); }
    const s = open(1);
    expect(diffCues(s, loosen(s, '04.3'))).toEqual(['error']); // o terra saiu primeiro
    expect(diffCues(s, strip(s, '03.1'))).toEqual(['error']);
    expect(diffCues(s, inspect(s, 'peca.01', 'lens'))).toEqual(['treasure']);
    expect(diffCues(s, polish(s))).toEqual(['crust']);
  });
  it('guardar a peça, terminar o objeto e trazer outro', () => {
    let s: GameState = { ...open(4), salvage: { ...open(4).salvage!, loose: ['13.1', '13.2', '14.1', '15.1', '16.1', '16.2', '16.3', '16.4'], out: [] } };
    const cues = (['peca.13', 'peca.14', 'peca.15', 'peca.16'] as const).map((p) => { const next = extract(s, p), c = diffCues(s, next); s = next; return c; });
    expect(cues).toEqual([['shelve'], ['shelve'], ['shelve'], ['shelve', 'finished']]);
    expect(diffCues(s, bring({ ...s, queue: [whole(2, 9)] }, 0))).toEqual(['bring']);
  });
  it('montar: soltar, encaixar, girar, juntar, arrancar e guardar', () => {
    const s = stocked('g', 'x', 1), one = put(s, 4, 2, 2), far = put(one, 1, 5, 5), two = put(one, 1, 3, 2);
    expect([diffCues(s, one), diffCues(one, far), diffCues(one, two)]).toEqual([['drop'], ['drop'], ['snap']]);
    expect(diffCues(one, drop(one, spin(one, take(one, 'p4')!), 2, 2))).toEqual(['turn']);
    const welded = joined(two, 'SOLDA_LIMPA'), taped = joined(two, 'GAMBIARRA');
    expect([diffCues(two, welded), diffCues(two, taped), diffCues(two, joined(two, 'SOLDA_TORTA')), diffCues(two, joined(two, 'PARAFUSO_ESPANADO'))]).toEqual([['weld'], ['patch'], ['error'], ['error']]);
    expect([diffCues(welded, tear(welded, 'p4')), diffCues(taped, untie(taped, taped.joints[0]))]).toEqual([['tear'], ['patch']]);
    expect([diffCues(one, shelve(one, 'p4')), diffCues(s, shelve(s, 'p4', 30)), diffCues(s, pin(s, 'p4'))]).toEqual([['shelve'], ['shelve'], ['click']]);
    expect(diffCues(welded, keep(welded))).toEqual(['shelve']);
  });
  it('a fusão já muda a partida ao puxar a alavanca, mas o som dela é o da alavanca', () => {
    let s = stocked('g', 'x', 1);
    s = put(put(s, 1, 2, 2), 2, 4, 2);
    const [c] = facingJoints([at(1, 2, 2), at(2, 4, 2)]);
    s = join(s, { id: c.peca_a_id, socket: c.socket_a_id }, { id: c.peca_b_id, socket: c.socket_b_id }, 'SOLDA_LIMPA');
    const on = switchOn(s)!;
    expect([on.result.status_simulacao, diffCues(s, on.state)]).toEqual(['FALHA_FUSAO', []]);
  });
  it('ligar sem fundir não muda a partida, e uma peça recebida é uma peça guardada', () => {
    const s = joined(put(put(stocked('g', 'x', 1), 4, 2, 2), 1, 3, 2), 'SOLDA_LIMPA');
    expect(diffCues(s, switchOn(s)!.state)).toEqual([]);
    expect(diffCues(s, receive(s, newPart('peca.01', `p${s.nextId}`)))).toEqual(['shelve']);
  });
});

describe('o Balcão', () => {
  it('o sino chama, e quem entra fala; dispensar é só o clique', () => {
    const s = busyDay(), here = ringBell(s);
    expect([diffCues(s, here), diffCues(here, dismiss(here))]).toEqual([['bell'], []]);
  });
  it('a oferta: fechou, moedas e a cara; não fechou, a cara e a voz. A partida em si não soa', () => {
    expect([replyCues('novato', 'bright'), replyCues('novato', 'smile'), replyCues('inspetor', 'sigh'), replyCues('inspetor', 'angry')]).toEqual([['coins', 'bright'], ['coins', 'smile'], ['sigh', 'inspetor'], ['angry', 'inspetor']]);
    const buyer = ringBell(busyDay()), seller = ringBell(dismiss(buyer)), sold = sellTo(buyer, 'p1', 1, true).game, bought = buyFrom(seller, ASK, true).game, no = sellTo(buyer, 'p1', 9000, true).game;
    expect([sold.stock.length, bought.queue.length, no.client!.round]).toEqual([1, 1, 1]);
    expect([diffCues(buyer, sold), diffCues(seller, bought), diffCues(buyer, no)]).toEqual([[], [], []]);
  });
  it('no Escritório: módulo entregue, encomenda completa e reparo da nave têm o seu som', () => {
    const open = officeDay({ offers: [], order: OPEN }), one = deliver(open, 'p25', 0), last = { ...open, order: { ...OPEN, modules: OPEN.modules.map((m, i) => ({ ...m, done: i > 0 })) } }, full = deliver(last, 'p25', 0);
    expect([diffCues(open, one), diffCues(last, full), diffCues(full, repair({ ...full, fitted: [0] }))]).toEqual([['coins', 'smile'], ['coins', 'finished'], ['repair']]);
    const rich = { ...full, money: 9000, stock: stocked('g', 'x', 1).stock };
    expect(diffCues(rich, fitPart(rich, 'p8', 0))).toEqual(['snap']);
    expect([diffCues(open, quit(open)), diffCues(officeDay(), accept(officeDay(), 0))]).toEqual([[], []]);
  });
  it('achar o segredo do objeto do cliente soa como na bancada, e pegar a ferramenta não', () => {
    const seller = ringBell(dismiss(ringBell(busyDay()))), ready = equip(seller, 'lens', true)!;
    expect([diffCues(seller, ready), diffCues(ready, inspectOffer(ready, 'peca.01', 'lens'))]).toEqual([[], ['treasure']]);
  });
  it('fechar o dia desce a porta, e o lote do governo cai na bancada', () => {
    const s = busyDay(), poor: GameState = { ...s, stock: [], money: 0 };
    expect([diffCues(s, closeDay(s)), diffCues(poor, closeDay(poor))]).toEqual([['shutter'], ['shutter', 'bring']]);
  });
});

describe('a alavanca, tick a tick', () => {
  const run = (...p: ReturnType<typeof at>[]) => powerOn({ pecas_posicionadas: p, conexoes: facingJoints(p) }, 'n');
  it('liga, acende cada reação uma vez, e diz como terminou', () => {
    const r = run(at(4, 2, 2), at(1, 3, 2)), last = r.ticks_ate_resolucao, heard = [runCues(r, -1, 0, false)];
    for (let k = 1; k <= last; k++) heard.push(runCues(r, k - 1, k, false));
    expect(heard[0]).toEqual(['power']);
    expect(heard.flat().filter((c) => c === 'reaction').length).toBe(1);
    expect(runCues(r, last, last, true)).toEqual(['stable']);
  });
  it('fundir só soa no fim, também para quem pula os ticks', () => {
    const r = run(at(1, 2, 2), at(2, 4, 2));
    for (let k = 1; k <= r.ticks_ate_resolucao; k++) expect(runCues(r, k - 1, k, false)).not.toContain('fused');
    expect(runCues(r, 1, r.ticks_ate_resolucao, true)).toEqual(['fused']);
  });
  it('o mesmo tick de novo não repete nada', () => expect(runCues(run(at(4, 2, 2), at(1, 3, 2)), 3, 3, false)).toEqual([]));
});
