// O resumo de linhagem que entra na conta. A árvore completa do save (lineageDag.ts) é de outra etapa.
import { compare, sum } from '../math.ts';
import { cyrb128 } from '../rng/prng.ts';
import { ANOMALIES, ORIGINS, type AnomaliaId, type LinhagemComprimida, type Peca } from '../types/schema.ts';

export function lineageHash(text: string): string {
  const [a, b] = cyrb128(`v1|part|${text}`);
  return [a, b].map((x) => x.toString(16).padStart(8, '0')).join('');
}
/** O mesmo para as mesmas peças, em qualquer ordem e com qualquer `id`. */
export const setHash = (kind: string, parts: readonly Peca[]) =>
  lineageHash([kind, ...parts.map((p) => p.linhagem.hash_linhagem).sort(compare)].join('|'));

/** Linhagem da peça feita de `parts`. `anomaly` só na fusão. */
export function mergeLineage(parts: readonly Peca[], anomaly?: AnomaliaId): LinhagemComprimida {
  const l = parts.map((p) => p.linhagem), total = sum(l.map((x) => x.total_pecas_ancestrais));
  const origins = ORIGINS.map((origem) => ({
    origem, proporcao: sum(l.map((x) => x.total_pecas_ancestrais * (x.origens_dominantes.find((o) => o.origem === origem)?.proporcao ?? 0))) / total,
  })).filter((o) => o.proporcao >= 0.05).sort((a, b) => b.proporcao - a.proporcao).slice(0, 4);
  const kept = sum(origins.map((o) => o.proporcao)), marks = [anomaly, ...l.flatMap((x) => x.tags_marcos)];
  return {
    profundidade_recursiva: 1 + Math.max(...l.map((x) => x.profundidade_recursiva)),
    total_pecas_ancestrais: total,
    origens_dominantes: origins.map((o) => ({ ...o, proporcao: o.proporcao / kept })),
    qtd_fusoes_anomalas: sum(l.map((x) => x.qtd_fusoes_anomalas)) + (anomaly ? 1 : 0),
    tags_marcos: ANOMALIES.filter((a) => marks.includes(a)).slice(0, 3),
    hash_linhagem: setHash(anomaly ?? 'baked', parts),
  };
}
