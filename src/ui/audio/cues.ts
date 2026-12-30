// O que tocar, a partir do que mudou. Duas contas puras: a partida antes e depois, e a alavanca, tick a tick. Assim os gestos não sabem que existe som.
import { fixadoresOf } from '../../engine/content/objects.ts';
import { facingJoints } from '../../engine/sim/grid.ts';
import { assembly } from '../../engine/sim/worldState.ts';
import type { GameState, Resultado } from '../../engine/types/schema.ts';
import type { Shot } from './voices.ts';

const touching = (s: GameState) => facingJoints(assembly(s).pecas_posicionadas).length;

/** Ação recusada devolve a própria partida, e não soa. */
export function diffCues(a: GameState | null, b: GameState): Shot[] {
  if (!a || a === b || a.id !== b.id) return [];
  if (b.salvage && b.salvage.seed !== a.salvage?.seed) return ['bring'];
  const added = b.stock.filter((o) => !a.stock.some((q) => q.peca.id === o.peca.id)), before = a.salvage, now = b.salvage;
  // A fusão é gravada ao puxar a alavanca, segundos antes de aparecer: quem soa é `runCues`.
  if (added.some((o) => o.peca.eh_fundida)) return [];
  if (added.length) return before && !now ? ['shelve', 'finished'] : ['shelve'];
  if (before && now) {
    if (now.marks.length > before.marks.length) return ['error'];
    const out = now.loose.find((id) => !before.loose.includes(id));
    if (out) return [fixadoresOf(now.object).find((f) => f.id === out)!.kind];
    if (now.polished !== before.polished) return ['crust'];
    if (now.found !== before.found) return ['treasure'];
  }
  if (b.joints.length > a.joints.length) { const how = b.joints.at(-1)!.tipo_acabamento; return [how === 'SOLDA_LIMPA' ? 'weld' : how === 'GAMBIARRA' ? 'patch' : 'error']; }
  if (b.joints.length < a.joints.length) return [a.joints.some((c) => c.tipo_acabamento !== 'GAMBIARRA' && !b.joints.includes(c)) ? 'tear' : 'patch'];
  if (b.bench.length < a.bench.length) return ['shelve'];
  if (b.bench.some((p) => !a.bench.includes(p))) return [touching(b) > touching(a) ? 'snap' : b.bench.some((p) => a.bench.some((q) => q.id === p.id && q.turns !== p.turns)) ? 'turn' : 'drop'];
  const slots = (s: GameState) => s.stock.map((o) => o.slot).join(), pins = (s: GameState) => s.stock.map((o) => o.pinned).join();
  return slots(a) !== slots(b) ? ['shelve'] : pins(a) !== pins(b) ? ['click'] : [];
}

/** `from`: o último tick que já soou, ou -1 se a alavanca acabou de ser puxada. `over`: os ticks terminaram, ou a pessoa pulou para o fim. */
export function runCues(r: Resultado, from: number, to: number, over: boolean): Shot[] {
  const out: Shot[] = from < 0 ? ['power'] : [], lit = (tick: number) => (r.historico_reacoes[tick - 1] ?? []).map((x) => x.reacao_id);
  if (over) return [...out, r.status_simulacao === 'FALHA_FUSAO' ? 'fused' : r.status_simulacao === 'PULSANTE' ? 'pulse' : 'stable'];
  for (let tick = Math.max(1, from + 1); tick <= to; tick++) if (lit(tick).some((id) => !lit(tick - 1).includes(id))) return [...out, 'reaction'];
  return out;
}
