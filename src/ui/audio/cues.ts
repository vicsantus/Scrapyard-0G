// O que tocar, a partir do que mudou. Três contas puras: a partida antes e depois, a resposta do cliente, e a alavanca, tick a tick. Assim os gestos não sabem que existe som.
import { fixadoresOf } from '../../engine/content/objects.ts';
import { facingJoints } from '../../engine/sim/grid.ts';
import { assembly } from '../../engine/sim/worldState.ts';
import type { Face } from '../../engine/sim/counter.ts';
import type { ClientId, GameState, Resultado } from '../../engine/types/schema.ts';
import type { Shot } from './voices.ts';

const touching = (s: GameState) => facingJoints(assembly(s).pecas_posicionadas).length;

/** Ação recusada devolve a própria partida, e não soa. */
export function diffCues(a: GameState | null, b: GameState): Shot[] {
  if (!a || a === b || a.id !== b.id) return [];
  const brought = !!b.salvage && b.salvage.seed !== a.salvage?.seed, offer = (s: GameState) => s.client?.kind === 'sell' && s.client.offer.found;
  if (b.day !== a.day) return brought ? ['shutter', 'bring'] : ['shutter'];
  if (brought) return ['bring'];
  if (b.client && !a.client) return ['bell']; // a voz dele soa ao chegar, em world/Yard.tsx
  // O Escritório: a nave ganhou um pedaço, a encomenda fechou, ou só um módulo saiu.
  if (b.repairs > a.repairs) return ['repair'];
  if (b.fitted.length > a.fitted.length) return ['snap'];
  if (b.filled > a.filled) return ['coins', 'finished'];
  if (a.order && b.order && b.today !== a.today && a.order !== b.order) return ['coins', 'smile'];
  if (b.today !== a.today) return []; // fechou negócio: quem soa é `replyCues`
  if (a.client && b.client && offer(a) !== offer(b)) return ['treasure'];
  if (b.scrap.length < a.scrap.length) return b.queue.length > a.queue.length ? ['bring'] : ['scoop'];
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
  const slots = (s: GameState) => s.stock.map((o) => o.place + o.slot).join(), pins = (s: GameState) => s.stock.map((o) => o.pinned).join();
  return slots(a) !== slots(b) ? ['shelve'] : pins(a) !== pins(b) ? ['click'] : [];
}

/** O que o cliente responde a uma oferta. São dois sons, que é o que cabe de uma vez. */
export const replyCues = (client: ClientId, face: Face): Shot[] => (face === 'bright' || face === 'smile' ? ['coins', face] : [face, client]);

/** `from`: o último tick que já soou, ou -1 se a alavanca acabou de ser puxada. `over`: os ticks terminaram, ou a pessoa pulou para o fim. */
export function runCues(r: Resultado, from: number, to: number, over: boolean): Shot[] {
  const out: Shot[] = from < 0 ? ['power'] : [], lit = (tick: number) => (r.historico_reacoes[tick - 1] ?? []).map((x) => x.reacao_id);
  if (over) return [...out, r.status_simulacao === 'FALHA_FUSAO' ? 'fused' : r.status_simulacao === 'PULSANTE' ? 'pulse' : 'stable'];
  for (let tick = Math.max(1, from + 1); tick <= to; tick++) if (lit(tick).some((id) => !lit(tick - 1).includes(id))) return [...out, 'reaction'];
  return out;
}
