import { describe, expect, it } from 'vitest';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { FAILURES, REACTIONS, USEFUL } from '../src/engine/content/reactions.ts';
import { powInt, sqrtDet, tanhDet } from '../src/engine/math.ts';
import { ATTRS } from '../src/engine/types/schema.ts';
import { oracle } from './oracle.ts';

const SCHOOL: Record<string, string> = {
  'Industrial Humano': 'INDUSTRIAL', 'Alta Tecnologia Alienígena': 'ALIENIGENA', 'Sucata Pirata': 'PIRATA', 'Relíquia Ancestral': 'ANCESTRAL', 'Biotecnologia Orgânica': 'ORGANICA',
};
const CHANNEL: Record<string, string[]> = { E: ['ENERGIA'], F: ['FLUIDO'], '': [] };

describe('peças', () => {
  it('as 24 são iguais às tabelas do catálogo', () => {
    expect(PARTS).toHaveLength(24);
    PARTS.forEach((blueprint, i) => {
      const p = newPart(blueprint, 'x'), c = oracle.PECAS[i + 1];
      expect(blueprint).toBe(`peca.${String(i + 1).padStart(2, '0')}`);
      expect(p.nome).toEqual({ tipo: 'chave', chave: blueprint });
      expect([p.atributos_base, p.valor_base, p.escola, p.tags_material.join()]).toEqual([c.base, c.valor, SCHOOL[c.escola], c.tag]);
      expect(p.linhagem.origens_dominantes).toEqual([{ origem: c.origens[0], proporcao: 1 }]);
      expect([Math.max(...p.forma_celulas.map((k) => k.dx)) + 1, Math.max(...p.forma_celulas.map((k) => k.dy)) + 1, p.forma_celulas.length]).toEqual([c.w, c.h, c.w * c.h]);
      expect(p.sockets_locais.map((s) => [s.direcao, s.dx, s.dy, s.canais_suportados.filter((x) => x === 'ENERGIA' || x === 'FLUIDO')]))
        .toEqual(c.sockets.map((s: { d: string; x: number; y: number; canal: string }) => [s.d, s.x, s.y, CHANNEL[s.canal]]));
      expect(p.sockets_locais.every((s) => s.canais_suportados.includes('TERMICO') && s.canais_suportados.includes('MECANICO'))).toBe(true);
      expect(p.atributos_base).toHaveLength(ATTRS.length);
    });
  });

  it('cada peça nasce sua, com linhagem de sucata original', () => {
    const a = newPart('peca.01', 'a'), b = newPart('peca.01', 'b');
    expect([a.id, b.id]).toEqual(['a', 'b']);
    expect(a.linhagem).toEqual(b.linhagem);
    expect(a.linhagem).toMatchObject({ profundidade_recursiva: 0, total_pecas_ancestrais: 1, qtd_fusoes_anomalas: 0, tags_marcos: [] });
    expect(a.linhagem.hash_linhagem).toMatch(/^[0-9a-f]{16}$/);
    expect(a.linhagem.hash_linhagem).not.toBe(newPart('peca.02', 'a').linhagem.hash_linhagem);
  });
});

describe('reações', () => {
  it('são 16 úteis e 10 falhas, em ordem de id', () => {
    const ids = [...Array.from({ length: 15 }, (_, i) => `R${String(i + 1).padStart(2, '0')}`), 'R26', ...Array.from({ length: 10 }, (_, i) => `R${i + 16}`)];
    expect(REACTIONS.map((r) => r.id)).toEqual(ids);
    expect([USEFUL.length, FAILURES.length]).toEqual([16, 10]);
  });
});

describe('contas sem Math', () => {
  it('tanh, raiz e potência batem com as nativas', () => {
    for (let x = 0; x <= 20; x += 0.01) {
      expect(Math.abs(tanhDet(x) - Math.tanh(x))).toBeLessThan(1e-8);
      expect(Math.abs(sqrtDet(x) - Math.sqrt(x))).toBeLessThan(1e-8);
    }
    expect([tanhDet(1e6), tanhDet(-1e6)].every((x) => Math.abs(x) <= 1)).toBe(true);
    expect([sqrtDet(0), sqrtDet(-4), powInt(0.5, 3), powInt(2, 0)]).toEqual([0, 0, 0.125, 1]);
  });
});
