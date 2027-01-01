import { beforeEach, describe, expect, it } from 'vitest';
import { fixadoresOf, OBJECTS } from '../src/engine/content/objects.ts';
import { extract, free, loosen, trigger, valveCenter } from '../src/engine/sim/salvage.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { newGame, receive } from '../src/engine/sim/worldState.ts';
import { type FixadorId, type GameState, type ObjectId, type PartId, partsOf, type Tip } from '../src/engine/types/schema.ts';
import { t } from '../src/i18n/index.ts';
import { slotCorner, type View } from '../src/ui/canvas/workbenchRenderer.ts';
import { createHands, type Host } from '../src/ui/input/hands.ts';
import type { Side, Tool } from '../src/ui/input/pointerController.ts';
import { createStrip, pliersRule } from '../src/ui/input/strip.ts';
import { opened } from './helpers.ts';

const view: View = { w: 600, h: 270, unit: 4 / 3, bench: { x: 100, y: 40 }, shelf: { x: 370, y: 40, slot: 36, rows: 4 } };
/** A costura ampliada num celular em pé: 3 vezes. */
const near: View = { w: 90, h: 185, unit: 4, bench: { x: -20, y: 60 }, shelf: { x: 91, y: 0, slot: 36, rows: 0 } };
let game: GameState, tool: Tool, tip: Tip, steady: boolean, selected: string | null, said: string, now: number, touch: boolean;
let strip: ReturnType<typeof createStrip>, zoom: FixadorId | null, side: Side;
const open = (n: ObjectId) => { game = opened(n); };
beforeEach(() => {
  open(1);
  [tool, tip, steady, selected, said, now, touch, zoom, side] = ['hand', 'hex', false, null, '', 0, false, null, 'strip'];
  const host: Host = {
    side: () => side, tip: () => tip, steady: () => steady, game: () => game, view: () => (zoom ? near : view), tool: () => tool, top: () => 0, page: () => 0, leaf: () => {}, selected: () => selected, change: (f) => void (game = f(game)), select: (id) => void (selected = id),
    setTool: (x) => void (tool = x), scroll: () => {}, leave: () => {}, say: (text) => void (said = text), holding: () => {},
    zoom: () => zoom, setZoom: (id) => void (zoom = id), play: () => {}, open: () => true,
  };
  strip = createStrip(host, createHands(host));
});
type P = { x: number; y: number };
const spot = (x: number, y: number): P => ({ x: 100 + x * 32, y: 40 + y * 32 });
const slot = (n: number) => { const c = slotCorner(view, 0, n); return { x: c.x + 18, y: c.y + 18 }; };
const send = (type: 'grab' | 'move' | 'drop' | 'tap' | 'press' | 'release' | 'hold', p: P) => strip.act({ type, ...p, touch, time: now });
/** No dedo, o ponto que está embaixo da ponta. */
const under = (p: P) => (touch ? { x: p.x, y: p.y + 39 } : p);
/** Arrasta por uma curva, de 0 a 1, com um aviso a cada 10 ms. `raw`: o gesto é com o dedo em cima. */
function sweep(at: (k: number) => P, seconds: number, { raw = false, end = true } = {}) {
  const p = (k: number) => (raw ? at(k) : under(at(k)));
  send('press', p(0));
  send('grab', p(0));
  for (let ms = 10; ms <= seconds * 1000; ms += 10) { now += 10; send('move', p(ms / (seconds * 1000))); strip.tick(now); }
  if (end) { send('drop', p(1)); send('release', p(1)); }
}
const at = (id: FixadorId) => fixadoresOf(game.salvage!.object).find((f) => f.id === id)!.at;
const circle = (id: FixadorId, turns: number) => (k: number) => { const c = spot(at(id).x, at(id).y), a = 2 * Math.PI * turns * k; return { x: c.x + 16 * Math.cos(a), y: c.y + 16 * Math.sin(a) }; };
const line = (a: P, b: P) => (k: number) => spot(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
const loose = () => game.salvage!.loose, marks = () => game.salvage!.marks.map((m) => m.defect);
const wait = (ms: number) => { for (let k = 0; k < ms; k += 20) { now += 20; strip.tick(now); } };

describe('parafuso', () => {
  beforeEach(() => { tool = 'wrench'; });
  it('em círculo ou na vertical, no mouse e no dedo', () => {
    for (touch of [false, true]) {
      open(1);
      sweep(circle('03.1', -2.1), 2.5); // contra o relógio
      expect([loose(), marks()]).toEqual([['03.1'], []]);
      open(1);
      const c = at('03.1');
      sweep(line(c, { x: c.x, y: c.y - 2.1 }), 1.5); // uma volta: 2 blocos para cima
      expect(loose()).toEqual([]);
      sweep(line(c, { x: c.x, y: c.y - 2.1 }), 1.5); // e continua de onde parou
      expect([loose(), marks(), said]).toEqual([['03.1'], [], t.strip.done.screw]);
    }
  });
  it('a tri-lobada solta no sentido do relógio, e as outras espanam nele', () => {
    tip = 'tri';
    sweep(circle('02.1', 2.1), 2.5);
    expect([loose(), marks()]).toEqual([['02.1'], []]);
    tip = 'hex';
    sweep(circle('03.1', 1), 1);
    expect([game.salvage!.stripped, marks(), said]).toEqual([['03.1'], ['PARAFUSO_ESPANADO'], t.strip.hurt.screw]);
  });
  it('soltar e pegar de novo não zera a tensão; esperar, sim', () => {
    const jerk = () => sweep(circle('03.1', 0.35), 0.35); // sentido errado: 70 de tensão
    jerk();
    jerk();
    expect(marks()).toEqual(['PARAFUSO_ESPANADO']);
    open(1);
    jerk();
    now += 2000;
    jerk();
    expect(marks()).toEqual([]);
  });
  it('ponteira errada avisa, e insistir espana', () => {
    sweep(circle('02.1', 0.1), 0.2, { end: false });
    expect([said, marks()]).toEqual([t.strip.wrongTip, []]);
    send('release', spot(0, 0));
    sweep(circle('02.1', 1), 1);
    expect(marks()).toEqual(['PARAFUSO_ESPANADO']);
  });
  it('espanado só sai com o cortador, num corte curto', () => {
    game = { ...game, salvage: { ...game.salvage!, stripped: ['03.1'], marks: [{ part: 'peca.03', defect: 'PARAFUSO_ESPANADO' }] } };
    send('tap', spot(at('03.1').x, at('03.1').y));
    expect(said).toBe(t.strip.stripped);
    tool = 'cutter';
    const c = at('03.1');
    sweep(line({ x: c.x - 0.25, y: c.y }, { x: c.x + 0.25, y: c.y }), 0.5);
    expect([loose(), game.salvage!.stripped, marks()]).toEqual([['03.1'], [], ['PARAFUSO_ESPANADO']]);
  });
  it('no dedo, alcança a última linha: a ponta está na bancada, e o dedo, embaixo dela', () => {
    touch = true;
    open(6);
    tip = 'tri';
    game = extract(loosen(game, '23.1'), 'peca.23');
    const c = at('24.1'), low = under({ x: spot(c.x, c.y).x, y: spot(c.x, c.y).y + 16 });
    expect([low.y > 40 + 6 * 32, strip.hits(low.x, low.y)]).toEqual([true, true]);
    sweep(circle('24.1', 2.1), 2.5);
    expect([loose(), marks()]).toEqual([['23.1', '24.1'], []]);
  });
  it('interrupção do aparelho volta ao começo, sem erro', () => {
    sweep(circle('03.1', -1.5), 1.6, { end: false });
    strip.act({ type: 'cancel' });
    sweep(circle('03.1', -1), 1);
    expect([loose(), marks()]).toEqual([[], []]);
  });
});

describe('cortador', () => {
  beforeEach(() => { tool = 'cutter'; });
  const seam = (id: FixadorId) => { const f = OBJECTS[game.salvage!.object].fixadores.find((x) => x.id === id)!; return f.kind === 'seam' ? f.path : []; };
  const follow = (path: readonly P[]) => (k: number) => { const n = path.length - 1, i = Math.min(n - 1, Math.floor(k * n)), s = k * n - i; return spot(path[i].x + (path[i + 1].x - path[i].x) * s, path[i].y + (path[i + 1].y - path[i].y) * s); };
  it('segue a costura, reta ou torta', () => {
    open(3);
    sweep(follow(seam('09.1')), 2);
    expect([loose(), marks()]).toEqual([['09.1'], []]);
    open(2);
    sweep(follow(seam('08.1')), 2.2);
    expect([loose(), marks(), zoom]).toEqual([['08.1'], [], null]);
  });
  it('depressa ou desviando, risca', () => {
    open(3);
    sweep(follow(seam('09.1')), 0.3);
    expect([loose(), marks(), said]).toEqual([['09.1'], ['RISCO_CORTE'], t.strip.hurt.seam]);
    open(3);
    sweep(line({ x: 1, y: 0.6 }, { x: 3, y: 0.95 }), 2); // há um cano atrás: a folga é menor
    expect(marks()).toEqual(['RISCO_CORTE']);
  });
  it('começar pelo meio não vale; parar e continuar, sim', () => {
    open(3);
    sweep(line({ x: 2.4, y: 0.6 }, { x: 3, y: 0.6 }), 1);
    expect([loose(), said]).toEqual([[], t.strip.seamStart]);
    sweep(line({ x: 1, y: 0.6 }, { x: 2, y: 0.6 }), 1);
    sweep(line({ x: 2, y: 0.6 }, { x: 3, y: 0.6 }), 1);
    expect([loose(), marks()]).toEqual([['09.1'], []]);
  });
  it('o Cano antes da Célula queima, e a linha explica', () => {
    sweep(follow(seam('01.1')), 2);
    expect([loose(), marks(), said]).toEqual([['01.1'], ['RISCO_CORTE'], t.strip.why.HOT_BARREL]);
  });
});

describe('cortador no dedo: primeiro amplia', () => {
  beforeEach(() => { tool = 'cutter'; touch = true; open(3); });
  const seam = (id: FixadorId) => { const f = OBJECTS[game.salvage!.object].fixadores.find((x) => x.id === id)!; return f.kind === 'seam' ? f.path : []; };
  /** O dedo pousa em `from`, em pixels de arte da tela ampliada, e anda `path` a partir do segundo ponto dela, em blocos. */
  function cut(from: P, path: readonly P[], seconds: number, until = 1) {
    const n = path.length - 1, q = (k: number) => { const i = Math.min(n - 1, Math.floor(k * n)), s = k * n - i; return { x: from.x + 6 + (path[i].x + (path[i + 1].x - path[i].x) * s - path[0].x) * 32, y: from.y + (path[i].y + (path[i + 1].y - path[i].y) * s - path[0].y) * 32 }; };
    send('press', from);
    send('grab', from); // a folga do toque: o primeiro aviso já vem longe de onde o dedo pousou
    for (let ms = 0; ms <= seconds * 1000 * until; ms += 10) { now += 10; send('move', q(ms / (seconds * 1000))); strip.tick(now); }
    send('drop', q(until));
    send('release', q(until));
  }
  const tap = (id: FixadorId, dy = 0) => { const p = spot(at(id).x + 0.5, at(id).y + dy); send('press', p); send('tap', p); send('release', p); };

  it('tocar ou arrastar na linha amplia e não corta nada, nem com o mesmo dedo ainda na tela', () => {
    tap('09.1');
    expect([zoom, loose(), marks(), said]).toEqual(['09.1', [], [], t.strip.zoomed]);
    zoom = null;
    const p = spot(1.5, 0.6);
    send('press', p);
    send('grab', p);
    expect(zoom).toBe('09.1');
    for (let i = 0; i < 40; i++) { now += 10; send('move', { x: p.x + i * 3, y: p.y + i }); strip.tick(now); }
    expect(strip.scene(now).active).toMatchObject({ progress: 0, strain: 0 });
    send('drop', p); send('release', p);
    expect([loose(), marks(), zoom]).toEqual([[], [], '09.1']);
  });
  it('ampliada, corta igual com o dedo em qualquer lugar, até na borda de baixo', () => {
    for (const from of [{ x: 5, y: 80 }, { x: 5, y: 170 }, { x: 15, y: 30 }]) for (const [n, id] of [[3, '09.1'], [2, '08.1'], [5, '20.2'], [1, '01.1']] as [ObjectId, FixadorId][]) {
      open(n);
      if (id === '20.2') game = loosen(game, '20.1');
      if (id === '01.1') game = extract(loosen(loosen(game, '02.1'), '02.2'), 'peca.02');
      zoom = id;
      cut(from, seam(id), 2.2);
      expect([loose().includes(id), marks()], `${id} ${JSON.stringify(from)}`).toEqual([true, []]);
    }
  });
  it('soltar no meio não fecha nem marca; o dedo volta em outro lugar e segue de onde parou', () => {
    zoom = '09.1';
    cut({ x: 5, y: 80 }, seam('09.1'), 2, 0.5);
    expect([loose(), marks(), zoom]).toEqual([[], [], '09.1']);
    expect(strip.scene(now).active!.progress).toBeCloseTo(0.5, 1);
    cut({ x: 30, y: 150 }, [{ x: 2, y: 0.6 }, { x: 3.2, y: 0.6 }], 1.2);
    expect([loose(), marks()]).toEqual([['09.1'], []]);
  });
  it('depressa ou desviando, risca como antes', () => {
    zoom = '09.1';
    cut({ x: 5, y: 80 }, seam('09.1'), 0.3);
    expect([loose(), marks()]).toEqual([['09.1'], ['RISCO_CORTE']]);
    open(3);
    cut({ x: 5, y: 80 }, [{ x: 1, y: 0.6 }, { x: 3, y: 0.95 }], 2);
    expect(marks()).toEqual(['RISCO_CORTE']);
  });
  it('Esc fecha sem marcar e com o Cortador na mão', () => {
    zoom = '09.1';
    strip.act({ type: 'escape' });
    expect([zoom, tool, marks()]).toEqual([null, 'cutter', []]);
  });
  it('a cabeça espanada também amplia; longe da linha, não', () => {
    open(1);
    game = { ...game, salvage: { ...game.salvage!, stripped: ['03.1'], marks: [{ part: 'peca.03', defect: 'PARAFUSO_ESPANADO' }] } };
    send('tap', spot(at('03.1').x, at('03.1').y));
    expect(zoom).toBe('03.1');
    cut({ x: 20, y: 80 }, [{ x: 0, y: 0 }, { x: 0.6, y: 0 }], 0.6);
    expect(loose()).toEqual(['03.1']);
    zoom = null;
    send('tap', spot(3, 5));
    expect(zoom).toBeNull();
  });
  it('com o mouse, ou em Segurar, não amplia', () => {
    touch = false;
    tap('09.1');
    expect(zoom).toBeNull();
    [touch, steady] = [true, true];
    tap('09.1');
    expect(zoom).toBeNull();
  });
});

describe('pinça', () => {
  beforeEach(() => { tool = 'pliers'; });
  const tap = (id: FixadorId) => send('tap', spot(at(id).x, at(id).y));
  it('fio sai com um toque, na ordem da escola', () => {
    tap('04.3');
    expect([loose(), marks(), said]).toEqual([['04.3'], ['PONTA_CHAMUSCADA'], t.strip.why.EARTH]);
    open(1);
    for (const id of ['04.2', '04.1', '04.3'] as FixadorId[]) tap(id);
    expect([marks(), said]).toEqual([[], t.strip.free(t.parts['peca.04'])]);
  });
  it('núcleo: preso pelo parafuso, não sai; no frio sai limpo; no quente mancha', () => {
    const up = (seconds: number) => { const c = at('02.2'); sweep(line(c, { x: c.x, y: c.y - 1.6 }), seconds); };
    up(1.5);
    expect([loose(), said]).toEqual([[], t.strip.why.SCREW_FIRST]);
    game = loosen(game, '02.1');
    now = 0;
    up(1.8);
    expect([loose(), marks()]).toEqual([['02.1', '02.2'], []]);
    open(6);
    now = 2700;
    const c = at('23.1');
    sweep(line(c, { x: c.x, y: c.y - 1.5 }), 1);
    expect([loose(), marks(), said]).toEqual([['23.1'], ['MANCHA_TEMPERA'], t.strip.hurt.core]);
  });
});

describe('válvula', () => {
  beforeEach(() => { open(2); tool = 'wrench'; });
  it('girar até a faixa e esperar 0.8 s', () => {
    const turns = valveCenter(game, '06.1') * 2;
    sweep(circle('06.1', turns), 2, { end: false });
    wait(900);
    expect([loose(), marks()]).toEqual([['06.1'], []]);
  });
  it('largar antes dos 0.8 s não abre, mesmo dentro da faixa', () => {
    sweep(circle('06.1', valveCenter(game, '06.1') * 2), 2);
    expect([loose(), marks(), said]).toEqual([[], [], t.strip.valveMissed]);
  });
  it('soltar fora da faixa volta; passar do batente empena', () => {
    sweep(circle('06.1', 0.3), 1);
    expect([loose(), said]).toEqual([[], t.strip.valveMissed]);
    sweep(circle('06.1', 3), 2);
    expect([loose(), marks()]).toEqual([['06.1'], ['VALVULA_EMPENADA']]);
  });
});

describe('peça viva e crosta', () => {
  /** Vai e volta em cima da peça, `speed` blocos por segundo. */
  const rubbing = (x0: number, x1: number, y: (k: number) => number, speed: number, seconds: number) => (k: number) => { const d = (k * seconds * speed) % (2 * (x1 - x0)); return spot(x0 + Math.min(d, 2 * (x1 - x0) - d), y(k)); };
  it('afago calmo solta; esfregar depressa ou puxar fere', () => {
    for (touch of [false, true]) {
      open(4);
      sweep(rubbing(1.1, 1.9, () => 4.5, 1, 3), 3, { raw: true });
      expect([loose(), marks()]).toEqual([['15.1'], []]);
    }
    touch = false;
    open(4);
    sweep(rubbing(1.1, 1.9, () => 4.5, 5, 1), 1, { raw: true });
    expect(marks()).toEqual(['CICATRIZ_NECROSADA']);
    open(4);
    sweep(line({ x: 1.5, y: 4.5 }, { x: 1.5, y: 2 }), 2);
    expect(marks()).toEqual(['CICATRIZ_NECROSADA']);
  });
  const scrubbing = (passes: number, x0 = 1, x1 = 3, y0 = 4, y1 = 5) => rubbing(x0, x1, (k) => y0 + 0.1 + ((k * passes) % 1) * (y1 - y0 - 0.2), 8, 1.6);
  it('polir até brilhar limpa; insistir no mesmo canto risca', () => {
    open(5);
    tool = 'polish';
    for (let i = 0; i < 6 && !loose().length; i++) sweep(scrubbing(1), 1.6, { raw: true });
    expect([loose(), marks()]).toEqual([['19.1'], []]);
    open(5);
    for (let i = 0; i < 12 && !loose().length; i++) sweep(scrubbing(1, 1, 1.6), 1.6, { raw: true });
    expect(marks()).toEqual(['RISCO_LIXA']);
  });
  it('a crosta do tesouro sai sem prender nem soltar a peça', () => {
    tool = 'polish';
    for (let i = 0; i < 6 && !game.salvage!.polished; i++) sweep(scrubbing(1, 5, 7, 1, 2), 1.6, { raw: true });
    expect([game.salvage!.polished, loose(), marks(), said]).toEqual([true, [], [], t.strip.polished]);
  });
});

describe('mão', () => {
  it('peça presa diz pelo quê; solta, vai para a vaga', () => {
    sweep(line({ x: 1.5, y: 1.5 }, { x: 3, y: 4 }), 0.5);
    expect(said).toBe(t.strip.held(t.parts['peca.04'], t.strip.count.wire(3)));
    game = (['04.1', '04.2', '04.3'] as FixadorId[]).reduce((s, id) => loosen(s, id), game);
    expect(free(game, 'peca.04')).toBe(true);
    const from = spot(1.5, 1.5);
    send('grab', from); send('move', slot(7)); send('drop', slot(7));
    expect([game.salvage!.out, game.stock.map((o) => [o.peca.blueprint_id, o.slot]), said]).toEqual([['peca.04'], [['peca.04', 7]], t.game.bagged(t.parts['peca.04'])]);
  });
  it('com a mochila cheia, a peça solta fica no objeto, com aviso', () => {
    game = (['04.1', '04.2', '04.3'] as FixadorId[]).reduce((s, id) => loosen(s, id), game);
    while (game.stock.length < 36) game = receive(game, newPart('peca.12', `p${game.nextId}`));
    const before = game, from = spot(1.5, 1.5);
    send('grab', from); send('move', slot(7)); send('drop', slot(7));
    expect([game, said]).toEqual([before, t.game.full]);
  });
  it('tocar escolhe a peça do objeto; ferramenta errada diz qual serve', () => {
    send('tap', spot(3.5, 1.5));
    expect(selected).toBe('peca.02');
    send('hold', spot(3.5, 1.5));
    expect(selected).toBe('peca.02');
    send('tap', spot(3.5, 1.5));
    expect(selected).toBeNull(); // tocar de novo desmarca
    tool = 'cutter';
    send('tap', spot(at('04.1').x, at('04.1').y));
    expect(said).toBe(t.strip.needs.wire);
  });
});

describe('segurar em vez de arrastar', () => {
  beforeEach(() => { steady = true; });
  const hold = (id: FixadorId, ms: number) => { const p = spot(at(id).x, at(id).y); send('press', p); wait(ms); send('release', p); };
  it('cada gesto anda sozinho, e soltar na hora certa não marca', () => {
    tool = 'wrench';
    hold('03.1', 2200);
    game = loosen(loosen(game, '02.1'), '02.2');
    game = extract(game, 'peca.02');
    tool = 'cutter';
    hold('01.1', 2300);
    expect([loose(), marks()]).toEqual([['02.1', '02.2', '03.1', '01.1'].sort((a, b) => loose().indexOf(a as FixadorId) - loose().indexOf(b as FixadorId)), []]);
    open(2); tool = 'wrench';
    hold('06.1', (valveCenter(game, '06.1') / 0.25) * 1000);
    expect([loose(), marks()]).toEqual([['06.1'], []]);
    open(6); tool = 'pliers'; now = 0;
    hold('23.1', 1900);
    expect([loose(), marks()]).toEqual([['23.1'], []]);
    open(4); tool = 'hand';
    hold('15.1', 3000);
    expect([loose(), marks()]).toEqual([['15.1'], []]);
    open(5); tool = 'polish';
    hold('19.1', 2500);
    expect([loose(), marks()]).toEqual([['19.1'], []]);
  });
  it('soltar antes não solta; passar demais estoura', () => {
    tool = 'wrench';
    hold('03.1', 800);
    expect([loose(), marks()]).toEqual([[], []]);
    hold('03.1', 4000);
    expect(marks()).toEqual(['PARAFUSO_ESPANADO']);
  });
  it('toque curto na peça viva abre a etiqueta, e tocar na vaga leva a peça solta', () => {
    open(4);
    const p = spot(1.5, 4.5);
    send('press', p); send('tap', p); send('release', p);
    expect([selected, loose()]).toEqual(['peca.15', []]);
    game = loosen(game, '15.1'); // continua escolhida: tocar de novo a desmarcaria
    expect(strip.hits(slot(3).x, slot(3).y)).toBe(true);
    send('tap', slot(3));
    expect(game.stock.map((o) => o.slot)).toEqual([3]);
  });
});

it('os 6 objetos saem inteiros só com o motor na ordem da tabela', () => {
  for (const n of [1, 2, 3, 4, 5, 6] as ObjectId[]) {
    open(n);
    const order = n === 1 ? ['peca.02', 'peca.01', 'peca.03', 'peca.04'] : n === 6 ? ['peca.23', 'peca.24', 'peca.22', 'peca.21'] : partsOf(n);
    for (const part of order as PartId[]) {
      const ids = fixadoresOf(n, part).map((f) => f.id), first = trigger(game);
      for (const id of part === 'peca.21' ? (['21.1', '21.4', '21.2', '21.3'] as FixadorId[]) : ids.includes(first) ? [first, ...ids.filter((x) => x !== first)] : ids) game = loosen(game, id);
      expect(game.salvage!.marks).toEqual([]);
      strip.take(part);
    }
    expect([game.salvage, said]).toEqual([null, t.strip.finished(t.objects[n])]);
  }
});

describe('no Balcão, o objeto é do cliente', () => {
  it('nenhuma ferramenta solta, corta nem acalma nada, com ou sem "Segurar"', () => {
    for (const n of [1, 2, 3, 4, 5, 6] as ObjectId[]) for (steady of [false, true]) for (tool of ['hand', 'wrench', 'cutter', 'pliers', 'polish', 'lens'] as Tool[]) {
      open(n);
      side = 'counter';
      const before = game;
      for (const f of fixadoresOf(n)) { const p = spot(f.at.x, f.at.y); send('press', p); send('grab', p); send('move', { x: p.x + 20, y: p.y }); wait(200); send('drop', p); send('release', p); send('tap', p); }
      expect(game).toBe(before);
      expect(strip.busy()).toBe(false);
    }
  });
  it('ir ao Balcão e voltar não desfaz o parafuso girado pela metade', () => {
    const c = at('03.1'), mine = game;
    tool = 'wrench';
    sweep(line(c, { x: c.x, y: c.y - 2.1 }), 1.5);
    const half = strip.scene(now).turned.get('03.1');
    expect(half).toBeGreaterThan(0.3);
    side = 'counter';
    game = opened(3, 8);
    expect(strip.scene(now)).toMatchObject({ active: null, open: [] });
    expect(strip.scene(now).turned.size).toBe(0);
    side = 'strip';
    game = mine;
    expect(strip.scene(now).turned.get('03.1')).toBe(half);
  });
  it('tocar de novo desmarca, no objeto do cliente e na prateleira do Escritório', () => {
    side = 'counter';
    for (const want of ['peca.02', null]) { send('tap', spot(3.5, 1.5)); expect(selected).toBe(want); }
    game = { ...extract(['02.1', '02.2'].reduce((s, id) => loosen(s, id as FixadorId), game), 'peca.02'), salvage: null };
    side = 'office';
    for (const want of [game.stock[0].peca.id, null]) { send('tap', slot(game.stock[0].slot)); expect(selected).toBe(want); }
  });
  it('tocar mostra a peça, e a prateleira continua arrumável, mesmo passando por cima do objeto', () => {
    game = { ...extract(['02.1', '02.2'].reduce((s, id) => loosen(s, id as FixadorId), game), 'peca.02'), salvage: opened(2).salvage };
    side = 'counter';
    send('tap', spot(1.5, 2.5));
    expect(selected).toBe('peca.05');
    send('press', slot(0));
    send('grab', slot(0));
    send('move', spot(2, 2));
    send('move', slot(3));
    send('drop', slot(3));
    send('release', slot(3));
    expect([game.stock[0].slot, strip.busy()]).toEqual([3, false]);
  });
});

describe('a regra dos fios, com a Pinça na mão', () => {
  const rule = t.strip.order, after = (n: ObjectId, ...ids: string[]) => pliersRule((ids as FixadorId[]).reduce((s, id) => loosen(s, id), opened(n)));
  it('cada objeto diz a sua, do primeiro ao último fio', () => {
    expect([after(1), after(1, '04.1'), after(1, '04.1', '04.2')]).toEqual([rule.human, rule.human, rule.human]);
    expect([after(2), after(2, '07.2')]).toEqual([rule.alien, rule.alien]);
    expect([after(3), after(3, '10.1')]).toEqual([rule.drain, t.strip.hints.pliers]);
    expect([after(6), after(6, '21.1')]).toEqual([rule.pins, rule.pins]);
  });
  it('no Drone muda quando o gatilho sai; no Motor, quando a glândula se acalma', () => {
    const live = trigger(opened(4)), [dead, other] = ['16.1', '16.2', '16.3'].filter((id) => id !== live);
    expect([after(4), after(4, dead), after(4, live), after(4, live, dead), after(4, live, dead, other)]).toEqual([rule.pirate, rule.pirate, rule.pirateRest, rule.pirateRest, t.strip.hints.pliers]);
    expect([after(5), after(5, '18.1')]).toEqual([rule.nerve, rule.nerveCalm]);
  });
  it('sem fio nem pino, a do núcleo; sem nada, ou sem objeto, a dica de sempre', () => {
    expect(after(1, '04.1', '04.2', '04.3')).toBe(rule.core);
    expect(after(1, '04.1', '04.2', '04.3', '02.1', '02.2')).toBe(t.strip.hints.pliers);
    expect(pliersRule({ ...opened(1), salvage: null })).toBe(t.strip.hints.pliers);
  });
  it('o corte certo diz a regra enquanto a peça está presa; o errado diz o motivo', () => {
    const cut = (id: string) => { const p = at(id as FixadorId); send('tap', spot(p.x, p.y)); return said; };
    tool = 'pliers';
    expect([cut('04.1'), cut('04.2'), cut('04.3')]).toEqual([`${t.strip.done.wire} ${rule.human}`, `${t.strip.done.wire} ${rule.human}`, t.strip.free(t.parts['peca.04'])]);
    open(1);
    expect(cut('04.3')).toBe(t.strip.why.EARTH);
  });
  it('tocar no vazio repete a regra', () => { tool = 'pliers'; send('tap', spot(7.5, 5.5)); expect(said).toBe(rule.human); });
});
