// Joga dias de Scrapyard 0G com jogadores de mentira e as ações de verdade, e confere o equilíbrio do dinheiro.
//   npm run economia             os 6 jogadores e quem é o melhor comprador, em cerca de um minuto
//   npm run economia -- 3        três vezes mais partidas
// Os números que ele julga estão em src/engine/content/clients.ts. Sai com erro se um critério falhar.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { CLIENTS } from '../src/engine/content/clients.ts';
import { REPAIRS } from '../src/engine/content/orders.ts';
import { fixadoresOf, OBJECTS } from '../src/engine/content/objects.ts';
import type { Sfc32Stream } from '../src/engine/rng/prng.ts';
import { entryOf, price } from '../src/engine/sim/appraisal.ts';
import { buyFrom, clientPrice, dismiss, floorOf, type Item, limitOf, refusalOf, ringBell, sellTo, sellable } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { accept, canRepair, deliver, fitPart, fits, installs, isMade, meets, quit, readings, repair, repairOf, suits } from '../src/engine/sim/orders.ts';
import { bring, extract, inspect, loosen, polish, treasureOf, trigger } from '../src/engine/sim/salvage.ts';
import { pickUp } from '../src/engine/sim/scrap.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { newGame, switchOn, keep } from '../src/engine/sim/worldState.ts';
import { AT, CLIENT_IDS, type ClientId, type FixadorId, type GameState, type Montagem, type PartId, partsOf, type Peca, type Rule, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { randomArrangement, randomBuild, stream } from './arrangements.ts';

/** `tries`: montagens que testa antes de escolher; 0 só revende. `torn` e `hurt`: em 10, quantas soldas e quantas peças saem marcadas. `sells`: a fração do limite que pede. `rounds`: até que rodada segura a oferta ao comprar.
 * `leftovers`: vende sobra mesmo tendo criação. `waits`: só vende peça solta por mais que isto, sobre o valor-base. `full`: arranca do comprador tudo o que ele cede.
 * `gathers`: vive só da sucata do pátio, sem comprar objeto.
 * `seeks`: quantas montagens testa por dia para cada módulo da encomenda; sem ele, nem olha o Escritório. `saves`: quantas peças úteis de cada tipo guarda para ela. */
interface Player { tries: number; torn: number; hurt: number; sells: number; rounds: 0 | 1 | 2; leftovers?: true; waits?: number; full?: true; gathers?: true; seeks?: number; saves?: number }
export const PLAYERS = {
  cuidadoso: { tries: 8, torn: 1, hurt: 1, sells: 0.95, rounds: 2, seeks: 15, saves: 2 },
  misto: { tries: 3, torn: 2, hurt: 2, sells: 0.9, rounds: 1, leftovers: true, seeks: 15, saves: 2 },
  apressado: { tries: 3, torn: 3, hurt: 4, sells: 0.85, rounds: 0, seeks: 6, saves: 1 },
  preguicoso: { tries: 0, torn: 0, hurt: 3, sells: 0.8, rounds: 0 },
  atravessador: { tries: 0, torn: 0, hurt: 0, sells: 1, rounds: 2, waits: 1.4, full: true },
  catador: { tries: 3, torn: 2, hurt: 2, sells: 0.9, rounds: 1, leftovers: true, gathers: true },
} satisfies Record<string, Player>;
export type PlayerId = keyof typeof PLAYERS;
export interface Played { who: PlayerId; seed: number; log: number[]; help: number; debt: number; /** Dias seguidos sem negócio nenhum. */ still: number; /** Os dias dos reparos da nave, quantos dias levou cada encomenda completa, e de quantas desistiu. */ repairs: number[]; orders: number[]; quits: number; clients: Partial<Record<ClientId, number>> }

/** Dias sem entregar nada até desistir da encomenda, e o que não se gasta na nave: o próximo objeto. */
const GIVE_UP = 8, SPARE = 300;
const oneIn10 = (rng: Sfc32Stream, n: number) => rng.nextInt(10) < n;

/** Desmonta por inteiro o que está na bancada, com o segredo achado e a ordem certa. */
function stripAll(s: GameState, p: Player, rng: Sfc32Stream): GameState {
  const object = s.salvage!.object, secret = treasureOf(s.salvage);
  if (secret) s = polish(inspect(s, secret.part, secret.tools[0]));
  const parts = object === 1 ? ['peca.02', 'peca.01', 'peca.03', 'peca.04'] as PartId[] : object === 6 ? ['peca.23', 'peca.24', 'peca.22', 'peca.21'] as PartId[] : partsOf(object);
  for (const part of parts) {
    const ids = fixadoresOf(object, part).map((f) => f.id), first = object === 4 ? trigger(s) : null, slip = oneIn10(rng, p.hurt);
    const order = first && ids.includes(first) ? [first, ...ids.filter((id) => id !== first)] : ids[0] === '21.1' ? (['21.1', '21.4', '21.2', '21.3'] as FixadorId[]) : ids;
    s = extract(order.reduce((now, id, i) => loosen(now, id, slip && !i), s), part);
  }
  if (s.salvage) throw new Error(`sobrou peça no objeto ${object}`);
  return s;
}
type Need = readonly Rule[];
const near = ({ attr, op, value }: Rule, p: Peca, slack: number) => meets([{ attr, op, value: value + (op === '>=' ? -slack : slack) }], readings(p));
/** Puxa contra o limite: esfria, se ele é de calor. */
const against = ({ attr, op }: Rule, p: Peca) => (op === '<=' ? -1 : 1) * readings(p)[AT[attr]] >= 30;
const needsOf = (s: GameState): Need[] => s.order?.modules.filter((m) => !m.done).map((m) => m.rules) ?? [];
/** O que falta da lista do reparo, pela posição nela. */
const wanted = (s: GameState) => (repairOf(s)?.items ?? []).map((item, at) => ({ item, at })).filter(({ at }) => !s.fitted.includes(at));
/** As peças da lista da nave, uma por item: nem montadas, nem vendidas. */
const listed = (s: GameState, p: Player) => new Set(p.seeks ? wanted(s).flatMap(({ item }) => ('part' in item ? s.stock.find((o) => suits(item, o.peca))?.peca.id ?? [] : [])) : []);
/** As peças que ele guarda para a encomenda: as que chegam perto do pedido e as que puxam contra o limite. Sem dinheiro para o próximo objeto, não guarda nada. */
function saved(s: GameState, p: Player): Set<string> {
  if (s.money < SPARE) return new Set();
  const raw = s.stock.map((o) => o.peca).filter((x) => !isMade(x));
  return new Set(needsOf(s).flatMap(([want, limit]) => [raw.filter((x) => near(want, x, 25)), raw.filter((x) => !near(want, x, 25) && against(limit, x))].flatMap((l) => l.slice(0, p.saves))).map((x) => x.id));
}
const finishOf = (p: Player, rng: Sfc32Stream) => (): TipoAcabamento => (oneIn10(rng, p.torn) ? 'SOLDA_TORTA' : 'SOLDA_LIMPA');
const onBench = (s: GameState, m: Montagem): GameState => ({ ...s, bench: m.pecas_posicionadas.map((q) => ({ id: q.peca.id, x: q.grid_x, y: q.grid_y, turns: (q.rotacao_graus / 90) as 0 | 1 | 2 | 3 })), joints: m.conexoes });
/** Testa montagens em volta de uma peça que chega perto da primeira exigência, e guarda a que cumpre todas. */
function attemptAt(s: GameState, p: Player, rng: Sfc32Stream, rules: Need, done: (s: GameState) => boolean): GameState {
  const finish = finishOf(p, rng), keepOff = listed(s, p);
  for (let t = 0; t < p.seeks! && !done(s); t++) {
    const raw = s.stock.map((o) => o.peca).filter((x) => !isMade(x) && !keepOff.has(x.id)), good = raw.filter((x) => near(rules[0], x, 25));
    if (!good.length || raw.length < 2) break;
    const first = good[rng.nextInt(good.length)], rest = raw.filter((x) => x !== first), picked = [first];
    for (let n = Math.min(rest.length, 1 + rng.nextInt(3)); n > 0; n--) picked.push(...rest.splice(rng.nextInt(rest.length), 1));
    const placed = randomArrangement(picked, rng);
    if (!placed) continue;
    const build = { pecas_posicionadas: placed, conexoes: facingJoints(placed, finish) }, r = powerOn(build, 'x');
    if (!r.falha && meets(rules, readings(r.peca))) s = keep(onBench(s, build));
  }
  return s;
}
/** Instala na nave o que serve, um item por vez, e conserta. */
function mend(s: GameState, p: Player, rng: Sfc32Stream): GameState {
  for (const { item, at } of wanted(s)) {
    const fee = repairOf(s)!.fee, ready = (g: GameState) => g.stock.find((o) => installs(g, o.peca.id, at))?.peca.id;
    if (s.money < fee + SPARE) continue;
    if ('rules' in item) s = attemptAt(s, p, rng, item.rules, (g) => !!ready(g));
    const id = ready(s);
    if (id) s = fitPart(s, id, at);
  }
  return canRepair(s) ? repair(s) : s;
}
/** Entrega o que serve e, para o que falta, testa montagens em volta de uma peça que chega perto do pedido. */
function fill(s: GameState, p: Player, rng: Sfc32Stream): GameState {
  for (let at = 0; at < 3 && s.order; at++) {
    const m = s.order.modules[at];
    if (m.done) continue;
    s = attemptAt(s, p, rng, m.rules, (g) => g.stock.some((o) => fits(g, o.peca.id, at)));
    const ready = s.stock.find((o) => fits(s, o.peca.id, at));
    if (ready) s = deliver(s, ready.peca.id, at);
  }
  return s;
}
/** Sorteia montagens com o que há solto, liga, e guarda a que mais rende por peça, na média dos clientes. */
function build(s: GameState, p: Player, rng: Sfc32Stream): GameState {
  const finish = finishOf(p, rng), held = new Set([...saved(s, p), ...listed(s, p)]);
  while (s.stock.filter((o) => isMade(o.peca)).length < 4) {
    let best: { m: Montagem; worth: number } | null = null;
    for (let t = 0; t < p.tries; t++) {
      const loose = s.stock.map((o) => o.peca).filter((x) => !isMade(x) && !held.has(x.id)), picked: Peca[] = [];
      if (loose.length < 2) return s;
      for (let n = Math.min(loose.length, 2 + rng.nextInt(3)); n > 0; n--) picked.push(...loose.splice(rng.nextInt(loose.length), 1));
      const placed = randomArrangement(picked, rng);
      if (!placed) continue;
      const m = { pecas_posicionadas: placed, conexoes: facingJoints(placed, finish) }, { peca } = powerOn(m, 'x');
      const worth = CLIENT_IDS.reduce((sum, id) => sum + clientPrice(id, peca, s.sales), 0) / Math.sqrt(picked.length); // raiz: fazer duas de 2 vale mais que uma de 4
      if (!best || worth > best.worth) best = { m, worth };
    }
    if (!best) return s;
    const ready = onBench(s, best.m), on = switchOn(ready);
    if (!on) throw new Error('montagem sorteada com peça solta');
    s = on.result.falha ? { ...on.state, bench: [] } : keep(ready);
  }
  return s;
}
/** Mostra o que mais rende a este cliente, e barganha. */
function sell(s: GameState, p: Player): GameState {
  const held = saved(s, p), off = listed(s, p), { client } = s.client!, made = s.stock.some((o) => isMade(o.peca) && !refusalOf(client, o.peca));
  let best: { id: Item; score: number } | null = null;
  for (const { peca } of s.stock) {
    if (!sellable(s, peca.id) || off.has(peca.id) || (made && !p.leftovers && !isMade(peca)) || (s.order && s.money >= SPARE && !isMade(peca) && (held.has(peca.id) || s.stock.length < 12))) continue;
    const limit = limitOf(s, peca.id);
    if (limit === null) continue;
    const score = p.waits ? limit / peca.valor_base : limit;
    if (!best || score > best.score) best = { id: peca.id, score };
  }
  if (!best || (p.waits && best.score < p.waits && s.stock.length < 14 && s.money >= 300)) return dismiss(s);
  if (!p.full) return sellTo(s, best.id, Math.max(1, Math.round(limitOf(s, best.id)! * p.sells)), true).game;
  const [a, b] = CLIENTS[client].gives, most = Math.max(1, Math.floor(limitOf(s, best.id)! * (1 + a + b))), first = sellTo(s, best.id, most, true).game;
  const second = first.client ? sellTo(first, best.id, most, true).game : first;
  return second.client ? sellTo(second, best.id, limitOf(second, best.id)!, true).game : second;
}
function buy(s: GameState, p: Player): GameState {
  if (p.gathers || s.stock.length >= (p.seeks ? 24 : 20)) return dismiss(s);
  for (let round = 0; round < p.rounds && s.client; round++) s = buyFrom(s, Math.ceil(floorOf(s)! * 0.9), true).game; // segura um pouco abaixo, para ele ceder
  if (s.client?.kind !== 'sell') return s;
  return dismiss(buyFrom(s, p.rounds ? floorOf(s)! : s.client.ask, true).game);
}

export function play(who: PlayerId, seed: number, days = 60, watch?: (s: GameState) => void): Played {
  const p: Player = PLAYERS[who], rng = stream(`economia|${who}|${seed}`), out: Played = { who, seed, log: [], help: 0, debt: 0, still: 0, repairs: [], orders: [], quits: 0, clients: {} };
  let s = newGame('sim', 'Simulada', seed), quiet = 0, began = 0, last = 0;
  /** Aceita a oferta que mais aproveita o que há na prateleira, entrega, conserta a nave, e larga o pedido encalhado. */
  const office = () => {
    if (!p.seeks) return;
    if (s.offers.length) {
      const score = (i: number) => s.offers[i].modules.filter((m) => s.stock.some((o) => !isMade(o.peca) && near(m.rules[0], o.peca, 25))).length;
      [s, began, last] = [accept(s, score(1) > score(0) ? 1 : 0), s.day, s.day];
    }
    const { filled } = s, left = needsOf(s).length;
    s = fill(s, p, rng);
    if (s.filled > filled) out.orders.push(s.day - began + 1);
    else if (needsOf(s).length < left) last = s.day;
    else if (s.order && s.day - last >= GIVE_UP) { s = quit(s); out.quits++; }
    const { repairs } = s;
    s = mend(s, p, rng);
    if (s.repairs > repairs) out.repairs.push(s.day);
  };
  /** Desmonta e monta tudo o que há. */
  const work = () => { for (;;) { if (!s.salvage) s = bring(s, 0); if (!s.salvage) break; s = stripAll(s, p, rng); } office(); s = build(s, p, rng); };
  /** Todo mundo cata o que há no chão, enquanto cabe. */
  const gather = () => { for (const { spot } of s.scrap) if (s.stock.length < 32) s = pickUp(s, spot); };
  for (let d = 0; d < days; d++) {
    gather();
    work();
    while (s.visits.length) {
      s = ringBell(s);
      const { client, kind } = s.client!, before = s.today.earned;
      s = kind === 'sell' ? buy(s, p) : sell(s, p);
      if (s.client) s = dismiss(s);
      if (s.today.earned > before) out.clients[client] = (out.clients[client] ?? 0) + s.today.earned - before;
      work();
    }
    quiet = s.today.sold || s.today.bought ? 0 : quiet + 1;
    const idle = !s.salvage;
    s = closeDay(s);
    if (idle && s.salvage) [out.help, quiet] = [out.help + 1, 0];
    out.still = Math.max(out.still, quiet);
    out.debt = Math.max(out.debt, s.debt);
    out.log.push(s.money - s.debt);
    watch?.(s);
  }
  return out;
}

/** Em que parte das montagens sorteadas cada cliente é o que mais paga. `mixed`: com defeito e fusão, como sai de mãos comuns. */
export function shares(n: number, mixed: boolean): Record<ClientId, number> & { none: number } {
  const rng = stream(`economia|melhor|${mixed}`), count = { ...Object.fromEntries(CLIENT_IDS.map((id) => [id, 0])), none: 0 } as Record<ClientId, number> & { none: number };
  const finish = (): TipoAcabamento => { const k = rng.nextInt(10); return !mixed || k < 7 ? 'SOLDA_LIMPA' : k < 9 ? 'SOLDA_TORTA' : 'GAMBIARRA'; };
  let total = 0;
  for (let i = 0; i < n; i++) {
    const placed = randomBuild(2 + (i % 3), rng), r = powerOn({ pecas_posicionadas: placed, conexoes: facingJoints(placed, finish) }, 'x');
    if (r.falha && !mixed) continue;
    const paid = CLIENT_IDS.map((id) => (refusalOf(id, r.peca) ? 0 : clientPrice(id, r.peca))), top = Math.max(...paid);
    count[top > 0 ? CLIENT_IDS[paid.indexOf(top)] : 'none']++;
    total++;
  }
  for (const k of [...CLIENT_IDS, 'none'] as const) count[k] /= total;
  return count;
}

export const median = (l: readonly number[], at = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * at))];
export const TARGET = 4500;
/** O dinheiro do cuidadoso no dia 20 antes da etapa 7B. Com a nave paga, ele não pode ter mais: senão o conserto não pesa. */
const PURSE = 5739;
/** O dia em que juntou a taxa do setor 2; Infinity se nunca. */
/** O dia em que terminou o primeiro trecho da nave; Infinity se nunca. */
export const sails = (r: Played) => r.repairs[REPAIRS.length - 1] ?? Infinity;
export const reach = (r: Played) => { const d = r.log.findIndex((x) => x >= TARGET); return d < 0 ? Infinity : d + 1; };

/** Partidas de cada jogador, por volta. O cuidadoso decide quase tudo, e com 24 a mediana do dinheiro dele erra 10%: joga mais, e só até o dia que se julga. */
const GAMES: Record<PlayerId, number> = { cuidadoso: 72, misto: 24, apressado: 24, preguicoso: 24, atravessador: 40, catador: 24 };
const DAYS: Record<PlayerId, number> = { cuidadoso: 40, misto: 60, apressado: 60, preguicoso: 60, atravessador: 60, catador: 60 };
type Job = { play: PlayerId; seed: number } | { shares: boolean };
const run = (j: Job) => ('play' in j ? play(j.play, j.seed, DAYS[j.play]) : shares(3000, j.shares));

if (!isMainThread && workerData === 'economia') parentPort!.on('message', (j: Job) => parentPort!.postMessage(run(j)));
else if (import.meta.main) {
  const times = Math.max(1, Number(process.argv[2]) || 1), jobs: Job[] = [{ shares: false }, { shares: true }, ...(Object.keys(GAMES) as PlayerId[]).flatMap((who) => Array.from({ length: GAMES[who] * times }, (_, i) => ({ play: who, seed: i + 1 })))];
  const results: ReturnType<typeof run>[] = [];
  let next = 0;
  // Um núcleo fica livre para o resto do computador.
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() - 1)) }, () => new Promise<void>((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: 'economia' }), feed = () => { if (next >= jobs.length) return void w.terminate().then(() => resolve()); const at = next++; w.once('message', (r) => { results[at] = r; feed(); }); w.postMessage(jobs[at]); };
    w.on('error', reject);
    feed();
  })));
  const [clean, mixed] = results as ReturnType<typeof shares>[], games = results.slice(2) as Played[], of = (who: PlayerId) => games.filter((g) => g.who === who), number = (x: number) => String(Math.round(x)).padStart(6);
  const day = (x: number) => (Number.isFinite(x) ? String(x) : '-').padStart(3);
  console.log('Jogador         Dia 20 (de 10% a 90%)        Fim    4500     Lotes   Dívida  Parado   Reparos (último, de 10% a 90%)  Dias/encomenda  Desiste');
  for (const who of Object.keys(PLAYERS) as PlayerId[]) {
    const l = of(who), d20 = l.map((g) => g.log[19]), got = l.map(reach).filter(Number.isFinite), first = median(l.map(reach)), took = l.flatMap((g) => g.orders), ship = [0, 1, 2].map((k) => day(median(l.map((g) => g.repairs[k] ?? Infinity)))).join('/');
    console.log(`${who.padEnd(13)}${number(median(d20))} (${number(median(d20, 0.1))} a${number(median(d20, 0.9))}) ${number(median(l.map((g) => g.log.at(-1)!)))}   ${String(Math.round((100 * got.length) / l.length)).padStart(3)}% ${Number.isFinite(first) ? `dia ${String(first).padEnd(2)}` : '      '} ${number(median(l.map((g) => g.help)))} ${number(Math.max(...l.map((g) => g.debt)))} ${number(Math.max(...l.map((g) => g.still)))}${took.length ? `   ${ship} (${day(median(l.map(sails), 0.1))} a${day(median(l.map(sails), 0.9))})          ${median(took)} (${median(took, 0.9)})        ${(took.length ? l.reduce((n, g) => n + g.quits, 0) / l.length : 0).toFixed(1)}` : ''}`);
  }
  console.log('\nMelhor comprador   limpas   misto');
  for (const id of CLIENT_IDS) console.log(`${id.padEnd(17)}${(100 * clean[id]).toFixed(1).padStart(7)}% ${(100 * mixed[id]).toFixed(1).padStart(6)}%`);
  console.log(`${'nenhum'.padEnd(17)}${(100 * clean.none).toFixed(1).padStart(7)}% ${(100 * mixed.none).toFixed(1).padStart(6)}%\n`);
  const d20 = (who: PlayerId) => median(of(who).map((g) => g.log[19])), careful = of('cuidadoso'), done = median(careful.map(sails)), late = median(careful.map(sails), 0.9), pace = median(careful.flatMap((g) => g.orders)), purse = median(careful.map((g) => g.log[19])), fair = CLIENT_IDS.flatMap((id) => [clean[id], mixed[id]]);
  const rules: [string, boolean][] = [
    ['ninguém passa 5 dias sem negócio', games.every((g) => g.still < 5)],
    [`o cuidadoso termina a nave entre os dias 19 e 25, na mediana (dia ${done})`, done >= 19 && done <= 25],
    [`9 em 10 cuidadosos terminam em até 35 dias (dia ${late})`, late <= 35],
    [`uma encomenda leva de 3 a 6 dias, na mediana do cuidadoso (${pace})`, pace >= 3 && pace <= 6],
    [`no dia 20, o cuidadoso não tem mais do que tinha antes de haver nave: ${PURSE} (${purse})`, purse <= PURSE],
    ['cada cliente é o melhor em 5% a 35%, nas limpas e no misto', fair.every((x) => x >= 0.05 && x <= 0.35)],
    [`quem só cata tem menos que o apressado no dia 20 (${d20('catador')} e ${d20('apressado')})`, d20('catador') < d20('apressado')],
    [`quem só revende nunca junta ${TARGET} em 60 dias`, [...of('preguicoso'), ...of('atravessador')].every((g) => reach(g) === Infinity)],
  ];
  for (const [text, ok] of rules) console.log(`${ok ? 'ok    ' : 'FALHOU'} ${text}`);
  if (rules.some(([, ok]) => !ok)) process.exitCode = 1;
}
