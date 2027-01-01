import { describe, expect, it } from 'vitest';
import { cyrb128, Sfc32Stream } from '../src/engine/rng/prng.ts';
import { lay } from '../src/engine/sim/grid.ts';
import { assembly, drop, group, isFull, join, keep, loose, move, newGame, pin, receive, shelve, snap, spin, store, stored, stow, switchOn, take, tear, untie } from '../src/engine/sim/worldState.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { seams, WELD } from '../src/engine/sim/weld.ts';
import type { GameState, TipoAcabamento } from '../src/engine/types/schema.ts';
import { isGameState } from '../src/persistence/migrations/validator.ts';
import { stream } from '../tools/arrangements.ts';
import { stocked } from './helpers.ts';

const fresh = stocked('abc', 'Oficina 1', 12345);
const p = (n: number) => `p${n}`;
/** Põe a peça de catálogo `n` na bancada, já girada. */
function put(s: GameState, n: number, x: number, y: number, turns = 0): GameState {
  let hand = take(s, p(n))!;
  for (let i = 0; i < turns; i++) hand = spin(s, hand);
  const next = drop(s, hand, x, y);
  expect(next, `peça ${n} em ${x},${y}`).not.toBe(s);
  return next;
}
const where = (s: GameState, n: number) => { const b = s.bench.find((q) => q.id === p(n)); return b && [b.x, b.y, b.turns]; };
const weld = (s: GameState, a: [number, string], b: [number, string], finish: TipoAcabamento = 'SOLDA_LIMPA') => {
  const next = join(s, { id: p(a[0]), socket: a[1] }, { id: p(b[0]), socket: b[1] }, finish);
  expect(next).not.toBe(s);
  return next;
};
const defects = (s: GameState, n: number) => s.stock.find((o) => o.peca.id === p(n))!.peca.defeitos;
/** A Lanterna do catálogo: 14, 18 e 11 em fila, como em `npm run ligar -- 11 14 18`. */
function lantern(finish: TipoAcabamento = 'SOLDA_LIMPA') {
  let s = put(put(put(fresh, 18, 3, 2), 11, 4, 2), 14, 2, 2, 3);
  s = weld(s, [18, 'L00'], [11, 'O00'], finish);
  return weld(s, [14, 'S00'], [18, 'O00'], finish);
}

describe('partida nova', () => {
  it('nasce no dia 1, com o sorteio do mundo pela chave v1|world|<semente>', () => {
    const fresh = newGame('abc', 'Oficina 1', 12345);
    expect(fresh).toMatchObject({ id: 'abc', name: 'Oficina 1', worldSeed: 12345, day: 1, bench: [], joints: [] });
    expect(fresh.world).toEqual(Sfc32Stream.fromDomain('v1|world|12345').snapshot());
    expect(fresh.world).not.toEqual(cyrb128('v1|world|12345')); // já aquecido
  });
  it('a prateleira começa vazia, e a Pistola espera na bancada', () =>
    expect(newGame('abc', 'x', 1)).toMatchObject({ stock: [], nextId: 1, opened: 1, unlocked: 1, salvage: { object: 1, seed: 1, secret: false, loose: [], out: [] } }));
  it('150 créditos, sem dívida, e o Contrabandista esperando o sino', () =>
    expect(newGame('abc', 'x', 1)).toMatchObject({ money: 150, debt: 0, client: null, queue: [], met: [], sales: [], lineageLedger: [], visits: [{ client: 'contrabandista', kind: 'buy', round: 0, mood: 100, usedTools: [] }] }));
});

describe('pôr, mover e girar', () => {
  it('fora da grade ou por cima de outra, nada muda', () => {
    const s = put(fresh, 8, 0, 0); // 2×2
    expect(drop(s, take(s, p(8))!, 7, 0)).toBe(s);
    expect(drop(s, take(s, p(8))!, 0, -1)).toBe(s);
    expect(drop(s, take(s, p(2))!, 1, 1)).toBe(s);
    expect(where(drop(s, take(s, p(8))!, 1, 0), 8)).toEqual([1, 0, 0]); // por cima dela mesma pode
    expect(drop(s, take(s, p(8))!, 0, 0)).toBe(s); // mesmo lugar: nada a gravar
  });
  it('a peça continua na prateleira do jogador, com a vaga dela', () => {
    const s = put(fresh, 8, 0, 0);
    expect(s.stock).toEqual(fresh.stock);
    expect(shelve(s, p(8))).toEqual(fresh);
  });
  it('peça travada não sai da prateleira; na bancada não se trava', () => {
    const s = pin(fresh, p(2));
    expect(take(s, p(2))).toBeNull();
    expect(take(pin(s, p(2)), p(2))).not.toBeNull();
    const placed = put(fresh, 2, 0, 0);
    expect(pin(placed, p(2))).toBe(placed);
  });
  it('4 giros voltam ao começo', () => {
    const s = put(fresh, 1, 2, 2), hand = take(s, p(1))!;
    expect(spin(s, hand)[0].turns).toBe(1);
    expect(spin(s, spin(s, spin(s, spin(s, hand))))).toEqual(hand);
  });
  it('peças presas andam e giram em bloco, com qualquer junta', () => {
    for (const finish of ['SOLDA_LIMPA', 'GAMBIARRA'] as const) {
      const s = lantern(finish);
      expect(group(s, p(14)).sort()).toEqual([p(11), p(14), p(18)]);
      const moved = drop(s, take(s, p(18))!, 0, 5);
      expect([where(moved, 14), where(moved, 18), where(moved, 11)]).toEqual([[0, 5, 3], [1, 5, 0], [2, 5, 0]]);
      const turned = drop(s, spin(s, take(s, p(18))!), 6, 1);
      expect([where(turned, 14), where(turned, 18), where(turned, 11)]).toEqual([[6, 1, 0], [6, 2, 1], [6, 3, 1]]);
      expect(turned.joints).toBe(s.joints);
      expect(drop(s, take(s, p(18))!, 6, 0)).toBe(s); // a ponta sairia da grade
    }
  });
  it('o arame mantém o comprimento quando o bloco gira', () => {
    let s = weld(put(put(fresh, 2, 0, 0), 5, 3, 1), [2, 'L00'], [5, 'N00'], 'GAMBIARRA');
    const pull = (g: GameState) => { const l = assembly(g).pecas_posicionadas.map(lay); return l.map((x) => x.cells.length); };
    s = drop(s, spin(s, take(s, p(2))!), 0, 0);
    expect(pull(s)).toEqual([1, 2]);
    expect(join(tear(s, p(2)), { id: p(2), socket: 'L00' }, { id: p(5), socket: 'N00' }, 'GAMBIARRA').joints).toHaveLength(1); // continua ao alcance
  });
});

describe('ímã', () => {
  const s = put(fresh, 18, 3, 2);
  it('puxa até 0.8 bloco para ficar frente a frente', () => {
    const hand = take(s, p(11))!;
    expect(snap(s, hand, 4.7, 2.3)).toMatchObject([{ x: 4, y: 2 }]);
    expect(snap(s, hand, 5.0, 2.0)).toMatchObject([{ x: 5, y: 2 }]); // a 1 bloco já não puxa
  });
  it('sem socket por perto, vale a casa mais próxima; sem lugar, nada', () => {
    expect(snap(s, take(s, p(11))!, 6.4, 4.4)).toMatchObject([{ x: 6, y: 4 }]);
    expect(snap(s, take(s, p(11))!, 9, 2)).toBeNull();
    expect(snap(s, take(s, p(3))!, 3.1, 1.9)).toBeNull(); // 1×2 em cima da 18
  });
  it('no empate, energia puxa energia', () => {
    // Entre a 18 (energia no lado leste) e a 6 (comum no lado oeste, girada), a 0.5 das duas.
    const between = put(put(fresh, 18, 0, 0), 20, 3, 0);
    expect(snap(between, take(between, p(2))!, 1.5, 0)).toMatchObject([{ x: 1 }]);
  });
});

describe('juntas', () => {
  it('recusa socket ocupado, a própria peça, longe demais e peça fora da bancada', () => {
    const s = weld(put(put(fresh, 2, 0, 0), 4, 1, 0), [2, 'L00'], [4, 'O00']);
    const bad = (a: [number, string], b: [number, string], f: TipoAcabamento = 'GAMBIARRA') => join(s, { id: p(a[0]), socket: a[1] }, { id: p(b[0]), socket: b[1] }, f);
    expect(bad([2, 'L00'], [4, 'L00'])).toBe(s);
    expect(bad([2, 'O00'], [2, 'L00'])).toBe(s);
    expect(bad([2, 'O00'], [9, 'O00'])).toBe(s);
    expect(bad([2, 'N99'], [4, 'L00'])).toBe(s);
    const far = put(s, 11, 4, 0);
    expect(join(far, { id: p(4), socket: 'L00' }, { id: p(11), socket: 'O00' }, 'SOLDA_LIMPA').joints).toHaveLength(2); // 2 blocos
    const farther = put(s, 11, 5, 0);
    expect(join(farther, { id: p(4), socket: 'L00' }, { id: p(11), socket: 'O00' }, 'SOLDA_LIMPA')).toBe(farther);
    expect(join(farther, { id: p(4), socket: 'L00' }, { id: p(11), socket: 'O00' }, 'GAMBIARRA').joints).toHaveLength(2);
    expect(WELD.reach).toBeLessThan(WELD.wire);
  });
  it('arrancar marca as duas peças, uma vez por solda, e só elas', () => {
    const s = tear(lantern(), p(14));
    expect([defects(s, 14), defects(s, 18), defects(s, 11)]).toEqual([['SOLDA_TORTA'], ['SOLDA_TORTA'], []]);
    expect(s.joints).toHaveLength(1);
    const middle = tear(lantern(), p(18));
    expect([defects(middle, 14), defects(middle, 18), defects(middle, 11)]).toEqual([['SOLDA_TORTA'], ['SOLDA_TORTA', 'SOLDA_TORTA'], ['SOLDA_TORTA']]);
  });
  it('tirar fita não marca, nem mexe na solda vizinha', () => {
    let s = put(put(put(fresh, 18, 3, 2), 11, 4, 2), 14, 2, 2, 3);
    s = weld(weld(s, [18, 'L00'], [11, 'O00']), [14, 'S00'], [18, 'O00'], 'GAMBIARRA');
    const off = untie(s, s.joints[1]);
    expect([off.joints, defects(off, 14), defects(off, 18)]).toEqual([[s.joints[0]], [], []]);
    expect(untie(s, s.joints[0])).toBe(s); // solda não sai com o remendo
    expect(tear(lantern('GAMBIARRA'), p(18)).stock).toEqual(fresh.stock);
  });
  it('peça presa não vai para a prateleira', () => {
    const s = lantern();
    expect(shelve(s, p(14))).toBe(s);
  });
});

describe('prateleira', () => {
  it('muda de vaga, e em vaga ocupada troca as duas', () => {
    const slot = (s: GameState, n: number) => s.stock.find((o) => o.peca.id === p(n))!.slot;
    expect(slot(shelve(fresh, p(1), 30), 1)).toBe(30);
    const swapped = shelve(fresh, p(1), 4);
    expect([slot(swapped, 1), slot(swapped, 5)]).toEqual([4, 0]);
    expect(shelve(fresh, p(1), 0)).toBe(fresh);
  });
});

describe('ligar', () => {
  it('pede 2 peças ou mais, todas presas, e diz quais estão soltas', () => {
    expect(loose(fresh)).toEqual([]);
    expect(switchOn(fresh)).toBeNull();
    const one = put(fresh, 2, 0, 0);
    expect([loose(one), switchOn(one)]).toEqual([[p(2)], null]);
    const extra = put(lantern(), 20, 0, 0);
    expect([loose(extra), switchOn(extra)]).toEqual([[p(20)], null]);
    expect(loose(lantern())).toEqual([]);
  });
  it('estável não mexe em nada; guardar troca as 3 peças pela criação', () => {
    const s = lantern(), { state, result } = switchOn(s)!;
    expect(state).toBe(s);
    expect(result).toMatchObject({ status_simulacao: 'ESTAVEL', ticks_ate_resolucao: 9 });
    expect(result.historico_reacoes).toHaveLength(9);
    expect(result.historico_reacoes.at(-1)).toEqual(result.reacoes_ativas);
    const kept = keep(s);
    expect([kept.bench, kept.joints, kept.stock.length]).toEqual([[], [], 22]);
    const made = kept.stock.at(-1)!;
    expect(made).toMatchObject({ slot: 10, day: 1, pinned: false }); // a primeira vaga livre é a da 11
    expect(made.peca).toEqual({ ...result.peca, id: made.peca.id });
    expect(kept.lineageLedger).toEqual([{ id: made.peca.id, kind: 'BAKED', name: made.peca.nome, day: 1, origin: 'ORIG_COLONIA', parents: ['peca.11', 'peca.14', 'peca.18'] }]);
    expect(made.peca.pecas_consumidas_resumo).toEqual([11, 14, 18].map((n) => ({ nome: { tipo: 'chave', chave: `peca.${n}` }, origem_principal: n === 11 ? 'ORIG_CORP' : 'ORIG_COLONIA' })));
  });
  it('a criação entra em outra criação', () => {
    const s = keep(lantern()), id = s.stock.at(-1)!.peca.id, hand = take(s, id)!;
    let next = put(drop(s, hand, 0, 0), 4, 0, 3);
    const made = next.stock.find((o) => o.peca.id === id)!.peca, side = made.sockets_locais.find((x) => x.direcao === 'O')!;
    next = join(next, { id, socket: side.socket_id }, { id: p(4), socket: 'O00' }, 'GAMBIARRA');
    const { result } = switchOn(next)!;
    expect(result.falha).toBeNull();
    expect(result.peca.linhagem.total_pecas_ancestrais).toBe(4);
    expect(keep(next).lineageLedger.at(-1)!.parents).toEqual(['peca.04', id]);
  });
  it('fusão: as absorvidas viram uma peça, as que escaparam ficam na bancada sem juntas', () => {
    // Serpentina molhada soldada na célula dá curto (R17); a empunhadura escapa.
    let s = put(put(fresh, 9, 0, 0), 2, 2, 0);
    s = weld(s, [9, 'L10'], [2, 'O00']);
    s = weld(put(s, 3, 3, 3), [2, 'L00'], [3, 'N00'], 'GAMBIARRA');
    const { state, result } = switchOn(s)!;
    expect(result.status_simulacao).toBe('FALHA_FUSAO');
    expect(state.joints).toEqual([]);
    expect(state.bench).toEqual(s.bench.filter((b) => result.soltas.some((q) => q.id === b.id)));
    expect(state.stock).toHaveLength(24 - (3 - result.soltas.length) + 1);
    const fused = state.stock.at(-1)!;
    expect(fused.peca).toMatchObject({ blueprint_id: 'FUSED', eh_fundida: true });
    expect(state.lineageLedger).toMatchObject([{ id: fused.peca.id, kind: 'FUSED', anomaly: 'ANOM_CURTO' }]);
    expect(isGameState(state)).toBe(true);
    // e serve de peça em outra
    const again = join(drop(put(state.bench.reduce((now, b) => shelve(now, b.id), state), 21, 0, 4), take(state, fused.peca.id)!, 0, 2), { id: fused.peca.id, socket: 'O00' }, { id: p(21), socket: 'O00' }, 'GAMBIARRA');
    expect(switchOn(again)!.result.peca.linhagem.qtd_fusoes_anomalas).toBeGreaterThan(0);
  });
});

it('300 sequências sorteadas: nenhuma peça some, duplica, sobrepõe ou reprova no validador', () => {
  const rng = stream('hands'), pick = <T,>(l: readonly T[]) => l[rng.nextInt(l.length)];
  let on = 0, fused = 0;
  for (let k = 0; k < 300; k++) {
    let s = fresh;
    for (let step = 0; step < 40; step++) {
      const before = s, sources = s.stock.reduce((n, o) => n + o.peca.linhagem.total_pecas_ancestrais, 0), o = pick(s.stock), kind = rng.nextInt(12);
      if (kind < 5) {
        let hand = s.bench.length < 4 || s.bench.some((b) => b.id === o.peca.id) ? take(s, o.peca.id) : null;
        for (let i = rng.nextInt(4); hand && i > 0; i--) hand = spin(s, hand);
        const spot = hand && snap(s, hand, rng.nextInt(80) / 10, rng.nextInt(60) / 10);
        if (spot) s = drop(s, spot, Math.min(...spot.map((b) => b.x)), Math.min(...spot.map((b) => b.y)));
      } else if (kind < 9 && s.bench.length > 1) {
        const [a, b] = [pick(s.bench).id, pick(s.bench).id].map((id) => ({ id, socket: pick(s.stock.find((x) => x.peca.id === id)!.peca.sockets_locais).socket_id }));
        const near = seams(assembly(s), WELD.wire), seam = rng.nextInt(3) && near.length ? pick(near) : { a, b };
        s = join(s, seam.a, seam.b, pick(['SOLDA_LIMPA', 'SOLDA_TORTA', 'GAMBIARRA'] as const));
      } else if (kind === 9) s = pick([() => shelve(s, o.peca.id, rng.nextInt(40)), () => tear(s, o.peca.id), () => pin(s, o.peca.id)])();
      else if (kind === 10) s = switchOn(s) ? (on++, keep(s)) : s;
      else if (switchOn(s)) { s = switchOn(s)!.state; if (s !== before) fused++; }
      expect(isGameState(s)).toBe(true);
      expect(s.stock.reduce((n, x) => n + x.peca.linhagem.total_pecas_ancestrais, 0)).toBe(sources);
      const cells = assembly(s).pecas_posicionadas.flatMap((q) => lay(q).cells.map((c) => `${c.x},${c.y}`));
      expect(new Set(cells).size).toBe(cells.length);
    }
  }
  expect(Math.min(on, fused)).toBeGreaterThan(20); // o sorteio chega mesmo a ligar
});

describe('mochila e prateleira', () => {
  const s = stocked('g', 'x', 1), bag = (g: GameState) => stored(g, 'bag').length, fill = (g: GameState) => { while (!isFull(g)) g = receive(g, newPart('peca.12', `p${g.nextId}`)); return g; };
  it('a mochila leva 36; cheia, não recebe; a prateleira não tem fim', () => {
    const full = fill(s);
    expect([bag(full), receive(full, newPart('peca.12', `p${full.nextId}`)) === full]).toEqual([36, true]);
    const two = fill(stow(full));
    expect([bag(two), stored(two, 'shelf').length, isGameState(two)]).toEqual([36, 36, true]);
    expect([move(two, 'p1', 'bag') === two, store(two, 'p1', 'bag', 3) === two]).toEqual([true, true]);
  });
  it('só a mochila vai para a bancada, e a peça da bancada não vai para a prateleira', () => {
    const away = move(s, 'p2', 'shelf'), placed = drop(s, take(s, 'p2')!, 0, 0);
    expect([take(away, 'p2'), move(placed, 'p2', 'shelf') === placed, take(move(away, 'p2', 'bag'), 'p2')]).toEqual([null, true, [{ id: 'p2', x: 0, y: 0, turns: 0 }]]);
  });
  it('"Guardar tudo" deixa o que tem pino e o que está na bancada', () => {
    const ready = drop(pin(s, 'p3'), take(s, 'p2')!, 0, 0), done = stow(ready);
    expect(stored(done, 'bag').map((o) => o.peca.id)).toEqual(['p2', 'p3']);
    expect([stow(done) === done, isGameState(done)]).toEqual([true, true]);
  });
  it('criar nunca trava: com a mochila cheia, a criação entra no lugar das que gastou', () => {
    const full = fill(lantern());
    expect([bag(full), bag(keep(full)), keep(full).stock.at(-1)!.place]).toEqual([36, 34, 'bag']);
  });
});
