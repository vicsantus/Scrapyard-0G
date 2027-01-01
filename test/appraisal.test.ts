import { describe, expect, it } from 'vitest';
import { appraise, conflictsOf, consolidate, detect, entryOf, isBomb, price, techOf, type Buyer, type Entry } from '../src/engine/sim/appraisal.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { clientPrice, refusalOf } from '../src/engine/sim/counter.ts';
import { facingJoints, prepare } from '../src/engine/sim/grid.ts';
import { simulate } from '../src/engine/sim/solver.ts';
import { AT, type AtributoId, CLIENT_IDS, type ConflitoId, type Peca, type Posicionada, type TipoAcabamento, type UtilId } from '../src/engine/types/schema.ts';
import { at, fake, row, vector } from './helpers.ts';
import { oracle } from './oracle.ts';

type Attrs = Partial<Record<AtributoId, number>>;
const bench = (pecas: Posicionada[], finish: TipoAcabamento = 'SOLDA_LIMPA') => prepare({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas, () => finish) });
const sell = (pecas: Posicionada[], finish?: TipoAcabamento) => { const b = bench(pecas, finish); return appraise(b, simulate(b)); };

// Os 10 exemplos de avaliacao-exemplos.md, com os 5 compradores. O jogo ainda não tem compradores: faltam 32 dos 40 pesos.
const buyers: Record<string, Buyer> = Object.fromEntries(Object.entries<Record<string, never>>(oracle.COMPRADOR).map(([k, c]) => [k, {
  pref_atributos: c.pref, w_instab: c.instab, s_defeito: c.defeito, s_limpo: c.limpo, w_linhagem_extra: c.linhagem, peso_funcao: c.peso,
}]));
const entry = (e: Record<string, never>): Entry => ({
  vector: e.vetor, reactions: e.reacoes, parts: e.n, idle: e.ociosas, value: e.valor, origins: e.origens, fused: e.fundidas, depth: e.prof, flaws: e.pena, discount: e.conflito, instability: e.instab, sales: e.vendas, tech: 50,
});

describe('preço', () => {
  it.each(oracle.EXEMPLOS as [number, string, Record<string, never>, number, string, number | null, string[]][])('exemplo %i: %s', (_, who, e, total, main, _cos, others) => {
    const r = price(entry(e), buyers[who]);
    expect(Math.abs(r.preco_final_creditos - total)).toBeLessThanOrEqual(1);
    expect([r.funcao_primaria, r.funcoes_secundarias]).toEqual([main, others]);
  });
  it('sai em centavos inteiros', () => {
    for (const [, who, e] of oracle.EXEMPLOS) { const p = price(entry(e), buyers[who]).preco_final_creditos; expect(p).toBe(Math.round(p * 100) / 100); }
  });
  it('empilhar sucata sem reação nunca dá lucro, e rende menos a partir de 5 peças', () => {
    const ratio = (n: number) => price({ vector: vector({ barulho: 14, fedor: 14 }), reactions: [], parts: n, idle: n, value: 85 * n, origins: Math.min(n, 5), fused: 0, depth: 0, flaws: 0, discount: 0, instability: 0, tech: 50 }).preco_final_creditos / (85 * n);
    const l = [2, 3, 4, 5, 6, 8, 10, 20, 40].map(ratio);
    expect(l.every((x) => x < 0.5 && x >= 0.1)).toBe(true);
    l.slice(2).reduce((a, b) => { expect(b).toBeLessThanOrEqual(a); return b; });
    expect(l.at(-1)).toBe(0.1);
  });
  it('vetor zerado e venda anterior zerada não quebram a conta', () => {
    const zero = vector({}), r = price({ vector: zero, reactions: [], parts: 1, idle: 1, value: 100, origins: 1, fused: 0, depth: 0, flaws: 0, discount: 0, instability: 0, tech: 50, sales: [zero] });
    expect([r.funcao_primaria, r.multiplicadores.m_novidade]).toEqual(['SUCATA_INDEFINIDA', 1]);
    expect(r.preco_final_creditos).toBeGreaterThan(0);
  });
  it('junta ruim baixa o preço do Canhão sem fundir', () => {
    const gun = [at(1, 2, 0), at(2, 1, 0), at(9, 4, 0, 90)], joints = facingJoints(gun);
    const value = (finish: TipoAcabamento) => {
      const b = prepare({ pecas_posicionadas: gun, conexoes: joints.map((c) => (c.peca_b_id === 'p2' ? { ...c, tipo_acabamento: finish } : c)) }), s = simulate(b);
      expect(s.status).toBe('ESTAVEL');
      return appraise(b, s);
    };
    expect([value('SOLDA_LIMPA'), value('SOLDA_TORTA')].map((a) => Math.round(a.preco_final_creditos))).toEqual([819, 713]);
    for (const f of ['PARAFUSO_ESPANADO', 'GAMBIARRA'] as const) expect(value(f).preco_final_creditos).toBeLessThan(819);
    expect(value('GAMBIARRA').defeitos).toEqual(['GAMBIARRA']);
  });
  it('defeito da peça pesa como o da junta', () => {
    const clean = sell(row(fake('a', { temp: -60 }), fake('b', { umidade: 50 }))), bad = sell(row(fake('a', { temp: -60 }, { defeitos: ['RISCO_CORTE'] }), fake('b', { umidade: 50 })));
    expect([clean.multiplicadores.m_acabamento, bad.multiplicadores.m_acabamento]).toEqual([1.08, 0.92]);
  });
  it('a reação repetida soma metade do bônus', () => {
    const a = sell(row(fake('a', { temp: -60 }), fake('b', { umidade: 50 }), fake('c', { umidade: 50 }), fake('d', { temp: -60 })));
    expect(a.bonus_reacoes).toEqual([{ reacao_id: 'R10', bonus: 0.2 }, { reacao_id: 'R10', bonus: 0.1 }]);
  });
  it('peça fora de reação e sem eixo da função é ociosa', () => {
    const a = sell(row(fake('a', { temp: -60 }), fake('b', { umidade: 50 }), fake('c', { fedor: 30 })));
    expect([a.funcao_primaria, a.pecas_ociosas_ids]).toEqual(['REFRIGERACAO', ['c']]);
  });
});

describe('função', () => {
  it('o exemplo 2 fica abaixo do corte, e os escores do 9 batem na quarta casa', () => {
    const scores = (i: number) => { const e = entry(oracle.EXEMPLOS[i][2]); return detect(e.vector, e.reactions, e.fused); };
    expect(scores(1).score.toFixed(4)).toBe('0.2625');
    expect(scores(8).others.map((x) => x.score.toFixed(4))).toEqual(['0.7651', '0.6053']);
  });
});

describe('vetor final', () => {
  it('três de 80 por camada dão 98.20, 99.59 e 99.63', () => {
    let v = 80;
    const l = Array.from({ length: 8 }, () => (v = consolidate([1, 2, 3].map(() => vector({ temp: v })))[AT.temp]).toFixed(2));
    expect(l.slice(0, 3)).toEqual(['98.20', '99.59', '99.63']);
    expect(v).toBeLessThanOrEqual(100);
  });
  it('polos opostos se anulam em parte', () => {
    expect(consolidate([vector({ temp: 60 }), vector({ temp: -40 })])[AT.temp]).toBeCloseTo(32, 9);
    expect(consolidate([vector({ temp: 40 }), vector({ temp: -60 })])[AT.temp]).toBeCloseTo(-32, 9);
    expect(consolidate([vector({ temp: 50 }), vector({ temp: -50 })])[AT.temp]).toBeCloseTo(15, 9);
  });
});

describe('conflitos', () => {
  const pair = bench(row(fake('a', {}), fake('b', {}))), apart = prepare({ pecas_posicionadas: row(fake('a', {}), fake('b', {})), conexoes: [] });
  const ids = (a: Attrs, b: Attrs, reactions: UtilId[] = [], where = pair) => conflictsOf(where, [vector(a), vector(b)], reactions).map((c) => c.conflito_id);
  it.each<[ConflitoId, number, Attrs, Attrs, boolean]>([
    ['CONF_UMID_ENER', 0.18, { umidade: 40 }, { energia: 40 }, true],
    ['CONF_GRAV_OPOSTA', 0.12, { gravidade: 40 }, { gravidade: -40 }, false],
    ['CONF_SIFAO_ENER', 0.12, { energia: -75 }, { energia: 40 }, true],
    ['CONF_VIVO_TEMP', 0.12, { vivo: 40 }, { temp: 75 }, true],
    ['CONF_VIVO_TEMP', 0.12, { vivo: 40 }, { temp: -75 }, true],
    ['CONF_FUM_BRILHO', 0.08, { fumaca: 40 }, { brilho: 40 }, false],
    ['CONF_VIB_ENER', 0.05, { vibracao: 40 }, { energia: 40 }, true],
  ])('%s desconta %f no limiar', (id, discount, a, b, joined) => {
    expect(conflictsOf(pair, [vector(a), vector(b)], [])).toEqual([{ conflito_id: id, desconto: discount }]);
    expect(ids(b, a)).toEqual([id]);
    const less = (o: Attrs) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v - Math.sign(v)]));
    expect([ids(less(a), b), ids(a, less(b))]).toEqual([[], []]);
    expect(ids(a, b, [], apart)).toEqual(joined ? [] : [id]);
  });
  it('dreno médio ligado a gerador é uso normal', () => { for (const energia of [-40, -74]) expect(ids({ energia }, { energia: 90 })).toEqual([]); });
  it('fumaça e brilho convivem com R15 e R26', () => { for (const r of ['R15', 'R26'] as const) expect(ids({ fumaca: 60 }, { brilho: 60 }, [r])).toEqual([]); });
});

describe('nível tecnológico e Bomba', () => {
  const base: Entry = { vector: vector({ energia: 80, barulho: 50, magnetismo: 40 }), reactions: [], parts: 3, idle: 0, value: 300, origins: 2, fused: 0, depth: 0, flaws: 0, discount: 0, instability: 45, tech: 50 };
  it('0.7 em 0, 1 em 50, 1.4 em 100, e nada mais muda', () => {
    expect([0, 25, 50, 75, 100].map((tech) => price({ ...base, tech }).multiplicadores.m_tecnologia)).toEqual([0.7, 0.85, 1, 1.2, 1.4]);
    const a = price(base), b = price({ ...base, tech: 100 });
    expect(b.preco_final_creditos / a.preco_final_creditos).toBeCloseTo(1.4, 3);
  });
  it('o nível de uma criação é a média das peças, pesada pelo valor', () => {
    const [a, b] = [newPart('peca.01', 'a'), newPart('peca.23', 'b')];
    expect(techOf([a, b])).toBe(Math.round((a.tecnologia * a.valor_base + b.tecnologia * b.valor_base) / (a.valor_base + b.valor_base)));
  });
  it('Bomba: só criação, com Energia 75 e instabilidade 40; a função de antes vira secundária', () => {
    const made = { ...base, made: true as const }, plain = price(base), bomb = price(made);
    expect([plain.funcao_primaria, bomb.funcao_primaria, bomb.funcoes_secundarias[0]]).toEqual([plain.funcao_primaria, 'BOMBA', plain.funcao_primaria]);
    expect([bomb.score_funcao_primaria, bomb.multiplicadores.m_funcao]).toEqual([plain.score_funcao_primaria, plain.multiplicadores.m_funcao]);
    expect([isBomb({ ...made, instability: 39.9 }), isBomb({ ...made, vector: vector({ energia: 74 }) }), isBomb(base), isBomb(made)]).toEqual([false, false, false, true]);
  });
  it('fundida com a mesma força nunca é Bomba', () => {
    const melted = fake('p9', { energia: 90 }, { volatilidade: 60 });
    expect([isBomb(entryOf(melted)), entryOf(melted).made]).toEqual([false, undefined]);
  });
  it('o Pirata paga mais por ela; Inspetor, Novato e Bio-Cultivadora recusam', () => {
    const laudo = { vector: vector({ energia: 80, barulho: 30 }), reactions: [], parts: 3, idle: 0, value: 300, origins: 2, fused: 0, depth: 0, discount: 0, instability: 45, tech: 50 }, bomb = { ...fake('p9', { energia: 80, barulho: 30 }), blueprint_id: 'BAKED', laudo } as Peca;
    expect(CLIENT_IDS.filter((id) => refusalOf(id, bomb) === 'BOMB')).toEqual(['cultivadora', 'inspetor', 'novato']);
    const calm = { ...bomb, laudo: { ...laudo, instability: 39 } } as Peca;
    expect(clientPrice('contrabandista', bomb)).toBeGreaterThan(clientPrice('contrabandista', calm));
  });
});
