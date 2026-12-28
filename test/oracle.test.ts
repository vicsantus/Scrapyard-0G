// O motor contra docs/etapas/etapa1/conferir.mjs, que foi escrito antes e lê o catálogo direto.
import { describe, expect, it } from 'vitest';
import { facingJoints, prepare } from '../src/engine/sim/grid.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { simulate, usefulOf } from '../src/engine/sim/solver.ts';
import { ATTRS, type Peca, type Posicionada, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { arrangements, randomBuild, stream } from '../tools/arrangements.ts';
import { fromOracle, oracle, toOracle } from './oracle.ts';

const FINISHES: TipoAcabamento[] = ['SOLDA_LIMPA', 'SOLDA_TORTA', 'PARAFUSO_ESPANADO', 'GAMBIARRA'];
type Finish = (a: Peca, b: Peca) => TipoAcabamento;

function same(pecas: Posicionada[], finish?: Finish) {
  const m = toOracle(pecas, finish), o = oracle.simular(m), s = simulate(prepare({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas, finish) }));
  const what = pecas.map((q) => `${q.peca.blueprint_id}@${q.grid_x},${q.grid_y}r${q.rotacao_graus}`).join(' ');
  expect([s.status, s.ticks.length, s.cause, s.fused, usefulOf(s).map((a) => [a.reaction.id, a.group])], what)
    .toEqual([o.status, o.tick, o.causa, o.status === 'FALHA_FUSAO' ? o.funde : [], o.uteis.map((u: { r: { id: string }; grupo: number[] }) => [u.r.id, u.grupo])]);
  expect(new Set(s.ticks.flatMap((t) => t.active.map((a) => a.reaction.id))), what).toEqual(new Set(o.houve));
  s.ticks.at(-1)!.states.forEach((v, i) => v.forEach((x, a) => expect(Math.abs(x - o.X[i][a]), what).toBeLessThan(1e-9)));
  expect(Math.abs(s.instability - o.instab), what).toBeLessThan(1e-9);

  const r = powerOn({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas, finish) }, 'nova');
  const made = o.status === 'FALHA_FUSAO' ? oracle.fundir(m, o) : oracle.compilar(m, o);
  expect([r.status_simulacao, r.falha, r.instabilidade_final], what).toEqual([s.status, s.cause, s.instability]);
  expect([r.peca.valor_base, r.peca.defeitos, r.peca.eh_fundida && r.peca.volatilidade, r.peca.linhagem.profundidade_recursiva], what)
    .toEqual([made.valor, made.defeitos, made.fundida ? made.volatilidade : false, made.profundidade]);
  // Com mais de 4 origens o gabarito guarda as 4 primeiras; o motor, as dominantes.
  const origins = r.peca.linhagem.origens_dominantes.map((x) => x.origem);
  expect(origins, what).toHaveLength(made.origens.length);
  if (new Set(pecas.map((q) => q.peca.linhagem.origens_dominantes[0].origem)).size <= 4) expect([...origins].sort(), what).toEqual([...made.origens].sort());
  expect(r.peca.sockets_locais.map((k) => [k.direcao, k.dx, k.dy, k.canais_suportados.length]), what)
    .toEqual(made.sockets.map((k: { d: string; x: number; y: number; canal: string }) => [k.d, k.x, k.y, k.canal ? 3 : 2]));
  expect(r.peca.forma_celulas, what).toHaveLength(made.w * made.h);
  r.peca.atributos_base.forEach((x, a) => expect(Math.abs(x - made.base[a]), what).toBeLessThan(1e-9));
  if (o.status === 'FALHA_FUSAO') return { status: s.status, ratio: 0, result: r };

  const a = r.avaliacao!, v = oracle.avaliar(m, o);
  expect([a.funcao_primaria, a.funcoes_secundarias, a.conflitos.map((c) => c.conflito_id), a.pecas_ociosas_ids.length], what)
    .toEqual([v.funcao, v.sec.map((x: { nome: string }) => x.nome), oracle.conflitos(m, o).map((c: [string]) => c[0]), v.entradas.ociosas]);
  expect(Math.abs(a.preco_final_creditos - v.preco), what).toBeLessThanOrEqual(0.005 + 1e-9);
  return { status: s.status, ratio: a.preco_final_creditos / a.valor_base_bruto, result: r };
}
const round = (v: readonly number[]) => Object.fromEntries(ATTRS.map((a, i) => [a, Math.round(v[i])]).filter(([, x]) => Math.abs(x as number) >= 15));

describe('motor e gabarito dão o mesmo', () => {
  // Os números são os da coluna "No motor" do catálogo. O gabarito repete alguns arranjos girados; `arrangements` conta cada um uma vez.
  it.each([
    ['Lanterna', [11, 14, 18], 69, 0, 'ILUMINACAO', [2.41, 2.95], { temp: -48, energia: 69, gravidade: -77, radiacao: 40, brilho: 99, vivo: 65 }],
    ['Canhão', [1, 2, 9], 85, 67, 'GERADOR_ENERGIA', [2.94, 2.96], { temp: 51, energia: 95, gravidade: -27, radiacao: 55, umidade: 80, fumaca: 18, brilho: 76 }],
    ['Ímã', [13, 21, 22], 379, 0, 'MUSICA_ALERTA', [1.37, 1.96], { energia: 23, gravidade: 45, radiacao: 65, barulho: 90, magnetismo: 80, vibracao: 37 }],
  ])('em todos os arranjos da montagem %s', (_, ids, total, fused, job, range, vector) => {
    const all: Posicionada[][] = oracle.arranjos(ids).map(fromOracle), done = all.map((l) => same(l));
    const stable = done.filter((x) => x.status === 'ESTAVEL').sort((a, b) => a.ratio - b.ratio), best = stable.at(-1)!;
    expect([all.length, all.length - stable.length]).toEqual([total, fused]);
    expect(new Set(stable.map((x) => x.result.avaliacao!.funcao_primaria))).toEqual(new Set([job]));
    expect([stable[0].ratio, best.ratio].map((x) => Number(x.toFixed(2)))).toEqual(range);
    expect(round(best.result.vetor_resultante)).toEqual(vector);
    arrangements(ids).forEach((l) => same(l));
  });
  it.each([2, 3, 4, 5])('em montagens sorteadas de %i peças, com as 4 juntas', (n) => {
    const rng = stream(`oracle|${n}`), seen = new Set<string>();
    for (let k = 0; k < 250; k++) {
      const pecas = randomBuild(n, rng), drawn = new Map<string, TipoAcabamento>();
      const finish: Finish = (a, b) => {
        const key = [a.blueprint_id, b.blueprint_id].sort().join();
        if (!drawn.has(key)) drawn.set(key, FINISHES[rng.nextInt(4)]);
        return drawn.get(key)!;
      };
      seen.add(same(pecas, finish).status);
    }
    expect(seen.has('ESTAVEL') && seen.has('FALHA_FUSAO')).toBe(true);
  });
});
