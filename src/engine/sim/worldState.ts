// A partida e tudo o que a mão faz nela. Cada ação devolve outro estado, ou o próprio quando não vale: quem chama sabe que nada mudou.
import { ECONOMY, visitOf } from '../content/clients.ts';
import { whole } from '../content/objects.ts';
import { compare } from '../math.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import { BAG, BENCH, type Canal, type Conexao, type DaySummary, type DefectId, type GameState, type LineageRecord, type Montagem, type Owned, type Peca, type Placed, type Posicionada, type Resultado, type TipoAcabamento, type Turns } from '../types/schema.ts';
import { lay } from './grid.ts';
import { drawScrap } from './scrap.ts';
import { benchSockets, type End, seamOf, WELD } from './weld.ts';
import { powerOn } from './workbench.ts';

const SNAP = 0.8;

type Place = Owned['place'];
/** O que está neste lugar. As estações só veem a mochila. */
export const stored = (s: Pick<GameState, 'stock'>, place: Place): Owned[] => s.stock.filter((o) => o.place === place);
const freeSlot = (stock: readonly Owned[]) => {
  const taken = new Set(stock.map((o) => o.slot));
  let slot = 0;
  while (taken.has(slot)) slot++;
  return slot;
};
/** A mochila está cheia? A peça que está na bancada guarda o espaço dela. */
export const isFull = (s: GameState): boolean => stored(s, 'bag').length >= BAG;
/** Põe na mochila a peça `p<nextId>`, na vaga pedida ou, se ela tem dono, na primeira livre. Cheia: nada muda. */
export function receive(s: GameState, peca: Peca, slot?: number): GameState {
  if (isFull(s)) return s;
  const bag = stored(s, 'bag'), at = slot === undefined || slot >= BAG || bag.some((o) => o.slot === slot) ? freeSlot(bag) : slot;
  return { ...s, nextId: s.nextId + 1, stock: [...s.stock, { peca, place: 'bag', slot: at, day: s.day, pinned: false }] };
}
/** Passa a peça para o outro lugar, na primeira vaga livre. Para a mochila, só se couber; e a que está na bancada não sai. */
export function move(s: GameState, id: string, to: Place): GameState {
  const owned = s.stock.find((o) => o.peca.id === id);
  if (!owned || owned.place === to || onBench(s, id) || (to === 'bag' && isFull(s))) return s;
  const slot = freeSlot(stored(s, to));
  return { ...s, stock: s.stock.map((o) => (o === owned ? { ...o, place: to, slot } : o)) };
}
/** "Guardar tudo": a mochila inteira vai para a prateleira, menos o que tem pino ou está na bancada. */
export const stow = (s: GameState): GameState => stored(s, 'bag').filter((o) => !o.pinned).reduce((now, o) => move(now, o.peca.id, 'shelf'), s);

export const NO_TRADE: DaySummary = { earned: 0, spent: 0, debtPaid: 0, sold: 0, bought: 0 };
/** A mochila e a prateleira começam vazias, a Pistola do programa do governo espera na bancada, e o Contrabandista, atrás do sino. */
export function newGame(id: string, name: string, worldSeed: number): GameState {
  const empty: GameState = {
    id, name, worldSeed, world: Sfc32Stream.fromDomain(`v1|world|${worldSeed}`).snapshot(), day: 1, nextId: 1, stock: [], bench: [], joints: [], salvage: whole(1), opened: 1, unlocked: 1,
    money: ECONOMY.start, debt: 0, client: null, visits: [visitOf('contrabandista')], queue: [], sales: [], met: [], today: NO_TRADE, lineageLedger: [], offers: [], order: null, filled: 0, repairs: 0, fitted: [], scrap: [],
  };
  return { ...empty, ...drawScrap(empty, 1) };
}

const partOf = (s: GameState, id: string) => s.stock.find((o) => o.peca.id === id)!.peca;
const onBench = (s: GameState, id: string) => s.bench.some((b) => b.id === id);
export const position = (s: GameState, b: Placed): Posicionada => ({ peca: partOf(s, b.id), grid_x: b.x, grid_y: b.y, rotacao_graus: (b.turns * 90) as Posicionada['rotacao_graus'] });
export const assembly = (s: GameState): Montagem => ({ pecas_posicionadas: s.bench.map((b) => position(s, b)), conexoes: s.joints });

/** A peça e tudo o que está preso nela, direta ou indiretamente. */
export function group(s: GameState, id: string): string[] {
  const out = [id];
  for (const at of out) for (const c of s.joints) {
    const next = c.peca_a_id === at ? c.peca_b_id : c.peca_b_id === at ? c.peca_a_id : at;
    if (!out.includes(next)) out.push(next);
  }
  return out;
}

/** O que vem na mão ao pegar a peça; null se ela está travada ou na prateleira. */
export function take(s: GameState, id: string): Placed[] | null {
  if (onBench(s, id)) return group(s, id).map((g) => s.bench.find((b) => b.id === g)!);
  const owned = s.stock.find((o) => o.peca.id === id);
  return owned && owned.place === 'bag' && !owned.pinned ? [{ id, x: 0, y: 0, turns: 0 }] : null;
}

/** Canto e tamanho da caixa que envolve as peças, em blocos. */
export function box(s: GameState, hand: readonly Placed[]) {
  const cells = hand.flatMap((b) => lay(position(s, b)).cells), xs = cells.map((c) => c.x), ys = cells.map((c) => c.y), x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
}

/** Gira o conjunto 90° no sentido do relógio, dentro da caixa dele. */
export function spin(s: GameState, hand: readonly Placed[]): Placed[] {
  const all = box(s, hand);
  return hand.map((b) => {
    const own = box(s, [b]);
    return { ...b, x: all.x + all.h - (own.y - all.y) - own.h, y: all.y + own.x - all.x, turns: ((b.turns + 1) % 4) as Turns };
  });
}
const moveTo = (s: GameState, hand: readonly Placed[], x: number, y: number) => {
  const { x: left, y: top } = box(s, hand);
  return hand.map((b) => ({ ...b, x: b.x - left + x, y: b.y - top + y }));
};

function fits(s: GameState, hand: readonly Placed[]): boolean {
  const cells = (b: Placed) => lay(position(s, b)).cells, others = s.bench.filter((b) => !hand.some((h) => h.id === b.id)).flatMap(cells);
  return hand.flatMap(cells).every((c) => c.x >= 0 && c.y >= 0 && c.x < BENCH.cols && c.y < BENCH.rows && !others.some((o) => o.x === c.x && o.y === c.y));
}

/** Põe o conjunto com o canto em `x`, `y`. */
export function drop(s: GameState, hand: readonly Placed[], x: number, y: number): GameState {
  const placed = moveTo(s, hand, x, y), before = (b: Placed) => s.bench.find((o) => o.id === b.id);
  const same = placed.every((b) => { const o = before(b); return o && o.x === b.x && o.y === b.y && o.turns === b.turns; });
  if (same || !fits(s, placed)) return s;
  return { ...s, bench: [...s.bench.map((b) => placed.find((p) => p.id === b.id) ?? b), ...placed.filter((b) => !before(b))] };
}

/** Onde o conjunto cai se for solto com o canto em `x`, `y`, que aqui têm fração. Socket livre por perto puxa; sem lugar, null. */
export function snap(s: GameState, hand: readonly Placed[], x: number, y: number): Placed[] | null {
  const ids = hand.map((b) => b.id), nearX = Math.round(x), nearY = Math.round(y);
  let best: { hand: Placed[]; far: number; score: number } | null = null;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = nearX + dx, cy = nearY + dy, far = (cx - x) * (cx - x) + (cy - y) * (cy - y);
    if (far > SNAP * SNAP) continue;
    const placed = moveTo(s, hand, cx, cy);
    if (!fits(s, placed)) continue;
    const sockets = benchSockets(assembly({ ...s, bench: [...s.bench.filter((b) => !ids.includes(b.id)), ...placed] })).filter((q) => !q.used);
    const mine = sockets.filter((q) => ids.includes(q.id)), theirs = sockets.filter((q) => !ids.includes(q.id));
    const pairs = mine.flatMap((a) => theirs.filter((b) => a.x === b.x && a.y === b.y).map((b) => [a, b]));
    const shared = pairs.filter(([a, b]) => (['ENERGIA', 'FLUIDO'] as Canal[]).some((c) => a.canais.includes(c) && b.canais.includes(c))).length;
    if (pairs.length && (!best || far < best.far || (far === best.far && shared > best.score))) best = { hand: placed, far, score: shared };
  }
  if (best) return best.hand;
  const plain = moveTo(s, hand, nearX, nearY);
  return fits(s, plain) ? plain : null;
}

/** Guarda de volta na vaga, ou em outra do mesmo lugar. Vaga ocupada troca as duas. */
export function shelve(s: GameState, id: string, slot?: number): GameState {
  const owned = s.stock.find((o) => o.peca.id === id);
  if (!owned || group(s, id).length > 1 || (owned.place === 'bag' && slot !== undefined && slot >= BAG)) return s;
  const to = slot ?? owned.slot;
  if (to === owned.slot && !onBench(s, id)) return s;
  return {
    ...s, bench: s.bench.filter((b) => b.id !== id),
    stock: to === owned.slot ? s.stock : s.stock.map((o) => (o === owned ? { ...o, slot: to } : o.place === owned.place && o.slot === to ? { ...o, slot: owned.slot } : o)),
  };
}

/** Leva a peça para esta vaga, do mesmo lugar ou do outro. Mochila cheia: nada muda. */
export function store(s: GameState, id: string, to: Place, slot: number): GameState {
  const there = move(s, id, to);
  return there.stock.some((o) => o.peca.id === id && o.place === to) ? shelve(there, id, slot) : s;
}

/** Põe ou tira o pino de trava. Fora da bancada. */
export const pin = (s: GameState, id: string): GameState =>
  onBench(s, id) || !s.stock.some((o) => o.peca.id === id) ? s : { ...s, stock: s.stock.map((o) => (o.peca.id === id ? { ...o, pinned: !o.pinned } : o)) };

/** Prende dois sockets livres, se estiverem ao alcance daquele acabamento. */
export function join(s: GameState, a: End, b: End, finish: TipoAcabamento): GameState {
  const sockets = benchSockets(assembly(s)), find = (e: End) => sockets.find((q) => q.id === e.id && q.socket === e.socket && !q.used), from = find(a), to = find(b);
  if (!from || !to || !seamOf(from, to, finish === 'GAMBIARRA' ? WELD.wire : WELD.reach)) return s;
  return { ...s, joints: [...s.joints, { peca_a_id: a.id, socket_a_id: a.socket, peca_b_id: b.id, socket_b_id: b.socket, tipo_acabamento: finish }] };
}

/** Tira uma fita ou um arame, sem marca. Solda só sai arrancada. */
export const untie = (s: GameState, joint: Conexao): GameState =>
  joint.tipo_acabamento === 'GAMBIARRA' && s.joints.includes(joint) ? { ...s, joints: s.joints.filter((c) => c !== joint) } : s;

/** Solta a peça de todas as outras. Cada solda desfeita deixa uma marca de cada lado. */
export function tear(s: GameState, id: string): GameState {
  const broken = s.joints.filter((c) => c.peca_a_id === id || c.peca_b_id === id), welds = broken.filter((c) => c.tipo_acabamento !== 'GAMBIARRA');
  if (!broken.length) return s;
  const marks = (o: Owned) => welds.filter((c) => c.peca_a_id === o.peca.id || c.peca_b_id === o.peca.id).map((): DefectId => 'SOLDA_TORTA');
  return {
    ...s, joints: s.joints.filter((c) => !broken.includes(c)),
    stock: s.stock.map((o) => { const extra = marks(o); return extra.length ? { ...o, peca: { ...o.peca, defeitos: [...o.peca.defeitos, ...extra] } } : o; }),
  };
}

/** As peças da bancada fora do maior grupo preso. Só peças sozinhas: todas. */
export function loose(s: GameState): string[] {
  const groups = s.bench.map((b) => group(s, b.id)), main = [...groups].sort((a, b) => compare(b.length, a.length))[0];
  return s.bench.map((b) => b.id).filter((id) => main.length < 2 || !main.includes(id));
}

const ignite = (s: GameState): Resultado => powerOn(assembly(s), `p${s.nextId}`);

/** O laudo desmascara as réplicas da bancada. Sem nenhuma escondida, devolve o próprio estado. */
function unmask(s: GameState): GameState {
  const hidden = (o: Owned) => o.peca.tesouro?.revelado === false && onBench(s, o.peca.id);
  return s.stock.some(hidden) ? { ...s, stock: s.stock.map((o) => (hidden(o) ? { ...o, peca: { ...o.peca, tesouro: { ...o.peca.tesouro!, revelado: true } } } : o)) } : s;
}

/** Troca as peças que saíram pela que nasceu delas, e anota no livro de linhagem. */
function born(s: GameState, peca: Peca, gone: (id: string) => boolean): GameState {
  const parents = s.stock.filter((o) => gone(o.peca.id)).map(({ peca: p }) => (p.blueprint_id === 'BAKED' || p.blueprint_id === 'FUSED' ? p.id : p.blueprint_id));
  const record: LineageRecord = { id: peca.id, kind: peca.eh_fundida ? 'FUSED' : 'BAKED', name: peca.nome, day: s.day, origin: peca.linhagem.origens_dominantes[0].origem, parents, ...(peca.eh_fundida && { anomaly: peca.tag_anomalia }) };
  return receive({ ...s, joints: [], stock: s.stock.filter((o) => !gone(o.peca.id)), lineageLedger: [...s.lineageLedger, record] }, peca);
}

/** Puxa a alavanca; null se falta prender alguma peça. A fusão já muda o estado. O que fica estável só vira peça em `keep`. */
export function switchOn(s: GameState): { state: GameState; result: Resultado } | null {
  if (!s.bench.length || loose(s).length) return null;
  s = unmask(s);
  const result = ignite(s);
  if (!result.falha) return { state: s, result };
  const safe = s.bench.filter((b) => result.soltas.some((p) => p.id === b.id)), gone = (id: string) => onBench(s, id) && !safe.some((b) => b.id === id);
  return { state: born({ ...s, bench: safe }, result.peca, gone), result };
}

/** Guarda como peça a criação que está ligada na bancada. */
export function keep(s: GameState): GameState {
  const on = switchOn(s);
  if (!on || on.result.falha) return s;
  return born({ ...s, bench: [] }, on.result.peca, (id) => onBench(s, id));
}
