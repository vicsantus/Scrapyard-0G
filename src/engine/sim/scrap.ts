// O que aparece na área de sucata e como se pega. Ação recusada devolve o próprio estado. Regra: docs/regras/mundo/ferro-velho.md
import { fixadoresOf, whole } from '../content/objects.ts';
import { newPart } from '../content/parts.ts';
import { LOW, MELTED, SCRAP, STATES } from '../content/scrap.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import { DEFECTS, type DefectId, type GameState, OBJECT_IDS, partsOf, type Peca, type Salvage, SCRAP_MAX, type Scrap } from '../types/schema.ts';
import { scarred } from './salvage.ts';
import { fuse } from './workbench.ts';
import { receive } from './worldState.ts';

const cheap = <P extends Peca>(p: P): P => ({ ...p, valor_base: Math.max(1, Math.round(p.valor_base * SCRAP.worth)) });
function drawPart(rng: Sfc32Stream): Peca {
  const pick = <T>(l: readonly T[]) => l[rng.nextInt(l.length)], state = rng.nextInt(10), base = newPart(pick(LOW), '');
  if (state < STATES.scratched) return cheap(scarred(base, Array.from({ length: 1 + rng.nextInt(3) }, () => pick(DEFECTS))));
  // Esgotada: metade da força, nunca abaixo de 15, com o sinal que tinha.
  if (state < STATES.worn) return cheap({ ...base, esgotada: true, atributos_base: base.atributos_base.map((v) => (v ? Math.sign(v) * Math.max(15, Math.round(Math.abs(v) / 2)) : 0)) });
  const parts = [base, newPart(pick(LOW), '')];
  return cheap(fuse({ parts, cells: [[{ x: 0, y: 0 }], [{ x: 1, y: 0 }]], joints: [], gaps: [] }, { cause: pick(MELTED), fused: [0, 1] }, ''));
}
/** Um objeto já liberado, com marcas e, se ele tem parafuso, um espanado. */
function drawWreck(rng: Sfc32Stream, { unlocked, opened }: GameState): Salvage {
  const object = OBJECT_IDS[rng.nextInt(unlocked)], parts = partsOf(object), screws = fixadoresOf(object).filter((f) => f.kind === 'screw').map((f) => f.id);
  const secret = rng.nextInt(SCRAP.secret) === 0, kinds: DefectId[] = ['RISCO_LIXA', 'RISCO_CORTE', 'PONTA_CHAMUSCADA'];
  const marks = Array.from({ length: SCRAP.marks }, () => ({ part: parts[rng.nextInt(4)], defect: kinds[rng.nextInt(kinds.length)] }));
  return { ...whole(object, opened + 1, secret), stripped: screws.length ? [screws[rng.nextInt(screws.length)]] : [], marks };
}
/** O chão na manhã do dia `day`. O sorteio é à parte: recarregar não muda, e não mexe em quem visita o Balcão. Cheio, o mais velho dá lugar. No primeiro dia só há peças. */
export function drawScrap(s: GameState, day: number): Pick<GameState, 'scrap' | 'opened'> {
  const rng = Sfc32Stream.fromDomain(`v1|scrap|${s.worldSeed}|${day}`), [least, most] = SCRAP.daily, parts = Array.from({ length: least + rng.nextInt(most - least + 1) }, () => drawPart(rng));
  const wreck = rng.nextInt(SCRAP.wreck) === 0 && day > 1 ? drawWreck(rng, s) : null, found = [...parts.map((peca) => ({ peca })), ...(wreck ? [{ object: wreck }] : [])];
  let scrap: Scrap[] = s.scrap;
  for (const thing of found) {
    if (scrap.length >= SCRAP_MAX) { const old = Math.min(...scrap.map((x) => x.day)), first = scrap.find((x) => x.day === old)!; scrap = scrap.filter((x) => x !== first); }
    const open = Array.from({ length: SCRAP_MAX }, (_, i) => i).filter((i) => !scrap.some((x) => x.spot === i));
    scrap = [...scrap, { spot: open[rng.nextInt(open.length)], day, ...thing }];
  }
  return { scrap, opened: s.opened + (wreck ? 1 : 0) };
}
/** Pega o que está no lugar `spot`: a peça vai para a mochila, se couber, e o objeto, para a fila do Desmontador. */
export function pickUp(s: GameState, spot: number): GameState {
  const thing = s.scrap.find((x) => x.spot === spot);
  if (!thing) return s;
  const rest = s.scrap.filter((x) => x !== thing);
  if ('object' in thing) return { ...s, scrap: rest, queue: [...s.queue, thing.object] };
  const next = receive(s, { ...thing.peca, id: `p${s.nextId}` });
  return next === s ? s : { ...next, scrap: rest };
}
