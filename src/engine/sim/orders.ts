// O Escritório: as encomendas, a entrega dos módulos e os reparos da nave. Ação recusada devolve o próprio estado. Regra: docs/regras/metas/megaprojetos.md
import { type Level, MODULES, type ModuleSpec, REWARD, SHIP, THEMES, wantOf } from '../content/orders.ts';
import { sum } from '../math.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import { AT, type GameState, type Order, type Peca, type Rule, THEME_IDS, type ThemeId } from '../types/schema.ts';
import { entryOf } from './appraisal.ts';
import { earn, sellable } from './counter.ts';

// ───────── O que serve ─────────
/** Saiu da alavanca, e não do desmonte. Peça bruta não entra em encomenda. */
export const isMade = (p: Peca): boolean => p.blueprint_id === 'BAKED' || p.blueprint_id === 'FUSED';
/** Os 12 atributos do laudo, inteiros como na tela: assim a conta e o que se lê concordam. */
export const readings = (p: Peca): number[] => entryOf(p).vector.map((x) => Math.round(x) || 0);
/** O que falta para cumprir a exigência; se ela é um teto, o que passou. 0: cumpre. */
const off = ({ attr, op, value }: Rule, values: readonly number[]) => Math.max(0, op === '>=' ? value - values[AT[attr]] : values[AT[attr]] - value);
export const meets = (rules: readonly Rule[], values: readonly number[]): boolean => rules.every((r) => !off(r, values));
export interface Gap { attr: Rule['attr']; op: Rule['op']; by: number }
/** As exigências que esta peça não cumpre, e por quanto. Vazio: serve. */
export const gaps = (rules: readonly Rule[], peca: Peca): Gap[] => { const values = readings(peca); return rules.map((r) => ({ attr: r.attr, op: r.op, by: off(r, values) })).filter((g) => g.by > 0); };

// ───────── As ofertas ─────────
/** Primeiro um módulo de cada coisa que o tema pede; só depois um segundo da mesma. Assim a encomenda não exige duas vezes a mesma peça rara, a não ser que falte escolha. */
export function inOrder(bag: readonly ModuleSpec[]): ModuleSpec[] {
  const one = (l: readonly ModuleSpec[]) => l.filter((m, i) => l.findIndex((x) => wantOf(x) === wantOf(m)) === i), first = one(bag);
  return [...first, ...one(bag.filter((m) => !first.includes(m)))];
}
const poolOf = (theme: ThemeId, level: Level) => MODULES[level].filter((m) => THEMES[theme].wants.includes(wantOf(m)));
/** Os temas que têm 3 módulos para sortear neste nível. */
export const themesAt = (level: Level): ThemeId[] => THEME_IDS.filter((id) => THEMES[id].from <= level && inOrder(poolOf(id, level)).length >= 3);

/** As duas ofertas da manhã do dia `day`, de temas diferentes. O sorteio é à parte: não mexe em quem visita o Balcão. */
export function drawOffers({ unlocked, worldSeed }: Pick<GameState, 'unlocked' | 'worldSeed'>, day: number): Order[] {
  if (unlocked < 2) return [];
  const level = unlocked as Level, rng = Sfc32Stream.fromDomain(`v1|orders|${worldSeed}|${day}`), themes = themesAt(level), draw = <T>(l: T[]) => l.splice(rng.nextInt(l.length), 1)[0];
  return [0, 1].map(() => {
    const theme = draw(themes), left = poolOf(theme, level), chosen = inOrder(Array.from({ length: left.length }, () => draw(left))).slice(0, 3);
    return { theme, modules: chosen.map(({ rules, price }) => ({ rules, pay: Math.round(price * REWARD.pay), done: false })), bonus: Math.round(sum(chosen.map((m) => m.price)) * REWARD.bonus) };
  });
}
export const accept = (s: GameState, at: number): GameState => (s.order || !s.offers[at] ? s : { ...s, order: s.offers[at], offers: [] });
/** Desiste sem multa: o que já foi entregue está pago, e só o bônus se perde. */
export const quit = (s: GameState): GameState => (s.order ? { ...s, order: null } : s);

// ───────── A entrega ─────────
/** Esta peça serve no módulo `at` da encomenda aberta? */
export function fits(s: GameState, id: string, at: number): boolean {
  const m = s.order?.modules[at], peca = s.stock.find((o) => o.peca.id === id)?.peca;
  return !!m && !m.done && !!peca && sellable(s, id) && isMade(peca) && !gaps(m.rules, peca).length;
}
/** Entrega a criação. A última paga também o bônus e fecha a encomenda. */
export function deliver(s: GameState, id: string, at: number): GameState {
  if (!fits(s, id, at)) return s;
  const order = s.order!, { pay } = order.modules[at], modules = order.modules.map((m, i) => (i === at ? { ...m, done: true } : m)), last = modules.every((m) => m.done);
  return {
    ...s, ...earn(s, pay + (last ? order.bonus : 0)), order: last ? null : { ...order, modules }, filled: s.filled + (last ? 1 : 0), stock: s.stock.filter((o) => o.peca.id !== id),
    lineageLedger: s.lineageLedger.map((r) => (r.id === id ? { ...r, soldTo: THEMES[order.theme].client, soldDay: s.day, soldPrice: pay } : r)),
  };
}

// ───────── A nave ─────────
/** Falta reparo, e há encomenda completa e dinheiro para ele? */
export const canRepair = (s: GameState): boolean => s.repairs < SHIP.repairs && s.filled > s.repairs && s.money >= SHIP.cost;
export const repair = (s: GameState): GameState =>
  canRepair(s) ? { ...s, money: s.money - SHIP.cost, repairs: s.repairs + 1, today: { ...s.today, spent: s.today.spent + SHIP.cost } } : s;
