import { beforeEach, describe, expect, it } from 'vitest';
import { newPart } from '../src/engine/content/parts.ts';
import { drop, join, receive, take } from '../src/engine/sim/worldState.ts';
import type { GameState, TipoAcabamento } from '../src/engine/types/schema.ts';
import { t } from '../src/i18n/index.ts';
import { rackCorner, slotCorner, type View } from '../src/ui/canvas/workbenchRenderer.ts';
import { createHands, type Host } from '../src/ui/input/hands.ts';
import type { Action, Side, Tool } from '../src/ui/input/pointerController.ts';
import { stocked } from './helpers.ts';

const view: View = { w: 600, h: 270, unit: 4 / 3, bench: { x: 100, y: 40 }, shelf: { x: 370, y: 40, slot: 36, rows: 4 } };
let side: Side, steady: boolean, game: GameState, tool: Tool, selected: string | null, said: string, menus: number, scrolled: number, holding: boolean, now: number;
let hands: ReturnType<typeof createHands>;
beforeEach(() => {
  [game, tool, selected, said, menus, scrolled, holding, now] = [stocked('g', 'x', 1), 'hand', null, '', 0, 0, false, 0];
  [side, steady] = ['build', false];
  const host: Host = {
    side: () => side, tip: () => 'hex', steady: () => steady,
    game: () => game, view: () => view, tool: () => tool, top: () => 0, page: () => 0, leaf: () => {}, selected: () => selected, change: (f) => void (game = f(game)), select: (id) => void (selected = id), setTool: (x) => void (tool = x),
    scroll: (down) => void (scrolled += down ? 1 : -1), leave: () => void menus++, say: (text) => void (said = text), holding: (on) => void (holding = on),
    zoom: () => null, setZoom: () => {}, play: () => {}, open: () => true,
  };
  hands = createHands(host);
});

/** Ponto do meio da casa, da vaga, ou de um lugar em blocos. */
const cell = (x: number, y: number) => ({ x: 100 + x * 32 + 16, y: 40 + y * 32 + 16 });
const slot = (n: number) => { const c = slotCorner(view, 0, n); return { x: c.x + 18, y: c.y + 18 }; };
const spot = (x: number, y: number) => ({ x: 100 + x * 32, y: 40 + y * 32 });
type P = { x: number; y: number };
const send = (type: 'grab' | 'move' | 'drop' | 'tap' | 'hold' | 'miss' | 'press' | 'release', p: P, touch = false) => hands.act({ type, ...p, touch, time: now });
const drag = (from: P, to: P, touch = false) => (send('grab', from, touch), send('move', to, touch), send('drop', to, touch));
/** No dedo, o ponto que está embaixo da ponta. */
const under = (p: P) => ({ x: p.x, y: p.y + 39 });
/** Passa a ponta de `a` até `b`, em blocos, com um evento a cada 10 ms. */
function stroke(a: P, b: P, seconds: number, { touch = false, until = 1, end = 'drop' as 'drop' | 'cancel' | 'escape' } = {}) {
  const at = (k: number) => { const p = spot(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); return touch ? under(p) : p; };
  send('grab', at(0), touch);
  for (let ms = 10; ms <= seconds * 1000 * until; ms += 10) { now += 10; send('move', at(ms / (seconds * 1000)), touch); hands.tick(now); }
  if (end === 'drop') send('drop', at(until), touch);
  else hands.act({ type: end } as Action);
}
const place = (n: number, x: number, y: number) => { const next = drop(game, take(game, `p${n}`)!, x, y); expect(next).not.toBe(game); game = next; };
const where = (n: number) => { const b = game.bench.find((q) => q.id === `p${n}`); return b && [b.x, b.y, b.turns]; };
const finishes = () => game.joints.map((c) => c.tipo_acabamento);

describe('mão', () => {
  it('leva da mochila à bancada e de volta, no mouse e no dedo', () => {
    drag(slot(1), cell(3, 2));
    expect([where(2), said]).toEqual([[3, 2, 0], t.game.at(t.parts['peca.02'], 4, 3, 0)]);
    drag(cell(3, 2), slot(1));
    expect([where(2), said]).toEqual([undefined, t.game.bagged(t.parts['peca.02'])]);
    drag(slot(1), under(cell(3, 2)), true); // a peça fica 52 px CSS acima do dedo
    expect(where(2)).toEqual([3, 2, 0]);
  });
  it('lugar inválido devolve à origem e avisa', () => {
    place(8, 0, 0);
    drag(slot(1), cell(1, 1));
    expect([where(2), said]).toEqual([undefined, t.game.noRoom]);
    drag(cell(0, 0), cell(7, 5));
    expect([where(8), said]).toEqual([[0, 0, 0], t.game.noRoom]);
  });
  it('a peça grande segue o ponto por onde foi pega', () => {
    place(8, 2, 2);
    drag(cell(3, 3), cell(5, 4));
    expect(where(8)).toEqual([4, 3, 0]);
  });
  it('gira na mão sem gravar, e cancelar ou Esc desfaz tudo', () => {
    place(1, 2, 2);
    for (const type of ['cancel', 'escape'] as const) {
      const before = game;
      send('grab', cell(2, 2));
      hands.act({ type: 'rotate' });
      send('move', cell(5, 1));
      expect([game, holding]).toEqual([before, true]);
      expect(hands.scene(now).hand).toMatchObject({ parts: [{ id: 'p1', turns: 1 }], ghost: [{ x: 5, y: 1, turns: 1 }] });
      hands.act({ type });
      expect([game, holding, menus]).toEqual([before, false, 0]);
    }
    send('grab', cell(3, 2)); // pela ponta de lá: continua embaixo do cursor depois do giro
    hands.act({ type: 'rotate' });
    send('drop', cell(5, 3));
    expect(where(1)).toEqual([5, 2, 1]);
  });
  it('tocar seleciona; selecionada, gira e anda pelo teclado; na beirada dá um passo para caber', () => {
    place(1, 6, 5);
    send('tap', cell(6, 5));
    expect(selected).toBe('p1');
    hands.act({ type: 'rotate' });
    expect(where(1)).toEqual([6, 4, 1]);
    hands.act({ type: 'nudge', x: -1, y: 0 });
    expect(where(1)).toEqual([5, 4, 1]);
    send('miss', cell(0, 0));
    expect(selected).toBeNull();
  });
  it('tocar de novo na mesma peça desmarca, em outra troca, e segurar não desmarca', () => {
    place(1, 3, 2);
    for (const [first, second] of [[cell(3, 2), slot(3)], [slot(3), cell(3, 2)]]) {
      send('tap', first);
      const one = selected;
      send('tap', second);
      expect([one, selected].sort()).toEqual(['p1', 'p4']);
      send('hold', second);
      expect(selected).not.toBeNull();
      send('tap', second);
      expect(selected).toBeNull();
    }
    expect(where(1)).toEqual([3, 2, 0]);
  });
  it('peça travada não vem, e peça presa não vai para a prateleira', () => {
    game = { ...game, stock: game.stock.map((o) => (o.peca.id === 'p2' ? { ...o, pinned: true } : o)) };
    drag(slot(1), cell(3, 2));
    expect([where(2), said]).toEqual([undefined, t.game.pinned(t.parts['peca.02'])]);
    place(4, 0, 0);
    place(11, 1, 0);
    game = join(game, { id: 'p4', socket: 'L00' }, { id: 'p11', socket: 'O00' }, 'SOLDA_LIMPA');
    drag(cell(0, 0), slot(20));
    expect([where(4), said]).toEqual([[0, 0, 0], t.game.noShelf]);
    drag(cell(1, 0), cell(4, 3));
    expect([where(4), where(11)]).toEqual([[3, 3, 0], [4, 3, 0]]);
  });
  it('a roda troca as linhas sobre a prateleira e gira fora dela', () => {
    place(1, 2, 2);
    selected = 'p1';
    hands.act({ type: 'wheel', ...slot(3), down: true });
    expect([scrolled, where(1)]).toEqual([1, [2, 2, 0]]);
    hands.act({ type: 'wheel', ...cell(0, 0), down: true });
    expect(where(1)).toEqual([2, 2, 1]);
  });
  it('o vazio não pega nada', () => expect(hands.hits(cell(0, 0).x, cell(0, 0).y)).toBe(false));
});

describe('maçarico', () => {
  beforeEach(() => {
    place(2, 2, 2);
    place(4, 3, 2);
    tool = 'torch';
  });
  // A borda entre as duas vai de (3,2) a (3,3).
  it.each<[string, number, TipoAcabamento[]]>([['bom', 1, ['SOLDA_LIMPA']], ['rápido', 0.2, ['SOLDA_TORTA']], ['lento', 4, ['SOLDA_TORTA']]])('ritmo %s, por qualquer ponta, no mouse e no dedo', (_, seconds, finish) => {
    const [start, loose] = [{ x: 3, y: 2 }, game];
    for (const touch of [false, true]) for (const [a, b] of [[start, { x: 3, y: 3 }], [{ x: 3, y: 3 }, start]]) {
      game = loose;
      stroke(a, b, seconds, { touch });
      expect(finishes()).toEqual(finish);
      expect(said).toBe(t.game.joined(t.finishes[finish[0]]));
    }
  });
  it('esperar com a ponta no começo não conta como devagar', () => {
    send('grab', spot(3, 2));
    now += 3000;
    for (let k = 1; k <= 100; k++) { now += 10; send('move', spot(3, 2 + k / 100)); }
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
  });
  it('o arraste começa com um salto, que não conta; um peteleco continua saindo torto', () => {
    const touch = (y: number) => under(spot(3, y));
    send('grab', touch(2), true);
    for (let k = 35; k <= 100; k += 5) { now += 50; send('move', touch(2 + k / 100), true); }
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
    game = { ...game, joints: [] };
    send('grab', touch(2), true);
    for (const y of [2.8, 2.9, 3]) { now += 16; send('move', touch(y), true); }
    expect(finishes()).toEqual(['SOLDA_TORTA']);
  });
  it.each([0.7, 1, 1.7])('celular lento: o aviso do dedo chega atrasado, e %f bloco por segundo continua limpo', (speed) => {
    // A posição é a da hora do aviso; os quadros de desenho, a cada 16 ms, já passaram dela.
    const moves = Array.from({ length: Math.ceil(1000 / speed / 33) + 1 }, (_, i) => ({ y: Math.min(3, 2 + (i * 33 * speed) / 1000), time: i * 33, arrives: i * 33 + 60 }));
    hands.act({ type: 'grab', ...spot(3, 2), touch: false, time: 0 });
    for (let frame = 0; moves.length; frame += 16) {
      while (moves.length && moves[0].arrives <= frame) { const { y, time } = moves.shift()!; hands.act({ type: 'move', ...spot(3, y), touch: false, time }); }
      hands.tick(frame);
    }
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
  });
  it('parar no meio queima, e a chama mostra mesmo sem o ponteiro mexer', () => {
    send('grab', spot(3, 2));
    for (let k = 1; k <= 50; k++) { now += 10; send('move', spot(3, 2 + k / 100)); }
    expect(hands.scene(now).flame?.pace).toBe('good');
    now += 1000;
    expect(hands.tick(now)).toBe(true);
    expect(hands.scene(now).flame?.pace).toBe('slow');
    for (let k = 51; k <= 100; k++) { now += 10; send('move', spot(3, 2 + k / 100)); }
    expect(finishes()).toEqual(['SOLDA_TORTA']);
  });
  it('soltar cedo não solda; Esc no meio conta como soltar; interrupção do aparelho não deixa nada', () => {
    const a = { x: 3, y: 2 }, b = { x: 3, y: 3 };
    stroke(a, b, 1, { until: 0.2 });
    expect([finishes(), said]).toEqual([[], t.game.torchHint]);
    stroke(a, b, 1, { until: 0.6, end: 'cancel' });
    expect(finishes()).toEqual([]);
    stroke(a, b, 1, { until: 0.6, end: 'escape' });
    expect([finishes(), tool]).toEqual([['SOLDA_TORTA'], 'torch']);
  });
  it('cordão entre desalinhados, e a direção escolhe entre duas linhas do mesmo socket', () => {
    place(11, 5, 1); // L00 da 4 em (4, 2.5); a 11 tem O00 em (5, 1.5) e S00 em (5.5, 2)
    stroke({ x: 4, y: 2.5 }, { x: 5, y: 1.5 }, 1.4);
    expect(game.joints).toMatchObject([{ peca_a_id: 'p4', socket_a_id: 'L00', peca_b_id: 'p11', socket_b_id: 'O00', tipo_acabamento: 'SOLDA_LIMPA' }]);
    game = { ...game, joints: [] };
    stroke({ x: 4, y: 2.5 }, { x: 5.5, y: 2 }, 1.5);
    expect(game.joints).toMatchObject([{ socket_b_id: 'S00' }]);
  });
  it('mostra só onde ainda dá para soldar', () => {
    expect(hands.scene(now).seams).toHaveLength(1);
    stroke({ x: 3, y: 2 }, { x: 3, y: 3 }, 1);
    expect(hands.scene(now).seams).toHaveLength(0);
  });
});

describe('remendo', () => {
  beforeEach(() => {
    place(2, 0, 0);
    place(4, 1, 0);
    place(11, 5, 1);
    tool = 'patch';
  });
  it('tocar passa fita e tocar de novo tira, onde o dedo está', () => {
    for (const touch of [false, true]) {
      send('tap', { ...spot(1, 0.5), x: spot(1, 0).x + 6 }, touch);
      expect([finishes(), said]).toEqual([['GAMBIARRA'], t.game.joined(t.finishes.GAMBIARRA)]);
      send('tap', spot(1, 0.6), touch);
      expect([finishes(), said]).toEqual([[], t.game.untied]);
    }
    send('tap', cell(7, 5));
    expect(said).toBe(t.game.patchHint);
  });
  it('solda não sai com o remendo', () => {
    game = join(game, { id: 'p2', socket: 'L00' }, { id: 'p4', socket: 'O00' }, 'SOLDA_LIMPA');
    send('tap', spot(1, 0.5));
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
  });
  it('puxar de um socket a outro estica arame; longe demais, não', () => {
    drag(spot(2, 0.5), spot(5, 1.5));
    expect(finishes()).toEqual(['GAMBIARRA']);
    send('tap', { x: spot(3.5, 0).x, y: spot(0, 1).y }); // em cima do fio
    expect(finishes()).toEqual([]);
    drag(under(spot(2, 0.5)), under(spot(5, 1.5)), true);
    expect(finishes()).toEqual(['GAMBIARRA']);
    game = { ...game, joints: [] };
    drag(spot(0, 0.5), spot(5, 1.5)); // 5.1 blocos
    expect([finishes(), said]).toEqual([[], t.game.patchHint]);
  });
});

it('Esc: devolve a peça, volta à mão, fecha a etiqueta e só então abre o menu', () => {
  place(2, 0, 0);
  selected = 'p2';
  tool = 'patch';
  const esc = () => { hands.act({ type: 'escape' }); return [tool, selected, menus]; };
  send('grab', spot(1, 0.5));
  expect(esc()).toEqual(['patch', 'p2', 0]);
  expect(esc()).toEqual(['hand', 'p2', 0]);
  expect(esc()).toEqual(['hand', null, 0]);
  expect(esc()).toEqual(['hand', null, 1]);
});

describe('chave na montagem', () => {
  beforeEach(() => { place(2, 0, 0); place(4, 1, 0); tool = 'wrench'; });
  /** Gira em volta do parafuso da junta, `turns` voltas no sentido do relógio. */
  function bolt(turns: number, seconds: number) {
    const c = spot(1, 0.5), at = (k: number) => ({ x: c.x + 18 * Math.cos(2 * Math.PI * turns * k), y: c.y + 18 * Math.sin(2 * Math.PI * turns * k) });
    send('grab', at(0));
    for (let ms = 10; ms <= seconds * 1000; ms += 10) { now += 10; send('move', at(ms / (seconds * 1000))); hands.tick(now); }
    send('drop', at(1));
  }
  it('2 voltas no sentido do relógio prendem firme', () => { bolt(2.1, 2.5); expect([finishes(), said]).toEqual([['SOLDA_LIMPA'], t.game.bolted]); });
  it('ao contrário, espana; soltar antes não prende nada', () => {
    bolt(1, 1);
    expect([finishes(), said]).toEqual([[], t.game.boltHint]);
    bolt(-1, 1);
    expect(finishes()).toEqual(['PARAFUSO_ESPANADO']);
  });
  it('só entre peças encostadas', () => {
    send('grab', spot(4, 3));
    expect(said).toBe(t.game.boltHint);
  });
});

describe('segurar em vez de arrastar', () => {
  const holdOn = (p: P, ms: number) => { send('press', p); for (let k = 0; k < ms; k += 20) { now += 20; hands.tick(now); } send('release', p); };
  beforeEach(() => { steady = true; });
  it('a solda anda sozinha: até o fim sai limpa, solta antes sai torta', () => {
    place(2, 0, 0); place(4, 1, 0);
    tool = 'torch';
    holdOn(spot(1, 0.5), 1100);
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
    game = { ...game, joints: [] };
    holdOn(spot(1, 0.5), 600);
    expect(finishes()).toEqual(['SOLDA_TORTA']);
  });
  it('a chave também', () => {
    place(2, 0, 0); place(4, 1, 0);
    tool = 'wrench';
    holdOn(spot(1, 0.5), 2200);
    expect(finishes()).toEqual(['SOLDA_LIMPA']);
  });
  it('tocar de novo na escolhida solta, sem mover', () => {
    place(2, 3, 2);
    send('tap', cell(3, 2));
    send('tap', cell(3, 2));
    expect([selected, where(2)]).toEqual([null, [3, 2, 0]]);
    send('tap', cell(5, 4)); // sem escolhida, o vazio não puxa nada
    expect(where(2)).toEqual([3, 2, 0]);
  });
  it('tocar na peça e depois no lugar leva para lá, na bancada e na prateleira', () => {
    send('tap', slot(1));
    expect([selected, hands.hits(cell(3, 2).x, cell(3, 2).y)]).toEqual(['p2', true]);
    send('tap', cell(3, 2));
    expect([where(2), selected]).toEqual([[3, 2, 0], null]);
    send('tap', cell(3, 2));
    send('tap', slot(1));
    expect(where(2)).toBeUndefined();
  });
  it('arame: um toque em cada socket', () => {
    place(2, 0, 0); place(4, 4, 0);
    tool = 'patch';
    send('tap', spot(1, 0.5));
    expect(said).toBe(t.game.wireNext);
    send('tap', spot(4, 0.5));
    expect(finishes()).toEqual(['GAMBIARRA']);
  });
});

it('no lado Desmontar a mão só mexe na prateleira', () => {
  place(2, 0, 0);
  side = 'strip';
  expect(hands.pieceAt(cell(0, 0))).toBeUndefined();
  drag(slot(3), cell(4, 4));
  expect([where(4), said]).toEqual([undefined, t.game.noRoom]);
  drag(slot(3), slot(23));
  expect(game.stock.find((o) => o.peca.id === 'p4')!.slot).toBe(23);
});

describe('estante', () => {
  const shelf = (n: number) => { const c = rackCorner(view, n); return { x: c.x + 19, y: c.y + 19 }; }, spotOf = (id: string) => { const o = game.stock.find((x) => x.peca.id === id)!; return [o.place, o.slot]; };
  beforeEach(() => { side = 'shelf'; });
  it('tocar passa a peça de um lado para o outro, no mouse e no dedo', () => {
    for (const touch of [false, true]) {
      send('tap', slot(4), touch);
      expect([spotOf('p5'), said]).toEqual([['shelf', 0], t.game.shelved(t.parts['peca.05'])]);
      send('tap', shelf(0), touch);
      expect([spotOf('p5'), said]).toEqual([['bag', 4], t.game.bagged(t.parts['peca.05'])]);
    }
  });
  it('segurar abre a etiqueta e não passa; arrastar escolhe a vaga; soltar fora não muda nada', () => {
    send('hold', slot(4));
    expect([selected, spotOf('p5')]).toEqual(['p5', ['bag', 4]]);
    drag(slot(4), shelf(9));
    expect(spotOf('p5')).toEqual(['shelf', 9]);
    drag(shelf(9), shelf(2));
    expect(spotOf('p5')).toEqual(['shelf', 2]);
    const before = game;
    drag(shelf(2), { x: 20, y: 250 });
    expect(game).toBe(before);
    drag(shelf(2), slot(0)); // a vaga tem dona: as duas trocam dentro da mochila
    expect([spotOf('p5'), spotOf('p1')]).toEqual([['bag', 0], ['bag', 4]]);
  });
  it('mochila cheia: a peça fica na estante, com aviso', () => {
    send('tap', slot(0));
    while (game.stock.filter((o) => o.place === 'bag').length < 36) game = receive(game, newPart('peca.12', `p${game.nextId}`));
    const before = game;
    send('tap', shelf(0));
    expect([game, said]).toEqual([before, t.game.full]);
  });
});
