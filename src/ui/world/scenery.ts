// Onde cada desenho fica no pátio. Os lugares em blocos são os do mapa, em engine/content/yard.ts: test/world.test.ts confere que todo bloco fechado tem um desenho em cima.
import type { StationId } from '../../engine/content/yard.ts';

export const B = 32;
/** O que fica em pé: desenho, coluna e a linha de blocos em que se apoia. Com fração, sai um pouco da grade. */
export const THINGS: readonly [name: string, x: number, row: number][] = [
  ['office', 4, 3], ['shelf', 8, 3], ['board', 13, 2.8], ['stripper', 4, 5], ['bench', 13, 5], ['counter', 4, 6],
  ['engine', 16.9, 3.1], ['crate', 16.9, 7], ['tyre', 17.3, 7.4], ['generator', 4.1, 9], ['crate', 11.9, 9], ['barrel', 12.9, 9.1], ['furnace', 28, 13], ['tug', 19.9, 13.35],
  ['crate', 22.9, 3], ['engine', 27.9, 3.1], ['tyre', 28.9, 3.2], ['crate', 27.8, 4.1], ['hull0', 30.9, 4], ['hull1', 36.1, 3.2], ['hull1', 24.1, 6], ['hull0', 31.9, 7.2], ['crate', 34.9, 8], ['antenna', 37.9, 7],
  ['tyre', 24.9, 13.2], ['barrel', 30.9, 13.1], ['panels', 35, 13.1], ['panels', 14.9, 18.1],
];
/** Deitado no chão: passa-se por cima. Em blocos, pelo canto. */
export const FLAT: readonly [name: string, x: number, y: number][] = [
  ['dock', 2.94, 16.8], ['cables0', 12.2, 12.6], ['cables1', 0.9, 11.4], ['cables1', 25.4, 9.2], ['cables0', 32, 14.6], ['sheet0', 18.2, 15.4], ['sheet1', 7.4, 13.8], ['sheet1', 30.6, 9.4], ['cables0', 18.2, 1.9], ['sheet0', 21.4, 7.9], ['cables1', 20, 18],
];
/** Por onde mais se pisa a terra é mais clara: de um ponto ao outro, em blocos. */
export const PATHS: readonly [x0: number, y0: number, x1: number, y1: number][] = [[10, 9, 10, 13], [10, 13, 6, 16.5], [17, 5.5, 24, 9.5], [10, 12, 24, 9.5], [24, 9.5, 29.5, 15], [24, 9.5, 31, 5.5], [10, 13, 26, 15.5]];
/** Quanto o desenho de cada estação sobe acima dos blocos dela, em px: é por onde também se toca. */
export const TALL: Record<StationId, number> = { strip: 30, build: 26, counter: 8, office: 28, bell: 12, shelf: 32, board: 10, scrap: 4, furnace: 32, tug: 30, ship: 12 };
