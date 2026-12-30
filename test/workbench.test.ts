import { describe, expect, it } from 'vitest';
import { FAILURES } from '../src/engine/content/reactions.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { ANOMALIES, AT, type Conexao, type Peca, type PecaFundida, type Posicionada, type Resultado, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { arrangements, part, randomArrangement, randomBuild, stream } from '../tools/arrangements.ts';
import { at, fake, row } from './helpers.ts';
import { oracle } from './oracle.ts';

const on = (pecas: Posicionada[], finish: TipoAcabamento = 'SOLDA_LIMPA', conexoes: Conexao[] = facingJoints(pecas, () => finish)) => powerOn({ pecas_posicionadas: pecas, conexoes }, 'nova');
const strong = (p: Peca) => p.atributos_base.filter((x) => x !== 0).length;
const usable = (p: Peca) => p.valor_base > 0 && p.sockets_locais.length === 4 && p.forma_celulas.length <= 9 && p.atributos_base.every((x) => Math.abs(x) <= 100);
/** Tudo menos os ids, que são sorteados. */
const anonymous = (r: Resultado, ids: string[]) => ids.reduce((s, id, i) => s.replaceAll(`"${id}"`, `"#${i}"`), JSON.stringify(r));

describe('ligar', () => {
  it('recusa montagem inválida com o código', () => {
    expect(() => powerOn({ pecas_posicionadas: [], conexoes: [] }, 'x')).toThrow('EMPTY');
    expect(() => on([at(1, 7, 5)])).toThrow('OUTSIDE');
  });
  it('não mexe na montagem que recebeu', () => {
    const m = { pecas_posicionadas: [at(11, 0, 0), at(14, 1, 0), at(18, 2, 0)], conexoes: [] as Conexao[] }, before = structuredClone(m);
    powerOn(m, 'nova');
    expect(m).toEqual(before);
  });
  it('a ordem das listas e os ids não mudam nada', () => {
    const rng = stream('order');
    for (let k = 0; k < 120; k++) {
      const n = 2 + (k % 4), pecas = randomBuild(n, rng), ids = pecas.map((q) => q.peca.id), first = anonymous(on(pecas, 'GAMBIARRA'), ids);
      const fresh = ids.map(() => `u${rng.nextU32()}`), other = pecas.map((q, i) => ({ ...q, peca: { ...q.peca, id: fresh[i] } })).sort(() => rng.nextInt(2) - 0.5);
      const joints = facingJoints(other, () => 'GAMBIARRA').reverse().map((c): Conexao => (rng.nextInt(2) ? c : { ...c, peca_a_id: c.peca_b_id, socket_a_id: c.socket_b_id, peca_b_id: c.peca_a_id, socket_b_id: c.socket_a_id }));
      expect(anonymous(on(other, 'GAMBIARRA', joints), fresh)).toBe(first);
    }
  });
  it('nem com peças repetidas e mais de 10 na bancada', () => {
    const pecas = Array.from({ length: 14 }, (_, i) => ({ ...at([2, 11, 14, 18, 20][i % 5], i % 7, i < 7 ? 0 : 1), peca: { ...at([2, 11, 14, 18, 20][i % 5], 0, 0).peca, id: `a${i}` } }));
    const ids = pecas.map((q) => q.peca.id), fresh = ids.map((_, i) => `b${(i * 5) % 14}`);
    const other = pecas.map((q, i) => ({ ...q, peca: { ...q.peca, id: fresh[i] } })).reverse();
    expect(anonymous(on(other), fresh)).toBe(anonymous(on(pecas), ids));
  });
  it('PULSANTE existe com peças do catálogo, e dá 15 a mais de instabilidade', () => {
    const rng = stream('pulse');
    for (let k = 0; k < 400; k++) {
      const build = randomArrangement([24, 7, 1, 17, 18].map(part), rng), r = build && on(build);
      if (r?.status_simulacao !== 'PULSANTE') continue;
      expect([r.ticks_ate_resolucao, r.historico_instabilidade.length, r.falha]).toEqual([20, 21, null]);
      expect(r.avaliacao).not.toBeNull();
      return;
    }
    expect.unreachable('nenhum arranjo pulsou');
  });
});

describe('fusão', () => {
  it('as 10 falhas dão peça usável, com nome, volatilidade e marca', () => {
    for (const f of FAILURES) {
      const ids: number[] = oracle.MOSTRA[f.id], rng = stream(f.id);
      let r: Resultado | undefined;
      const builds = ids.length === 2 ? arrangements(ids) : Array.from({ length: 600 }, () => randomArrangement(ids.map(part), rng));
      for (const b of builds) if (b && (r = on(b)).falha === f.id) break;
      const p = r!.peca as PecaFundida;
      expect([r!.falha, r!.status_simulacao, r!.instabilidade_final, r!.avaliacao], f.id).toEqual([f.id, 'FALHA_FUSAO', 100, null]);
      expect(p).toMatchObject({ id: 'nova', blueprint_id: 'FUSED', nome: { tipo: 'chave', chave: `fundida.${f.id}` }, volatilidade: f.volatility, tag_anomalia: f.anomaly, cicatriz_visual_tipo: f.scar, reacao_falha_origem: f.id });
      expect([usable(p), strong(p) >= 2 && strong(p) <= 3, p.linhagem.tags_marcos, p.linhagem.qtd_fusoes_anomalas], f.id).toEqual([true, true, [f.anomaly], 1]);
      const again = on([{ peca: p, grid_x: 0, grid_y: 0, rotacao_graus: 0 }]);
      expect(again.historico_instabilidade[0]).toBe(f.volatility);
    }
  });
  it('quem a fusão não alcança se solta inteiro, sem os defeitos da junta', () => {
    const far = at(12, 6, 4), r = on([at(23, 0, 0), at(15, 1, 0), far]); // Núcleo e Bulbo mutam; a Bandeja está longe
    expect(r.falha).toBe('R19');
    expect(r.soltas).toEqual([far.peca]);
    expect(r.peca.linhagem.total_pecas_ancestrais).toBe(2);
  });
  it('só leva o defeito da junta entre duas absorvidas', () => {
    const pecas = row(fake('a', { radiacao: 95 }), fake('b', { vivo: 90 }), fake('c', { fedor: 20 })), joints = facingJoints(pecas);
    const taped = (n: number) => on(pecas, 'SOLDA_LIMPA', joints.map((c, i) => (i === n ? { ...c, tipo_acabamento: 'GAMBIARRA' } : c)));
    expect([taped(0).falha, taped(0).peca.defeitos, taped(1).falha, taped(1).peca.defeitos]).toEqual(['R19', ['GAMBIARRA'], 'R19', []]);
    expect(taped(1).soltas).toEqual([pecas[2].peca]);
  });
  it('o polo segue a mais forte das absorvidas', () => {
    const pole = (a: number, b: number) => (on(row(fake('a', { gravidade: a }), fake('b', { gravidade: b }))).peca.atributos_base[AT.gravidade]);
    expect([pole(95, -80), pole(80, -95)]).toEqual([85, -85]);
  });
});

describe('criação que vira peça', () => {
  const glued = on(row(fake('a', { temp: -60 }, { defeitos: ['RISCO_LIXA'], valor_base: 200 }), fake('b', { umidade: 50 })), 'SOLDA_TORTA');
  it('guarda até 3 atributos, 85% do valor e os defeitos das peças e das juntas', () => {
    expect(glued.peca).toMatchObject({ id: 'nova', blueprint_id: 'BAKED', eh_fundida: false, valor_base: 255, defeitos: ['RISCO_LIXA', 'SOLDA_TORTA'], nome: { tipo: 'receita' } });
    expect(strong(glued.peca)).toBeLessThanOrEqual(3);
    expect(glued.peca.atributos_base.every((x) => x === 0 || Math.abs(x) >= 15)).toBe(true);
    expect(glued.soltas).toEqual([]);
  });
  it('a escola é a da ingrediente mais cara', () => {
    expect(on([at(15, 0, 0), at(14, 1, 0)]).peca.escola).toBe('ALIENIGENA'); // Bulbo 65, Lâmpada 110
  });
  it('criação dentro de criação chega à profundidade 10', () => {
    let peca = at(11, 0, 0).peca;
    const values = [peca.valor_base];
    for (let k = 1; k <= 10; k++) {
      peca = on([{ peca, grid_x: 0, grid_y: 0, rotacao_graus: 0 }, at(18, 4, 0)]).peca;
      expect([peca.linhagem.profundidade_recursiva, peca.linhagem.total_pecas_ancestrais, usable(peca)]).toEqual([k, k + 1, true]);
      expect(peca.linhagem.origens_dominantes.reduce((s, o) => s + o.proporcao, 0)).toBeCloseTo(1, 9);
      values.push(peca.valor_base);
    }
    // Sozinha, uma peça perde 15% por camada: 0.85, 0.7225, ...
    let alone = at(23, 0, 0).peca;
    for (const share of [0.85, 0.723, 0.614, 0.522, 0.444, 0.377]) { alone = on([{ peca: alone, grid_x: 0, grid_y: 0, rotacao_graus: 0 }]).peca; expect(alone.valor_base / 220).toBeCloseTo(share, 1); }
  });
  it('a linhagem pesa pelas sucatas originais, corta abaixo de 5% e guarda 4 origens', () => {
    const two = on([at(1, 0, 0), at(9, 4, 0)]).peca, mixed = on([{ peca: two, grid_x: 0, grid_y: 0, rotacao_graus: 0 }, at(4, 4, 0)]).peca;
    expect(mixed.linhagem.origens_dominantes.map((o) => [o.origem, Number(o.proporcao.toFixed(3))])).toEqual([['ORIG_ORBITAL', 0.667], ['ORIG_CORP', 0.333]]);
    const big: Peca = { ...two, linhagem: { ...two.linhagem, total_pecas_ancestrais: 30 } };
    expect(on([{ peca: big, grid_x: 0, grid_y: 0, rotacao_graus: 0 }, at(8, 4, 0)]).peca.linhagem.origens_dominantes.map((o) => o.origem)).toEqual(['ORIG_ORBITAL', 'ORIG_CORP']);
    expect(on([at(1, 0, 0), at(2, 2, 0), at(3, 3, 0), at(9, 4, 0), at(14, 6, 0), at(5, 7, 0)]).peca.linhagem.origens_dominantes).toHaveLength(4);
  });
  it('as marcas de anomalia ficam em ordem de prioridade, até 3', () => {
    const marked = (id: string, tags_marcos: Peca['linhagem']['tags_marcos']): Peca => { const p = fake(id, { brilho: 20 }); return { ...p, linhagem: { ...p.linhagem, tags_marcos } }; };
    expect(on(row(marked('a', ['ANOM_SONICO', 'ANOM_EMP']), marked('b', ['ANOM_LENTE', 'ANOM_SINGUL']))).peca.linhagem.tags_marcos).toEqual(['ANOM_SINGUL', 'ANOM_EMP', 'ANOM_LENTE']);
    expect(ANOMALIES).toHaveLength(10);
  });
});
