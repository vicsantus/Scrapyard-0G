export type RngState128 = [number, number, number, number];

/** Bancada em blocos de 32×32, igual em todo aparelho. */
export const BENCH = { cols: 8, rows: 6 } as const;
export const NAME_MAX = 24;

export type Turns = 0 | 1 | 2 | 3;
/** Bloco provisório que prova entrada e save. Sai na etapa 4, com uma migração que apaga o campo. */
export interface TestBlock { x: number; y: number; turns: Turns }

/** O que vai no save. Mudou o formato: nova versão e um passo em persistence/migrations/registry.ts. */
export interface GameState {
  id: string;
  /** Nome da oficina, digitado pelo jogador. */
  name: string;
  worldSeed: number;
  /** Estado do sorteio `world`, que anda em sequência. */
  world: RngState128;
  day: number;
  testBlock: TestBlock;
}
