import { whole } from '../src/engine/content/objects.ts';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { newGame, receive } from '../src/engine/sim/worldState.ts';
import { ATTRS, type AtributoId, type GameState, type ObjectId, type PartId, type Peca, type PecaFundida, type Posicionada } from '../src/engine/types/schema.ts';

export const vector = (o: Partial<Record<AtributoId, number>>) => ATTRS.map((a) => o[a] ?? 0);
/** Peça do catálogo pelo número, com id `p<número>`. */
export const at = (n: number, grid_x: number, grid_y: number, rotacao_graus: Posicionada['rotacao_graus'] = 0): Posicionada =>
  ({ peca: newPart(`peca.${String(n).padStart(2, '0')}` as PartId, `p${n}`), grid_x, grid_y, rotacao_graus });

type Extra = Partial<Pick<Peca, 'tags_material' | 'defeitos' | 'valor_base'>> & { volatilidade?: number };
/** Peça de mentira, 1×1, com socket de energia dos quatro lados. O `blueprint` decide a ordem dela na conta. */
export function fake(id: string, attrs: Partial<Record<AtributoId, number>>, { volatilidade, ...extra }: Extra = {}): Peca {
  const base = newPart('peca.23', id);
  const p = { ...base, blueprint_id: id as PartId, valor_base: 100, tags_material: [], atributos_base: vector(attrs), ...extra };
  return volatilidade === undefined ? p : { ...p, blueprint_id: 'FUSED', eh_fundida: true, volatilidade, reacao_falha_origem: 'R20', tag_anomalia: 'ANOM_SINGUL', cicatriz_visual_tipo: 'COLAPSADO' } as PecaFundida;
}
/** Peças em fila, encostadas da esquerda para a direita. */
export const row = (...pecas: Peca[]): Posicionada[] => pecas.map((peca, i) => ({ peca, grid_x: i % 8, grid_y: Math.floor(i / 8), rotacao_graus: 0 }));

/** Uma partida com as 24 peças do catálogo na mochila, `p1` a `p24`, nenhum objeto na bancada, nada no chão, e uma Pistola fechada na fila. */
export const stocked = (id: string, name: string, worldSeed: number): GameState =>
  PARTS.reduce((now, part) => receive(now, newPart(part, `p${now.nextId}`)), { ...newGame(id, name, worldSeed), salvage: null, unlocked: 6, queue: [whole(1)], scrap: [] } as GameState);
/** Uma partida com o objeto `n` aberto, inteiro e com o segredo dele. `seed` muda os fios piratas e as válvulas. */
export const opened = (n: ObjectId, seed = 2, from: GameState = newGame('g', 'x', 1)): GameState => ({ ...from, salvage: whole(n, seed, true), opened: seed, unlocked: 6 });
