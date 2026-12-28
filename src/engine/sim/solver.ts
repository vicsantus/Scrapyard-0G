// Liga a montagem e roda até estabilizar, pulsar ou fundir. Regras: docs/regras/motor/atributos-propagacao.md e reacoes-fusao.md
import { FAILURE_ORDER, REACTIONS, type Condition, type Failure, type Reaction, type Useful } from '../content/reactions.ts';
import { clamp, powInt } from '../math.ts';
import { AT, ATTRS, type Canal, type FalhaId, type StatusSimulacao, type TipoAcabamento, type UtilId } from '../types/schema.ts';
import type { Bench, Joint } from './grid.ts';

const ALPHA = 0.38, SETTLED = 0.25, MAX_TICKS = 20, REACH = 5, HYSTERESIS = 3;
/** Queda do campo com a distância, na ordem de ATTRS. Energia e Vibração não têm campo. */
const LAMBDA: readonly (number | null)[] = [0.4, null, 0.2, 0.2, 0.65, 0.65, 0.2, 0.2, 0.4, null, 0.65, 0.4];
const CONDUCTED: readonly { attr: number; channel: Canal; rate: number }[] = [
  { attr: AT.energia, channel: 'ENERGIA', rate: 0.4 }, { attr: AT.temp, channel: 'TERMICO', rate: 0.3 },
  { attr: AT.vibracao, channel: 'MECANICO', rate: 0.25 }, { attr: AT.umidade, channel: 'FLUIDO', rate: 0.25 },
];
const EFFICIENCY: Record<TipoAcabamento, number> = { SOLDA_LIMPA: 1, PARAFUSO_ESPANADO: 0.8, SOLDA_TORTA: 0.75, GAMBIARRA: 0.65 };
/** Atributos que desestabilizam quando passam do limite, e a falha que cada um nomeia. */
const CRITICAL = new Map<number, FalhaId>([[AT.temp, 'R16'], [AT.energia, 'R16'], [AT.gravidade, 'R20'], [AT.radiacao, 'R19'], [AT.vibracao, 'R23']]);
const BIPOLAR = 3;

export interface Active<R extends Reaction = Reaction> { reaction: R; group: number[] }
export interface Tick { states: number[][]; active: Active[]; instability: number }
export interface Simulation {
  status: StatusSimulacao;
  ticks: Tick[];
  /** Instabilidade antes do primeiro tick. */
  start: number;
  /** A final: 0 a 99, ou 100 se fundiu. */
  instability: number;
  cause: FalhaId | null;
  /** Índices das peças que fundiram. */
  fused: number[];
}

const isUseful = (a: Active): a is Active<Useful> => !a.reaction.fails;
const isFailure = (a: Active): a is Active<Failure> => a.reaction.fails;
export const usefulOf = (s: Simulation) => s.ticks.at(-1)!.active.filter(isUseful);
const compareGroups = (a: readonly number[], b: readonly number[]) => {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
};

export function simulate({ parts, joints, gaps }: Bench): Simulation {
  const n = parts.length, all = parts.map((_, i) => i), base = parts.map((p) => p.atributos_base);
  const zero = () => all.map(() => ATTRS.map(() => 0));
  const links = (i: number, j: number) => joints.filter((l) => (l.i === i && l.j === j) || (l.i === j && l.j === i));
  const degree = new Map(CONDUCTED.map(({ channel }) => [channel, all.map((i) => joints.filter((l) => (l.i === i || l.j === i) && l.channels.includes(channel)).length)]));

  const field = (i: number, j: number, attr: number) => {
    const { distance, occlusion } = gaps[i][j], lambda = LAMBDA[attr], far = Math.max(0, distance - 1);
    return lambda === null || distance > REACH ? 0 : occlusion / (1 + lambda * far * far);
  };
  /** Quanto do valor de `j` a peça `i` sente: o maior entre o campo e a junta que passa aquele canal. */
  const sensed = all.map((i) => all.map((j) => ATTRS.map((_, attr) => {
    if (i === j) return 1;
    const channel = CONDUCTED.find((c) => c.attr === attr)?.channel;
    return Math.max(field(i, j, attr), ...links(i, j).filter((l) => channel && l.channels.includes(channel)).map((l) => EFFICIENCY[l.finish]));
  })));
  const joined = all.map((i) => all.map((j) => links(i, j).length > 0));

  let X = base.map((v) => [...v]);
  /** O que as próprias reações tiraram no tick anterior: não conta contra o gatilho delas. */
  let taken = zero();
  let lit = new Set<string>();

  function find(): Active[] {
    const Z = X.map((v, i) => v.map((x, a) => x + taken[i][a]));
    const shorts = (i: number, j: number, slack: number) => links(i, j).some((l) => {
      const side = (k: number) => l.sides[k === l.i ? 0 : 1];
      return [[i, j], [j, i]].some(([live, wet]) => Z[live][AT.energia] >= 70 - slack && Z[wet][AT.umidade] >= 65 - slack
        && (side(live).includes('ENERGIA') || side(wet).includes('FLUIDO')));
    });
    const insulated = (i: number) => parts[i].tags_material.includes('ISOLANTE');

    /** As participantes, se a reação vale em torno de `p`: uma condição dela e uma de vizinho, no mínimo. */
    const around = (r: Reaction, p: number, slack: number): number[] | null => {
      const near = all.filter((j) => j !== p && (r.id !== 'R17' || shorts(p, j, slack))
        && (r.id !== 'R18' || (gaps[p][j].distance <= 1 && !insulated(p) && !insulated(j))));
      const whole = r.id === 'R17' || r.id === 'R18';
      const read = (j: number, c: Condition) => {
        const x = Z[j][c.attr] * (whole ? 1 : sensed[p][j][c.attr]) * c.sign;
        return x >= c.min - slack && x <= c.max + slack ? x : -1;
      };
      let own = 0;
      const who = new Set<number>(), others: { value: number; j: number }[] = [];
      for (const any of r.conditions) {
        const mine = any.some((c) => read(p, c) >= 0);
        let best = { value: -1, j: -1 };
        for (const j of near) for (const c of any) if (read(j, c) > best.value) best = { value: read(j, c), j };
        if (mine) own++;
        if (best.j >= 0) others.push(best);
        if (!mine && best.j < 0) return null;
        who.add(mine ? p : best.j);
      }
      if (!own || !others.length) return null;
      if (who.size < 2) who.add(others.sort((a, b) => b.value - a.value || a.j - b.j)[0].j);
      return [...who].sort((a, b) => a - b);
    };

    const next = new Set<string>(), out: Active[] = [];
    for (const reaction of REACTIONS) {
      const found = new Map<string, number[]>();
      for (const p of all) for (const slack of [0, HYSTERESIS]) {
        const group = around(reaction, p, slack), key = `${reaction.id}:${group}`;
        if (group && (!slack || lit.has(key)) && !found.has(key)) found.set(key, group);
      }
      const used = new Set<number>();
      for (const [key, group] of [...found].sort((a, b) => Number(lit.has(b[0])) - Number(lit.has(a[0])) || compareGroups(a[1], b[1]))) {
        if (group.some((i) => used.has(i))) continue;
        group.forEach((i) => used.add(i));
        next.add(key);
        out.push({ reaction, group });
      }
    }
    lit = next;
    return out;
  }

  /** Condução, calor de solda torta e ruído de parafuso espanado. Devolve as R16 de solda torta em loop. */
  function conduct(F: number[][], cold: Set<number>): Active[] {
    const loops: Active[] = [], hot = (k: number) => base[k][AT.temp] >= 15 && base[k][AT.energia] >= 40;
    for (const { i, j, finish, channels } of joints) {
      for (const { attr, channel, rate } of CONDUCTED) {
        if (!channels.includes(channel)) continue;
        const g = (rate * (channel === 'ENERGIA' && (cold.has(i) || cold.has(j)) ? 1.35 : 1)) / Math.max(degree.get(channel)![i], degree.get(channel)![j]);
        const flow = g * EFFICIENCY[finish] * (X[j][attr] - X[i][attr]);
        F[i][attr] += flow;
        F[j][attr] -= flow;
        if (channel === 'ENERGIA' && finish === 'SOLDA_TORTA') {
          const heat = 0.25 * Math.abs(g * (X[j][attr] - X[i][attr]));
          F[i][AT.temp] += heat;
          F[j][AT.temp] += heat;
          if (hot(i) && hot(j)) loops.push({ reaction: REACTIONS.find((r) => r.id === 'R16')!, group: [i, j] });
        }
      }
      if (finish === 'PARAFUSO_ESPANADO') for (const k of [i, j]) { F[k][AT.vibracao] += 5; F[k][AT.barulho] += 5; }
    }
    return loops;
  }

  function react(F: number[][], useful: Active<Useful>[]) {
    const times = new Map<UtilId, number>();
    taken = zero();
    for (const { reaction: r, group } of useful) {
      const count = times.get(r.id) ?? 0, k = powInt(0.5, count);
      times.set(r.id, count + 1);
      for (const [a, v] of r.gain) {
        const level = (i: number) => base[i][a] * Math.sign(v), min = Math.min(...group.map(level)), owners = group.filter((i) => level(i) === min);
        for (const i of owners) F[i][a] += (v * k) / owners.length;
      }
      const reduce = (a: number, amount: (x: number) => number) => {
        for (const i of group) if (F[i][a] > 0) {
          const q = Math.min(F[i][a], amount(F[i][a]) * k);
          F[i][a] -= q;
          taken[i][a] += q;
        }
      };
      for (const [a, v] of r.cut) reduce(a, (x) => x * v);
      for (const [a, v] of r.take) reduce(a, () => v);
    }
  }

  const ticks: Tick[] = [], start = Math.max(0, ...parts.map((p) => (p.eh_fundida ? p.volatilidade : 0)));
  const tape = joints.filter((l: Joint) => l.finish === 'GAMBIARRA').length;
  let status: StatusSimulacao = 'PULSANTE', instability = start, failures: Active<Failure>[] = [], fused = new Set<number>(), excessCause: FalhaId | undefined;

  while (ticks.length < MAX_TICKS) {
    const found = find(), useful = found.filter(isUseful);
    const damped = useful.some((a) => a.reaction.id === 'R13') || X.some((v) => v[AT.gravidade] >= 15);
    const F = base.map((v) => [...v]);
    const loops = conduct(F, new Set(useful.filter((a) => a.reaction.id === 'R03').flatMap((a) => a.group)));
    failures = [...found.filter(isFailure).filter((a) => a.reaction.id !== 'R23' || !damped), ...loops.filter(isFailure)];
    for (const i of all) for (const j of all)
      if (i !== j && !joined[i][j] && Math.abs(X[j][AT.temp]) >= 15) F[i][AT.temp] += 0.1 * field(i, j, AT.temp) * X[j][AT.temp];
    react(F, useful);

    fused = new Set(failures.flatMap((a) => a.group));
    excessCause = undefined;
    let excess = 0, change = 0;
    X = X.map((v, i) => v.map((x, a) => {
      const raw = (1 - ALPHA) * x + ALPHA * (a < BIPOLAR ? F[i][a] : Math.max(0, F[i][a])), cause = CRITICAL.get(a);
      if (cause) {
        const over = Math.abs(raw) - Math.max(85, Math.abs(base[i][a]));
        if (over > 0) fused.add(i);
        if (over > excess) { excess = over; excessCause = cause; }
      }
      const value = clamp(raw, a < BIPOLAR ? -100 : 0, 100);
      change = Math.max(change, Math.abs(value - x));
      return value;
    }));
    instability += 1.4 * excess + 14.5 * new Set(failures.map((a) => a.reaction.id)).size + tape;
    ticks.push({ states: X, active: [...useful, ...failures], instability });
    if (instability >= 100) { status = 'FALHA_FUSAO'; break; }
    if (change < SETTLED && !failures.length) { status = 'ESTAVEL'; break; }
  }

  if (status === 'PULSANTE') {
    const last = ticks.slice(-4), swing = (i: number, a: number) => { const l = last.map((t) => t.states[i][a]); return Math.max(...l) - Math.min(...l); };
    if (failures.length || all.some((i) => ATTRS.some((_, a) => swing(i, a) > 20))) { status = 'FALHA_FUSAO'; excessCause = 'R23'; }
  }
  if (status !== 'FALHA_FUSAO') {
    const ids = new Set(ticks.at(-1)!.active.map((a) => a.reaction.id));
    const relief = REACTIONS.reduce((s, r) => s + (!r.fails && ids.has(r.id) ? r.relief : 0), 0);
    return { status, ticks, start, instability: clamp(instability + (status === 'PULSANTE' ? 15 : 0) - relief, 0, 99), cause: null, fused: [] };
  }
  // Oscilação, ou peça volátil que chega a 100 só com gambiarras: ninguém é culpado, então funde tudo, como R23.
  const cause = FAILURE_ORDER.find((id) => failures.some((a) => a.reaction.id === id)) ?? excessCause ?? 'R23';
  return { status, ticks, start, instability: 100, cause, fused: fused.size ? [...fused].sort((a, b) => a - b) : all };
}
