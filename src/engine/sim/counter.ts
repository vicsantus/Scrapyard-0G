// O Balcão: quem vem, inspecionar, barganhar, comprar e vender. Ação recusada devolve o próprio estado. Regra: docs/regras/conteudo/clientes-compradores.md
import { CLIENTS, ECONOMY, visitOf } from '../content/clients.ts';
import { whole } from '../content/objects.ts';
import { REPAIRS } from '../content/orders.ts';
import { newPart } from '../content/parts.ts';
import { SCRAP } from '../content/scrap.ts';
import { sum } from '../math.ts';
import { Sfc32Stream } from '../rng/prng.ts';
import { AT, CLIENT_IDS, type ClientId, type GameState, type Inspector, type ObjectId, type PartId, partsOf, type Peca, type Refusal, type Salvage, type VetorAtributos12D, type Visit } from '../types/schema.ts';
import { entryOf, isBomb, price } from './appraisal.ts';
import { inspect } from './salvage.ts';

/** Por que o cliente não quer a peça; null se ele compra. Lê o laudo: a peça guardada perdeu os atributos fracos. */
export function refusalOf(client: ClientId, peca: Peca): Refusal | null {
  const entry = entryOf(peca), { vector } = entry, v = (a: keyof typeof AT) => vector[AT[a]];
  if ((client === 'inspetor' || client === 'novato' || client === 'cultivadora') && isBomb(entry)) return 'BOMB';
  if (client === 'caminhoneiro' && (v('barulho') >= 85 || v('vibracao') >= 85)) return 'NOISY';
  if (client === 'colecionadora' && peca.defeitos.length) return 'FLAWED';
  if (client === 'inspetor' && v('radiacao') >= 15) return 'RADIATION';
  if (client === 'novato' && v('radiacao') > 50) return 'RADIATION';
  return client === 'novato' && v('vivo') > 50 ? 'ALIVE' : null;
}
/** Até quanto ele paga na primeira rodada, num dia comum. */
export const clientPrice = (client: ClientId, peca: Peca, sales: readonly VetorAtributos12D[] = []): number =>
  price(entryOf(peca, sales), CLIENTS[client].buyer).preco_final_creditos * CLIENTS[client].cap * (client === 'cientista' && peca.linhagem.qtd_fusoes_anomalas > 0 ? ECONOMY.anomaly : 1);

/** Soma dos valores-base das 4 peças. */
export const objectValue = (object: ObjectId): number => sum(partsOf(object).map((id) => newPart(id, '').valor_base));

/** Quanto se pede por um objeto fechado: cada marca à vista tira um pouco. */
const closedValue = ({ object, marks }: Salvage): number => objectValue(object) * ECONOMY.closed * Math.max(SCRAP.least, 1 - SCRAP.mark * marks.length);

// ───────── Quem vem ─────────
/** As visitas de um dia: compra, vende, compra. Com a nave consertada, mais um comprador. Anda o sorteio do mundo e numera o objeto que vem. */
export function drawVisits(s: GameState): Pick<GameState, 'visits' | 'world' | 'opened'> {
  const rng = Sfc32Stream.fromState(s.world), left: ClientId[] = [...CLIENT_IDS], pick = <T>(l: readonly T[]) => l[rng.nextInt(l.length)];
  const can = (id: ClientId) => CLIENTS[id].brings.filter((n) => n <= s.unlocked), next = (from: readonly ClientId[]) => { const id = pick(from); left.splice(left.indexOf(id), 1); return id; };
  // O vendedor primeiro: nem todo cliente tem algo já liberado para trazer.
  const seller = next(left.filter((id) => can(id).length)), object = pick(can(seller)), opened = s.opened + 1;
  const ask = Math.round((objectValue(object) * ECONOMY.ask * (100 - ECONOMY.spread + rng.nextInt(2 * ECONOMY.spread + 1))) / 100);
  const sell: Visit = { ...visitOf(seller), kind: 'sell', offer: whole(object, opened, rng.nextInt(2) === 0), ask };
  const buy = () => { const id = next(left); return visitOf(id, id === 'cientista' ? 92 + rng.nextInt(17) : 100); };
  const visits = [buy(), sell, buy(), ...(s.repairs >= REPAIRS.length ? [buy()] : [])];
  return { visits, opened, world: rng.snapshot() };
}
/** Toca o sino: entra o próximo. */
export function ringBell(s: GameState): GameState {
  const [client, ...visits] = s.visits;
  return s.client || !client ? s : { ...s, client, visits, met: s.met.includes(client.client) ? s.met : [...s.met, client.client] };
}
export const dismiss = (s: GameState): GameState => (s.client ? { ...s, client: null } : s);

// ───────── O objeto que ele trouxe ─────────
/** A partida como o Balcão a vê: na bancada está o objeto do cliente, ou nada. As contas e o desenho do lado Desmontar servem para ele. */
export const withOffer = (s: GameState): GameState => ({ ...s, salvage: s.client?.kind === 'sell' ? s.client.offer : null });
/** Pega uma ferramenta de inspeção. A primeira vez gasta um ponto; null se só resta o último, que é das ofertas. `patient`: a paciência está ligada. */
export function equip(s: GameState, tool: Inspector, patient: boolean): GameState | null {
  const c = s.client;
  if (c?.kind !== 'sell' || c.usedTools.includes(tool)) return s;
  if (patient && c.patience <= 1) return null;
  return { ...s, client: { ...c, usedTools: [...c.usedTools, tool], patience: c.patience - (patient ? 1 : 0) } };
}
export function inspectOffer(s: GameState, part: PartId, tool: Inspector): GameState {
  const c = s.client;
  if (c?.kind !== 'sell' || !c.usedTools.includes(tool)) return s;
  const seen = withOffer(s), next = inspect(seen, part, tool);
  return next === seen ? s : { ...s, client: { ...c, offer: next.salvage! } };
}

// ───────── Barganha ─────────
/** A cara de quem ouve a oferta. `bright`: fechou, e dava para pedir mais. `smile`: fechou. `sigh`: quase. `angry`: absurda. */
export type Face = 'bright' | 'smile' | 'sigh' | 'angry';
/** `face` null: a oferta não valeu, e nada mudou. */
export interface Answer { game: GameState; face: Face | null }
/** O que se mostra a quem compra: o `id` da peça na mochila, ou a posição do objeto na fila. */
export type Item = string | number;

const given = ({ client, round }: Visit) => sum(CLIENTS[client].gives.slice(0, round));
const isAmount = (x: number) => Number.isSafeInteger(x) && x > 0;
/** Está na mochila, sem pino e fora da bancada? */
export const sellable = (s: GameState, id: string): boolean => s.stock.some((o) => o.peca.id === id && o.place === 'bag' && !o.pinned) && !s.bench.some((b) => b.id === id);
const pecaOf = (s: GameState, id: string) => s.stock.find((o) => o.peca.id === id)!.peca;

/** O valor justo, que já aparece na oferta: o de referência do laudo. */
export const referenceOf = (s: GameState, item: Item): number =>
  Math.max(1, Math.round(typeof item === 'number' ? closedValue(s.queue[item]) : price(entryOf(pecaOf(s, item))).preco_final_creditos));
/** O máximo que quem compra aceita agora; null se ele recusa, ou se a coisa não está à venda. */
export function limitOf(s: GameState, item: Item): number | null {
  const c = s.client;
  if (c?.kind !== 'buy' || (typeof item === 'number' ? !s.queue[item] || (c.client === 'colecionadora' && s.queue[item].marks.length > 0) : !sellable(s, item) || refusalOf(c.client, pecaOf(s, item)))) return null;
  const base = typeof item === 'number' ? closedValue(s.queue[item]) * CLIENTS[c.client].cap : clientPrice(c.client, pecaOf(s, item), s.sales);
  return Math.max(1, Math.round((base * c.mood * (1 + given(c))) / 100));
}
/** O mínimo que quem vende aceita agora. */
export const floorOf = ({ client: c }: GameState): number | null => (c?.kind === 'sell' ? Math.max(1, Math.round(c.ask * (ECONOMY.floor - given(c)))) : null);

/** A oferta não serviu: passa a rodada, gasta paciência, e no fim dela ele vai embora. */
function refused(s: GameState, face: 'sigh' | 'angry', patient: boolean): Answer {
  const c = s.client!, round = c.round + 1, patience = patient ? Math.max(0, c.patience - (face === 'angry' ? 2 : 1)) : c.patience;
  return { face, game: { ...s, client: round >= ECONOMY.rounds || (patient && !patience) ? null : { ...c, round, patience } } };
}

/** Dinheiro que entra: metade paga a dívida, e o resumo do dia conta. */
export function earn({ money, debt, today }: GameState, amount: number): Pick<GameState, 'money' | 'debt' | 'today'> {
  const paid = Math.min(debt, Math.ceil(amount / 2));
  return { money: money + amount - paid, debt: debt - paid, today: { ...today, earned: today.earned + amount, debtPaid: today.debtPaid + paid, sold: today.sold + 1 } };
}
/** Oferece `item` por `amount`. */
export function sellTo(s: GameState, item: Item, amount: number, patient: boolean): Answer {
  const limit = limitOf(s, item);
  if (limit === null || !isAmount(amount)) return { game: s, face: null };
  if (amount > limit) return refused(s, amount > Math.round(limit * (1 + ECONOMY.sigh)) ? 'angry' : 'sigh', patient);
  const { client } = s;
  const after: GameState = {
    ...s, client: null, ...earn(s, amount),
    ...(typeof item === 'number' ? { queue: s.queue.filter((_, i) => i !== item) } : {
      stock: s.stock.filter((o) => o.peca.id !== item), sales: [entryOf(pecaOf(s, item)).vector, ...s.sales].slice(0, 12),
      lineageLedger: s.lineageLedger.map((r) => (r.id === item ? { ...r, soldTo: client!.client, soldDay: s.day, soldPrice: amount } : r)),
    }),
  };
  return { game: after, face: amount < Math.round(limit * 0.9) ? 'bright' : 'smile' };
}
/** Oferece `amount` pelo objeto que ele trouxe. Ninguém vende fiado, nem recebe mais do que pediu. */
export function buyFrom(s: GameState, amount: number, patient: boolean): Answer {
  const floor = floorOf(s), c = s.client;
  if (floor === null || c?.kind !== 'sell' || !isAmount(amount) || amount > s.money || amount > c.ask) return { game: s, face: null };
  if (amount < floor) return refused(s, amount < Math.round(floor * (1 - ECONOMY.sigh)) ? 'angry' : 'sigh', patient);
  const { today } = s;
  return { face: amount > Math.round(floor * 1.1) ? 'bright' : 'smile', game: { ...s, client: null, money: s.money - amount, queue: [...s.queue, c.offer], today: { ...today, spent: today.spent + amount, bought: today.bought + 1 } } };
}
