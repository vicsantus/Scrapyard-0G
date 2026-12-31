// As encomendas do Escritório e a nave: o que se pede em cada nível, quem pede e quanto paga. Regra: docs/regras/metas/megaprojetos.md
import type { AtributoId, ClientId, ObjectId, Rule, ThemeId } from '../types/schema.ts';

/** Quantos objetos já foram liberados. Com um só, não há encomenda. */
export type Level = Exclude<ObjectId, 1>;
/** A primeira exigência é o que se quer; a segunda, o limite que a sucata estoura. `price`: a mediana do que o melhor comprador paga por uma criação que serve. */
export interface ModuleSpec { rules: Rule[]; price: number }
type Want = `${AtributoId}${Rule['op']}`;
export const wantOf = ({ rules: [{ attr, op }] }: ModuleSpec): Want => `${attr}${op}`;

/** O trecho da nave: quantos reparos, e o que cada um custa além de uma encomenda completa. */
export const SHIP = { repairs: 3, cost: 1500 };
/** Do preço de cada módulo, o que se paga na entrega; e do preço dos três, o bônus. Somam 1.2: a encomenda completa rende mais que o Balcão, e uma entrega sozinha, menos. */
export const REWARD = { pay: 0.72, bonus: 0.48 };

const m = (want: AtributoId, a: Rule['op'], x: number, limit: AtributoId, b: Rule['op'], y: number, price: number): ModuleSpec => ({ rules: [{ attr: want, op: a, value: x }, { attr: limit, op: b, value: y }], price });
/** Sai de `node tools/encomendas.ts`: à direita, que parte das montagens ao acaso serve. */
export const MODULES: Record<Level, readonly ModuleSpec[]> = {
  2: [
    m('temp', '>=', 80, 'energia', '<=', 25, 415), // 10.2%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 414), // 9.8%
    m('temp', '>=', 90, 'fumaca', '<=', 30, 1072), // 6.1%
    m('umidade', '>=', 50, 'fedor', '<=', 30, 213), // 10.2%
    m('barulho', '>=', 55, 'brilho', '<=', 10, 589), // 6.5%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 237), // 8.1%
    m('brilho', '>=', 50, 'fumaca', '<=', 30, 735), // 17.8%
    m('magnetismo', '>=', 75, 'energia', '>=', -20, 733), // 6.0%
  ],
  3: [
    m('temp', '>=', 80, 'energia', '<=', 25, 417), // 3.6%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 417), // 3.2%
    m('energia', '<=', -60, 'temp', '<=', 30, 589), // 4.8%
    m('gravidade', '<=', -50, 'temp', '>=', -30, 1285), // 10.9%
    m('umidade', '>=', 85, 'vivo', '<=', 10, 567), // 3.4%
    m('barulho', '>=', 85, 'energia', '>=', -30, 856), // 8.0%
    m('barulho', '>=', 90, 'brilho', '<=', 10, 524), // 5.7%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 502), // 4.9%
    m('brilho', '>=', 75, 'temp', '<=', 30, 1084), // 7.7%
    m('brilho', '>=', 70, 'temp', '>=', -30, 1122), // 15.9%
    m('brilho', '>=', 70, 'gravidade', '>=', -30, 802), // 5.3%
    m('brilho', '>=', 75, 'fumaca', '<=', 30, 1189), // 12.8%
    m('vibracao', '>=', 75, 'energia', '>=', -30, 689), // 6.4%
  ],
  4: [
    m('energia', '<=', -60, 'temp', '<=', 10, 540), // 4.7%
    m('energia', '<=', -65, 'radiacao', '<=', 10, 483), // 3.4%
    m('gravidade', '<=', -75, 'temp', '>=', -30, 1251), // 9.0%
    m('gravidade', '<=', -85, 'fumaca', '<=', 30, 1155), // 3.1%
    m('barulho', '>=', 85, 'energia', '>=', -30, 925), // 8.2%
    m('barulho', '>=', 90, 'gravidade', '>=', -30, 656), // 5.0%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 524), // 4.4%
    m('barulho', '>=', 55, 'vibracao', '<=', 30, 674), // 4.0%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1116), // 13.9%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1077), // 8.4%
    m('vibracao', '>=', 75, 'energia', '>=', -25, 672), // 5.9%
  ],
  5: [
    m('temp', '>=', 80, 'energia', '<=', 25, 830), // 3.9%
    m('temp', '>=', 80, 'radiacao', '<=', 10, 816), // 3.7%
    m('gravidade', '<=', -85, 'temp', '<=', 30, 1037), // 6.4%
    m('gravidade', '<=', -75, 'temp', '>=', -30, 1120), // 11.2%
    m('gravidade', '<=', -85, 'fumaca', '<=', 30, 1066), // 4.1%
    m('gravidade', '<=', -75, 'brilho', '<=', 30, 443), // 3.5%
    m('gravidade', '<=', -85, 'vibracao', '<=', 10, 988), // 3.7%
    m('barulho', '>=', 90, 'temp', '<=', 30, 692), // 5.4%
    m('barulho', '>=', 85, 'energia', '>=', -30, 772), // 8.6%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 482), // 4.6%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1168), // 19.3%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1162), // 13.2%
    m('vibracao', '>=', 85, 'energia', '>=', -30, 1091), // 4.2%
    m('vivo', '>=', 75, 'temp', '<=', 30, 1168), // 5.0%
    m('vivo', '>=', 75, 'vibracao', '<=', 10, 889), // 3.2%
  ],
  6: [
    m('gravidade', '<=', -85, 'temp', '<=', 30, 1094), // 3.6%
    m('gravidade', '<=', -75, 'temp', '>=', -25, 1121), // 7.7%
    m('barulho', '>=', 90, 'temp', '<=', 30, 861), // 6.0%
    m('barulho', '>=', 85, 'energia', '>=', -25, 928), // 10.6%
    m('barulho', '>=', 90, 'gravidade', '>=', -30, 902), // 4.8%
    m('barulho', '>=', 90, 'brilho', '<=', 30, 784), // 5.4%
    m('barulho', '>=', 75, 'vibracao', '<=', 30, 838), // 3.5%
    m('brilho', '>=', 75, 'energia', '>=', -30, 1289), // 14.0%
    m('brilho', '>=', 75, 'radiacao', '<=', 10, 1246), // 7.0%
    m('magnetismo', '>=', 75, 'vibracao', '<=', 30, 683), // 4.6%
    m('vibracao', '>=', 85, 'energia', '>=', -25, 1104), // 3.1%
    m('vivo', '>=', 75, 'temp', '<=', 30, 1130), // 4.3%
    m('vivo', '>=', 75, 'vibracao', '<=', 30, 911), // 3.0%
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
