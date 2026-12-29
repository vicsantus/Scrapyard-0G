import { crc32 as nodeCrc32 } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { whole } from '../src/engine/content/objects.ts';
import { newGame, shelve } from '../src/engine/sim/worldState.ts';
import { deleteGame, listGames, loadGame, saveGame } from '../src/persistence/idb/atomicStore.ts';
import { MIGRATIONS, SAVE_VERSION, seal, type SaveEnvelope } from '../src/persistence/migrations/registry.ts';
import { crc32 } from '../src/sharing/binary/crc32.ts';
import { fakeIdb } from './fakeIdb.ts';
import { stocked } from './helpers.ts';

let box: ReturnType<typeof fakeIdb>['box'];
beforeEach(() => {
  const fake = fakeIdb();
  box = fake.box;
  vi.stubGlobal('indexedDB', fake.indexedDB);
});
afterEach(() => vi.unstubAllGlobals());

const game = { ...stocked('g1', 'Oficina São João', 42), salvage: whole(1) };
const copy = (key: string) => box.stored.get(key) as SaveEnvelope<typeof game>;
/** A partida com a primeira peça na vaga `30 + x`: um estado diferente para cada número. */
const at = (x: number) => shelve(game, 'p1', 30 + x);

it('CRC32 igual ao do Node', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  for (const s of ['', 'a', 'ação €', 'x'.repeat(5000)]) expect(crc32(new TextEncoder().encode(s))).toBe(nodeCrc32(s));
});

describe('gravação A/B', () => {
  it('alterna as cópias, sempre pedindo escrita garantida', async () => {
    for (let i = 1; i <= 3; i++) await saveGame(at(i), i * 100);
    expect([copy('g1:A').revision, copy('g1:B').revision]).toEqual([3, 2]);
    expect(box.writes).toEqual(['strict', 'strict', 'strict']);
    expect(await loadGame('g1')).toMatchObject({ game: at(3), recovered: false });
  });

  it('duas gravações juntas não perdem revisão nem caem na mesma cópia', async () => {
    await Promise.all([saveGame(at(1), 1), saveGame(at(2), 2)]);
    expect([copy('g1:A').revision, copy('g1:B').revision]).toEqual([1, 2]);
    expect((await loadGame('g1')).game).toEqual(at(2));
  });

  it.each(['payload', 'revision', 'savedAtUtcMs', 'crc32', 'saveVersion'] as const)('cópia mais nova com %s alterado: usa a outra, avisa, e a próxima gravação cai na estragada', async (field) => {
    await saveGame(at(1), 1);
    await saveGame(at(2), 2); // B, a mais nova
    box.stored.set('g1:B', { ...copy('g1:B'), [field]: field === 'payload' ? at(7) : 99 });
    expect(await loadGame('g1')).toMatchObject({ game: at(1), recovered: true });
    await saveGame(at(3), 3);
    expect(copy('g1:A').payload).toEqual(at(1));
    expect(await loadGame('g1')).toMatchObject({ game: at(3), recovered: false });
  });

  it('as duas estragadas: erro claro, e a partida continua na lista', async () => {
    box.stored.set('g1:A', 'lixo').set('g1:B', null);
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'CORRUPT' });
    expect(await listGames()).toMatchObject([{ id: 'g1', problem: 'CORRUPT' }]);
  });

  it('partida que não existe', async () => expect(loadGame('nada')).rejects.toMatchObject({ code: 'MISSING' }));

  it('save de versão mais nova: não abre, não usa a cópia velha e não é tocado', async () => {
    await saveGame(at(1), 1);
    box.stored.set('g1:B', seal({ ...at(5), extra: 1 }, 2, 2, SAVE_VERSION + 1));
    const before = structuredClone(box.stored);
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'NEWER' });
    await expect(saveGame(at(2), 3)).rejects.toMatchObject({ code: 'NEWER' });
    expect(box.stored).toEqual(before);
    expect(await listGames()).toMatchObject([{ id: 'g1', name: game.name, problem: 'NEWER' }]);
  });
});

describe('migração', () => {
  const real = { ...MIGRATIONS };
  afterEach(() => void Object.assign(MIGRATIONS, real));

  it('save da versão 1, com o bloco de teste, abre com a bancada e a prateleira vazias', async () => {
    const { nextId, stock, bench, joints, salvage, opened: _, unlocked, ...rest } = game;
    box.stored.set('g1:A', seal({ ...rest, testBlock: { x: 3, y: 2, turns: 0 } }, 1, 1, 1));
    const opened = (await loadGame('g1')).game;
    expect(opened).toEqual({ ...rest, nextId: 1, stock: [], bench: [], joints: [], salvage, opened: 1, unlocked: 1 });
    expect(await listGames()).toMatchObject([{ id: 'g1', name: game.name, day: 1 }]);
  });

  it('save da versão 2 guarda peças, bancada e juntas, e ganha a Pistola para desmontar', async () => {
    const { salvage, opened, unlocked, ...rest } = at(3);
    box.stored.set('g1:A', seal(rest, 1, 1, 2));
    expect((await loadGame('g1')).game).toEqual({ ...rest, salvage: { object: 1, loose: [], stripped: [], out: [], marks: [], found: false, polished: false }, opened: 1, unlocked: 1 });
  });

  it('abre o save antigo, guarda a cópia pre-v antes de gravar e só uma vez', async () => {
    MIGRATIONS[SAVE_VERSION - 1] = ({ title, ...rest }) => ({ ...rest, name: title });
    const { name, ...rest } = at(4), old = seal({ ...rest, title: name }, 8, 1, SAVE_VERSION - 1);
    box.stored.set('g1:A', old).set('g1:B', { ...old, revision: 7 });
    expect((await loadGame('g1')).game).toEqual(at(4));
    await saveGame(at(5), 2);
    await saveGame(at(6), 3);
    expect(box.stored.get(`g1:pre-v${SAVE_VERSION - 1}`)).toEqual(old);
    expect((await loadGame('g1')).game).toEqual(at(6));
    expect(await listGames()).toHaveLength(1);
  });

  it('sem o passo da migração, o save antigo fica como está', async () => {
    delete MIGRATIONS[SAVE_VERSION - 1];
    box.stored.set('g1:A', seal(at(4), 1, 1, SAVE_VERSION - 1));
    await expect(loadGame('g1')).rejects.toMatchObject({ code: 'CORRUPT' });
  });
});

describe('aparelho', () => {
  it('uma transação derrubada se recupera; duas seguidas viram erro', async () => {
    box.abort = 1;
    await saveGame(at(1), 1);
    expect(copy('g1:A').revision).toBe(1);
    box.abort = 2;
    await expect(saveGame(at(2), 2)).rejects.toMatchObject({ code: 'FAILED' });
    expect((await loadGame('g1')).game).toEqual(at(1));
  });

  it('disco cheio avisa e não perde o que já estava salvo', async () => {
    await saveGame(at(1), 1);
    box.full = true;
    await expect(saveGame(at(2), 2)).rejects.toMatchObject({ code: 'NO_SPACE' });
    expect((await loadGame('g1')).game).toEqual(at(1));
  });
});

describe('várias partidas', () => {
  it('não se misturam; a lista vem da mais recente para a mais antiga', async () => {
    const other = newGame('g2', 'Outra', 7);
    await saveGame(at(1), 100);
    await saveGame(other, 300);
    await saveGame(at(2), 200);
    expect(await listGames()).toEqual([
      { id: 'g2', name: 'Outra', day: 1, savedAt: 300 },
      { id: 'g1', name: game.name, day: 1, savedAt: 200 },
    ]);
  });

  it('apagar leva todas as cópias da partida, e só dela', async () => {
    await saveGame(newGame('g12', 'Vizinha', 7), 1);
    await saveGame(at(1), 1);
    await saveGame(at(2), 2);
    box.stored.set('g1:pre-v0', {});
    await deleteGame('g1');
    expect([...box.stored.keys()]).toEqual(['g12:A']);
  });
});
