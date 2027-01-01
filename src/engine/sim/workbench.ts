// Puxar a alavanca: a montagem vira criação ou peça fundida. Regras: docs/regras/motor/reacoes-fusao.md
import { rectangle, socket } from '../content/parts.ts';
import { FAILURES } from '../content/reactions.ts';
import { sum } from '../math.ts';
import { AT, ATTRS, type Avaliacao, type Montagem, type PecaFundida, type PecaInteira, type Resultado, type VetorAtributos12D } from '../types/schema.ts';
import { appraise, badJoints, consolidate, softCap, techOf } from './appraisal.ts';
import { bakedSize, prepare, problem, type Bench } from './grid.ts';
import { mergeLineage } from './lineage.ts';
import { chooseName, drawNucleus } from './naming.ts';
import { simulate, type Simulation } from './solver.ts';

/** O que toda peça nova tem, feita das peças `who` da bancada. */
function newBody({ parts, cells, joints }: Bench, who: readonly number[], attrs: VetorAtributos12D, id: string) {
  const from = who.map((i) => parts[i]), { w, h } = bakedSize(who.flatMap((i) => cells[i]));
  const extra = Math.abs(attrs[AT.energia]) >= 40 ? 'E' : attrs[AT.umidade] >= 40 ? 'F' : '';
  return {
    id,
    escola: from.reduce((a, b) => (b.valor_base > a.valor_base ? b : a)).escola,
    valor_base: Math.round(0.85 * sum(from.map((p) => p.valor_base))),
    tecnologia: techOf(from),
    atributos_base: attrs,
    forma_celulas: rectangle(w, h),
    sockets_locais: [socket('N', 0, 0, extra), socket('O', 0, 0, extra), socket('S', w - 1, h - 1, extra), socket('L', w - 1, h - 1, extra)],
    tags_material: [],
    pecas_consumidas_resumo: from.slice(0, 6).map((p) => ({ nome: p.nome, origem_principal: p.linhagem.origens_dominantes[0].origem })),
    defeitos: [...from.flatMap((p) => p.defeitos), ...badJoints(joints.filter((l) => who.includes(l.i) && who.includes(l.j)))],
  };
}

/** A peça que nasce das que fundiram. Serve também à sucata do pátio, que já vem fundida. */
export function fuse(bench: Bench, { cause, fused }: Pick<Simulation, 'cause' | 'fused'>, id: string): PecaFundida {
  const f = FAILURES.find((x) => x.id === cause)!, from = fused.map((i) => bench.parts[i]), [[first, v1], second, [third, v3]] = f.leaves;
  /** O valor de base mais forte entre as absorvidas, com o sinal. */
  const strongest = (a: number) => from.map((p) => p.atributos_base[a]).reduce((x, y) => (Math.abs(y) > Math.abs(x) ? y : x), 0);
  const attrs = ATTRS.map(() => 0);
  attrs[first] = (f.id === 'R18' || f.id === 'R20') && strongest(first) < 0 ? -v1 : v1;
  attrs[third] = v3;
  let kept = -1;
  ATTRS.forEach((_, a) => { if (a !== first && a !== third && Math.abs(strongest(a)) > (kept < 0 ? 0 : Math.abs(strongest(kept)))) kept = a; });
  if (kept < 0) attrs[second[0]] = second[1];
  else attrs[kept] = Math.sign(strongest(kept)) * softCap(1.1 * Math.abs(strongest(kept)));
  return {
    ...newBody(bench, fused, attrs, id), blueprint_id: 'FUSED', eh_fundida: true, nome: { tipo: 'chave', chave: `fundida.${f.id}` }, linhagem: mergeLineage(from, f.anomaly),
    reacao_falha_origem: f.id, tag_anomalia: f.anomaly, volatilidade: f.volatility, cicatriz_visual_tipo: f.scar,
  };
}

function bake(bench: Bench, s: Simulation, vector: VetorAtributos12D, a: ReturnType<typeof appraise>, id: string): PecaInteira {
  const { parts } = bench, linhagem = mergeLineage(parts);
  const strong = ATTRS.map((_, i) => i).filter((i) => Math.abs(vector[i]) >= 15).sort((x, y) => Math.abs(vector[y]) - Math.abs(vector[x])).slice(0, 3);
  return {
    ...newBody(bench, parts.map((_, i) => i), vector.map((x, i) => (strong.includes(i) ? x : 0)), id), blueprint_id: 'BAKED', eh_fundida: false, linhagem, laudo: a.laudo,
    nome: chooseName(drawNucleus(a.funcao_primaria, linhagem.hash_linhagem), {
      vector, reactions: a.bonus_reacoes.map((b) => b.reacao_id), instability: s.instability, tape: a.defeitos.filter((d) => d === 'GAMBIARRA').length,
      fused: parts.filter((p) => p.eh_fundida).length, depth: Math.max(...parts.map((p) => p.linhagem.profundidade_recursiva)), parts: parts.length,
      marks: linhagem.tags_marcos, origins: linhagem.origens_dominantes.map((o) => o.origem),
    }),
  };
}

/** Quem chama sorteia o `id` da peça nova. Montagem inválida lança o código de `problem`: confira antes. */
export function powerOn(m: Montagem, id: string): Resultado {
  const wrong = problem(m);
  if (wrong) throw new Error(wrong);
  const bench = prepare(m), s = simulate(bench), last = s.ticks.at(-1)!, vector = consolidate(last.states), melted = s.status === 'FALHA_FUSAO';
  const all = melted ? null : appraise(bench, s);
  const reactions = (t: typeof last) => t.active.map((a) => ({ reacao_id: a.reaction.id, pecas_envolvidas_ids: a.group.map((i) => bench.parts[i].id) }));
  let avaliacao: Avaliacao | null = null;
  if (all) { const { laudo: _, ...rest } = all; avaliacao = rest; }
  return {
    status_simulacao: s.status,
    ticks_ate_resolucao: s.ticks.length,
    instabilidade_final: s.instability,
    historico_instabilidade: [s.start, ...s.ticks.map((t) => t.instability)],
    vetor_resultante: vector,
    reacoes_ativas: reactions(last),
    historico_reacoes: s.ticks.map(reactions),
    falha: s.cause,
    avaliacao,
    peca: all ? bake(bench, s, vector, all, id) : fuse(bench, s, id),
    soltas: melted ? bench.parts.filter((_, i) => !s.fused.includes(i)) : [],
  };
}
