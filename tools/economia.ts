// Joga dias de Scrapyard 0G com jogadores de mentira e as ações de verdade, e confere o equilíbrio do dinheiro.
//   npm run economia             os 5 jogadores, 60 dias, e quem é o melhor comprador
//   npm run economia -- 3        três vezes mais partidas
// Os números que ele julga estão em src/engine/content/clients.ts. Sai com erro se um critério falhar.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { CLIENTS } from '../src/engine/content/clients.ts';
import { fixadoresOf, OBJECTS } from '../src/engine/content/objects.ts';
import type { Sfc32Stream } from '../src/engine/rng/prng.ts';
import { entryOf, price } from '../src/engine/sim/appraisal.ts';
import { buyFrom, clientPrice, dismiss, floorOf, type Item, limitOf, refusalOf, ringBell, sellTo, sellable } from '../src/engine/sim/counter.ts';
import { closeDay } from '../src/engine/sim/day.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { bring, extract, inspect, loosen, polish, treasureOf, trigger } from '../src/engine/sim/salvage.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { newGame, switchOn, keep } from '../src/engine/sim/worldState.ts';
import { CLIENT_IDS, type ClientId, type FixadorId, type GameState, type Montagem, type PartId, partsOf, type Peca, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { randomArrangement, randomBuild, stream } from './arrangements.ts';

/** `tries`: montagens que testa antes de escolher; 0 só revende. `torn` e `hurt`: em 10, quantas soldas e quantas peças saem marcadas. `sells`: a fração do limite que pede. `rounds`: até que rodada segura a oferta ao comprar.
 * `leftovers`: vende sobra mesmo tendo criação. `waits`: só vende peça solta por mais que isto, sobre o valor-base. `full`: arranca do comprador tudo o que ele cede. */
interface Player { tries: number; torn: number; hurt: number; sells: number; rounds: 0 | 1 | 2; leftovers?: true; waits?: number; full?: true }
export const PLAYERS = {
  cuidadoso: { tries: 8, torn: 1, hurt: 1, sells: 0.95, rounds: 2 },
  misto: { tries: 3, torn: 2, hurt: 2, sells: 0.9, rounds: 1, leftovers: true },
  apressado: { tries: 3, torn: 3, hurt: 4, sells: 0.85, rounds: 0 },
  preguicoso: { tries: 0, torn: 0, hurt: 3, sells: 0.8, rounds: 0 },
  atravessador: { tries: 0, torn: 0, hurt: 0, sells: 1, rounds: 2, waits: 1.4, full: true },
} satisfies Record<string, Player>;
export type PlayerId = keyof typeof PLAYERS;
export interface Played { who: PlayerId; seed: number; log: number[]; help: number; debt: number; /** Dias seguidos sem negócio nenhum. */ still: number; clients: Partial<Record<ClientId, number>> }

const isMade = (p: Peca) => p.blueprint_id === 'BAKED' || p.blueprint_id === 'FUSED';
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
/** Sorteia montagens com o que há solto, liga, e guarda a que mais rende por peça, na média dos clientes. */
function build(s: GameState, p: Player, rng: Sfc32Stream): GameState {
  const finish = (): TipoAcabamento => (oneIn10(rng, p.torn) ? 'SOLDA_TORTA' : 'SOLDA_LIMPA');
  while (s.stock.filter((o) => isMade(o.peca)).length < 4) {
    let best: { m: Montagem; worth: number } | null = null;
    for (let t = 0; t < p.tries; t++) {
      const loose = s.stock.map((o) => o.peca).filter((x) => !isMade(x)), picked: Peca[] = [];
      if (loose.length < 2) return s;
      for (let n = Math.min(loose.length, 2 + rng.nextInt(3)); n > 0; n--) picked.push(...loose.splice(rng.nextInt(loose.length), 1));
      const placed = randomArrangement(picked, rng);
      if (!placed) continue;
      const m = { pecas_posicionadas: placed, conexoes: facingJoints(placed, finish) }, { peca } = powerOn(m, 'x');
      const worth = CLIENT_IDS.reduce((sum, id) => sum + clientPrice(id, peca, s.sales), 0) / Math.sqrt(picked.length); // raiz: fazer duas de 2 vale mais que uma de 4
      if (!best || worth > best.worth) best = { m, worth };
    }
    if (!best) return s;
    const ready: GameState = { ...s, bench: best.m.pecas_posicionadas.map((q) => ({ id: q.peca.id, x: q.grid_x, y: q.grid_y, turns: (q.rotacao_graus / 90) as 0 | 1 | 2 | 3 })), joints: best.m.conexoes }, on = switchOn(ready);
    if (!on) throw new Error('montagem sorteada com peça solta');
    s = on.result.falha ? { ...on.state, bench: [] } : keep(ready);
  }
  return s;
}
/** Mostra o que mais rende a este cliente, e barganha. */
function sell(s: GameState, p: Player): GameState {
  const { client } = s.client!, made = s.stock.some((o) => isMade(o.peca) && !refusalOf(client, o.peca));
  let best: { id: Item; score: number } | null = null;
  for (const { peca } of s.stock) {
    if (!sellable(s, peca.id) || (made && !p.leftovers && !isMade(peca))) continue;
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
  if (s.stock.length >= 20) return dismiss(s);
  for (let round = 0; round < p.rounds && s.client; round++) s = buyFrom(s, Math.ceil(floorOf(s)! * 0.9), true).game; // segura um pouco abaixo, para ele ceder
  if (s.client?.kind !== 'sell') return s;
  return dismiss(buyFrom(s, p.rounds ? floorOf(s)! : s.client.ask, true).game);
}

export function play(who: PlayerId, seed: number, days = 60, watch?: (s: GameState) => void): Played {
  const p: Player = PLAYERS[who], rng = stream(`economia|${who}|${seed}`), out: Played = { who, seed, log: [], help: 0, debt: 0, still: 0, clients: {} };
  let s = newGame('sim', 'Simulada', seed), quiet = 0;
  /** Desmonta e monta tudo o que há. */
  const work = () => { for (;;) { if (!s.salvage) s = bring(s, 0); if (!s.salvage) break; s = stripAll(s, p, rng); } s = build(s, p, rng); };
  for (let d = 0; d < days; d++) {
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
/** O dia em que juntou a taxa do setor 2; Infinity se nunca. */
export const reach = (r: Played) => { const d = r.log.findIndex((x) => x >= TARGET); return d < 0 ? Infinity : d + 1; };

/** Partidas de cada jogador, por volta: quem monta demora mais a simular. */
const GAMES: Record<PlayerId, number> = { cuidadoso: 24, misto: 24, apressado: 24, preguicoso: 24, atravessador: 40 };
type Job = { play: PlayerId; seed: number } | { shares: boolean };
const run = (j: Job) => ('play' in j ? play(j.play, j.seed) : shares(3000, j.shares));

if (!isMainThread && workerData === 'economia') parentPort!.on('message', (j: Job) => parentPort!.postMessage(run(j)));
else if (import.meta.main) {
  const times = Math.max(1, Number(process.argv[2]) || 1), jobs: Job[] = [{ shares: false }, { shares: true }, ...(Object.keys(GAMES) as PlayerId[]).flatMap((who) => Array.from({ length: GAMES[who] * times }, (_, i) => ({ play: who, seed: i + 1 })))];
  const done: ReturnType<typeof run>[] = [];
  let next = 0;
  // Um núcleo fica livre para o resto do computador.
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() - 1)) }, () => new Promise<void>((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: 'economia' }), feed = () => { if (next >= jobs.length) return void w.terminate().then(() => resolve()); const at = next++; w.once('message', (r) => { done[at] = r; feed(); }); w.postMessage(jobs[at]); };
    w.on('error', reject);
    feed();
  })));
  const [clean, mixed] = done as ReturnType<typeof shares>[], games = done.slice(2) as Played[], of = (who: PlayerId) => games.filter((g) => g.who === who), number = (x: number) => String(Math.round(x)).padStart(6);
  console.log('Jogador         Dia 20 (de 10% a 90%)     Dia 60    4500     Lotes   Dívida  Parado');
  for (const who of Object.keys(PLAYERS) as PlayerId[]) {
    const l = of(who), d20 = l.map((g) => g.log[19]), got = l.map(reach).filter(Number.isFinite), day = median(l.map(reach));
    console.log(`${who.padEnd(13)}${number(median(d20))} (${number(median(d20, 0.1))} a${number(median(d20, 0.9))}) ${number(median(l.map((g) => g.log.at(-1)!)))}   ${String(Math.round((100 * got.length) / l.length)).padStart(3)}% ${Number.isFinite(day) ? `dia ${day}` : '      '} ${number(median(l.map((g) => g.help)))} ${number(Math.max(...l.map((g) => g.debt)))} ${number(Math.max(...l.map((g) => g.still)))}`);
  }
  console.log('\nMelhor comprador   limpas   misto');
  for (const id of CLIENT_IDS) console.log(`${id.padEnd(17)}${(100 * clean[id]).toFixed(1).padStart(7)}% ${(100 * mixed[id]).toFixed(1).padStart(6)}%`);
  console.log(`${'nenhum'.padEnd(17)}${(100 * clean.none).toFixed(1).padStart(7)}% ${(100 * mixed.none).toFixed(1).padStart(6)}%\n`);
  const careful = median(of('cuidadoso').map(reach)), fair = CLIENT_IDS.flatMap((id) => [clean[id], mixed[id]]);
  const rules: [string, boolean][] = [
    ['ninguém passa 5 dias sem negócio', games.every((g) => g.still < 5)],
    [`o cuidadoso junta ${TARGET} entre os dias 15 e 20, na mediana (dia ${careful})`, careful >= 15 && careful <= 20],
    ['cada cliente é o melhor em 5% a 35%, nas limpas e no misto', fair.every((x) => x >= 0.05 && x <= 0.35)],
    [`quem só revende nunca junta ${TARGET} em 60 dias`, [...of('preguicoso'), ...of('atravessador')].every((g) => reach(g) === Infinity)],
  ];
  for (const [text, ok] of rules) console.log(`${ok ? 'ok    ' : 'FALHOU'} ${text}`);
  if (rules.some(([, ok]) => !ok)) process.exitCode = 1;
}
