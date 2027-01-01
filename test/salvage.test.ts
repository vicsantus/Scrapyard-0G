import { describe, expect, it } from 'vitest';
import { newPart } from '../src/engine/content/parts.ts';
import { fixadoresOf, OBJECTS, partOf, whole } from '../src/engine/content/objects.ts';
import { lay } from '../src/engine/sim/grid.ts';
import { bring, extract, faultOf, free, inside, inspect, locked, loosen, pirateLook, polish, strip, trigger, valveCenter } from '../src/engine/sim/salvage.ts';
import { newGame, switchOn } from '../src/engine/sim/worldState.ts';
import { AT, ATTRS, BENCH, type DefectId, type FixadorId, FIXADOR_IDS, type GameState, INSPECT, type Inspector, OBJECT_IDS, type ObjectId, type PartId, partsOf, type TesouroId } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { stream } from '../tools/arrangements.ts';
import { opened } from './helpers.ts';

const fresh = newGame('abc', 'Oficina', 12345);
/** A partida com o objeto `n` aberto, inteiro. */
const open = (n: ObjectId): GameState => opened(n, 2, fresh);
const peca = (n: number) => `peca.${String(n).padStart(2, '0')}` as PartId;
/** Solta tudo o que prende a peça, na ordem certa. */
function release(s: GameState, part: PartId): GameState {
  const { object } = s.salvage!, ids = fixadoresOf(object, part).map((f) => f.id), first = trigger(s);
  const order = ids.includes(first) ? [first, ...ids.filter((id) => id !== first)] : ids[0] === '21.1' ? (['21.1', '21.4', '21.2', '21.3'] as FixadorId[]) : ids;
  return order.reduce((now, id) => loosen(now, id), s);
}
/** A ordem em que as peças do objeto podem sair sem erro. */
const ORDER: Record<ObjectId, number[]> = { 1: [2, 1, 3, 4], 2: [5, 6, 7, 8], 3: [9, 10, 11, 12], 4: [13, 14, 15, 16], 5: [17, 18, 19, 20], 6: [23, 24, 22, 21] };
const marks = (s: GameState) => s.salvage!.marks.map((m) => `${m.part} ${m.defect}`);
const attr = (s: GameState, part: PartId, a: (typeof ATTRS)[number]) => inside(s, part).atributos_base[AT[a]];

describe('os objetos', () => {
  it('cada peça num lugar, sem sobrepor nem sair da bancada', () => {
    for (const n of OBJECT_IDS) {
      const { spots } = OBJECTS[n], cells = partsOf(n).flatMap((id) => lay({ peca: newPart(id, 'x'), grid_x: spots[id].x, grid_y: spots[id].y, rotacao_graus: 0 }).cells);
      expect(Object.keys(spots).sort()).toEqual([...partsOf(n)]);
      expect(new Set(cells.map((c) => `${c.x},${c.y}`)).size).toBe(cells.length);
      expect(cells.every((c) => c.x >= 0 && c.y >= 0 && c.x < BENCH.cols && c.y < BENCH.rows)).toBe(true);
    }
  });
  it('todo id de fixador existe uma vez, na peça dele, e toda peça tem algum', () => {
    expect(OBJECT_IDS.flatMap((n) => fixadoresOf(n).map((f) => f.id)).sort()).toEqual([...FIXADOR_IDS]);
    for (const n of OBJECT_IDS) for (const id of partsOf(n)) expect(fixadoresOf(n, id).length).toBeGreaterThan(0);
  });
  it('fixadores a 1 bloco ou mais um do outro, para o dedo acertar', () => {
    for (const n of OBJECT_IDS) for (const a of fixadoresOf(n)) for (const b of fixadoresOf(n)) {
      if (a.id >= b.id || (partOf(a.id) === partOf(b.id) && a.kind === 'living')) continue; // afagar é na peça toda, e vem antes
      expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y), `${a.id} e ${b.id}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('tirar as peças', () => {
  it('os 6 objetos rendem as 24 peças, sem marca, e cada um libera o próximo', () => {
    let s = fresh;
    expect([s.salvage?.object, s.opened, s.unlocked]).toEqual([1, 1, 1]);
    for (const n of OBJECT_IDS) {
      for (const p of ORDER[n]) {
        expect(extract(s, peca(p))).toBe(s); // presa não sai
        s = release(s, peca(p));
        expect([free(s, peca(p)), marks(s)]).toEqual([true, []]);
        s = extract(s, peca(p));
        expect(isGameState(s)).toBe(true);
      }
      expect([s.salvage, s.unlocked]).toEqual([null, Math.min(6, n + 1)]);
      if (n < 6) {
        s = bring({ ...s, queue: [whole((n + 1) as ObjectId, n + 1, true)] }, 0);
        expect([s.salvage!.object, s.salvage!.seed, s.queue]).toEqual([n + 1, n + 1, []]);
      }
    }
    expect(s.stock.map((o) => o.peca.blueprint_id).sort()).toEqual(Array.from({ length: 24 }, (_, i) => peca(i + 1)));
    expect(s.stock.every((o) => !o.peca.defeitos.length)).toBe(true);
  });
  it('traz da fila o objeto escolhido; com um aberto, ou fora da fila, nada', () => {
    const queue = [whole(1, 5), whole(2, 6)], s: GameState = { ...fresh, salvage: null, queue };
    expect(bring(s, 1)).toEqual({ ...s, salvage: queue[1], queue: [queue[0]] });
    expect(bring(s, 2)).toBe(s);
    const busy = { ...open(2), queue };
    expect(bring(busy, 0)).toBe(busy);
  });
  it('a peça vai para a vaga pedida, se estiver livre', () => {
    const s = extract(release(open(2), peca(5)), peca(5), 9), again = extract(release(s, peca(6)), peca(6), 9);
    expect(again.stock.map((o) => o.slot)).toEqual([9, 0]);
  });
});

describe('ordem', () => {
  const cases: [ObjectId, FixadorId[], string | null, DefectId | null, string?][] = [
    [1, ['02.2'], 'SCREW_FIRST', null],
    [1, ['01.1'], 'HOT_BARREL', 'RISCO_CORTE'],
    [1, ['04.3'], 'EARTH', 'PONTA_CHAMUSCADA'],
    [1, ['04.1', '04.3'], 'EARTH', 'PONTA_CHAMUSCADA'],
    [2, ['07.3'], 'AMBER', 'PONTA_CHAMUSCADA'],
    [3, ['10.2'], 'DRAIN', 'RISCO_LIXA'],
    [4, ['16.4'], 'JET', 'RISCO_CORTE'],
    [5, ['17.2'], 'AGITATED', 'CICATRIZ_NECROSADA'],
    [5, ['18.2'], 'AGITATED', 'CICATRIZ_NECROSADA'],
    [5, ['18.1', '18.4'], 'NERVE', 'PONTA_CHAMUSCADA'],
    [5, ['20.2'], 'PRESSURE', 'VALVULA_EMPENADA'],
    [6, ['21.1', '21.2'], 'PINS', 'RISCO_CORTE'],
    [6, ['24.1'], 'BARE_CORE', 'MANCHA_TEMPERA', 'peca.23'],
  ];
  it.each(cases)('objeto %i, %j: %s', (n, ids, why, defect, on) => {
    const before = ids.slice(0, -1).reduce((s, id) => loosen(s, id), open(n)), last = ids.at(-1)!, after = loosen(before, last);
    if (!defect) { expect([locked(before, last), after]).toEqual([why, before]); return; }
    expect([locked(before, last), faultOf(before, last)]).toEqual([null, { why, defect, part: on ?? partOf(last) }]);
    expect(marks(after)).toEqual([`${on ?? partOf(last)} ${defect}`]);
    expect(after.salvage!.loose).toContain(last); // sai mesmo assim
    expect(isGameState(after)).toBe(true);
  });
  it('na ordem certa ninguém reclama', () => {
    expect(faultOf(loosen(loosen(open(1), '04.1'), '04.2'), '04.3')).toBeNull();
    expect(faultOf(loosen(open(6), '21.3'), '21.2')).toBeNull();
  });
  it('dois pinos vizinhos são um erro só, não um por pino', () => {
    expect(marks((['21.1', '21.2', '21.3', '21.4'] as FixadorId[]).reduce((s, id) => loosen(s, id), open(6)))).toEqual(['peca.21 RISCO_CORTE']);
  });
  it('fio pirata: o gatilho muda de um objeto para o outro, é o mesmo ao recarregar, e a cor não o entrega', () => {
    const found = new Set<string>(), looks = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = opened(4, seed, fresh), id = trigger(s);
      expect(trigger(structuredClone(s))).toBe(id);
      found.add(id);
      looks.add(pirateLook(s, id));
      expect(new Set((['16.1', '16.2', '16.3'] as FixadorId[]).map((x) => pirateLook(s, x))).size).toBe(3);
      const other = (['16.1', '16.2', '16.3'] as FixadorId[]).find((x) => x !== id)!;
      expect(faultOf(s, other)).toEqual({ why: 'TRIGGER', defect: 'PONTA_CHAMUSCADA', part: 'peca.16' });
      expect(faultOf(loosen(s, id), other)).toBeNull();
    }
    expect([found.size, looks.size]).toEqual([3, 3]);
  });
  it('a faixa da válvula cabe no curso e muda com o objeto', () => {
    const centers = Array.from({ length: 30 }, (_, k) => valveCenter(opened(2, k + 1, fresh), '06.1'));
    expect(centers.every((c) => c >= 0.35 && c <= 0.85)).toBe(true);
    expect(new Set(centers).size).toBeGreaterThan(10);
  });
});

describe('erros', () => {
  it('parafuso espanado marca a peça uma vez e passa a ser do cortador', () => {
    const s = strip(open(1), '03.1');
    expect([marks(s), s.salvage!.stripped, s.salvage!.loose]).toEqual([['peca.03 PARAFUSO_ESPANADO'], ['03.1'], []]);
    expect(strip(s, '03.1')).toBe(s);
    const cut = loosen(s, '03.1', true); // cortar mal a cabeça não marca de novo
    expect([marks(cut), cut.salvage!.stripped, cut.salvage!.loose]).toEqual([['peca.03 PARAFUSO_ESPANADO'], [], ['03.1']]);
  });
  it.each<[ObjectId, FixadorId, DefectId]>([[2, '08.1', 'RISCO_CORTE'], [2, '06.1', 'VALVULA_EMPENADA'], [6, '23.1', 'MANCHA_TEMPERA'], [3, '12.1', 'CICATRIZ_NECROSADA'], [5, '19.1', 'RISCO_LIXA']])('objeto %i, %s malfeito: %s', (n, id, defect) =>
    expect(marks(loosen(open(n), id, true))).toEqual([`${partOf(id)} ${defect}`]));
  it('fora de ordem e malfeito ao mesmo tempo: um erro só', () => expect(marks(loosen(open(1), '01.1', true))).toEqual(['peca.01 RISCO_CORTE']));

  it('o efeito só mexe no que a peça já tem, e fica na faixa', () => {
    const hurt = (n: ObjectId, id: FixadorId) => loosen(open(n), id, true);
    expect([attr(hurt(2, '08.1'), 'peca.08', 'umidade'), attr(hurt(2, '08.1'), 'peca.08', 'fumaca')]).toEqual([85, 0]);
    expect(attr(hurt(2, '06.1'), 'peca.06', 'barulho')).toBe(90);
    expect(attr(hurt(6, '23.1'), 'peca.23', 'temp')).toBe(90);
    expect([attr(hurt(3, '12.1'), 'peca.12', 'vivo'), attr(hurt(3, '12.1'), 'peca.12', 'fedor')]).toEqual([21, 100]);
    expect(attr(loosen(open(2), '07.3'), 'peca.07', 'energia')).toBe(-66);
    expect(attr(strip(open(1), '03.1'), 'peca.03', 'vibracao')).toBe(45);
  });
  it('dois casos do catálogo: a Lâmpada perde 30% do Brilho, e a Placa solta mais radiação', () => {
    expect([attr(open(4), 'peca.14', 'brilho'), attr(strip(open(4), '14.1'), 'peca.14', 'brilho')]).toEqual([95, 67]);
    expect(attr(loosen(loosen(open(6), '21.1'), '21.2'), 'peca.21', 'radiacao')).toBe(75);
  });
  it('a peça nasce com as marcas, e elas pesam no preço', () => {
    const s = extract(loosen(open(2), '06.1', true), 'peca.06'), { peca } = s.stock[0];
    expect(peca.defeitos).toEqual(['VALVULA_EMPENADA']);
    expect(peca).toEqual({ ...inside(loosen(open(2), '06.1', true), 'peca.06'), id: peca.id });
  });
});

describe('tesouros', () => {
  const cases: [ObjectId, number, TesouroId, number, number][] = [[1, 1, 'LIGA_RARA', 60, 90], [2, 7, 'IA_PRESA', 120, 180], [4, 16, 'CONTRABANDO', 35, 53], [5, 18, 'SIMBIONTE', 120, 180], [6, 21, 'BRASAO', 130, 195]];
  const crusted = (n: ObjectId) => !!OBJECTS[n].treasure.crust;
  const ready = (n: ObjectId) => (n === 1 ? extract(release(open(1), 'peca.02'), 'peca.02') : open(n));
  it.each(cases)('objeto %i, peça %i: %s vale de %i a %i', (n, p, id, plain, rich) => {
    const part = peca(p), { tools } = OBJECTS[n].treasure, base = ready(n);
    for (const tool of tools) {
      let s = inspect(base, part, tool);
      expect(s).not.toBe(base);
      if (crusted(n)) { expect(inside(s, part).valor_base).toBe(plain); s = polish(s); }
      expect(inside(s, part)).toMatchObject({ valor_base: rich, tesouro: { id, revelado: true } });
      const out = extract(release(s, part), part).stock.at(-1)!.peca;
      expect(out).toMatchObject({ valor_base: rich, tesouro: { id, revelado: true } });
      expect(isGameState(extract(release(s, part), part))).toBe(true);
    }
    const missed = extract(release(crusted(n) ? polish(base) : base, part), part).stock.at(-1)!.peca; // ninguém confirmou
    expect([missed.valor_base, missed.tesouro]).toEqual([plain, undefined]);
  });
  it('polir antes ou depois de confirmar dá no mesmo; com defeito novo, o tesouro se perde', () => {
    const a = ready(1), one = polish(inspect(a, 'peca.01', 'lens')), other = inspect(polish(a), 'peca.01', 'scale');
    expect(inside(one, 'peca.01')).toEqual(inside(other, 'peca.01'));
    expect(inside(loosen(one, '01.1', true), 'peca.01')).toMatchObject({ valor_base: 60, defeitos: ['RISCO_CORTE'] });
    expect(inside(polish(inspect(a, 'peca.01', 'lens'), true), 'peca.01')).toMatchObject({ valor_base: 60, defeitos: ['RISCO_LIXA'] });
  });
  it('só a ferramenta certa, na peça certa, confirma', () => {
    for (const n of OBJECT_IDS) for (const part of partsOf(n)) for (const tool of INSPECT) {
      const s = open(n), { treasure } = OBJECTS[n], right = part === treasure.part && (treasure.tools as readonly Inspector[]).includes(tool);
      expect(inspect(s, part, tool) !== s, `${part} com ${tool}`).toBe(right);
    }
  });
  it('sem segredo, ferramenta e polidor não acham nada, e a peça é a comum, até o Compressor', () => {
    for (const n of OBJECT_IDS) {
      const s: GameState = { ...fresh, unlocked: 6, salvage: whole(n, 3, false) }, { part, tools } = OBJECTS[n].treasure;
      expect([inspect(s, part, tools[0]), polish(s)]).toEqual([s, s]);
      expect(inside(s, part, 'x')).toEqual(newPart(part, 'x'));
    }
  });
  it('a réplica vale metade sempre; a ferramenta só revela, e o laudo também', () => {
    const blind = extract(release(open(3), 'peca.10'), 'peca.10'), seen = extract(release(inspect(open(3), 'peca.10', 'lens'), 'peca.10'), 'peca.10');
    expect(blind.stock[0].peca).toMatchObject({ valor_base: 25, tesouro: { id: 'REPLICA', revelado: false } });
    expect(seen.stock[0].peca).toMatchObject({ valor_base: 25, tesouro: { id: 'REPLICA', revelado: true } });
    const on = (s: GameState) => {
      const [a, b] = [s.stock[0].peca.id, 'p99'], coil = { peca: { ...newPart('peca.04', b) }, place: 'bag' as const, slot: 9, day: 1, pinned: false };
      return { ...s, nextId: 100, stock: [...s.stock, coil], bench: [{ id: a, x: 0, y: 0, turns: 0 as const }, { id: b, x: 3, y: 0, turns: 0 as const }], joints: [{ peca_a_id: a, socket_a_id: 'L11', peca_b_id: b, socket_b_id: 'O00', tipo_acabamento: 'GAMBIARRA' as const }] };
    };
    const hidden = on(blind), known = on(seen);
    expect(switchOn(hidden)!.state.stock[0].peca.tesouro).toEqual({ id: 'REPLICA', revelado: true });
    expect(isGameState(switchOn(hidden)!.state)).toBe(true);
    expect(switchOn(known)!.state).toBe(known);
  });
});

it('300 desmontes sorteados: nenhuma peça some, duplica ou reprova no validador', () => {
  const rng = stream('salvage'), pick = <T,>(l: readonly T[]) => l[rng.nextInt(l.length)];
  let done = 0, scarred = 0, rich = 0;
  for (let k = 0; k < 300; k++) {
    let s = opened(pick(OBJECT_IDS), k + 1, fresh);
    const { object } = s.salvage!, parts = partsOf(object), ids = fixadoresOf(object).map((f) => f.id);
    for (let step = 0; step < 120 && s.salvage; step++) {
      const id = pick(ids), part = pick(parts), kind = rng.nextInt(10);
      s = kind < 4 ? loosen(s, id, rng.nextInt(12) === 0) : kind === 4 ? (rng.nextInt(6) ? s : strip(s, id)) : kind === 5 ? polish(s, rng.nextInt(6) === 0) : kind < 8 ? inspect(s, part, pick(INSPECT)) : extract(s, part, rng.nextInt(12));
      expect(isGameState(s)).toBe(true);
      expect(s.stock.length).toBe(s.salvage ? s.salvage.out.length : 4);
    }
    if (s.salvage) continue;
    done++;
    expect(s.stock.map((o) => o.peca.blueprint_id).sort()).toEqual([...parts]);
    if (s.stock.some((o) => o.peca.defeitos.length)) scarred++;
    if (s.stock.some((o) => o.peca.tesouro && o.peca.tesouro.id !== 'REPLICA')) rich++;
  }
  expect(Math.min(done, scarred, rich)).toBeGreaterThan(10); // o sorteio chega mesmo a cada caso
});
