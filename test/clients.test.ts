import { describe, expect, it } from 'vitest';
import { CLIENTS, PROFILES } from '../src/engine/content/clients.ts';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { entryOf, price } from '../src/engine/sim/appraisal.ts';
import { clientPrice, refusalOf } from '../src/engine/sim/counter.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { AT, CLIENT_IDS, type Peca, type PecaInteira, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { randomBuild, stream } from '../tools/arrangements.ts';
import { fake } from './helpers.ts';
import { oracle } from './oracle.ts';

/** Criações sorteadas que ficaram estáveis, com o laudo de cada uma. */
const made = (n: number, key: string, finish: () => TipoAcabamento = () => 'SOLDA_LIMPA') => {
  const rng = stream(key);
  return Array.from({ length: n }, (_, i) => { const p = randomBuild(2 + (i % 3), rng); return powerOn({ pecas_posicionadas: p, conexoes: facingJoints(p, finish) }, 'p1'); }).filter((r) => r.avaliacao);
};

describe('perfis e clientes', () => {
  it('os 5 perfis são os do gabarito, com os 10 pesos', () => {
    for (const [k, c] of Object.entries<Record<string, never>>(oracle.COMPRADOR)) {
      expect(PROFILES[k as keyof typeof PROFILES], k).toEqual({ pref_atributos: c.pref, w_instab: c.instab, s_defeito: c.defeito, s_limpo: c.limpo, w_linhagem_extra: c.linhagem, peso_funcao: c.peso });
      expect(Object.keys(c.peso), k).toHaveLength(10);
    }
    expect(Object.keys(PROFILES)).toHaveLength(5);
  });
  it('8 clientes, cada um com o que traz, e sempre há quem venda um objeto liberado', () => {
    expect(Object.keys(CLIENTS)).toEqual([...CLIENT_IDS]);
    for (const n of [1, 2, 3, 4, 5, 6]) expect(CLIENT_IDS.filter((id) => (CLIENTS[id].brings as readonly number[]).includes(n)).length, `objeto ${n}`).toBeGreaterThanOrEqual(3);
  });
});

describe('a criação guardada', () => {
  it('vale o mesmo que no laudo, para a referência e para cada cliente', () => {
    for (const r of made(150, 'kept')) {
      expect(price(entryOf(r.peca)).preco_final_creditos).toBe(r.avaliacao!.preco_final_creditos);
      const saved = JSON.parse(JSON.stringify(r.peca)) as Peca;
      for (const id of CLIENT_IDS) expect(clientPrice(id, saved)).toBe(clientPrice(id, r.peca));
    }
  });
  it('a recusa lê o laudo, e não os 3 atributos que ficaram na peça', () => {
    const hidden = made(300, 'refuse').map((r) => r.peca).filter((p) => p.atributos_base[AT.radiacao] === 0 && entryOf(p).vector[AT.radiacao] >= 15);
    expect(hidden.length).toBeGreaterThan(20);
    for (const p of hidden) expect(refusalOf('inspetor', p)).toBe('RADIATION');
  });
  it('marca nova pesa, mesmo depois de guardada', () => {
    const [{ peca, avaliacao }] = made(5, 'mark'), hurt = { ...peca, defeitos: [...peca.defeitos, 'SOLDA_TORTA' as const] };
    expect(price(entryOf(hurt)).preco_final_creditos).toBeCloseTo((avaliacao!.preco_final_creditos / 1.08) * 0.94, 1);
    expect([refusalOf('colecionadora', peca), refusalOf('colecionadora', hurt)]).toEqual([null, 'FLAWED']);
  });
  it('sem laudo, a criação antiga vale entre metade e 70% do prometido, na mediana', () => {
    const l = made(300, 'old').map((r) => { const { laudo: _, ...old } = r.peca as PecaInteira; return price(entryOf(old)).preco_final_creditos / r.avaliacao!.preco_final_creditos; }).sort((a, b) => a - b);
    expect(l[l.length >> 1]).toBeGreaterThan(0.5);
    expect(l[l.length >> 1]).toBeLessThan(0.7);
  });
});

describe('peça solta e fundida', () => {
  it('oito das 24 não fazem nada sozinhas, e contam como ociosas: a mesma regra do laudo', () => {
    const idle = PARTS.filter((id) => entryOf(newPart(id, 'p1')).idle);
    expect(idle).toEqual([3, 4, 5, 7, 8, 17, 19, 21].map((n) => `peca.${String(n).padStart(2, '0')}`));
    for (const id of PARTS) {
      const peca = newPart(id, 'p1'), alone = powerOn({ pecas_posicionadas: [{ peca, grid_x: 0, grid_y: 0, rotacao_graus: 0 }], conexoes: [] }, 'p2').avaliacao!;
      expect(alone.pecas_ociosas_ids.length, id).toBe(entryOf(peca).idle);
    }
  });
  it('peça fundida entra com a volatilidade, e vale mais para o Cientista', () => {
    const base = fake('p9', { radiacao: 80, vivo: 60 }, { volatilidade: 40 }), fused = { ...base, linhagem: { ...base.linhagem, qtd_fusoes_anomalas: 1 } }, plain = fake('p8', { radiacao: 80, vivo: 60 });
    expect(entryOf(fused)).toMatchObject({ fused: 1, instability: 40, parts: 1 });
    const raw = price(entryOf(fused), CLIENTS.cientista.buyer).preco_final_creditos;
    expect(clientPrice('cientista', fused)).toBeCloseTo(raw * CLIENTS.cientista.cap * 1.3, 6);
    expect(clientPrice('cientista', plain)).toBeCloseTo(price(entryOf(plain), CLIENTS.cientista.buyer).preco_final_creditos * CLIENTS.cientista.cap, 6);
  });
  it('cada cliente recusa só o que a regra dele diz', () => {
    const no = (attrs: Parameters<typeof fake>[1]) => CLIENT_IDS.filter((id) => refusalOf(id, fake('p1', attrs)));
    expect(no({ temp: 30 })).toEqual([]);
    expect([no({ barulho: 85 }), no({ barulho: 84 }), no({ vibracao: 90 })]).toEqual([['caminhoneiro'], [], ['caminhoneiro']]);
    expect([no({ radiacao: 14 }), no({ radiacao: 15 }), no({ radiacao: 51 })]).toEqual([[], ['inspetor'], ['inspetor', 'novato']]);
    expect([no({ vivo: 50 }), no({ vivo: 51 })]).toEqual([[], ['novato']]);
  });
});
