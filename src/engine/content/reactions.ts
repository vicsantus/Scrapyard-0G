// As 26 reações de docs/regras/motor/reacoes-fusao.md. Condições além da tabela (R16, R17, R18, R23) estão em sim/solver.ts.
import { AT, type AnomaliaId, type AtributoId, type CicatrizId, type FalhaId, type FuncaoUtil, type ReacaoId, type UtilId } from '../types/schema.ts';

/** `[atributo, mínimo, máximo?]`; mínimo negativo pede o polo negativo. */
type Trigger = [AtributoId, number, number?];
export interface Condition { attr: number; sign: 1 | -1; min: number; max: number }
/** `[índice do atributo, valor]` */
type Effect = [number, number][];

interface ReactionBase<Id extends ReacaoId> {
  id: Id;
  /** Todas precisam valer; dentro de cada uma, basta uma alternativa. */
  conditions: Condition[][];
}
export interface Useful extends ReactionBase<UtilId> {
  fails: false;
  bonus: number;
  functions: FuncaoUtil[];
  /** Ganho somado, fração tirada e pontos tirados, a cada tick. */
  gain: Effect; cut: Effect; take: Effect;
  /** Instabilidade aliviada no fim. */
  relief: number;
}
export interface Failure extends ReactionBase<FalhaId> {
  fails: true;
  /** Os três da peça fundida, na ordem da tabela. */
  leaves: Effect;
  volatility: number;
  scar: CicatrizId;
  anomaly: AnomaliaId;
}
export type Reaction = Useful | Failure;

const effect = (l: [AtributoId, number][] = []): Effect => l.map(([a, v]) => [AT[a], v]);
const conditions = (when: Trigger[][]): Condition[][] =>
  when.map((any) => any.map(([a, min, max = Infinity]) => ({ attr: AT[a], sign: min < 0 ? -1 : 1, min: Math.abs(min), max })));

interface Effects { gain?: [AtributoId, number][]; cut?: [AtributoId, number][]; take?: [AtributoId, number][]; relief?: number }
const useful = (id: UtilId, when: Trigger[][], bonus: number, functions: FuncaoUtil[], e: Effects = {}): Useful =>
  ({ id, fails: false, conditions: conditions(when), bonus, functions, gain: effect(e.gain), cut: effect(e.cut), take: effect(e.take), relief: e.relief ?? 0 });
const failure = (id: FalhaId, when: Trigger[][], leaves: [AtributoId, number][], volatility: number, scar: CicatrizId, anomaly: AnomaliaId): Failure =>
  ({ id, fails: true, conditions: conditions(when), leaves: effect(leaves), volatility, scar, anomaly });

export const USEFUL: readonly Useful[] = [
  useful('R01', [[['temp', 45]], [['temp', -15], ['energia', 20]]], 0.2, ['GERADOR_ENERGIA'], { gain: [['energia', 25]], cut: [['temp', 0.15]] }),
  useful('R02', [[['temp', 45]], [['umidade', 40]]], 0.18, ['PROPULSOR'], { gain: [['gravidade', -35], ['fumaca', 20], ['barulho', 15]] }),
  useful('R03', [[['temp', -45]], [['magnetismo', 40]]], 0.22, ['REFRIGERACAO'], { gain: [['energia', 20]] }),
  useful('R04', [[['magnetismo', 40]], [['vibracao', 40]]], 0.2, ['GERADOR_ENERGIA'], { gain: [['energia', 30]], cut: [['vibracao', 0.2]] }),
  useful('R05', [[['radiacao', 40, 74]], [['temp', 25], ['energia', 20]]], 0.24, ['GERADOR_ENERGIA'], { gain: [['energia', 35]], relief: 10 }),
  useful('R06', [[['vivo', 40]], [['umidade', 35], ['brilho', 25]]], 0.16, ['ILUMINACAO', 'BIOCULTIVO_SUPORTE', 'ARTE_BIZARRA'], { gain: [['brilho', 35]], take: [['fedor', 15]] }),
  useful('R07', [[['vivo', 45]], [['fedor', 40]]], 0.18, ['GERADOR_ENERGIA'], { gain: [['energia', 25], ['temp', 15]] }),
  useful('R08', [[['brilho', 50]], [['energia', 35]]], 0.2, ['ILUMINACAO'], { gain: [['brilho', 25]], cut: [['fumaca', 0.25]] }),
  // "Barulho < 85": 84.999 deixa 85 de fora sem outro tipo de limite.
  useful('R09', [[['barulho', 45, 84.999]], [['vibracao', 40]]], 0.22, ['MUSICA_ALERTA', 'ARTE_BIZARRA'], { cut: [['vibracao', 0.1]] }),
  useful('R10', [[['temp', -40]], [['umidade', 35], ['fumaca', 25]]], 0.2, ['REFRIGERACAO', 'BIOCULTIVO_SUPORTE'], { gain: [['umidade', 20]], take: [['fumaca', 15]] }),
  useful('R11', [[['magnetismo', 45]], [['gravidade', -40]], [['energia', 40]]], 0.24, ['ARMA_IMPROVISADA', 'PROPULSOR'], { gain: [['gravidade', -20], ['barulho', 15]] }),
  useful('R12', [[['magnetismo', 40]], [['fumaca', 35], ['fedor', 35]]], 0.18, ['BIOCULTIVO_SUPORTE'], { cut: [['fumaca', 0.4], ['fedor', 0.4]] }),
  useful('R13', [[['gravidade', 35]], [['vibracao', 30]]], 0.16, [], { take: [['vibracao', 30]], relief: 20 }),
  useful('R14', [[['vivo', 45]], [['umidade', 45]], [['temp', 15, 45]]], 0.2, ['BIOCULTIVO_SUPORTE'], { gain: [['vivo', 20]], relief: 15 }),
  useful('R15', [[['brilho', 50]], [['fumaca', 35]], [['gravidade', -35]]], 0.25, ['ARTE_BIZARRA']),
  useful('R26', [[['gravidade', 40]], [['fumaca', 35]]], 0.18, ['ARTE_BIZARRA'], { gain: [['fumaca', 15]] }),
];

export const FAILURES: readonly Failure[] = [
  failure('R16', [[['temp', 80]], [['energia', 75]]], [['temp', 78], ['energia', 72], ['brilho', 48]], 30, 'VITRIFICADO', 'ANOM_VITRIF'),
  failure('R17', [[['energia', 70]], [['umidade', 65]]], [['energia', 68], ['barulho', 58], ['fumaca', 45]], 25, 'CRISTALIZADO', 'ANOM_CURTO'),
  failure('R18', [[['temp', 70]], [['temp', -70]]], [['temp', 65], ['brilho', 66], ['vibracao', 45]], 25, 'ESTILHACADO', 'ANOM_FRATURA'),
  failure('R19', [[['radiacao', 75]], [['vivo', 65]]], [['vivo', 82], ['radiacao', 68], ['brilho', 55]], 35, 'MUTANTE', 'ANOM_QUIMERA'),
  failure('R20', [[['gravidade', 75]], [['gravidade', -75], ['energia', 80]]], [['gravidade', 85], ['brilho', 45], ['vibracao', 50]], 50, 'COLAPSADO', 'ANOM_SINGUL'),
  failure('R21', [[['vivo', 65]], [['energia', -60]], [['fedor', 60]]], [['vivo', 78], ['fedor', 75], ['energia', -55]], 35, 'MUTANTE', 'ANOM_PARASITA'),
  failure('R22', [[['temp', 75]], [['fumaca', 75]], [['fedor', 40]]], [['fumaca', 84], ['temp', 62], ['fedor', 55]], 20, 'VITRIFICADO', 'ANOM_ESCORIA'),
  failure('R23', [[['barulho', 80]], [['vibracao', 80]]], [['barulho', 85], ['vibracao', 74], ['gravidade', -35]], 30, 'ESTILHACADO', 'ANOM_SONICO'),
  failure('R24', [[['radiacao', 70]], [['magnetismo', 75]], [['energia', 60]]], [['magnetismo', 84], ['radiacao', 65], ['energia', -50]], 40, 'CRISTALIZADO', 'ANOM_EMP'),
  failure('R25', [[['brilho', 80]], [['temp', 75]], [['radiacao', 50]]], [['brilho', 90], ['temp', 68], ['radiacao', 45]], 40, 'VITRIFICADO', 'ANOM_LENTE'),
];

export const REACTIONS: readonly Reaction[] = [...USEFUL, ...FAILURES];
/** Qual falha dá nome à fusão quando há mais de uma. */
export const FAILURE_ORDER: readonly FalhaId[] = ['R20', 'R19', 'R21', 'R16', 'R18', 'R17', 'R24', 'R25', 'R22', 'R23'];
