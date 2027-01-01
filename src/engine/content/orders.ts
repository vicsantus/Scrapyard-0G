// As encomendas do Escritório e a nave: o que se pede em cada nível, quem pede e quanto paga. Regra: docs/regras/metas/megaprojetos.md
import type { AtributoId, ClientId, ObjectId, PartId, Rule, ThemeId } from '../types/schema.ts';

/** Quantos objetos já foram liberados. Com um só, não há encomenda. */
export type Level = Exclude<ObjectId, 1>;
/** A primeira exigência é o que se quer; a segunda, o limite que a sucata estoura. `price`: a mediana do que o melhor comprador paga por uma criação que serve. */
export interface ModuleSpec { rules: Rule[]; price: number }
type Want = `${AtributoId}${Rule['op']}`;
export const wantOf = ({ rules: [{ attr, op }] }: ModuleSpec): Want => `${attr}${op}`;

/** Um item da lista de um reparo: uma peça do catálogo sem defeito nem desgaste, ou uma criação que cumpra três exigências. */
export type Item = { part: PartId } | { rules: readonly Rule[] };
const r = (attr: AtributoId, op: Rule['op'], value: number): Rule => ({ attr, op, value });
/** O primeiro trecho da nave: casco, motor e luzes. `orders`: encomendas completas desde o começo. `fee`: a instalação de cada item, paga na entrega. Os números saem de `npm run economia`. */
export const REPAIRS: readonly { orders: number; fee: number; items: readonly Item[] }[] = [
  { orders: 1, fee: 1500, items: [{ part: 'peca.08' }] },
  { orders: 2, fee: 2500, items: [{ part: 'peca.02' }] },
  { orders: 3, fee: 2500, items: [{ part: 'peca.14' }, { rules: [r('brilho', '>=', 75), r('energia', '>=', -30), r('fumaca', '<=', 20)] }] },
];
/** Do preço de cada módulo, o que se paga na entrega; e do preço dos três, o bônus. Somam 1.2: a encomenda completa rende mais que o Balcão, e uma entrega sozinha, menos. */
export const REWARD = { pay: 0.72, bonus: 0.48 };

const m = (want: AtributoId, a: Rule['op'], x: number, limit: AtributoId, b: Rule['op'], y: number, price: number): ModuleSpec => ({ rules: [{ attr: want, op: a, value: x }, { attr: limit, op: b, value: y }], price });
/** Sai de `node tools/encomendas.ts`: à direita, que parte das montagens ao acaso serve. */
export const MODULES: Record<Level, readonly ModuleSpec[]> = {
  2: [
    m('temp', '>=', 80, 'energia', '<=', 25, 405), // 10.2%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 404), // 9.8%
    m('temp', '>=', 90, 'fumaca', '<=', 30, 1037), // 6.1%
    m('umidade', '>=', 50, 'fedor', '<=', 30, 210), // 10.2%
    m('barulho', '>=', 55, 'brilho', '<=', 10, 582), // 6.5%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 234), // 8.1%
    m('brilho', '>=', 50, 'fumaca', '<=', 30, 723), // 17.8%
    m('magnetismo', '>=', 75, 'energia', '>=', -20, 660), // 6.0%
  ],
  3: [
    m('temp', '>=', 80, 'energia', '<=', 25, 417), // 3.6%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 416), // 3.2%
    m('energia', '<=', -60, 'temp', '<=', 30, 631), // 4.8%
    m('gravidade', '<=', -50, 'temp', '>=', -30, 1350), // 10.9%
    m('umidade', '>=', 85, 'vivo', '<=', 10, 513), // 3.4%
    m('barulho', '>=', 85, 'energia', '>=', -30, 775), // 8.0%
    m('barulho', '>=', 90, 'brilho', '<=', 10, 471), // 5.7%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 469), // 4.9%
    m('brilho', '>=', 75, 'temp', '<=', 30, 1145), // 7.7%
    m('brilho', '>=', 70, 'temp', '>=', -30, 1167), // 15.9%
    m('brilho', '>=', 70, 'gravidade', '>=', -30, 769), // 5.3%
    m('brilho', '>=', 75, 'fumaca', '<=', 30, 1227), // 12.8%
    m('vibracao', '>=', 75, 'energia', '>=', -30, 642), // 6.4%
  ],
  4: [
    m('energia', '<=', -60, 'temp', '<=', 10, 541), // 4.7%
    m('energia', '<=', -65, 'radiacao', '<=', 10, 474), // 3.4%
    m('gravidade', '<=', -75, 'temp', '>=', -30, 1312), // 9.0%
    m('gravidade', '<=', -85, 'fumaca', '<=', 30, 1284), // 3.1%
    m('barulho', '>=', 85, 'energia', '>=', -30, 890), // 8.2%
    m('barulho', '>=', 90, 'gravidade', '>=', -30, 622), // 5.0%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 478), // 4.4%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 670), // 4.0%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1113), // 13.9%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1058), // 8.4%
    m('vibracao', '>=', 75, 'energia', '>=', -25, 621), // 5.9%
  ],
  5: [
    m('temp', '>=', 80, 'energia', '<=', 25, 771), // 3.9%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 762), // 3.7%
    m('gravidade', '<=', -85, 'temp', '<=', 30, 1121), // 6.4%
    m('gravidade', '<=', -75, 'temp', '>=', -30, 1186), // 11.2%
    m('gravidade', '<=', -85, 'fumaca', '<=', 30, 1176), // 4.1%
    m('gravidade', '<=', -75, 'brilho', '<=', 30, 419), // 3.5%
    m('gravidade', '<=', -85, 'vibracao', '<=', 10, 1035), // 3.7%
    m('barulho', '>=', 90, 'temp', '<=', 30, 630), // 5.4%
    m('barulho', '>=', 85, 'energia', '>=', -30, 711), // 8.6%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 465), // 4.6%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1184), // 19.3%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1160), // 13.2%
    m('vibracao', '>=', 85, 'energia', '>=', -30, 1062), // 4.2%
    m('vivo', '>=', 75, 'temp', '<=', 30, 1226), // 5.0%
    m('vivo', '>=', 75, 'vibracao', '<=', 10, 775), // 3.2%
  ],
  6: [
    m('gravidade', '<=', -85, 'temp', '<=', 30, 1078), // 3.6%
    m('gravidade', '<=', -75, 'temp', '>=', -25, 1165), // 7.7%
    m('barulho', '>=', 90, 'temp', '<=', 30, 825), // 6.0%
    m('barulho', '>=', 85, 'energia', '>=', -25, 897), // 10.6%
    m('barulho', '>=', 90, 'gravidade', '>=', -30, 886), // 4.8%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 767), // 5.4%
    m('barulho', '>=', 75, 'vibracao', '<=', 30, 873), // 3.5%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1339), // 14.0%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1212), // 7.0%
    m('magnetismo', '>=', 75, 'vibracao', '<=', 30, 714), // 4.6%
    m('vibracao', '>=', 85, 'energia', '>=', -25, 1113), // 3.1%
    m('vivo', '>=', 75, 'temp', '<=', 30, 1163), // 4.3%
    m('vivo', '>=', 75, 'vibracao', '<=', 30, 867), // 3.0%
  ],
};

/** Quem encomenda o quê. `from`: a partir de que nível. */
export const THEMES: Record<ThemeId, { client: ClientId; from: Level; wants: readonly Want[] }> = {
  cabine: { client: 'caminhoneiro', from: 2, wants: ['temp>=', 'brilho>=', 'magnetismo>='] },
  oficina: { client: 'novato', from: 2, wants: ['temp>=', 'barulho>=', 'brilho>='] },
  estufa: { client: 'cultivadora', from: 3, wants: ['umidade>=', 'brilho>=', 'temp>='] },
  alarme: { client: 'inspetor', from: 3, wants: ['barulho>=', 'brilho>=', 'energia<='] },
  carga: { client: 'contrabandista', from: 3, wants: ['energia<=', 'gravidade<='] },
  vitrine: { client: 'colecionadora', from: 3, wants: ['brilho>=', 'gravidade<=', 'umidade>='] },
  mostruario: { client: 'revendedor', from: 3, wants: ['brilho>=', 'temp>=', 'magnetismo>='] },
  experimento: { client: 'cientista', from: 4, wants: ['gravidade<=', 'radiacao>=', 'vibracao>=', 'vivo>='] },
  berco: { client: 'cultivadora', from: 5, wants: ['vivo>=', 'umidade>=', 'brilho>='] },
  ancora: { client: 'cientista', from: 6, wants: ['magnetismo>=', 'gravidade<=', 'energia<='] },
};
