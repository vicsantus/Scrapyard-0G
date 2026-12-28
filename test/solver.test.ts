import { describe, expect, it } from 'vitest';
import { facingJoints, prepare } from '../src/engine/sim/grid.ts';
import { simulate } from '../src/engine/sim/solver.ts';
import { AT, type AtributoId, type Peca, type Posicionada, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { at, fake, row } from './helpers.ts';

type Attrs = Partial<Record<AtributoId, number>>;
const run = (pecas: Posicionada[], finish: TipoAcabamento = 'SOLDA_LIMPA') => simulate(prepare({ pecas_posicionadas: pecas, conexoes: facingJoints(pecas, () => finish) }));
const line = (...l: Attrs[]) => row(...l.map((a, i) => fake(`p${i}`, a)));
const firstTick = (pecas: Posicionada[]) => run(pecas).ticks[0].active.map((a) => a.reaction.id);
const ever = (s: ReturnType<typeof simulate>) => [...new Set(s.ticks.flatMap((t) => t.active.map((a) => a.reaction.id)))];
const lastStates = (s: ReturnType<typeof simulate>) => s.ticks.at(-1)!.states;

describe('casos de referência', () => {
  it('Reator + Bobina Criogênica estabiliza no tick 8', () => {
    const s = run(line({ temp: 75, energia: 60 }, { temp: -60, energia: -30 }));
    expect([s.status, s.ticks.length, ever(s)]).toEqual(['ESTAVEL', 8, ['R01']]);
    const [a, b] = lastStates(s);
    [[a[AT.temp], 43.61], [a[AT.energia], 45.29], [b[AT.temp], -36.02], [b[AT.energia], 9.17]].forEach(([x, y]) => expect(x).toBeCloseTo(y, 2));
  });
  it('dois núcleos com solda torta fundem no tick 7, como R16', () => {
    const s = run(line({ temp: 65, energia: 50 }, { temp: 30, energia: 65 }), 'SOLDA_TORTA');
    expect([s.status, s.ticks.length, s.cause, s.fused]).toEqual(['FALHA_FUSAO', 7, 'R16', [0, 1]]);
    expect(s.ticks.slice(-2).map((t) => t.instability.toFixed(1))).toEqual(['87.0', '101.5']);
    expect(s.ticks[0].active.map((a) => a.reaction.id)).toContain('R16');
    expect(ever(run(line({ temp: 65, energia: 50 }, { temp: 30, energia: 65 })))).not.toContain('R16');
  });
});

// Cada linha está exatamente no limiar da tabela de reacoes-fusao.md. Um ponto a menos em qualquer valor, e ela não acende.
const LIMITS: [string, ...Attrs[]][] = [
  ['R01', { temp: 45 }, { temp: -15 }], ['R01', { temp: 45 }, { energia: 20 }],
  ['R02', { temp: 45 }, { umidade: 40 }],
  ['R03', { temp: -45 }, { magnetismo: 40 }],
  ['R04', { magnetismo: 40 }, { vibracao: 40 }],
  ['R05', { radiacao: 40 }, { temp: 25 }], ['R05', { radiacao: 40 }, { energia: 20 }],
  ['R06', { vivo: 40 }, { umidade: 35 }], ['R06', { vivo: 40 }, { brilho: 25 }],
  ['R07', { vivo: 45 }, { fedor: 40 }],
  ['R08', { brilho: 50 }, { energia: 35 }],
  ['R09', { barulho: 45 }, { vibracao: 40 }],
  ['R10', { temp: -40 }, { umidade: 35 }], ['R10', { temp: -40 }, { fumaca: 25 }],
  ['R11', { magnetismo: 45 }, { gravidade: -40 }, { energia: 40 }],
  ['R12', { magnetismo: 40 }, { fumaca: 35 }], ['R12', { magnetismo: 40 }, { fedor: 35 }],
  ['R13', { gravidade: 35 }, { vibracao: 30 }],
  ['R14', { umidade: 45 }, { vivo: 45 }, { temp: 15 }],
  ['R15', { brilho: 50 }, { fumaca: 35 }, { gravidade: -35 }],
  ['R16', { temp: 80 }, { energia: 75 }],
  ['R17', { energia: 70 }, { umidade: 65 }],
  ['R18', { temp: 70 }, { temp: -70 }],
  ['R19', { radiacao: 75 }, { vivo: 65 }],
  ['R20', { gravidade: 75 }, { gravidade: -75 }], ['R20', { gravidade: 75 }, { energia: 80 }],
  ['R21', { vivo: 65 }, { energia: -60 }, { fedor: 60 }],
  ['R22', { temp: 75 }, { fumaca: 75 }, { fedor: 40 }],
  ['R23', { barulho: 80 }, { vibracao: 80 }],
  ['R24', { radiacao: 70 }, { magnetismo: 75 }, { energia: 60 }],
  ['R25', { brilho: 80 }, { temp: 75 }, { radiacao: 50 }],
  ['R26', { gravidade: 40 }, { fumaca: 35 }],
];
describe('as 26 reações', () => {
  it('estão todas na tabela', () => expect(new Set(LIMITS.map((l) => l[0])).size).toBe(26));
  it.each(LIMITS)('%s acende no limiar e não logo abaixo: %o %o %o', (id, ...pieces) => {
    expect(firstTick(line(...pieces))).toContain(id);
    pieces.forEach((attrs, i) => {
      for (const [a, v] of Object.entries(attrs)) expect(firstTick(line(...pieces.map((p, k) => (k === i ? { [a]: v - Math.sign(v) } : p)))), `${a} ${v}`).not.toContain(id);
    });
  });
  it.each([['R05', { radiacao: 74 }, { radiacao: 75 }, { temp: 25 }], ['R09', { barulho: 84 }, { barulho: 85 }, { vibracao: 40 }]])('%s tem teto', (id, ok, over, other) => {
    expect(firstTick(line(ok, other))).toContain(id);
    expect(firstTick(line(over, other))).not.toContain(id);
  });
  it('R14 tem teto de calor', () => {
    expect(firstTick(line({ umidade: 45, vivo: 45 }, { temp: 45 }))).toContain('R14');
    expect(firstTick(line({ umidade: 45, vivo: 45 }, { temp: 46 }))).not.toContain('R14');
  });

  it('peça sozinha nunca reage', () => {
    for (let n = 1; n <= 24; n++) expect([ever(run([at(n, 0, 0)])), run([at(n, 0, 0)]).status], `peça ${n}`).toEqual([[], 'ESTAVEL']);
  });
  it('acesa, aguenta 3 pontos abaixo do limiar', () => {
    // A vibração cai de 41 para perto de 39, abaixo dos 40 que acendem R04.
    const s = run(line({ vibracao: 41 }, { magnetismo: 40, vibracao: 30 }));
    expect(s.status).toBe('ESTAVEL');
    expect(s.ticks.at(-1)!.active.map((a) => a.reaction.id)).toEqual(['R04']);
    expect(firstTick(line({ vibracao: 39 }, { magnetismo: 40, vibracao: 30 }))).toEqual([]);
  });
  it('o que ela mesma tirou não a apaga', () => {
    const s = run(line({ gravidade: 60 }, { vibracao: 40 }));
    expect(lastStates(s)[1][AT.vibracao]).toBeLessThan(15);
    expect(s.ticks.at(-1)!.active.map((a) => a.reaction.id)).toEqual(['R13']);
  });
  it('só repete com peças totalmente diferentes', () => {
    const cold = { temp: -60 }, wet = { umidade: 50 };
    const groups = (...l: Attrs[]) => run(line(...l)).ticks[0].active.filter((a) => a.reaction.id === 'R10').map((a) => a.group);
    expect(groups(cold, wet, cold)).toEqual([[0, 1]]);
    expect(groups(cold, wet, wet, cold)).toEqual([[0, 1], [2, 3]]);
  });
  it('a repetição rende metade', () => {
    const dry = lastStates(run(line({ temp: 50 }, { umidade: 45 }))), twice = lastStates(run([...line({ temp: 50 }, { umidade: 45 }), ...line({ temp: 50 }, { umidade: 45 }).map((q, i) => ({ ...q, peca: { ...q.peca, id: `q${i}`, blueprint_id: `q${i}` } as unknown as Peca, grid_y: 5 }))]));
    const smoke = (l: number[][]) => l.reduce((s, v) => s + v[AT.fumaca], 0);
    expect(smoke(twice)).toBeCloseTo(1.5 * smoke(dry), 0);
  });
});

describe('condições além da tabela', () => {
  it('blindagem corta o campo, e peça comum não', () => {
    const wall = (tags_material: Peca['tags_material']) => row(fake('a', { radiacao: 95 }), fake('b', { magnetismo: 20 }, { tags_material }), fake('c', { vivo: 90 }));
    expect(firstTick(wall([]))).toContain('R19');
    expect(firstTick(wall(['BLINDADO']))).not.toContain('R19');
    expect(firstTick(wall(['ISOLANTE']))).not.toContain('R19');
  });
  it('R17 pede junta, com energia no lado energizado ou fluido no lado molhado', () => {
    const wet = [at(2, 2, 0), at(9, 3, 0)]; // Célula com E, Serpentina com F
    expect(ever(run(wet))).toContain('R17');
    expect(ever(simulate(prepare({ pecas_posicionadas: wet, conexoes: [] })))).not.toContain('R17');
    expect(ever(run([at(2, 2, 0), at(9, 2, 1, 0)]))).not.toContain('R17'); // encostadas, sem sockets frente a frente
  });
  it('R17 vale para quem nasce sem energia e é energizado', () => {
    const s = run([at(15, 1, 2), at(17, 1, 0), at(2, 0, 0)]); // Bulbo, Ventrículo, Célula
    expect(at(17, 0, 0).peca.atributos_base[AT.energia]).toBe(0);
    expect([s.status, s.cause, s.fused]).toEqual(['FALHA_FUSAO', 'R17', [0, 1].map((i) => i + 1)]);
  });
  it('R18 não vale com isolante', () => {
    const pair = (tags_material: Peca['tags_material']) => row(fake('a', { temp: 90 }), fake('b', { temp: -90 }, { tags_material }));
    expect(firstTick(pair([]))).toContain('R18');
    expect(firstTick(pair(['BLINDADO']))).toContain('R18');
    expect(firstTick(pair(['ISOLANTE']))).not.toContain('R18');
  });
  it('amortecedor segura a R23', () => {
    const loud = [{ barulho: 90 }, { vibracao: 90 }];
    expect(firstTick(line(...loud))).toContain('R23');
    expect(firstTick(line(...loud, { gravidade: 15 }))).not.toContain('R23');
    expect(firstTick(line(...loud, { gravidade: 14 }))).toContain('R23');
  });
});

describe('como a conta termina', () => {
  it('funde só por gambiarra e peça volátil: a bancada inteira, como R23', () => {
    const calm = Array.from({ length: 9 }, (_, i) => fake(`p${i}`, { temp: i % 2 ? 38 : -38 }));
    const s = run(row(fake('v', { temp: -38 }, { volatilidade: 50 }), ...calm), 'GAMBIARRA');
    expect(s.ticks.flatMap((t) => t.active.filter((a) => a.reaction.fails))).toEqual([]);
    expect([s.start, s.status, s.cause, s.fused]).toEqual([50, 'FALHA_FUSAO', 'R23', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]);
  });
  it('a volatilidade é a da maior peça fundida', () => {
    expect(run(row(fake('a', { brilho: 30 }, { volatilidade: 20 }), fake('b', { brilho: 30 }, { volatilidade: 35 }))).start).toBe(35);
  });
  it('30 peças em 8×6 não passam de 100', () => {
    for (let k = 0; k < 24; k += 4) {
      const pecas = row(...Array.from({ length: 30 }, (_, i) => ({ ...at(((i * 7 + k) % 24) + 1, 0, 0).peca, id: `x${i}`, forma_celulas: [{ dx: 0, dy: 0 }], sockets_locais: fake('', {}).sockets_locais }) as Peca));
      const s = run(pecas);
      expect(lastStates(s).flat().every((x) => Number.isFinite(x) && Math.abs(x) <= 100)).toBe(true);
      expect(s.ticks.length).toBeLessThanOrEqual(20);
    }
  });
});
