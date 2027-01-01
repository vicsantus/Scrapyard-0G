import { BAG, type Conexao, type GameState, type LineageRecord, type Owned, type Peca, type PecaInteira, type Placed } from '../../engine/types/schema.ts';
import { crc32 } from '../../sharing/binary/crc32.ts';
import { isGameState } from './validator.ts';

export const SAVE_VERSION = 6;
/** O nível tecnológico de cada peça do catálogo quando a versão 6 saiu. Congelado: mudar o catálogo depois não muda o que a migração fez. */
const TECH = [30, 60, 10, 40, 25, 35, 70, 10, 45, 20, 80, 5, 40, 50, 35, 15, 55, 60, 30, 10, 45, 50, 85, 75];
/** A peça do catálogo tem o dela; a criação e a fundida, a média das que o resumo lembra, ou 50. */
function techOf({ blueprint_id: b, pecas_consumidas_resumo: from }: Peca): number {
  const of = (key: string) => TECH[Number(/^peca\.(\d\d)$/.exec(key)?.[1]) - 1];
  const known = (from ?? []).flatMap(({ nome }) => (nome.tipo === 'chave' ? of(nome.chave) ?? [] : []));
  return of(b) ?? (known.length ? Math.round(known.reduce((a, x) => a + x, 0) / known.length) : 50);
}

/** O envelope não muda de forma entre versões: é por ele que uma versão velha reconhece um save mais novo. */
export interface SaveEnvelope<T = unknown> { saveVersion: number; revision: number; savedAtUtcMs: number; crc32: number; payload: T }

/** A frase de cada código está em i18n/. */
export type SaveError = 'CORRUPT' | 'NEWER' | 'MISSING' | 'NO_SPACE' | 'FAILED' | 'INVALID' | 'TOO_BIG';
export class SaveFailure extends Error {
  code: SaveError;
  constructor(code: SaveError, cause?: unknown) {
    super(code, { cause });
    this.code = code;
  }
}

type Payload = Record<string, unknown>;
/** Da versão N para a N+1. Função pura: recebe um clone e devolve o payload novo. */
export const MIGRATIONS: Record<number, (payload: Payload) => Payload> = {
  // Sai o bloco de teste da etapa 2, entra a bancada. A prateleira abre vazia.
  1: ({ testBlock, ...rest }) => ({ ...rest, nextId: 1, stock: [], bench: [], joints: [] }),
  // Entra o lado Desmontar, com a Pistola. O que estava na prateleira e na bancada continua.
  2: (rest) => ({ ...rest, salvage: { object: 1, loose: [], stripped: [], out: [], marks: [], found: false, polished: false }, opened: 1, unlocked: 1 }),
  // Entra o Balcão. O objeto aberto fica com o número que já decidia os fios e as válvulas dele, e com o segredo. O dia de hoje não tem visitas.
  3: (rest) => ({
    ...rest, salvage: rest.salvage && { ...rest.salvage, seed: rest.opened, secret: true },
    money: 150, debt: 0, client: null, visits: [], queue: [], sales: [], met: [], today: { earned: 0, spent: 0, debtPaid: 0, sold: 0, bought: 0 },
    lineageLedger: (rest.stock as Owned[]).flatMap(({ peca: p, day }): LineageRecord[] => (p.blueprint_id !== 'BAKED' && p.blueprint_id !== 'FUSED' ? [] : [
      { id: p.id, kind: p.blueprint_id, name: p.nome, day, origin: p.linhagem.origens_dominantes[0].origem, parents: [], ...(p.eh_fundida && { anomaly: p.tag_anomalia }) },
    ])),
  }),
  // Entram as encomendas e a nave. As primeiras ofertas chegam na próxima manhã.
  4: (rest) => ({ ...rest, offers: [], order: null, filled: 0, repairs: 0 }),
  // Entram a mochila, a sucata, o nível tecnológico e a lista da nave. Tudo vai para a prateleira, menos o que está na bancada.
  5: (rest) => {
    const stock = rest.stock as Owned[], bench = (rest.bench as Placed[]).slice(0, BAG), held = new Set(bench.map((b) => b.id)), next = { bag: 0, shelf: 0 };
    return {
      ...rest, fitted: [], scrap: [], bench, joints: (rest.joints as Conexao[]).filter((c) => held.has(c.peca_a_id) && held.has(c.peca_b_id)),
      stock: [...stock].sort((a, b) => a.slot - b.slot).map((o): Owned => {
        const place = held.has(o.peca.id) ? 'bag' : 'shelf', tecnologia = techOf(o.peca), { laudo } = o.peca as PecaInteira;
        return { ...o, place, slot: next[place]++, peca: { ...o.peca, tecnologia, ...(laudo && { laudo: { ...laudo, tech: tecnologia } }) } as Peca };
      }),
    };
  },
};

const sum = (version: number, revision: number, savedAt: number, payload: unknown) =>
  crc32(new TextEncoder().encode(JSON.stringify([version, revision, savedAt, payload])));

export const seal = <T>(payload: T, revision: number, savedAtUtcMs: number, saveVersion = SAVE_VERSION): SaveEnvelope<T> =>
  ({ saveVersion, revision, savedAtUtcMs, crc32: sum(saveVersion, revision, savedAtUtcMs, payload), payload });

/** Porta única de tudo que vem de fora: banco, arquivo e código. Confere, migra e valida, ou lança CORRUPT ou NEWER. */
export function unseal(x: unknown): { env: SaveEnvelope; game: GameState } {
  const env = x as SaveEnvelope;
  const whole = typeof env === 'object' && env !== null && [env.saveVersion, env.revision, env.savedAtUtcMs, env.crc32].every(Number.isSafeInteger);
  if (!whole || sum(env.saveVersion, env.revision, env.savedAtUtcMs, env.payload) !== env.crc32) throw new SaveFailure('CORRUPT');
  if (env.saveVersion > SAVE_VERSION) throw new SaveFailure('NEWER');
  let game: unknown;
  try {
    game = structuredClone(env.payload);
    for (let v = env.saveVersion; v < SAVE_VERSION; v++) game = MIGRATIONS[v](game as Payload);
  } catch (e) {
    throw new SaveFailure('CORRUPT', e);
  }
  if (!isGameState(game)) throw new SaveFailure('CORRUPT');
  return { env, game };
}
