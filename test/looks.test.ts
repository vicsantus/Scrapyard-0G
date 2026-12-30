import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { facingJoints, lay } from '../src/engine/sim/grid.ts';
import { AT, DEFECTS, OBJECT_IDS, type Peca, SCARS, type Turns } from '../src/engine/types/schema.ts';
import { chewedOf, headOf, pinOf, STEPS, wheelOf } from '../src/ui/canvas/fixings.ts';
import { ART, iconOf, lookOf, swapAt, ventsOf } from '../src/ui/canvas/looks.ts';
import { ink } from '../src/ui/canvas/palette.ts';
import { type Sprite, toSprite, turnSprite } from '../src/ui/canvas/sprites.ts';
import { sprites } from '../tools/paleta.ts';
import { readPng } from '../tools/png.ts';
import { at, fake, vector } from './helpers.ts';

beforeAll(() => { for (const { key, file } of sprites()) { const { w, h, data } = readPng(readFileSync(file)); ART.set(key, toSprite(data, w, h)); } });
const TURNS: Turns[] = [0, 1, 2, 3];
const solid = (s: Sprite) => s.px.reduce((n, c) => n + (c ? 1 : 0), 0);
const made = (...pecas: ReturnType<typeof at>[]) => powerOn({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas) }, 'nova').peca!;

describe('a cara das peças', () => {
  it('há desenho para as 24 peças, os 6 objetos e a bancada', () => {
    expect([...PARTS.map((p) => `parts/${p.slice(5)}`), ...OBJECT_IDS.map((n) => `objects/${n}`), 'bench'].filter((k) => !ART.has(k))).toEqual([]);
  });
  it('sem tomadas e sem defeito, é o PNG, girado', () => {
    for (const id of PARTS) { const peca = { ...newPart(id, 'x'), atributos_base: vector({}) }; for (const t of TURNS) expect(lookOf(peca, t, false)).toEqual(turnSprite(ART.get(`parts/${id.slice(5)}`)!, t)); }
  });
  it('toda tomada chega à borda do bloco dela, em todo giro: é por ali que as peças se unem', () => {
    for (const id of PARTS) for (const t of TURNS) {
      const peca = newPart(id, 'x'), s = lookOf(peca, t, true), { sockets } = lay({ peca, grid_x: 0, grid_y: 0, rotacao_graus: (t * 90) as 0 });
      for (const q of sockets) {
        const edge = Array.from({ length: 32 }, (_, i) => (q.direcao === 'N' ? [q.x * 32 + i, q.y * 32] : q.direcao === 'S' ? [q.x * 32 + i, q.y * 32 + 31] : q.direcao === 'O' ? [q.x * 32, q.y * 32 + i] : [q.x * 32 + 31, q.y * 32 + i])).map(([x, y]) => s.px[y * s.w + x]);
        expect(edge.filter(Boolean).length, `${id} ${q.direcao} giro ${t}`).toBeGreaterThanOrEqual(6);
      }
      // E só ali: o resto da margem fica vazio.
      expect(solid(s) - solid(lookOf(peca, t, false))).toBeLessThan(sockets.length * 14 * 12);
    }
  });
  it('cada defeito deixa uma marca, sempre no mesmo lugar, dentro da peça', () => {
    for (const id of PARTS) for (const d of DEFECTS) {
      const clean = newPart(id, 'x'), hurt: Peca = { ...clean, defeitos: [d] }, a = lookOf(clean, 0, false), b = lookOf(hurt, 0, false);
      expect(b.px.filter((c, i) => c !== a.px[i]).length, `${id} ${d}`).toBeGreaterThan(3);
      expect(b.px.every((c, i) => !c === !a.px[i])).toBe(true);
      expect(lookOf({ ...hurt, id: 'outro' }, 0, false)).toEqual(b);
    }
    expect(lookOf({ ...newPart('peca.01', 'x'), defeitos: ['RISCO_CORTE', 'RISCO_CORTE'] }, 0, false)).not.toEqual(lookOf({ ...newPart('peca.01', 'x'), defeitos: ['RISCO_CORTE'] }, 0, false));
  });
  it('a criação é feita das peças dela, e a fundida ainda leva a cicatriz', () => {
    const lamp = made(at(14, 3, 2, 270), at(18, 4, 2), at(11, 5, 2)), iman = made(at(22, 2, 1), at(13, 4, 1), at(21, 4, 3));
    for (const p of [lamp, iman]) { const s = lookOf(p, 0, false); expect([s.w, s.h]).toEqual([Math.max(...p.forma_celulas.map((c) => c.dx + 1)) * 32, Math.max(...p.forma_celulas.map((c) => c.dy + 1)) * 32]); }
    expect(lookOf(lamp, 0, false)).not.toEqual(lookOf({ ...lamp, pecas_consumidas_resumo: lamp.pecas_consumidas_resumo!.slice(0, 2) }, 0, false));
    // Criação dentro de criação não tem miniatura própria, e não pode quebrar.
    expect(solid(lookOf({ ...lamp, pecas_consumidas_resumo: [{ nome: lamp.nome, origem_principal: 'ORIG_CORP' }] }, 0, false))).toBeGreaterThan(400);
    const melted = fake('f', {}, { volatilidade: 50 }), seen = SCARS.map((c) => lookOf({ ...melted, cicatriz_visual_tipo: c } as Peca, 0, false).px.join());
    expect(new Set(seen).size).toBe(SCARS.length);
  });
  it('frio cobre de geada, mais quanto mais frio', () => {
    const white = (temp: number) => lookOf({ ...newPart('peca.13', 'x'), atributos_base: vector({ temp }) }, 0, false).px.filter((c) => c === ink('#bdf3ff') || c === ink('#eef5fa')).length;
    expect(white(-10)).toBe(white(0));
    expect([white(-20) > white(0), white(-50) > white(-20), white(-90) > white(-50)]).toEqual([true, true, true]);
  });
  it('na prateleira cabe em 32 px, e a de 1 bloco não encolhe', () => {
    for (const id of PARTS) { const s = iconOf(newPart(id, 'x')); expect(Math.max(s.w, s.h), id).toBe(32); expect(solid(s)).toBeGreaterThan(100); }
    expect(iconOf(newPart('peca.23', 'x'))).toEqual(lookOf(newPart('peca.23', 'x'), 0, true));
  });
  it('sem os PNGs, a peça ainda aparece', () => { const saved = new Map(ART); ART.clear(); try { expect(solid(lookOf(newPart('peca.12', 'só aqui'), 1, true))).toBeGreaterThan(1000); } finally { for (const [k, v] of saved) ART.set(k, v); } });
});

describe('o que pulsa e o que solta fogo', () => {
  it('só o que está forte pulsa, no máximo 2 vezes por segundo, e só troca as cores dele', () => {
    expect(swapAt(vector({ temp: 30, energia: -90, umidade: 90 }), 500)).toBe('');
    const beats = Array.from({ length: 120 }, (_, i) => swapAt(vector({ temp: 80 }), (i * 1000) / 60)), changes = beats.slice(1).filter((b, i) => b !== beats[i]).length;
    expect(changes).toBeGreaterThan(4);
    expect(changes).toBeLessThanOrEqual(24); // 12 trocas por segundo
  });
  it('o fogo do Cano sai da rachadura, em todo giro; peça fria sem brasa não abre caminho', () => {
    const cano = newPart('peca.01', 'x'), xs = TURNS.map((t) => ventsOf(cano, t));
    expect(xs[0].every((v) => v.x >= 13)).toBe(true);
    expect(xs[2].every((v) => v.x <= 2)).toBe(true);
    expect(xs.every((v) => v.length > 0 && v.length <= 3)).toBe(true);
    expect(ventsOf(newPart('peca.12', 'x'), 0)).toEqual([]);
  });
  it('toda peça quente e seca solta fogo de dentro do desenho, em todo giro, mesmo sem brasa', () => {
    const hot = [...PARTS.map((id) => newPart(id, 'x')).filter((p) => p.atributos_base[AT.temp] >= 40), { ...newPart('peca.12', 'x'), atributos_base: vector({ temp: 60 }) }];
    expect(hot.map((p) => p.blueprint_id)).toContain('peca.02'); // a Célula não tem brasa no desenho
    for (const p of hot) for (const t of TURNS) {
      const s = lookOf(p, t, false), vents = ventsOf(p, t);
      expect(vents.length, `${p.blueprint_id} ${t}`).toBeGreaterThan(0);
      for (const { x, y } of vents) expect(Array.from({ length: 16 }, (_, i) => s.px[(y * 4 + (i >> 2)) * s.w + x * 4 + (i % 4)]).some(Boolean), `${p.blueprint_id} ${t}`).toBe(true);
    }
    const cell = ventsOf(newPart('peca.02', 'x'), 0);
    expect(cell.every((v) => v.y >= 2 && v.y <= 5)).toBe(true);
    expect(ventsOf({ ...newPart('peca.12', 'x'), atributos_base: vector({ temp: 60, umidade: 60 }) }, 0)).toEqual([]); // molhada solta vapor, pela borda
  });
});

describe('o que se aperta', () => {
  it('a cabeça muda enquanto gira, volta ao começo numa volta, e a espanada não se confunde com nenhuma', () => {
    const chewed = chewedOf();
    for (const tip of ['hex', 'cross', 'tri'] as const) {
      expect(new Set([0, 1, 2, 3].map((k) => headOf(tip, k).px.join())).size, tip).toBeGreaterThan(2);
      expect(headOf(tip, STEPS)).toEqual(headOf(tip, 0));
      expect(headOf(tip, 0)).not.toEqual(chewed);
    }
    expect(wheelOf(STEPS / 4)).toEqual(wheelOf(0)); // quatro raios
    expect([headOf('hex', 0), pinOf(), wheelOf(0)].map((s) => [s.w, s.h])).toEqual([[16, 16], [12, 12], [20, 20]]);
  });
});
