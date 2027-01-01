import { describe, expect, it } from 'vitest';
import { OBJECTS } from '../src/engine/content/objects.ts';
import { extract, free, inspect, loosen, polish, strip, trigger } from '../src/engine/sim/salvage.ts';
import { drop, join, keep, newGame, pin, position, shelve, spin, switchOn, take, tear } from '../src/engine/sim/worldState.ts';
import { dismiss, limitOf, ringBell, sellTo } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { OBJECT_IDS, type FixadorId, type GameState, type ObjectId, type PartId, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { opened } from './helpers.ts';
import { attempt, BLANK, cleanMemory, graduated, judge, judgeLesson, learnedNow, LESSONS, type LessonId, lessonOf, placeFor, stepOf, STEPS, type Ui } from '../src/ui/hud/guide.ts';

const REST: Ui = { side: 'strip', tool: 'hand', tip: 'hex', report: false, shown: false };
const id = (g: GameState, part: PartId) => g.stock.find((o) => o.peca.blueprint_id === part)!.peca.id;
const put = (g: GameState, part: PartId, x: number, y: number, turns = 0) => { let hand = take(g, id(g, part))!; for (let i = 0; i < turns; i++) hand = spin(g, hand); return drop(g, hand, x, y); };
const weld = (g: GameState, finish: TipoAcabamento = 'SOLDA_LIMPA') => { const [c] = facingJoints(g.bench.map((b) => position(g, b))); return join(g, { id: c.peca_a_id, socket: c.socket_a_id }, { id: c.peca_b_id, socket: c.socket_b_id }, finish); };

const made = (g: GameState) => g.stock.find((o) => o.peca.blueprint_id === 'BAKED')!.peca.id;

/** O caminho certo: o que muda na tela ou na partida, em cada passo. */
const WAY: [number, Partial<Ui> | ((g: GameState) => GameState)][] = [
  [1, { side: 'strip' }], [1, { tool: 'wrench' }], [2, { tip: 'tri' }], [3, (g) => loosen(g, '02.1')], [4, { tool: 'pliers' }], [5, (g) => loosen(g, '02.2')], [6, { tool: 'hand' }], [6, (g) => extract(g, 'peca.02')],
  [7, { tool: 'cutter' }], [7, (g) => loosen(g, '01.1')], [8, { tool: 'hand' }], [8, (g) => extract(g, 'peca.01')],
  [9, { tool: 'pliers' }], [9, (g) => loosen(g, '04.1')], [9, (g) => loosen(g, '04.2')], [9, (g) => loosen(g, '04.3')], [10, { tool: 'hand' }], [10, (g) => extract(g, 'peca.04')],
  [11, { side: 'yard' }], [11, { side: 'build' }], [11, (g) => put(g, 'peca.04', 2, 2)], [11, (g) => put(g, 'peca.01', 3, 2)], [12, { tool: 'torch' }], [12, (g) => weld(g)], [13, { tool: 'hand', report: true }], [14, (g) => keep(g)],
  [15, { report: false, side: 'yard' }], [15, (g) => ringBell(g)], [16, { side: 'counter' }], [16, { shown: true }], [16, (g) => sellTo(g, made(g), limitOf(g, made(g))!, true).game], [17, (g) => closeDay(g)],
];
/** Anda pelo caminho até `stop` mudanças e devolve onde parou. */
function walk(stop = WAY.length) {
  let g = newGame('g', 'x', 7), ui: Ui = { ...REST, side: 'yard' };
  for (const [n, act] of WAY.slice(0, stop)) {
    const now = stepOf(g, ui)!;
    expect(now.n).toBe(n);
    if (typeof act === 'function') { const next = act(g), v = judge(g, next, now); expect(next, `passo ${n}`).not.toBe(g); expect([v.spoiled, v.game !== g], `passo ${n}`).toEqual([false, true]); g = v.game; } else {
      const knob = act.tool && act.tool !== 'hand' ? act.tool : act.tip ? 'tips' : act.side ? (act.side === 'yard' ? 'leave' : act.side) : act.report ? 'power' : act.shown ? null : ui.tool;
      expect([now.next, knob === null || now.may.includes(knob)], `passo ${n}`).toEqual([knob, true]);
      ui = { ...ui, ...act };
    }
    expect(isGameState(g)).toBe(true);
  }
  return { g, ui };
}

describe('guia', () => {
  it('os 17 passos, na ordem, até o dia 2', () => {
    const { g, ui } = walk();
    expect(WAY.map(([n]) => n).filter((n, i, l) => l.indexOf(n) === i)).toEqual(Array.from({ length: STEPS }, (_, i) => i + 1));
    expect(stepOf(g, ui)).toBeNull();
    expect([g.day, g.today.sold, g.stock.map((o) => o.peca.blueprint_id), graduated(g)]).toEqual([2, 0, ['peca.02'], true]);
    expect(g.money).toBe(150 + 199 - 40);
    expect(g.salvage!.out.length).toBe(3); // a Empunhadura fica para a pessoa
  });
  it('recarregar em qualquer ponto não perde nada, e dá para terminar', () => {
    for (let cut = 0; cut < WAY.length; cut++) {
      const { g } = walk(cut), back = stepOf(g, { ...REST, side: 'yard' })!;
      expect(back.n).toBeGreaterThanOrEqual(1);
      expect(back.n).toBeLessThanOrEqual(WAY[cut][0]);
      expect(WAY[cut][0] - back.n).toBeLessThanOrEqual(2); // só a ferramenta na mão, o lado, o laudo e a peça à mostra
    }
  });
  it('todo erro é recusado, e diz que voltou', () => {
    const wrong: [number, (g: GameState) => GameState][] = [[3, (g) => strip(g, '02.1')], [5, (g) => loosen(g, '02.2', true)], [9, (g) => loosen(g, '01.1', true)], [13, (g) => loosen(g, '04.3')], [23, (g) => weld(g, 'SOLDA_TORTA')], [23, (g) => weld(g, 'GAMBIARRA')]];
    for (const [cut, act] of wrong) { const { g, ui } = walk(cut), next = act(g); expect(next).not.toBe(g); expect(judge(g, next, stepOf(g, ui)!), `depois de ${cut}`).toEqual({ game: g, spoiled: true }); }
  });
  it('o que o passo não pede não acontece, sem parecer erro', () => {
    const other: [number, (g: GameState) => GameState][] = [[3, (g) => loosen(g, '03.1')], [3, (g) => loosen(g, '04.3')], [1, (g) => polish(g)], [1, (g) => inspect(g, 'peca.01', 'lens')], [9, (g) => shelve(g, id(g, 'peca.02'), 9)], [20, (g) => put(g, 'peca.02', 0, 0)], [20, (g) => pin(g, id(g, 'peca.04'))], [24, (g) => tear(g, id(g, 'peca.04'))], [24, (g) => keep(g)]];
    // Com segredo, como a Pistola de um save antigo: na do programa do governo, polir e inspecionar já não mudam nada.
    for (const [cut, act] of other) { const { g: plain, ui } = walk(cut), g = { ...plain, salvage: { ...plain.salvage!, secret: true } }, next = act(g); expect(next, `depois de ${cut}`).not.toBe(g); expect(judge(g, next, stepOf(g, ui)!), `depois de ${cut}`).toEqual({ game: g, spoiled: false }); }
  });
  it('no Balcão: pedir demais ele perdoa, dispensar não vale, e só a criação se vende', () => {
    const { g, ui } = walk(30), now = stepOf(g, ui)!, high = sellTo(g, made(g), 9000, true), cell = id(g, 'peca.02');
    expect([now.text, high.face, high.game.client!.round]).toEqual(['offer', 'angry', 1]);
    expect(judge(g, high.game, now)).toEqual({ game: g, spoiled: true });
    for (const next of [dismiss(g), sellTo(g, cell, 1, true).game, closeDay(g)]) { expect(next).not.toBe(g); expect(judge(g, next, now)).toEqual({ game: g, spoiled: false }); }
  });
  it('fora do Balcão, manda voltar a ele, antes e depois da venda', () => {
    const { g, ui } = walk(30), sold = walk(31).g;
    expect([stepOf(g, { ...ui, side: 'strip' })!, stepOf(sold, { ...ui, side: 'strip' })!].map((s) => [s.n, s.text, s.next])).toEqual([[16, 'leave', 'leave'], [17, 'leave', 'leave']]);
  });
  it('partida de antes do Balcão, sem visita no dia 1: o guia acaba no laudo', () => {
    const { g, ui } = walk(26), old = { ...g, visits: [] };
    expect([stepOf(g, ui)!.n, stepOf(old, ui), graduated(old), graduated(walk(22).g)]).toEqual([15, null, true, false]);
  });
  it('a peça vai para a primeira vaga, mesmo solta lá embaixo, onde está o cartão', () => {
    const { g, ui } = walk(7), v = judge(g, extract(g, 'peca.02', 17), stepOf(g, ui)!);
    expect(v.game.stock.map((o) => o.slot)).toEqual([0]);
  });
  it('Bobina e Cano em todo encaixe: o guia aceita, a criação acende a reação, e a casa marcada sempre encaixa', () => {
    const { g, ui } = walk(20);
    let seen = 0;
    for (let turns = 0; turns < 4; turns++) for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) {
      const one = put(g, 'peca.04', x, y, turns);
      if (one === g) continue;
      const spot = placeFor(one);
      if (spot.length) { const two = put(one, 'peca.01', Math.min(...spot.map((c) => c.x)), Math.min(...spot.map((c) => c.y))); expect(stepOf(two, ui)!.n, `${x} ${y} ${turns}`).toBe(12); }
      if (x !== 3 || y !== 2) continue;
      for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
        const two = put(one, 'peca.01', i, j, k);
        if (two === one || stepOf(two, ui)!.n !== 12) continue;
        const v = judge(two, weld(two), stepOf(two, { ...ui, tool: 'torch' })!), on = switchOn(v.game)!;
        expect([v.spoiled, on.result.falha, on.result.reacoes_ativas.map((r) => r.reacao_id)]).toEqual([false, null, ['R12']]);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
  it('no pátio só se abre a estação do passo; o sino espera o cliente chegar, e o painel aberto antes já atende', () => {
    const { g } = walk(28), yard: Ui = { ...REST, side: 'yard' };
    expect([stepOf(newGame('g', 'x', 7), yard)!, stepOf(g, { ...yard, coming: true })!, stepOf(g, yard)!, stepOf(g, { ...REST, side: 'counter', coming: true })!].map((s) => [s.n, s.text, s.may])).toEqual([[1, 'go', ['strip']], [15, 'coming', ['counter']], [16, 'go', ['counter']], [16, 'show', []]]);
    const away = attempt(g, dismiss, yard, true, []);
    expect([away.game, away.spoiled]).toEqual([g, false]);
  });
  it('partida que saiu do caminho não tem passo', () => { expect([stepOf({ ...newGame('g', 'x', 1), salvage: null }, REST), stepOf(opened(2), REST)]).toEqual([null, null]); });
});

describe('lições', () => {
  const open = (n: ObjectId): GameState => opened(n), all = (g: GameState) => [...new Set((['hand', 'wrench', 'polish', 'cutter', 'pliers', 'lens'] as const).map((tool) => lessonOf(g, { ...REST, tool }, [])?.id))];
  it('cada objeto traz as dele, e a Pistola nenhuma', () => {
    expect(OBJECT_IDS.map((n) => all(open(n)).filter(Boolean).sort())).toEqual([[], ['alien', 'inspect', 'valve'], ['inspect', 'pipe'], ['inspect', 'pirate', 'valve'], ['crust', 'inspect', 'nerve', 'valve'], ['inspect', 'pins', 'valve']]);
    const learned: LessonId[] = ['inspect'];
    expect(OBJECT_IDS.map((n) => lessonOf(open(n), REST, learned)?.id ?? null)).toEqual([null, 'valve', 'pipe', 'valve', 'valve', 'valve']);
    expect(lessonOf(open(3), REST, ['inspect', 'pipe'])!.id).toBe('living');
  });
  it('errar o gesto da lição não marca; aprendido, marca; e outro gesto marca sempre', () => {
    const cases: [ObjectId, LessonId, FixadorId[], (g: GameState) => GameState][] = [[2, 'valve', [], (g) => loosen(g, '06.1', true)], [2, 'alien', [], (g) => loosen(g, '07.3')], [3, 'pipe', [], (g) => loosen(g, '09.1', true)], [3, 'living', [], (g) => loosen(g, '12.1', true)], [5, 'crust', [], (g) => loosen(g, '19.1', true)], [5, 'nerve', ['18.1'], (g) => loosen(g, '18.4')], [6, 'pins', ['21.1'], (g) => loosen(g, '21.2')]];
    for (const [n, lesson, before, act] of cases) {
      const g = before.reduce((s, f) => loosen(s, f), open(n)), next = act(g);
      expect(next.salvage!.marks.length, lesson).toBe(1);
      expect(judgeLesson(g, next, []), lesson).toEqual({ game: g, spoiled: true });
      expect(judgeLesson(g, next, [lesson]).game, lesson).toBe(next);
    }
    const drone = open(4), bad = (['16.1', '16.2', '16.3'] as FixadorId[]).find((f) => f !== trigger(drone))!;
    expect(judgeLesson(drone, loosen(drone, bad), []).spoiled).toBe(true);
    const radio = open(2);
    expect(judgeLesson(radio, strip(radio, '05.1'), []).game.salvage!.marks.length).toBe(1);
  });
  it('some depois do primeiro acerto, em todos os fixadores dela', () => {
    let g = open(2), learned: LessonId[] = [];
    const go = (f: FixadorId) => { const next = loosen(g, f); learned = [...learned, ...learnedNow(g, next, learned)]; g = next; };
    go('07.1'); go('07.2');
    expect(learned).toEqual([]);
    go('07.3'); go('06.1');
    expect(learned).toEqual(['alien', 'valve']);
    expect(lessonOf(g, { ...REST, tool: 'pliers' }, learned)!.id).toBe('inspect');
    expect(lessonOf(g, REST, LESSONS)).toBeNull();
  });
  it('desmontar tudo certo aprende todas, menos as que não são de um fixador', () => {
    let learned: LessonId[] = [];
    for (const n of OBJECT_IDS) {
      let g = open(n);
      const first = trigger(g), ids = OBJECTS[n].fixadores.map((f) => f.id), order = n === 6 ? ['21.1', '21.4', '21.2', '21.3', '22.1', '23.1'] as FixadorId[] : ids.includes(first) ? [first, ...ids.filter((f) => f !== first)] : ids.filter((f) => f !== '01.1');
      for (const f of order) { const next = loosen(g, f); expect(judgeLesson(g, next, learned).spoiled, f).toBe(false); learned = [...learned, ...learnedNow(g, next, learned)]; g = next; if (free(g, `peca.${f.slice(0, 2)}` as PartId)) g = extract(g, `peca.${f.slice(0, 2)}` as PartId); if (!g.salvage) break; }
    }
    expect([...learned].sort()).toEqual(LESSONS.filter((l) => !['inspect', 'bag', 'scrap'].includes(l)).sort());
  });
  it('a memória estragada volta ao começo, campo a campo', () => {
    expect([null, 3, { learned: 'x' }].map(cleanMemory)).toEqual([BLANK, BLANK, BLANK]);
    expect(cleanMemory({ game: 'a', seen: true, learned: ['valve', 'inventada'] })).toEqual({ game: 'a', seen: true, learned: ['valve'] });
  });
});
