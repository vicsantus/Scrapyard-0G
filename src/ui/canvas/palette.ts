// A paleta mestra: 38 cores, em rampas do escuro ao claro. Sombra puxa para azul, luz para amarelo. Regra: docs/regras/bancada/pixel-art.md
// O índice 0 é transparente; a cor `n` é MASTER[n - 1]. Os PNGs de art/ só usam estas: test/art.test.ts confere.
export const MASTER = [
  '#0d1117', '#1b2430', '#2e3c4e', '#4a5d73', '#7890a8', '#aebfce', '#eef5fa', // tinta, aço
  '#3a1f1a', '#7a3b24', '#c0623a', '#eb9a5a', // ferrugem
  '#6e4a1a', '#b3802b', '#ffc93d', '#fff0b0', // bronze, ouro
  '#6e1a2a', '#c6322f', '#ff6a3a', // brasa
  '#1f3a2b', '#3f6b38', '#6fa84a', '#c3e46a', // musgo
  '#173a5c', '#2577b5', '#4cc3f0', '#bdf3ff', // ciano
  '#3a2a5e', '#7c52c8', '#cfa6ff', // violeta
  '#1c665f', '#4fc3a4', // turquesa
  '#c9577f', // carne
  '#271c31', '#442d3d', '#6e4b48', '#905e49', '#a77b62', '#c9a17c', // terra do pátio
] as const;
export type MasterColor = (typeof MASTER)[number];
/** O índice de uma cor da paleta. */
export const ink = (color: MasterColor) => MASTER.indexOf(color) + 1;

/** Cores do que se desenha por cima da arte: fios, mostradores, grade da prateleira. Todas opacas: o teste de nitidez reprova qualquer cor fora daqui e de MASTER. */
export const PALETTE = {
  space: '#0d1117', line: '#3a4a5e', target: '#4fb37a', select: '#ffc46b', ink: '#10151d', pin: '#ff5a4d',
  organica: '#6aa355', pirata: '#c0623a', edge: '#3b4654', fused: '#b05cff', baked: '#ffe2a8', plain: '#9aa7b8', energy: '#ffd83d', fluid: '#4aa8ff',
  crooked: '#6b4326', burn: '#1f1209', tape: '#3d7bd9', wire: '#e07b39', gold: '#ffb52e', white: '#ffffff', smoke: '#8b8f98',
} as const;
export type Color = (typeof PALETTE)[keyof typeof PALETTE];
