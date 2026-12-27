import { describe, expect, it } from 'vitest';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { benchOrigin, cellAt, turned } from '../src/ui/canvas/workbenchRenderer.ts';

describe('escala', () => {
  it.each([
    // tabela de mobile.md
    ['720p', 1280, 720, 2, 640, 360],
    ['notebook', 1366, 768, 2, 683, 384],
    ['1080p', 1920, 1080, 4, 480, 270],
    ['1440p', 2560, 1440, 5, 512, 288],
    ['ultrawide', 3440, 1440, 5, 688, 288],
    ['4K', 3840, 2160, 8, 480, 270],
    ['iPhone deitado', 2556, 1179, 4, 639, 294],
    ['iPhone em pé', 1179, 2556, 4, 294, 639],
    ['Android deitado', 2400, 1080, 4, 600, 270],
    ['Android em pé', 1080, 2400, 4, 270, 600],
    // fora da tabela
    ['360 px a 2×', 720, 1280, 3, 240, 426],
    ['Android deitado com barra de status', 2400, 1008, 3, 800, 336],
    ['Android a 2.625', 1082, 2402, 4, 270, 600],
    ['5120×1440', 5120, 1440, 5, 1024, 288],
    ['menor janela', 1000, 700, 2, 500, 350],
    ['minúscula', 200, 100, 2, 100, 50],
  ])('%s', (_, physW, physH, k, w, h) => expect(scaleFor(physW, physH)).toEqual({ k, w, h }));
});

describe('bancada', () => {
  it('fica no centro, em pixel inteiro, e desce se a barra passar por cima', () => {
    expect(benchOrigin({ k: 4, w: 480, h: 270 }, 12)).toEqual({ x: 112, y: 39 });
    expect(benchOrigin({ k: 4, w: 600, h: 270 }, 50.2)).toEqual({ x: 172, y: 51 });
    expect(benchOrigin({ k: 3, w: 240, h: 426 }, 20)).toEqual({ x: -8, y: 117 });
  });

  it('acha a casa pelo ponto, inclusive fora da grade', () => {
    const o = { x: 100, y: 50 };
    expect(cellAt(o, 100, 50)).toEqual({ x: 0, y: 0 });
    expect(cellAt(o, 355.9, 241.9)).toEqual({ x: 7, y: 5 });
    expect(cellAt(o, 99, 50)).toEqual({ x: -1, y: 0 });
    expect(cellAt(o, 356, 50)).toEqual({ x: 8, y: 0 });
  });

  it('gira um retângulo dentro do bloco sem fração, e 4 giros voltam ao começo', () => {
    expect(turned([12, 2, 8, 6], 1)).toEqual([24, 12, 6, 8]);
    expect(turned([12, 2, 8, 6], 2)).toEqual([12, 24, 8, 6]);
    expect(turned([12, 2, 8, 6], 3)).toEqual([2, 12, 6, 8]);
    expect(turned([12, 2, 8, 6], 0)).toEqual([12, 2, 8, 6]);
  });
});
