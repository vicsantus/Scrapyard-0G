// A área de sucata em números. Saem de `npm run economia`. Regra: docs/regras/mundo/ferro-velho.md
import type { FalhaId, PartId } from '../types/schema.ts';
import { newPart, PARTS } from './parts.ts';

/** `daily`: peças por dia, do menos ao mais. `worth`: quanto do valor-base sobra. `wreck`: um objeto inteiro a cada tantos dias, em média, com `marks` marcas; `secret`: um em tantos esconde tesouro.
 * `mark`: quanto cada marca tira do preço do objeto fechado, e até onde ele cai. */
export const SCRAP = { daily: [1, 2], worth: 0.5, wreck: 20, marks: 3, secret: 4, mark: 0.1, least: 0.5 } as const;
/** Em 10 peças: quantas vêm riscadas, e quantas riscadas ou esgotadas. O resto vem fundida. */
export const STATES = { scratched: 5, worn: 9 } as const;
/** Só tecnologia baixa vai para o lixo. */
export const LOW: readonly PartId[] = PARTS.filter((id) => newPart(id, '').tecnologia <= 30);
/** As falhas que se vê em sucata comum: nada de colapso nem de mutante. */
export const MELTED: readonly FalhaId[] = ['R16', 'R17', 'R18', 'R22', 'R23'];
