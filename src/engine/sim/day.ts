// Fechar a oficina: a conta de luz, a dívida, o lote do governo, a sucata nova, quem vem amanhã e as encomendas novas. O tempo real não entra aqui.
import { ECONOMY } from '../content/clients.ts';
import { whole } from '../content/objects.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import type { GameState } from '../types/schema.ts';
import { drawVisits, objectValue } from './counter.ts';
import { drawOffers } from './orders.ts';
import { drawScrap } from './scrap.ts';
import { NO_TRADE } from './worldState.ts';

/** O que sai do bolso pela luz, e o que falta e vira dívida. */
export const billOf = (s: GameState) => { const paid = Math.min(s.money, ECONOMY.light); return { paid, debt: ECONOMY.light - paid }; };
/** Sem objeto, sem criação, com menos de 4 peças, ou só sucata que não vale `ECONOMY.junk`, e sem dinheiro nem para a Pistola mais barata. */
export const needsHelp = (s: GameState): boolean =>
  !s.salvage && !s.queue.length && (s.stock.length < 4 || s.stock.reduce((n, o) => n + o.peca.valor_base, 0) < ECONOMY.junk) && !s.stock.some((o) => o.peca.blueprint_id === 'BAKED') && s.money < Math.round((objectValue(1) * ECONOMY.ask * (100 - ECONOMY.spread)) / 100);

export function closeDay(s: GameState): GameState {
  const { paid, debt } = billOf(s), next: GameState = { ...s, day: s.day + 1, money: s.money - paid, debt: s.debt + debt, client: null, today: NO_TRADE, ...drawVisits(s), offers: s.order || s.offers.length ? s.offers : drawOffers(s, s.day + 1) };
  Object.assign(next, drawScrap(next, next.day));
  if (!needsHelp(next)) return next;
  const rng = Sfc32Stream.fromState(next.world), object = s.unlocked > 1 && rng.nextInt(2) ? 2 : 1, opened = next.opened + 1;
  return { ...next, salvage: whole(object, opened), opened, world: rng.snapshot() };
}
