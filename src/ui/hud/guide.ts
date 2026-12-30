// O guia da Pistola à primeira venda, e as lições dos gestos que só aparecem depois. Não toca no DOM. O passo sai da partida e da tela, e não é guardado: fechar no meio volta ao passo certo.
import { type Fixador, OBJECTS, partOf } from '../../engine/content/objects.ts';
import { facingJoints, lay } from '../../engine/sim/grid.ts';
import { assembly, drop, take } from '../../engine/sim/worldState.ts';
import { BENCH, type FixadorId, type GameState, INSPECT, type Inspector, type PartId, type Tip } from '../../engine/types/schema.ts';
import type { Side, Tool } from '../input/pointerController.ts';

/** O que a pessoa vê agora, e que a partida não guarda. `report`: o laudo está aberto. `shown`: a criação está à mostra no Balcão. */
export interface Ui { side: Side; tool: Tool; tip: Tip; report: boolean; shown: boolean }
/** Um botão da tela. */
export type Knob = Tool | Side | 'tips' | 'power' | 'keep' | 'bell' | 'offer' | 'dismiss' | 'closeDay';
export type StepText = 'wrench' | 'tip' | 'turn' | 'pliers' | 'core' | 'putAway' | 'shelveCell' | 'cutter' | 'cut' | 'shelveBarrel' | 'pliersAgain' | 'wires' | 'shelveCoil' | 'flip' | 'place' | 'torch' | 'weld' | 'power' | 'report' | 'counter' | 'bell' | 'show' | 'offer' | 'closeDay';
/** `may`: os botões que valem; o que está na mão sempre pode ser largado. `next`: o que pisca. `fix` e `parts`: o que dá para soltar, e para mover ou mostrar. */
export interface Step { n: number; text: StepText; may: readonly Knob[]; next: Knob | null; fix: readonly FixadorId[]; parts: readonly (PartId | 'BAKED')[] }
export const STEPS = 18;

const CELL = 'peca.02', BARREL = 'peca.01', COIL = 'peca.04', WIRES: FixadorId[] = ['04.1', '04.2', '04.3'];
const step = (n: number, text: StepText, more: Partial<Step> = {}): Step => ({ n, text, may: more.next ? [more.next] : [], next: null, fix: [], parts: [], ...more });
const owned = (g: GameState, part: PartId) => g.stock.find((o) => o.peca.blueprint_id === part);
/** Quantas tomadas da Bobina e do Cano estão frente a frente. */
const touching = (g: GameState) => { const ids = [COIL, BARREL].map((p) => owned(g, p as PartId)?.peca.id); return facingJoints(assembly(g).pecas_posicionadas).filter((c) => ids.includes(c.peca_a_id) && ids.includes(c.peca_b_id)); };

const isMade = (g: GameState) => g.stock.some((x) => x.peca.blueprint_id === 'BAKED');
/** Do Balcão ao dia 2. Partida de antes dele não tem visita no primeiro dia: null. */
function sale({ client, visits, today }: GameState, side: Side, shown: boolean): Step | null {
  if (!today.sold && !client && !visits.length) return null;
  if (side !== 'counter') return step(today.sold ? 18 : 16, 'counter', { next: 'counter' });
  if (today.sold) return step(18, 'closeDay', { next: 'closeDay' });
  return !client ? step(17, 'bell', { next: 'bell' }) : shown ? step(17, 'offer', { next: 'offer', parts: ['BAKED'] }) : step(17, 'show', { parts: ['BAKED'] });
}
/** Chegou ao fim: vendeu, ou fez a criação numa partida em que ninguém vem no dia 1. */
export const graduated = (g: GameState): boolean => g.day > 1 || isMade(g);

/** O passo de agora; null se esta partida já saiu do caminho do guia. */
export function stepOf(g: GameState, { side, tool, tip, report, shown }: Ui): Step | null {
  const o = g.salvage;
  if (!o || o.object !== 1 || g.opened !== 1 || g.day !== 1) return null;
  if (g.today.sold || isMade(g)) return sale(g, side, shown);
  const loose = (id: FixadorId) => o.loose.includes(id), pair = [COIL, BARREL] as PartId[];
  /** Peça solta: larga a ferramenta, e leva para a prateleira. */
  const shelve = (n: number, text: StepText, part: PartId) => (tool === 'hand' ? step(n, text, { parts: [part] }) : step(n, 'putAway', { next: tool }));
  if (!loose('02.1')) return tool !== 'wrench' ? step(1, 'wrench', { next: 'wrench' }) : tip !== 'tri' ? step(2, 'tip', { next: 'tips' }) : step(3, 'turn', { may: ['tips'], fix: ['02.1'] });
  if (!loose('02.2')) return tool !== 'pliers' ? step(4, 'pliers', { next: 'pliers' }) : step(5, 'core', { fix: ['02.2'] });
  if (!o.out.includes(CELL)) return shelve(6, 'shelveCell', CELL);
  if (!loose('01.1')) return tool !== 'cutter' ? step(7, 'cutter', { next: 'cutter' }) : step(7, 'cut', { fix: ['01.1'] });
  if (!o.out.includes(BARREL)) return shelve(8, 'shelveBarrel', BARREL);
  if (!WIRES.every(loose)) return tool !== 'pliers' ? step(9, 'pliersAgain', { next: 'pliers' }) : step(9, 'wires', { fix: WIRES });
  if (!o.out.includes(COIL)) return shelve(10, 'shelveCoil', COIL);
  if (side !== 'build') return step(11, 'flip', { next: 'build' });
  if (report) return step(15, 'report', { next: 'keep' });
  if (g.joints.length) return step(14, 'power', { next: 'power', parts: pair });
  if (!touching(g).length) return tool === 'hand' ? step(12, 'place', { parts: pair }) : step(12, 'putAway', { next: tool });
  return tool !== 'torch' ? step(13, 'torch', { next: 'torch', parts: pair }) : step(13, 'weld', { parts: pair });
}

/** Onde pôr a segunda peça do passo 12: um lugar em que as tomadas se encontram, o mais perto do meio. Vazio: ainda não há a primeira, ou não cabe sem girar. */
export function placeFor(g: GameState): { x: number; y: number }[] {
  const pair = [COIL, BARREL].map((p) => owned(g, p as PartId)), placed = pair.filter((o) => o && g.bench.some((b) => b.id === o.peca.id)), other = pair.find((o) => o && !placed.includes(o));
  if (placed.length !== 1 || !other) return [];
  let best: { cells: { x: number; y: number }[]; far: number } | null = null;
  for (let y = 0; y < BENCH.rows; y++) for (let x = 0; x < BENCH.cols; x++) {
    const next = drop(g, take(g, other.peca.id) ?? [], x, y), far = Math.hypot(x - 3, y - 2);
    if (next !== g && touching(next).length && (!best || far < best.far)) best = { cells: lay({ peca: other.peca, grid_x: x, grid_y: y, rotacao_graus: 0 }).cells, far };
  }
  return best?.cells ?? [];
}

/** O que o guia faz com uma mudança. `spoiled`: era um erro, e a tela diz que voltou. */
export interface Verdict { game: GameState; spoiled: boolean }
const added = <T>(a: readonly T[], b: readonly T[]) => b.filter((x) => !a.includes(x));

/** Só passa o que o passo pede. O erro não chega a existir: a partida continua como estava. */
export function judge(g: GameState, next: GameState, now: Step): Verdict {
  const no = (spoiled = false): Verdict => ({ game: g, spoiled }), a = g.salvage, b = next.salvage;
  if (next === g) return no();
  if (now.n >= 16) {
    const ok = now.text === 'bell' ? !!next.client : now.text === 'offer' ? next.today.sold > g.today.sold && !isMade(next) : now.text === 'closeDay' && next.day > g.day;
    return ok ? { game: next, spoiled: false } : no((next.client?.round ?? 0) > (g.client?.round ?? 0)); // pediu demais: ele perdoa
  }
  if (a && b) {
    if (b.marks.length > a.marks.length) return no(added(a.loose, b.loose).concat(added(a.stripped, b.stripped)).every((id) => now.fix.includes(id)));
    if (added(a.loose, b.loose).some((id) => !now.fix.includes(id)) || added(a.out, b.out).some((p) => !now.parts.includes(p)) || b.found !== a.found || b.polished !== a.polished) return no();
  }
  const fresh = next.stock.filter((o) => !g.stock.some((q) => q.peca.id === o.peca.id));
  // A peça vai para a primeira vaga: embaixo do cartão ela sumiria.
  if (fresh.length && a && b && b.out.length > a.out.length) { const slot = Array.from({ length: next.stock.length }, (_, i) => i).find((i) => !g.stock.some((o) => o.slot === i))!; return { game: { ...next, stock: next.stock.map((o) => (fresh.includes(o) ? { ...o, slot } : o)) }, spoiled: false }; }
  if (fresh.length) return now.n === 15 ? { game: next, spoiled: false } : no(fresh.some((o) => o.peca.eh_fundida));
  if (next.joints.length > g.joints.length) {
    const c = next.joints.at(-1)!, ends = [c.peca_a_id + c.socket_a_id, c.peca_b_id + c.socket_b_id], good = touching(g).some((f) => ends.includes(f.peca_a_id + f.socket_a_id) && ends.includes(f.peca_b_id + f.socket_b_id));
    return now.n === 13 && good && c.tipo_acabamento === 'SOLDA_LIMPA' ? { game: next, spoiled: false } : no(now.n === 13);
  }
  if (next.joints.length < g.joints.length || next.stock.some((o, i) => o.pinned !== g.stock[i]?.pinned || o.slot !== g.stock[i]?.slot)) return no();
  const moved = next.bench.filter((p) => !g.bench.includes(p)).map((p) => next.stock.find((o) => o.peca.id === p.id)!.peca.blueprint_id as PartId);
  return moved.every((p) => now.parts.includes(p)) ? { game: next, spoiled: false } : no();
}

// ───────── Lições: um passo na primeira vez de cada gesto. Não travam nada; o erro é desfeito até o primeiro acerto. ─────────
export const LESSONS = ['inspect', 'valve', 'alien', 'pipe', 'living', 'pirate', 'crust', 'nerve', 'pins'] as const;
export type LessonId = (typeof LESSONS)[number];
/** Com que ferramenta se faz, e que fixadores são dela. */
const LESSON: Record<Exclude<LessonId, 'inspect'>, { tool: Tool; of: (f: Fixador) => boolean }> = {
  valve: { tool: 'wrench', of: (f) => f.kind === 'valve' }, pipe: { tool: 'cutter', of: (f) => f.kind === 'seam' && !!f.narrow }, living: { tool: 'hand', of: (f) => f.kind === 'living' }, crust: { tool: 'polish', of: (f) => f.kind === 'crust' }, pins: { tool: 'pliers', of: (f) => f.kind === 'pin' },
  alien: { tool: 'pliers', of: (f) => f.kind === 'wire' && ['cyan', 'violet', 'amber'].includes(f.look) && f.role !== 'pirate' }, pirate: { tool: 'pliers', of: (f) => f.kind === 'wire' && f.role === 'pirate' }, nerve: { tool: 'pliers', of: (f) => f.kind === 'wire' && ['vein', 'fiber', 'nerve'].includes(f.look) },
};
const isInspector = (t: Tool): t is Inspector => (INSPECT as readonly Tool[]).includes(t);
/** Os fixadores da lição neste objeto. */
const fixersOf = (g: GameState, id: LessonId) => (g.salvage && id !== 'inspect' ? OBJECTS[g.salvage.object].fixadores.filter(LESSON[id].of) : []);
const waiting = (g: GameState, id: LessonId) => (id === 'inspect' ? g.salvage!.object > 1 : fixersOf(g, id).some((f) => !g.salvage!.loose.includes(f.id) && !g.salvage!.out.includes(partOf(f.id))));

export interface Lesson { id: LessonId; next: Knob | null; fix: readonly FixadorId[] }
/** A lição de agora: a da ferramenta na mão ou, sem ela, a primeira pendente deste objeto. */
export function lessonOf(g: GameState, { side, tool }: Ui, learned: readonly LessonId[]): Lesson | null {
  if (!g.salvage || side !== 'strip') return null;
  const open = LESSONS.filter((id) => !learned.includes(id) && waiting(g, id)), mine = open.find((id) => (id === 'inspect' ? isInspector(tool) : tool !== 'hand' && LESSON[id].tool === tool)), id = mine ?? open[0];
  if (!id) return null;
  return { id, next: id === 'inspect' ? (isInspector(tool) ? null : 'stetho') : LESSON[id].tool === tool || LESSON[id].tool === 'hand' ? null : LESSON[id].tool, fix: fixersOf(g, id).map((f) => f.id) };
}
/** O erro num gesto que ainda é lição não acontece. */
export function judgeLesson(g: GameState, next: GameState, learned: readonly LessonId[]): Verdict {
  const a = g.salvage, b = next.salvage;
  if (!a || !b || b.marks.length <= a.marks.length) return { game: next, spoiled: false };
  const done = [...added(a.loose, b.loose), ...added(a.stripped, b.stripped)], fresh = LESSONS.some((id) => !learned.includes(id) && fixersOf(g, id).some((f) => done.includes(f.id)));
  return fresh ? { game: g, spoiled: true } : { game: next, spoiled: false };
}
/** O que se aprendeu com esta mudança: o gesto da lição terminou, em todos os fixadores dela. */
export function learnedNow(g: GameState, next: GameState, learned: readonly LessonId[]): LessonId[] {
  const o = g.salvage;
  if (!o || !next.salvage || next.salvage.loose.length === o.loose.length) return [];
  return LESSONS.filter((id) => { const all = fixersOf(g, id); return !learned.includes(id) && all.length > 0 && all.some((f) => !o.loose.includes(f.id)) && all.every((f) => next.salvage!.loose.includes(f.id)); });
}

// ───────── O que o aparelho lembra ─────────
/** `game`: a partida guiada. `seen`: já houve uma. */
export interface Memory { game: string | null; seen: boolean; learned: readonly LessonId[] }
export const BLANK: Memory = { game: null, seen: false, learned: [] };
const KEY = 'scrapyard-0g:guide';
export function cleanMemory(x: unknown): Memory {
  const m = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
  return { game: typeof m.game === 'string' ? m.game : null, seen: m.seen === true, learned: Array.isArray(m.learned) ? LESSONS.filter((id) => (m.learned as unknown[]).includes(id)) : [] };
}
export function readMemory(): Memory { try { return cleanMemory(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return BLANK; } }
export function writeMemory(m: Memory) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* sem armazenamento, o guia vale até fechar */ } }
