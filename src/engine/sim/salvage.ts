// O objeto na bancada: soltar fixador, marcar erro, inspecionar, polir e tirar peça. Ação recusada devolve o próprio estado. Regra: docs/regras/bancada/desmonte.md
import { fixadoresOf, type Fixador, OBJECTS, OPPOSITE, partOf, type Treasure, type WireLook } from '../content/objects.ts';
import { newPart } from '../content/parts.ts';
import { clamp } from '../math.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import { AT, type AtributoId, type DefectId, type FixadorId, type GameState, type Inspector, type ObjectId, type PartId, partsOf, type PecaInteira, type Salvage, type VetorAtributos12D, type Why } from '../types/schema.ts';
import { receive } from './worldState.ts';

const RICH = 1.5, FAKE = 0.5;
const PIRATE = ['16.1', '16.2', '16.3'] as const;
const LOOKS: readonly WireLook[] = ['red', 'blue', 'amber'];

const find = (s: GameState, id: FixadorId): Fixador | undefined => s.salvage ? OBJECTS[s.salvage.object].fixadores.find((f) => f.id === id) : undefined;
const change = (s: GameState, more: Partial<Salvage>): GameState => ({ ...s, salvage: { ...s.salvage!, ...more } });
/** Muda de um objeto para o outro, e é o mesmo ao recarregar. */
const draw = (s: GameState, id: FixadorId) => Sfc32Stream.fromDomain(`v1|bench|${s.worldSeed}|${partOf(id)}|${s.salvage!.seed}`);
/** O segredo deste objeto; null se ele veio sem nenhum. */
export const treasureOf = (o: Salvage | null): Treasure | null => (o?.secret ? OBJECTS[o.object].treasure : null);

/** Traz da fila o objeto da posição `at`, se a bancada está vazia. */
export const bring = (s: GameState, at: number): GameState => (s.salvage || !s.queue[at] ? s : { ...s, salvage: s.queue[at], queue: s.queue.filter((_, i) => i !== at) });

/** Qual dos três fios piratas é o gatilho deste objeto. */
export const trigger = (s: GameState): FixadorId => PIRATE[draw(s, '16.1').nextInt(3)];
/** A cor de um fio pirata, que não diz nada: é sorteada à parte. */
export function pirateLook(s: GameState, id: FixadorId): WireLook {
  const rng = draw(s, id.slice(0, 2) === '16' ? '16.1' : id), left = [...LOOKS];
  rng.nextInt(3); // a do gatilho já saiu deste sorteio
  const order = [0, 1, 2].map(() => left.splice(rng.nextInt(left.length), 1)[0]);
  return order[PIRATE.indexOf(id as (typeof PIRATE)[number])];
}
/** Onde fica o meio da faixa certa da válvula, de 0 a 1. */
export const valveCenter = (s: GameState, id: FixadorId): number => (35 + draw(s, id).nextInt(51)) / 100;

const gone = (o: Salvage, id: FixadorId) => o.loose.includes(id);
const ready = (o: Salvage, { after }: Fixador) => !after || ((after.loose ?? []).every((id) => gone(o, id)) && (!after.out || o.out.includes(after.out)));

/** O que falta sair antes, quando a ordem trava; null se já dá. */
export function locked(s: GameState, id: FixadorId): 'SCREW_FIRST' | null {
  const f = find(s, id);
  return f?.after && !f.after.defect && !ready(s.salvage!, f) ? 'SCREW_FIRST' : null;
}

/** O erro de soltar este fixador agora, por causa da ordem. */
export function faultOf(s: GameState, id: FixadorId): { why: Why; defect: DefectId; part: PartId } | null {
  const f = find(s, id), o = s.salvage;
  if (!f || !o) return null;
  const part = partOf(id), wrong = (why: Why, defect: DefectId, on = part) => ({ why, defect, part: on });
  if (f.after?.defect && !ready(o, f)) return wrong(f.after.why, f.after.defect, f.after.on);
  const wires = fixadoresOf(o.object, part).filter((x) => x.kind === 'wire');
  if (f.kind === 'wire' && f.role === 'last' && wires.some((x) => x.id !== id && !gone(o, x.id))) return wrong(f.look === 'earth' ? 'EARTH' : f.look === 'amber' ? 'AMBER' : 'NERVE', 'PONTA_CHAMUSCADA');
  if (f.kind === 'wire' && f.role === 'pirate' && id !== trigger(s) && !gone(o, trigger(s))) return wrong('TRIGGER', 'PONTA_CHAMUSCADA');
  // Só o segundo pino decide: com dois vizinhos soltos, a placa já escorregou.
  if (f.kind === 'pin') { const others = o.loose.filter((x) => partOf(x) === part); if (others.length === 1 && OPPOSITE[others[0]] !== id) return wrong('PINS', 'RISCO_CORTE'); }
  return null;
}

/** O erro de fazer mal o gesto. */
const CLUMSY: Partial<Record<Fixador['kind'], DefectId>> = { screw: 'PARAFUSO_ESPANADO', seam: 'RISCO_CORTE', valve: 'VALVULA_EMPENADA', core: 'MANCHA_TEMPERA', living: 'CICATRIZ_NECROSADA', crust: 'RISCO_LIXA' };

/** Solta o fixador. `hurt`: a tensão estourou no caminho. No máximo uma marca por fixador. */
export function loosen(s: GameState, id: FixadorId, hurt = false): GameState {
  const f = find(s, id), o = s.salvage;
  if (!f || !o || gone(o, id) || o.out.includes(partOf(id)) || locked(s, id)) return s;
  const fault = faultOf(s, id), stripped = o.stripped.includes(id), defect = hurt && !stripped ? CLUMSY[f.kind] : undefined;
  const mark = fault ? [{ part: fault.part, defect: fault.defect }] : defect ? [{ part: partOf(id), defect }] : [];
  return change(s, { loose: [...o.loose, id], stripped: o.stripped.filter((x) => x !== id), marks: [...o.marks, ...mark] });
}
/** O parafuso espanou: a chave não pega mais, e a cabeça só sai cortada. */
export function strip(s: GameState, id: FixadorId): GameState {
  const f = find(s, id), o = s.salvage;
  if (f?.kind !== 'screw' || !o || gone(o, id) || o.stripped.includes(id)) return s;
  return change(s, { stripped: [...o.stripped, id], marks: [...o.marks, { part: partOf(id), defect: 'PARAFUSO_ESPANADO' }] });
}
/** A crosta do tesouro saiu. Ela não prende a peça. */
export function polish(s: GameState, hurt = false): GameState {
  const o = s.salvage, treasure = treasureOf(o);
  if (!o || !treasure?.crust || o.polished || o.out.includes(treasure.part)) return s;
  return change(s, { polished: true, marks: hurt ? [...o.marks, { part: treasure.part, defect: 'RISCO_LIXA' }] : o.marks });
}
/** A ferramenta passou pela peça. Só muda quando confirma o tesouro. */
export function inspect(s: GameState, part: PartId, tool: Inspector): GameState {
  const o = s.salvage, treasure = treasureOf(o);
  return !o || o.found || part !== treasure?.part || o.out.includes(part) || !treasure.tools.includes(tool) ? s : change(s, { found: true });
}

/** O que cada ferramenta de inspeção mede, com número exato. Só o que a peça tem. */
const MEASURES: Record<Inspector, readonly AtributoId[]> = { thermo: ['temp'], geiger: ['radiacao', 'energia', 'magnetismo'], stetho: ['barulho', 'vibracao', 'vivo'], lens: ['umidade', 'fumaca', 'brilho', 'fedor'], scale: ['gravidade'] };
export const measure = (attrs: VetorAtributos12D, tool: Inspector): [AtributoId, number][] => MEASURES[tool].map((a): [AtributoId, number] => [a, attrs[AT[a]]]).filter(([, v]) => v !== 0);

/** O que cada marca muda. Só mexe no que a peça já tem, para ela continuar com 2 ou 3 atributos. */
const EFFECT: Partial<Record<DefectId, Partial<Record<AtributoId, (v: number) => number>>>> = {
  PONTA_CHAMUSCADA: { energia: (v) => v * (v > 0 ? 0.9 : 1.1) },
  RISCO_CORTE: { fumaca: (v) => v + 10, umidade: (v) => v + 10 },
  MANCHA_TEMPERA: { temp: (v) => v + 10 },
  VALVULA_EMPENADA: { barulho: (v) => v + 10 },
  CICATRIZ_NECROSADA: { vivo: (v) => v * 0.7, fedor: (v) => v + 20 },
};
/** Os dois casos que o catálogo traz à parte. */
const OWN: Partial<Record<PartId, typeof EFFECT>> = { 'peca.14': { PARAFUSO_ESPANADO: { brilho: (v) => v * 0.7 } }, 'peca.21': { RISCO_CORTE: { radiacao: (v) => v + 10 } } };

/** A peça com estas marcas, e o que cada uma muda nela. */
export function scarred(base: PecaInteira, defeitos: readonly DefectId[]): PecaInteira {
  const attrs = [...base.atributos_base];
  for (const d of defeitos) for (const [a, f] of Object.entries({ ...EFFECT[d], ...OWN[base.blueprint_id as PartId]?.[d] }) as [AtributoId, (v: number) => number][]) {
    if (attrs[AT[a]]) attrs[AT[a]] = Math.round(clamp(f(attrs[AT[a]]), AT[a] < 3 ? -100 : 0, 100));
  }
  return { ...base, atributos_base: attrs, defeitos: [...defeitos] };
}
/** A peça como está agora, ainda no objeto. É a mesma que nasce ao sair. */
export function inside(s: GameState, part: PartId, id = ''): PecaInteira {
  const o = s.salvage!, treasure = treasureOf(o), base = newPart(part, id), defeitos = o.marks.filter((m) => m.part === part).map((m) => m.defect), peca = scarred(base, defeitos);
  if (part !== treasure?.part) return peca;
  // A réplica vale metade sempre: se desmascarar é que baixasse o valor, compensaria não olhar.
  if (treasure.id === 'REPLICA') return { ...peca, valor_base: Math.round(base.valor_base * FAKE), tesouro: { id: treasure.id, revelado: o.found } };
  return o.found && !defeitos.length && (!treasure.crust || o.polished) ? { ...peca, valor_base: Math.round(base.valor_base * RICH), tesouro: { id: treasure.id, revelado: true } } : peca;
}

/** Onde a peça fica no chassi, em blocos. */
export function spotOf(s: GameState, part: PartId): { x: number; y: number; w: number; h: number } {
  const { x, y } = OBJECTS[s.salvage!.object].spots[part], cells = newPart(part, '').forma_celulas;
  return { x, y, w: Math.max(...cells.map((c) => c.dx)) + 1, h: Math.max(...cells.map((c) => c.dy)) + 1 };
}

/** Nada mais prende a peça? */
export const free = (s: GameState, part: PartId): boolean =>
  !!s.salvage && partsOf(s.salvage.object).includes(part) && !s.salvage.out.includes(part) && fixadoresOf(s.salvage.object, part).every((f) => gone(s.salvage!, f.id));

/** Tira a peça solta para a mochila. Cheia, a peça fica no objeto. A quarta encerra o objeto e libera o próximo. */
export function extract(s: GameState, part: PartId, slot?: number): GameState {
  if (!free(s, part)) return s;
  const o = s.salvage!, out = [...o.out, part], next = receive(s, inside(s, part, `p${s.nextId}`), slot);
  if (next === s) return s;
  return out.length < 4 ? change(next, { out }) : { ...next, salvage: null, unlocked: Math.max(s.unlocked, Math.min(6, o.object + 1)) as ObjectId };
}
