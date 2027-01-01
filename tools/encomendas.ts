// Mede com o motor real que pedidos de duas exigências as encomendas podem fazer, em cada nível de objetos liberados.
//   node tools/encomendas.ts            a tabela para colar em src/engine/content/orders.ts
//   node tools/encomendas.ts --nave     que parte das montagens cumpre cada criação da lista da nave, em cada nível
//   node tools/encomendas.ts 4          exige que 4% das montagens ao acaso sirvam, em vez de 3%
// Entra o par em que alguma peça bruta chega perto do pedido e estoura o limite, e nenhuma cumpre os dois. Regra: docs/regras/metas/megaprojetos.md
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { type Level, type ModuleSpec, REPAIRS } from '../src/engine/content/orders.ts';
import { PARTS, newPart } from '../src/engine/content/parts.ts';
import { clientPrice, refusalOf } from '../src/engine/sim/counter.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { meets, readings } from '../src/engine/sim/orders.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { ATTRS, CLIENT_IDS, type AtributoId, type Rule } from '../src/engine/types/schema.ts';
import { part, randomArrangement, stream } from './arrangements.ts';

export const LEVELS = [2, 3, 4, 5, 6] as const satisfies readonly Level[];
/** Os 12 atributos das peças brutas que já apareceram neste nível. */
export const rawParts = (level: Level) => PARTS.slice(0, level * 4).map((id) => readings(newPart(id, '')));

export interface Build { values: number[]; /** As peças usadas: distingue uma receita da outra. */ recipe: string; /** O que pagaria o cliente que mais paga. */ best: number }
/** Montagens ao acaso de 2 a 4 peças, com solda limpa. As que fundem ficam de fora: a encomenda não pode exigir fusão. */
export function sample(level: Level, n: number): Build[] {
  const rng = stream(`encomendas|${level}`), out: Build[] = [];
  for (let i = 0; i < n;) {
    const pool = PARTS.slice(0, level * 4).map((_, k) => k + 1), ids = Array.from({ length: 2 + (i % 3) }, () => pool.splice(rng.nextInt(pool.length), 1)[0]), placed = randomArrangement(ids.map(part), rng);
    if (!placed) continue;
    i++;
    const r = powerOn({ pecas_posicionadas: placed, conexoes: facingJoints(placed, () => 'SOLDA_LIMPA') }, 'x');
    if (!r.falha) out.push({ values: readings(r.peca), recipe: ids.sort((a, b) => a - b).join(), best: Math.max(...CLIENT_IDS.map((id) => (refusalOf(id, r.peca) ? 0 : clientPrice(id, r.peca)))) });
  }
  return out;
}
const median = (l: readonly number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
/** O pedido chama a sucata para uma armadilha: há peça que chega perto dele e estoura o limite, e nenhuma resolve sozinha. */
export const isTrap = ([want, limit]: readonly Rule[], raw: readonly number[][]): boolean => {
  const near: Rule = { ...want, value: want.value + (want.op === '>=' ? -25 : 25) };
  return !raw.some((v) => meets([want, limit], v)) && raw.some((v) => meets([near], v) && !meets([limit], v));
};

/** Para cada par, as exigências mais folgadas que ainda são uma armadilha. `least`: que parte das `n` montagens tem de servir. */
export function measure(level: Level, least: number, n = 2500): (ModuleSpec & { share: number })[] {
  const builds = sample(level, n), raw = rawParts(level), out: (ModuleSpec & { share: number })[] = [];
  const sides = ATTRS.flatMap((attr, i): [AtributoId, 1 | -1][] => (i < 3 ? [[attr, 1], [attr, -1]] : [[attr, 1]]));
  for (const [want, a] of sides) for (const [limit, b] of sides) {
    if (want === limit) continue;
    let best: (ModuleSpec & { share: number }) | null = null;
    for (let x = 50; x <= 90; x += 5) for (let y = 10; y <= 30; y += 5) {
      const rules: Rule[] = [{ attr: want, op: a > 0 ? '>=' : '<=', value: a * x }, { attr: limit, op: b > 0 ? '<=' : '>=', value: b * y }];
      if (!isTrap(rules, raw)) continue;
      const good = builds.filter((k) => meets(rules, k.values)), share = good.length / n;
      if (share >= least && new Set(good.map((k) => k.recipe)).size >= 2 && share > (best?.share ?? 0)) best = { rules, price: Math.round(median(good.map((k) => k.best))), share };
    }
    if (best) out.push(best);
  }
  return out;
}

if (!isMainThread && workerData?.level) parentPort!.postMessage(measure(workerData.level, workerData.least));
else if (import.meta.main && process.argv[2] === '--nave') {
  for (const { items } of REPAIRS) for (const item of items) if ('rules' in item) {
    console.log(item.rules.map((r) => `${r.attr} ${r.op} ${r.value}`).join(', '));
    for (const level of LEVELS) { const n = 2500, builds = sample(level, n); console.log(`  ${level}: ${((100 * builds.filter((k) => meets(item.rules, k.values)).length) / n).toFixed(1)}%   peça bruta que já cumpre: ${rawParts(level).filter((v) => meets(item.rules, v)).length}`); }
  }
} else if (import.meta.main) {
  const least = (Number(process.argv[2]) || 3) / 100;
  const all = await Promise.all(LEVELS.map((level) => new Promise<ReturnType<typeof measure>>((resolve, reject) => { const w = new Worker(new URL(import.meta.url), { workerData: { level, least } }); w.once('message', resolve); w.once('error', reject); })));
  all.forEach((l, i) => {
    console.log(`  ${LEVELS[i]}: [`);
    for (const { rules, price, share } of l) console.log(`    m(${rules.map((r) => `'${r.attr}', '${r.op}', ${r.value}`).join(', ')}, ${price}), // ${(100 * share).toFixed(1)}%`);
    console.log('  ],');
  });
}
