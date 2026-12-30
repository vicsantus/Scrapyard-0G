// Os 6 objetos: onde fica cada peça no chassi, o que a prende e em que ordem sai. Regra: docs/regras/bancada/desmonte.md
import type { DefectId, FixadorId, FixadorKind, Inspector, ObjectId, PartId, Salvage, TesouroId, Tip, Why } from '../types/schema.ts';

export interface Spot { x: number; y: number }
/** `last`: sai por último. `pirate`: um dos três é o gatilho, que sai primeiro; o sorteio decide qual, e a cor mente. */
export type WireRole = 'any' | 'last' | 'pirate';
/** Aparência de cada fio. A cor nunca vem sozinha: cada um tem listra própria. */
export type WireLook = 'red' | 'blue' | 'earth' | 'cyan' | 'violet' | 'amber' | 'vein' | 'fiber' | 'nerve';
type Shape =
  /** `strain`: tensão com que já começa. */
  | { kind: 'screw'; tip: Tip; strain?: number }
  /** `path`: por onde o cortador passa. `narrow`: há um cano atrás. */
  | { kind: 'seam'; path: readonly Spot[]; narrow?: boolean }
  | { kind: 'wire'; look: WireLook; role: WireRole }
  | { kind: 'pin' }
  /** `band`: largura da faixa certa, de 0 a 1. */
  | { kind: 'valve'; band: number }
  | { kind: 'core' } | { kind: 'living' } | { kind: 'crust' };
/** O que precisa sair antes. Sem `defect`, trava; com ele, dá para fazer fora de hora, e o erro fica na peça `on` (ou na própria). */
export interface After { loose?: readonly FixadorId[]; out?: PartId; why: Why; defect?: DefectId; on?: PartId }
export type Fixador = Shape & { kind: FixadorKind; id: FixadorId; /** Onde se mira, em blocos. */ at: Spot; after?: After };

export interface Treasure { id: TesouroId; part: PartId; tools: readonly [Inspector, Inspector]; /** Está sob uma crosta, que precisa ser polida. */ crust?: true }
interface Junk { spots: Record<string, Spot>; fixadores: readonly Fixador[]; treasure: Treasure }

const screw = (id: FixadorId, x: number, y: number, tip: Tip, more: { strain?: number; after?: After } = {}): Fixador => ({ id, at: { x, y }, kind: 'screw', tip, ...more });
const wire = (id: FixadorId, x: number, y: number, look: WireLook, role: WireRole = 'any', after?: After): Fixador => ({ id, at: { x, y }, kind: 'wire', look, role, ...(after && { after }) });
const seam = (id: FixadorId, path: [number, number][], more: { narrow?: boolean; after?: After } = {}): Fixador => ({ id, at: { x: path[0][0], y: path[0][1] }, kind: 'seam', path: path.map(([x, y]) => ({ x, y })), ...more });
const at = <K extends 'pin' | 'core' | 'living' | 'crust'>(kind: K, id: FixadorId, x: number, y: number, after?: After) => ({ id, at: { x, y }, kind, ...(after && { after }) }) as Fixador;
const valve = (id: FixadorId, x: number, y: number, band: number, after?: After): Fixador => ({ id, at: { x, y }, kind: 'valve', band, ...(after && { after }) });

export const OBJECTS: Record<ObjectId, Junk> = {
  1: {
    spots: { 'peca.01': { x: 5, y: 1 }, 'peca.02': { x: 3, y: 1 }, 'peca.03': { x: 5, y: 3 }, 'peca.04': { x: 1, y: 1 } },
    fixadores: [
      seam('01.1', [[5, 0.6], [7, 0.6]], { after: { out: 'peca.02', why: 'HOT_BARREL', defect: 'RISCO_CORTE' } }),
      screw('02.1', 3.5, 2.6, 'tri'), at('core', '02.2', 3.5, 1.5, { loose: ['02.1'], why: 'SCREW_FIRST' }),
      screw('03.1', 4.5, 3.6, 'hex'), screw('03.2', 6.5, 4.5, 'cross', { strain: 40 }),
      wire('04.1', 0.5, 3, 'red'), wire('04.2', 1.5, 3, 'blue'), wire('04.3', 2.5, 3.4, 'earth', 'last'),
    ],
    treasure: { id: 'LIGA_RARA', part: 'peca.01', tools: ['lens', 'scale'], crust: true },
  },
  2: {
    spots: { 'peca.05': { x: 1, y: 2 }, 'peca.06': { x: 3, y: 1 }, 'peca.07': { x: 3, y: 4 }, 'peca.08': { x: 5, y: 2 } },
    fixadores: [
      screw('05.1', 1.5, 1.4, 'hex'), screw('05.2', 1.5, 4.6, 'cross'),
      valve('06.1', 3.5, 1.5, 0.1),
      wire('07.1', 2.5, 3.2, 'cyan'), wire('07.2', 3.5, 3.2, 'violet'), wire('07.3', 4.5, 3.4, 'amber', 'last'),
      seam('08.1', [[5, 1.6], [5.7, 1.3], [6.3, 1.7], [7, 1.4]]),
    ],
    treasure: { id: 'IA_PRESA', part: 'peca.07', tools: ['stetho', 'geiger'] },
  },
  3: {
    spots: { 'peca.09': { x: 1, y: 1 }, 'peca.10': { x: 1, y: 3 }, 'peca.11': { x: 5, y: 1 }, 'peca.12': { x: 5, y: 4 } },
    fixadores: [
      seam('09.1', [[1, 0.6], [3, 0.6]], { narrow: true }),
      wire('10.1', 3.6, 3.4, 'earth'),
      screw('10.2', 0.5, 3.6, 'hex', { after: { loose: ['10.1'], why: 'DRAIN', defect: 'RISCO_LIXA' } }), screw('10.3', 3.5, 4.8, 'hex', { after: { loose: ['10.1'], why: 'DRAIN', defect: 'RISCO_LIXA' } }),
      screw('11.1', 5.5, 2.6, 'tri'),
      at('living', '12.1', 6, 4.5),
    ],
    treasure: { id: 'REPLICA', part: 'peca.10', tools: ['lens', 'scale'] },
  },
  4: {
    spots: { 'peca.13': { x: 1, y: 1 }, 'peca.14': { x: 5, y: 1 }, 'peca.15': { x: 1, y: 4 }, 'peca.16': { x: 5, y: 3 } },
    fixadores: [
      screw('13.1', 0.6, 0.6, 'hex'), screw('13.2', 3.4, 3.4, 'hex'),
      screw('14.1', 6.5, 1.5, 'tri'),
      at('living', '15.1', 1.5, 4.5),
      wire('16.1', 4.4, 2.9, 'red', 'pirate'), wire('16.2', 4.4, 4, 'blue', 'pirate'), wire('16.3', 4.4, 5.1, 'amber', 'pirate'),
      valve('16.4', 6.6, 4, 0.1, { loose: ['16.1', '16.2', '16.3'], why: 'JET', defect: 'RISCO_CORTE' }),
    ],
    treasure: { id: 'CONTRABANDO', part: 'peca.16', tools: ['scale', 'stetho'] },
  },
  5: {
    spots: { 'peca.17': { x: 1, y: 1 }, 'peca.18': { x: 5, y: 1 }, 'peca.19': { x: 1, y: 4 }, 'peca.20': { x: 5, y: 4 } },
    fixadores: [
      at('living', '17.1', 2, 2), at('core', '17.2', 2, 2, { loose: ['17.1'], why: 'AGITATED', defect: 'CICATRIZ_NECROSADA' }),
      at('living', '18.1', 5.5, 1.5),
      wire('18.2', 4.5, 2.8, 'vein', 'any', { loose: ['18.1'], why: 'AGITATED', defect: 'CICATRIZ_NECROSADA' }), wire('18.3', 5.5, 2.8, 'fiber', 'any', { loose: ['18.1'], why: 'AGITATED', defect: 'CICATRIZ_NECROSADA' }),
      wire('18.4', 6.5, 2.8, 'nerve', 'last', { loose: ['18.1'], why: 'AGITATED', defect: 'CICATRIZ_NECROSADA' }),
      at('crust', '19.1', 2, 4.5),
      valve('20.1', 5.5, 4.5, 0.1), seam('20.2', [[4.6, 5.4], [6.4, 5.4]], { after: { loose: ['20.1'], why: 'PRESSURE', defect: 'VALVULA_EMPENADA' } }),
    ],
    treasure: { id: 'SIMBIONTE', part: 'peca.18', tools: ['stetho', 'thermo'] },
  },
  6: {
    spots: { 'peca.21': { x: 1, y: 1 }, 'peca.22': { x: 1, y: 4 }, 'peca.23': { x: 5, y: 1 }, 'peca.24': { x: 5, y: 3 } },
    fixadores: [
      at('pin', '21.1', 0.6, 0.6), at('pin', '21.2', 3.4, 0.6), at('pin', '21.3', 0.6, 3.4), at('pin', '21.4', 3.4, 3.4),
      valve('22.1', 2, 5, 0.06),
      at('core', '23.1', 5.5, 1.5),
      screw('24.1', 6, 4.6, 'tri', { after: { out: 'peca.23', why: 'BARE_CORE', defect: 'MANCHA_TEMPERA', on: 'peca.23' } }),
    ],
    treasure: { id: 'BRASAO', part: 'peca.21', tools: ['lens', 'scale'], crust: true },
  },
};
/** Os pinos opostos na diagonal. */
export const OPPOSITE: Partial<Record<FixadorId, FixadorId>> = { '21.1': '21.4', '21.4': '21.1', '21.2': '21.3', '21.3': '21.2' };
export const fixadoresOf = (object: ObjectId, part?: PartId) => OBJECTS[object].fixadores.filter((f) => !part || partOf(f.id) === part);
export const partOf = (id: FixadorId) => `peca.${id.slice(0, 2)}` as PartId;
/** Um objeto inteiro. O do programa do governo não tem segredo. */
export const whole = (object: ObjectId, seed = 1, secret = false): Salvage => ({ object, seed, secret, loose: [], stripped: [], out: [], marks: [], found: false, polished: false });
