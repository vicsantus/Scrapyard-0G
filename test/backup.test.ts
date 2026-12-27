import { describe, expect, it } from 'vitest';
import { newGame } from '../src/engine/sim/worldState.ts';
import { fromText, toCode, toJson } from '../src/persistence/backup/portableExport.ts';
import { SAVE_VERSION, seal } from '../src/persistence/migrations/registry.ts';

const game = newGame('g1', 'Órbita & Cia. 🚀', 42), env = seal(game, 5, 1000);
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
    const bad = [
      { id: 'a:b' }, { id: '' }, { name: '' }, { name: '   ' }, { name: 'x'.repeat(25) }, { name: 5 }, { worldSeed: -1 }, { worldSeed: 1.5 },
      { world: [1, 2, 3] }, { world: [1, 2, 3, 2 ** 32] }, { day: 0 }, { day: '1' }, { testBlock: { x: 8, y: 0, turns: 0 } }, { testBlock: { x: 0, y: 0, turns: 4 } }, { testBlock: null },
    ];
    for (const change of bad) await expect(fromText(await code({ ...game, ...change })), JSON.stringify(change)).rejects.toMatchObject({ code: 'CORRUPT' });
    await expect(fromText(await code(null))).rejects.toMatchObject({ code: 'CORRUPT' });
  });

  it('código pequeno que incha ao abrir para no limite', async () => {
    await expect(fromText(await code('0'.repeat(17 * 1024 * 1024)))).rejects.toMatchObject({ code: 'TOO_BIG' });
    await expect(fromText(`{${' '.repeat(17 * 1024 * 1024)}`)).rejects.toMatchObject({ code: 'TOO_BIG' });
  });
});
