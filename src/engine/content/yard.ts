// O ferro-velho em blocos de 32×32: uma letra por bloco, as estações e por onde se chega a cada uma. Regra e legenda: docs/regras/mundo/ferro-velho.md
/** `#` parede, `,` aço, `=` porta, `.` terra, `o` o começo do Dia 1, `V` cabo ou placa por onde se passa, `~` amontoado que fecha o pátio, `%` tralha por onde não se passa. As outras letras são as de `STATIONS`. */
export const MAP: readonly string[] = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~.................~~~..............~~~~~',
  '~..##############.......................~~',
  '~..#EE,,PPP,,QQ,#%.....X....XX.XXXX.XXX..~',
  '~..#,,,,,,,,,,,,#...........X..XXXX......~',
  '~..#DD,,,,,,,BB,=........................~',
  '~..#CCCCCCCS,,,,#.......XXX.....XXXX.....~',
  '~..#,,,,,,,,,,,,#%..............XXXX..X..~',
  '~..######==######..................X.....~',
  '~...%%......%%...........................~',
  '~........o...............................~',
  '~...................RRRRR...FFF..........~',
  '~...................RRRRR...FFF....%%%...~',
  '~...........V.......RRRRR%..FFF%...%%%...~',
  '~........................................~',
  '~........................................~',
  '~...........................NNNNNNNNN....~',
  '~..KKKKK.......%%%..........NNNNNNNNN....~',
  '~..KKKKK.......%%%..........NNNNNNNNN....~',
  '~~......................................~~',
  '~~.....................................~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];
export const YARD = { cols: MAP[0].length, rows: MAP.length } as const;

export interface Cell { x: number; y: number }
/** Para que lado a pessoa olha. */
export type Facing = 'up' | 'down' | 'left' | 'right';
/** As quatro primeiras e a Prateleira abrem uma tela; o sino chama o cliente; as outras, por enquanto, só dizem o que são. */
export const STATION_IDS = ['strip', 'build', 'counter', 'office', 'bell', 'shelf', 'board', 'scrap', 'furnace', 'tug', 'ship'] as const;
export type StationId = (typeof STATION_IDS)[number];
/** `front`: onde se para para usar, e `face`, olhando para onde. No Balcão e no Sino, só do lado de dentro: o de fora é do cliente. */
interface Station { letter: string; front: readonly Cell[]; face: Facing }
const row = (y: number, from: number, to: number): Cell[] => Array.from({ length: to - from + 1 }, (_, i) => ({ x: from + i, y }));
export const STATIONS: Record<StationId, Station> = {
  strip: { letter: 'D', front: [{ x: 6, y: 5 }], face: 'left' },
  build: { letter: 'B', front: row(6, 13, 14), face: 'up' },
  counter: { letter: 'C', front: row(5, 7, 10), face: 'down' },
  office: { letter: 'E', front: row(4, 4, 5), face: 'up' },
  bell: { letter: 'S', front: [{ x: 11, y: 5 }], face: 'down' },
  shelf: { letter: 'P', front: row(4, 8, 10), face: 'up' },
  board: { letter: 'Q', front: row(4, 13, 14), face: 'up' },
  scrap: { letter: 'X', front: [{ x: 23, y: 4 }, { x: 25, y: 7 }, { x: 33, y: 5 }, { x: 37, y: 4 }, { x: 34, y: 8 }], face: 'up' },
  furnace: { letter: 'F', front: row(14, 28, 30), face: 'up' },
  tug: { letter: 'R', front: row(14, 20, 24), face: 'up' },
  ship: { letter: 'N', front: [...row(15, 28, 36), ...row(19, 28, 36)], face: 'down' },
};
export const letterAt = (x: number, y: number): string => MAP[y]?.[x] ?? '~';
export const stationAt = (x: number, y: number): StationId | null => { const c = letterAt(x, y); return STATION_IDS.find((id) => STATIONS[id].letter === c) ?? null; };
export const isFree = (x: number, y: number): boolean => '.,=oVK'.includes(letterAt(x, y));
/** Aço e chapa soam diferente da terra. */
export const isSteel = (x: number, y: number): boolean => ',=K'.includes(letterAt(x, y));
/** A oficina com as paredes: a câmera a enquadra inteira. */
export const ROOM = { x: 3, y: 2, w: 14, h: 7 } as const;
/** Onde o Dia 1 começa; onde o cliente espera, na doca; e onde ele para, do lado de fora do balcão. */
export const START: Cell = { x: 9, y: 10 }, DOCK: Cell = { x: 5, y: 17 }, CLIENT: Cell = { x: 8, y: 7 };
/** Onde a sucata aparece, na ordem de `Scrap.spot`: 8 lugares livres em volta dos cascos. */
export const SCRAP_SPOTS: readonly Cell[] = [{ x: 20, y: 4 }, { x: 22, y: 7 }, { x: 26, y: 4 }, { x: 29, y: 6 }, { x: 27, y: 9 }, { x: 36, y: 5 }, { x: 38, y: 9 }, { x: 32, y: 9 }];
