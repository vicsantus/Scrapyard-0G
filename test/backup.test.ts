import { describe, expect, it } from 'vitest';
import { whole } from '../src/engine/content/objects.ts';
import { fromText, toCode, toJson } from '../src/persistence/backup/portableExport.ts';
import { SAVE_VERSION, seal } from '../src/persistence/migrations/registry.ts';
import { stocked } from './helpers.ts';

const game = { ...stocked('g1', 'Órbita & Cia. 🚀', 42), salvage: whole(1) }, env = seal(game, 5, 1000);
const code = (payload: unknown, version = SAVE_VERSION) => toCode(seal(payload, 1, 1, version));

describe('backup', () => {
  it('vai e volta pelo arquivo, mesmo reformatado por outro programa', async () => {
    expect(await fromText(toJson(env))).toEqual({ game, savedAt: 1000 });
    expect(await fromText(`\uFEFF${JSON.stringify(JSON.parse(toJson(env)), null, 2)}\n`)).toEqual({ game, savedAt: 1000 });
  });

  it('vai e volta pelo código, mesmo quebrado em linhas pelo mensageiro', async () => {
    const text = await toCode(env);
    expect(text).toMatch(/^S0G1-[\w-]+$/);
    expect(await fromText(` ${text.replace(/(.{40})/g, '$1\r\n')} `)).toEqual({ game, savedAt: 1000 });
  });

  it.each(['', 'oi', 'S0G1-', '{"a":', '[]', 'S0G1-@@@'])('%j não é um backup', async (text) => {
    await expect(fromText(text)).rejects.toMatchObject({ code: 'INVALID' });
  });

  it('alterado ou cortado é recusado', async () => {
    await expect(fromText(toJson(env).replace('"day":1', '"day":9'))).rejects.toMatchObject({ code: 'CORRUPT' });
    await expect(fromText((await toCode(env)).slice(0, -12))).rejects.toMatchObject({ code: 'INVALID' });
  });

  it('de versão mais nova é recusado', async () => {
    await expect(fromText(await code(game, SAVE_VERSION + 1))).rejects.toMatchObject({ code: 'NEWER' });
  });

  it('CRC certo com campo impossível é recusado', async () => {
    const first = game.stock[0], socket = first.peca.sockets_locais[0], placed = (id: string, y: number) => ({ id, x: 0, y, turns: 0 }), ready = { bench: [placed('p1', 0), { ...placed('p2', 0), x: 2 }] };
    const joint = (a: string, b: string) => ({ peca_a_id: 'p1', socket_a_id: a, peca_b_id: 'p2', socket_b_id: b, tipo_acabamento: 'SOLDA_LIMPA' });
    const bad = [
      { id: 'a:b' }, { id: '' }, { name: '' }, { name: '   ' }, { name: 'x'.repeat(25) }, { name: 5 }, { worldSeed: -1 }, { worldSeed: 1.5 },
      { world: [1, 2, 3] }, { world: [1, 2, 3, 2 ** 32] }, { day: 0 }, { day: '1' }, { nextId: 24 }, { nextId: 0 }, { stock: null },
      { bench: [{ id: 'p1', x: 8, y: 0, turns: 0 }] }, { bench: [{ id: 'p1', x: 0, y: 0, turns: 4 }] }, { bench: [{ id: 'p99', x: 0, y: 0, turns: 0 }] }, { bench: [placed('p1', 0), placed('p1', 2)] },
      { joints: [joint('L10', 'O00')] }, // as peças estão na prateleira
      { ...ready, joints: [joint('N77', 'O00')] }, { ...ready, joints: [joint('L10', 'O00'), joint('L10', 'L00')] }, { ...ready, joints: [{ ...joint('L10', 'O00'), tipo_acabamento: 'COLA' }] },
      { stock: [{ ...first, slot: -1 }] }, { stock: [{ ...first, pinned: 1 }] }, { stock: [first, first] }, { stock: [first, { ...game.stock[1], slot: 0 }] }, { stock: [{ ...first, slot: 36 }] }, { stock: [{ ...first, place: 'bolso' }] }, { stock: [{ ...first, place: undefined }] },
      { stock: [{ ...first, place: 'shelf' }], ...{ bench: [{ id: 'p1', x: 0, y: 0, turns: 0 }] } }, { stock: [{ ...first, peca: { ...first.peca, tecnologia: 101 } }] }, { stock: [{ ...first, peca: { ...first.peca, esgotada: false } }] },
      { scrap: [{ spot: 8, day: 1, peca: first.peca }] }, { scrap: [{ spot: 0, day: 1 }] }, { scrap: [{ spot: 0, day: 1, peca: first.peca }, { spot: 0, day: 1, peca: first.peca }] }, { scrap: undefined }, { fitted: [1, 1] }, { fitted: undefined },
      { opened: -1 }, { unlocked: 0 }, { unlocked: 7 }, { unlocked: '1' }, { salvage: undefined }, { unlocked: 1, salvage: { ...game.salvage, object: 2 } },
      ...[
        { object: 7 }, { loose: ['05.1'] }, { loose: ['99.9'] }, { loose: ['03.1', '03.1'] }, { loose: ['03.1'], stripped: ['03.1'] }, { stripped: null }, { out: ['peca.05'] }, { out: ['peca.01', 'peca.01'] },
        { out: ['peca.01', 'peca.02', 'peca.03', 'peca.04'] }, { marks: [{ part: 'peca.05', defect: 'RISCO_CORTE' }] }, { marks: [{ part: 'peca.01', defect: 'X' }] }, { found: 1 }, { polished: undefined },
      ].map((change) => ({ salvage: { ...game.salvage, ...change } })),
      ...[
        { tesouro: { id: 'X', revelado: true } }, { tesouro: { id: 'REPLICA' } }, { id: '1' }, { id: 'p25' }, { blueprint_id: 'peca.25' }, { blueprint_id: 'FUSED' }, { eh_fundida: true }, { nome: { tipo: 'chave', chave: 'toString' } }, { nome: { tipo: 'receita', nucleo: 'X' } }, { nome: null },
        { escola: 'X' }, { valor_base: 0 }, { valor_base: null }, { atributos_base: Array(11).fill(0) }, { atributos_base: Array(12).fill(1) }, { atributos_base: [101, ...Array(11).fill(0)] }, { atributos_base: [0, 0, 0, -1, ...Array(8).fill(0)] },
        { forma_celulas: [] }, { forma_celulas: [{ dx: 3, dy: 0 }] }, { forma_celulas: [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }] }, { sockets_locais: [{ ...socket, dx: 2 }] }, { sockets_locais: [socket, socket] }, { sockets_locais: [{ ...socket, direcao: 'X' }] },
        { tags_material: ['X'] }, { defeitos: ['X'] }, { linhagem: { ...first.peca.linhagem, hash_linhagem: 'x' } }, { linhagem: null }, { pecas_consumidas_resumo: [{}] },
      ].map((change) => ({ stock: [{ ...first, peca: { ...first.peca, ...change } }] })),
    ];
    const busy = { salvage: { ...game.salvage, loose: ['02.1', '02.2'], stripped: ['03.1'], out: ['peca.02'], marks: [{ part: 'peca.03', defect: 'PARAFUSO_ESPANADO' }], found: true, polished: true } };
    for (const fine of [busy, { salvage: null }, { unlocked: 6, salvage: { ...game.salvage, object: 6 } }, { stock: [{ ...first, peca: { ...first.peca, tesouro: { id: 'REPLICA', revelado: false } } }] }, ready, { ...ready, joints: [joint('L10', 'O00')] }, { stock: [{ ...first, peca: { ...first.peca, atributos_base: Array(12).fill(0) } }] }])
      expect((await fromText(await code({ ...game, ...fine }))).game).toEqual({ ...game, ...fine });
    for (const change of bad) await expect(fromText(await code({ ...game, ...change })), JSON.stringify(change)).rejects.toMatchObject({ code: 'CORRUPT' });
    await expect(fromText(await code(null))).rejects.toMatchObject({ code: 'CORRUPT' });
  });

  it('código pequeno que incha ao abrir para no limite', async () => {
    await expect(fromText(await code('0'.repeat(17 * 1024 * 1024)))).rejects.toMatchObject({ code: 'TOO_BIG' });
    await expect(fromText(`{${' '.repeat(17 * 1024 * 1024)}`)).rejects.toMatchObject({ code: 'TOO_BIG' });
  });
});
