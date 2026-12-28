// @ts-expect-error: o gabarito da etapa 1 é JavaScript puro, sem tipos
import * as script from '../docs/etapas/etapa1/conferir.mjs';
import type { Peca, Posicionada, TipoAcabamento } from '../src/engine/types/schema.ts';
import { part } from '../tools/arrangements.ts';

/** `conferir.mjs`: outra escrita das mesmas regras. Lê as peças direto do catálogo em docs/regras. */
export const oracle = script;

/** A montagem do motor na forma que o gabarito entende. Só peças de catálogo. */
export function toOracle(pecas: readonly Posicionada[], finish: (a: Peca, b: Peca) => TipoAcabamento = () => 'SOLDA_LIMPA') {
  const number = (p: Peca) => Number(p.blueprint_id.slice(5)), joints: Record<string, TipoAcabamento> = {};
  const uid = (p: Peca) => oracle.PECAS[number(p)].uid as string;
  for (const a of pecas) for (const b of pecas) if (uid(a.peca) < uid(b.peca)) joints[`${uid(a.peca)}-${uid(b.peca)}`] = finish(a.peca, b.peca);
  return oracle.montar(pecas.map((q) => oracle.por(oracle.PECAS[number(q.peca)], q.grid_x, q.grid_y, q.rotacao_graus / 90)), joints);
}

type Placed = { p: { uid: string }; cel: [number, number][]; so: object[] };
/** Uma montagem do gabarito na bancada do motor, encostada no canto. */
export function fromOracle(m: { postas: Placed[] }): Posicionada[] {
  const low = (l: [number, number][], k: 0 | 1) => Math.min(...l.map((c) => c[k])), all = m.postas.flatMap((q) => q.cel);
  return m.postas.map((q) => {
    const n = Number(q.p.uid.slice(1)), x = low(q.cel, 0), y = low(q.cel, 1);
    const spin = [0, 1, 2, 3].find((k) => JSON.stringify(oracle.por(oracle.PECAS[n], x, y, k).so) === JSON.stringify(q.so))!;
    return { peca: part(n), grid_x: x - low(all, 0), grid_y: y - low(all, 1), rotacao_graus: (spin * 90) as Posicionada['rotacao_graus'] };
  });
}
