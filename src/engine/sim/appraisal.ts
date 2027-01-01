// O que a criação faz e quanto vale. Regra e pseudocódigo: docs/regras/motor/avaliacao.md
import { USEFUL } from '../content/reactions.ts';
import { clamp, compare, cosine, dot, powInt, sum, tanhDet } from '../math.ts';
import { AT, ATTRS, type AtributoId, type Avaliacao, type ConflitoId, type DefectId, type FuncaoEmergente, type FuncaoUtil, type Laudo, type Peca, type UtilId, type VetorAtributos12D } from '../types/schema.ts';
import type { Bench } from './grid.ts';
import { usefulOf, type Simulation } from './solver.ts';

/** Teto suave: linear até 70, depois se aproxima de 100. */
export const softCap = (e: number) => (e <= 0 ? 0 : e <= 70 ? e : 70 + 30 * tanhDet((e - 70) / 45));

/** Os estados das peças num vetor só. Cada valor a mais no mesmo sentido pesa 0.55 do anterior, e o oposto desconta 70%. */
export const consolidate = (states: readonly VetorAtributos12D[]): number[] => ATTRS.map((_, a) => {
  const side = (sign: number) => states.map((v) => v[a] * sign).filter((x) => x > 0).sort((x, y) => y - x);
  const plus = side(1), minus = side(-1), weigh = (l: number[]) => sum(l.map((x, k) => x * powInt(0.55, k)));
  return weigh(plus) >= weigh(minus) ? softCap(weigh(plus) - 0.7 * sum(minus)) : -softCap(weigh(minus) - 0.7 * sum(plus));
});

interface Archetype { id: FuncaoUtil; target: number[]; axes: [number, 1 | -1][]; best2: boolean }
/** Nos eixos, `-` no fim marca o polo negativo. `best2` usa só os 2 maiores eixos. */
const archetype = (id: FuncaoUtil, target: Partial<Record<AtributoId, number>>, axes: string, best2 = false): Archetype =>
  ({ id, target: ATTRS.map((a) => target[a] ?? 0), best2, axes: axes.split(' ').map((x) => [AT[x.replace('-', '') as AtributoId], x.endsWith('-') ? -1 : 1]) });
const ARCHETYPES: readonly Archetype[] = [
  archetype('REFRIGERACAO', { temp: -1, umidade: 0.25, energia: -0.15, radiacao: -0.3, fumaca: -0.4, fedor: -0.4 }, 'temp-'),
  archetype('ILUMINACAO', { brilho: 1, energia: 0.2, radiacao: 0.25, fumaca: -0.35 }, 'brilho'),
  archetype('GERADOR_ENERGIA', { energia: 1, radiacao: 0.3, magnetismo: 0.25, temp: 0.15, umidade: -0.3, fedor: -0.1 }, 'energia'),
  archetype('PROPULSOR', { gravidade: -1, temp: 0.45, vibracao: 0.2, energia: -0.05 }, 'gravidade-'),
  archetype('MUSICA_ALERTA', { barulho: 1, vibracao: 0.6, fumaca: 0.2, energia: 0.1, radiacao: -0.2 }, 'barulho vibracao'),
  archetype('ARMA_IMPROVISADA', { radiacao: 0.75, temp: 0.6, energia: 0.6, magnetismo: 0.5, vibracao: 0.35, barulho: 0.1, gravidade: -0.5, umidade: -0.2 }, 'temp energia radiacao magnetismo barulho', true),
  archetype('BIOCULTIVO_SUPORTE', { vivo: 1, umidade: 0.95, brilho: 0.25, radiacao: -0.5, fumaca: -0.4 }, 'vivo umidade'),
  archetype('ARTE_BIZARRA', { brilho: 0.65, vivo: 0.6, fumaca: 0.5, radiacao: 0.35, barulho: 0.35, gravidade: -0.5 }, 'brilho vivo gravidade- fumaca', true),
];

/** Função principal, com até 2 secundárias. Abaixo de 0.45 é sucata. */
export function detect(vector: VetorAtributos12D, reactions: readonly UtilId[], fused: number): { main: FuncaoEmergente; score: number; others: { id: FuncaoUtil; score: number }[] } {
  const v = vector.map((x) => x / 100);
  const ranking = ARCHETYPES.map(({ id, target, axes, best2 }) => {
    const ramps = axes.map(([a, sign]) => clamp((v[a] * sign - 0.1) / 0.6, 0, 1)).sort((a, b) => b - a), used = best2 ? ramps.slice(0, 2) : ramps;
    const p = cosine(v, target) * (sum(used) / used.length), tags = USEFUL.filter((r) => reactions.includes(r.id) && r.functions.includes(id)).length;
    return { id, score: Math.min(1.2, p + (1 - p) * 0.5 * p + 0.14 * tags + (id === 'ARTE_BIZARRA' ? 0.16 * Math.min(2, fused) : 0)) };
  }).sort((a, b) => b.score - a.score || compare(a.id, b.id));
  const [first, ...rest] = ranking;
  return first.score < 0.45 ? { main: 'SUCATA_INDEFINIDA', score: first.score, others: [] } : { main: first.id, score: first.score, others: rest.slice(0, 2).filter((x) => x.score >= 0.55) };
}

export interface Buyer {
  pref_atributos: VetorAtributos12D;
  w_instab: number; s_defeito: number; s_limpo: number; w_linhagem_extra: number;
  /** Quem falta vale 1. */
  peso_funcao: Partial<Record<FuncaoEmergente, number>>;
}
/** Sem comprador: o preço de referência do laudo. */
const REFERENCE: Buyer = { pref_atributos: ATTRS.map(() => 0), w_instab: 0, s_defeito: 1, s_limpo: 1, w_linhagem_extra: 0, peso_funcao: {} };

export interface Entry extends Laudo {
  /** Saiu estável da alavanca: só criação vira Bomba. */
  made?: true;
  /** Soma dos pesos dos defeitos. */
  flaws: number;
  /** Vetores das últimas vendas, da mais nova para a mais velha. */
  sales?: readonly VetorAtributos12D[];
}
/** Energia muito alta numa criação nervosa. Vale seja qual for a função, e nunca em peça bruta nem fundida. */
export const isBomb = (e: Entry): boolean => !!e.made && e.vector[AT.energia] >= 75 && e.instability >= 40;
/** O nível de uma peça feita de outras: a média, pesada pelo valor-base. */
export const techOf = (parts: readonly Pick<Peca, 'tecnologia' | 'valor_base'>[]): number => Math.round(sum(parts.map((p) => p.tecnologia * p.valor_base)) / sum(parts.map((p) => p.valor_base)));
export type Priced = Omit<Avaliacao, 'conflitos' | 'pecas_ociosas_ids' | 'defeitos'>;

export function price(e: Entry, buyer: Buyer = REFERENCE): Priced {
  const { main, score, others } = detect(e.vector, e.reactions, e.fused), job: FuncaoEmergente = isBomb(e) ? 'BOMBA' : main, v = e.vector.map((x) => x / 100);
  const effective = e.value <= 500 ? e.value : 500 + 250 * tanhDet((e.value - 500) / 350);
  const bonuses = e.reactions.map((id, i) => ({ reacao_id: id, bonus: USEFUL.find((r) => r.id === id)!.bonus * powInt(0.5, e.reactions.slice(0, i).filter((x) => x === id).length) }));

  const m_funcao = main === 'SUCATA_INDEFINIDA' ? 0.65 : Math.min(1.5, 0.7 + 0.6 * score + 0.06 * others.length);
  const m_reacoes = clamp(1 + sum(bonuses.map((b) => b.bonus)) - e.discount, 0.55, 1.6);
  const frugal = e.parts <= 3 && !e.idle && score >= 0.7 ? 1.1 : 1;
  const m_eficiencia = clamp(((0.5 + (0.5 * (e.parts - e.idle)) / e.parts) / (1 + 0.16 * Math.max(0, e.parts - 4))) * frugal, 0.35, 1.15);
  const m_linhagem = Math.min(1.65, 1 + 0.07 * clamp(e.origins - 1, 0, 4) + 0.1 * Math.min(3, e.fused) + 0.05 * Math.min(3, e.depth));
  const m_acabamento = e.flaws === 0 ? Math.min(1.25, 1 + buyer.s_limpo * 0.08) : clamp(1 + buyer.s_defeito * (Math.max(0.5, 1 - e.flaws) - 1), 0.5, 1.25);

  const alike = sum((e.sales ?? []).map((sale, age) => {
    const sim = cosine(e.vector, sale);
    return sim > 0.65 ? ((sim - 0.65) / 0.35) * powInt(0.85, age) : 0;
  }));
  const m_novidade = Math.max(0.35, 1 / (1 + 0.45 * alike));
  const align = dot(v, buyer.pref_atributos) / Math.max(1.5, sum(v.map(Math.abs))) + (e.vector[AT.radiacao] >= 75 ? 0.3 * buyer.pref_atributos[AT.radiacao] : 0);
  const m_cliente = clamp(
    (buyer.peso_funcao[job] ?? 1) * (1 + 0.55 * align + 0.45 * buyer.w_instab * (e.instability / 100) + buyer.w_linhagem_extra * (m_linhagem - 1)), 0.35, 2.15);

  // Duas retas: 0.7 em 0, 1 em 50 e 1.4 em 100.
  const m_tecnologia = 1 + ((e.tech - 50) / 50) * (e.tech < 50 ? 0.3 : 0.4);

  const total = Math.max(0.1 * e.value, effective * m_funcao * m_reacoes * m_eficiencia * m_linhagem * m_acabamento * m_novidade * m_cliente * m_tecnologia);
  return {
    funcao_primaria: job, score_funcao_primaria: score,
    // Na Bomba, a função que ela teria vira a primeira das secundárias.
    funcoes_secundarias: [...(job === 'BOMBA' && main !== 'SUCATA_INDEFINIDA' ? [main as FuncaoUtil] : []), ...others.map((x) => x.id)].slice(0, 2),
    valor_base_bruto: e.value, valor_base_efetivo: effective, bonus_reacoes: bonuses,
    multiplicadores: { m_funcao, m_reacoes, m_eficiencia, m_linhagem, m_acabamento, m_novidade, m_cliente, m_tecnologia },
    preco_final_creditos: Math.round(total * 100) / 100,
  };
}

const FLAW: Record<DefectId, number> = {
  SOLDA_TORTA: 0.06, PONTA_CHAMUSCADA: 0.06, RISCO_LIXA: 0.06, PARAFUSO_ESPANADO: 0.08, RISCO_CORTE: 0.08,
  MANCHA_TEMPERA: 0.08, VALVULA_EMPENADA: 0.08, GAMBIARRA: 0.12, CICATRIZ_NECROSADA: 0.12,
};

/** Medidos no estado final. Cada um conta uma vez. */
export function conflictsOf({ joints }: Pick<Bench, 'joints'>, states: readonly VetorAtributos12D[], reactions: readonly UtilId[]): Avaliacao['conflitos'] {
  type Side = [attr: number, limit: number];
  const over = (i: number, [a, limit]: Side) => (limit < 0 ? states[i][a] <= limit : states[i][a] >= limit);
  const joined = (a: Side, b: Side) => joints.some(({ i, j }) => (over(i, a) && over(j, b)) || (over(j, a) && over(i, b)));
  const has = (side: Side) => states.some((_, i) => over(i, side)), power: Side = [AT.energia, 40], alive: Side = [AT.vivo, 40];
  const all: [ConflitoId, number, boolean][] = [
    ['CONF_UMID_ENER', 0.18, joined([AT.umidade, 40], power)],
    ['CONF_GRAV_OPOSTA', 0.12, has([AT.gravidade, 40]) && has([AT.gravidade, -40])],
    ['CONF_SIFAO_ENER', 0.12, joined([AT.energia, -75], power)],
    ['CONF_VIVO_TEMP', 0.12, joined(alive, [AT.temp, 75]) || joined(alive, [AT.temp, -75])],
    ['CONF_FUM_BRILHO', 0.08, has([AT.fumaca, 40]) && has([AT.brilho, 40]) && !reactions.includes('R15') && !reactions.includes('R26')],
    ['CONF_VIB_ENER', 0.05, joined([AT.vibracao, 40], power)],
  ];
  return all.filter(([, , on]) => on).map(([conflito_id, desconto]) => ({ conflito_id, desconto }));
}

/** Acabamentos ruins das juntas, que contam como defeito. */
export const badJoints = (joints: Bench['joints']) => joints.flatMap((l): DefectId[] => (l.finish === 'SOLDA_LIMPA' ? [] : [l.finish]));

const flawsOf = (defects: readonly DefectId[]) => sum(defects.map((d) => FLAW[d]));
/** Algum eixo-chave da função em 40 ou mais, no sinal certo: a peça ajuda, mesmo fora de reação. Sucata não tem eixo. */
const serves = (main: FuncaoEmergente, v: VetorAtributos12D) => !!ARCHETYPES.find((a) => a.id === main)?.axes.some(([a, sign]) => v[a] * sign >= 40);

/** A peça como o preço a vê. A criação traz o laudo de quando nasceu; as outras contam como uma montagem de uma peça só. */
export function entryOf(peca: Peca, sales: readonly VetorAtributos12D[] = []): Entry {
  const vector = peca.atributos_base, { linhagem: l } = peca, fused = peca.eh_fundida ? 1 : 0;
  const own = !peca.eh_fundida && peca.laudo;
  const laudo: Laudo = own || {
    vector, reactions: [], parts: 1, idle: serves(detect(vector, [], fused).main, vector) ? 0 : 1, value: peca.valor_base,
    origins: l.origens_dominantes.length, fused, depth: l.profundidade_recursiva, tech: peca.tecnologia, discount: 0, instability: peca.eh_fundida ? peca.volatilidade : 0,
  };
  return { ...laudo, ...(own && { made: true as const }), flaws: flawsOf(peca.defeitos), sales };
}

/** O laudo da montagem ligada, e o que a criação guarda dele. */
export function appraise(bench: Bench, s: Simulation): Avaliacao & { laudo: Laudo } {
  const { parts, joints } = bench, { states } = s.ticks.at(-1)!, vector = consolidate(states);
  const useful = usefulOf(s), reactions = useful.map((a) => a.reaction.id), fused = parts.filter((p) => p.eh_fundida).length;
  const { main } = detect(vector, reactions, fused), idle = parts.filter((_, i) => !useful.some((a) => a.group.includes(i)) && !serves(main, states[i]));
  const conflitos = conflictsOf(bench, states, reactions), defeitos = [...parts.flatMap((p) => p.defeitos), ...badJoints(joints)];
  const laudo: Laudo = {
    vector: vector.map((x) => x || 0), // o save não guarda -0
    reactions, parts: parts.length, idle: idle.length, value: sum(parts.map((p) => p.valor_base)),
    origins: new Set(parts.flatMap((p) => p.linhagem.origens_dominantes.map((o) => o.origem))).size, fused,
    depth: Math.max(...parts.map((p) => p.linhagem.profundidade_recursiva)),
    tech: techOf(parts), discount: sum(conflitos.map((c) => c.desconto)), instability: s.instability,
  };
  return { ...price({ ...laudo, made: true, flaws: flawsOf(defeitos) }), conflitos, pecas_ociosas_ids: idle.map((p) => p.id), defeitos, laudo };
}
