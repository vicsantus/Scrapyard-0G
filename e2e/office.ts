// Um dia de Escritório com tudo marcado: as ofertas, ou uma encomenda aberta com a criação que serve nela já na prateleira.
import { drawOffers, readings } from '../src/engine/sim/orders.ts';
import { receive } from '../src/engine/sim/worldState.ts';
import { AT, type GameState, type Order } from '../src/engine/types/schema.ts';
import { stocked } from '../test/helpers.ts';
import { plan } from './helpers.ts';

/** Bobina e Cano, soldados e guardados: barulho e magnetismo, sem radiação. */
const { peca } = plan([[4, 3, 3], [1, 4, 3]]).result, values = readings(peca);
export const NOISE = values[AT.barulho];
/** A criação é a `p25`, na vaga 25, depois das 24 peças do catálogo. O saldo e a dívida são o pior caso da barra. */
export const officeDay = (more: Partial<GameState> = {}): GameState => {
  const s: GameState = { ...stocked('teste', 'Oficina 1', 12345), day: 4, money: 99999, debt: 130, visits: [] };
  return { ...receive(s, { ...peca, id: 'p25' }), offers: drawOffers(s, 4), ...more };
};
/** Serve no módulo 1; no 2, falta brilho e passa do limite de barulho; o 3 já foi entregue. */
export const OPEN: Order = {
  theme: 'cabine', bonus: 900,
  modules: [
    { rules: [{ attr: 'barulho', op: '>=', value: NOISE }, { attr: 'radiacao', op: '<=', value: 10 }], pay: 300, done: false },
    { rules: [{ attr: 'brilho', op: '>=', value: 99 }, { attr: 'barulho', op: '<=', value: NOISE - 8 }], pay: 600, done: false },
    { rules: [{ attr: 'temp', op: '>=', value: 80 }, { attr: 'magnetismo', op: '<=', value: 10 }], pay: 400, done: true },
  ],
};
