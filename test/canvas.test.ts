import { describe, expect, it } from 'vitest';
import { faceSize, scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { bresenham, cellAt, hanging, raise, slotAt, slotCorner, type View } from '../src/ui/canvas/workbenchRenderer.ts';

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
  it('o retrato: na escala da bancada no computador; perto de 64 px no celular, sem pixel quebrado', () => {
    expect([faceSize(2, 1, false), faceSize(4, 1, false), faceSize(4, 2, false)]).toEqual([128, 256, 128]);
    for (const density of [1, 1.5, 2, 2.625, 2.75, 3, 3.5]) { const size = faceSize(4, density, true), each = (size * density) / 64; expect(each, `${density}`).toBeCloseTo(Math.round(each), 9); expect(Math.abs(size - 64), `${density}`).toBeLessThan(22); }
  });
});

describe('bancada', () => {
  it('acha a casa pelo ponto, inclusive fora da grade', () => {
    const o = { x: 100, y: 50 };
    expect(cellAt(o, 100, 50)).toEqual({ x: 0, y: 0 });
    expect(cellAt(o, 355.9, 241.9)).toEqual({ x: 7, y: 5 });
    expect(cellAt(o, 99, 50)).toEqual({ x: -1, y: 0 });
    expect(cellAt(o, 356, 50)).toEqual({ x: 8, y: 0 });
  });
});

describe('prateleira', () => {
  const view: View = { w: 480, h: 270, unit: 4, bench: { x: 0, y: 0 }, shelf: { x: 260, y: 20, slot: 36, rows: 3 } };
  it('6 colunas; a vaga conta as linhas que ficaram para cima', () => {
    expect([slotAt(view, 0, { x: 260, y: 20 }), slotAt(view, 0, { x: 475, y: 127 }), slotAt(view, 2, { x: 300, y: 60 })]).toEqual([0, 17, 19]);
    expect([slotAt(view, 0, { x: 259, y: 20 }), slotAt(view, 0, { x: 476, y: 20 }), slotAt(view, 0, { x: 300, y: 128 })]).toEqual([null, null, null]);
    for (const slot of [0, 5, 19]) expect(slotAt(view, 0, slotCorner({ ...view, shelf: { ...view.shelf, rows: 9 } }, 0, slot))).toBe(slot > 17 ? null : slot);
  });
});

describe('deslocamento do dedo', () => {
  it('sobe 52 px CSS, menos perto da borda de baixo, e vai para o lado no topo', () => {
    const area = { w: 800, h: 280 };
    expect(raise({ x: 100, y: 200 }, area, 52)).toEqual({ x: 100, y: 148 });
    expect(raise({ x: 100, y: 280 }, area, 52)).toEqual({ x: 100, y: 280 });
    expect(raise({ x: 100, y: 20 }, area, 52)).toEqual({ x: 132, y: 0 });
    expect(raise({ x: 700, y: 20 }, area, 52)).toEqual({ x: 668, y: 0 });
  });
  it('alcança as 48 casas até no Android deitado dentro do navegador, em que a bancada acaba a 20 px da borda', () => {
    for (const [w, h, unit, bottom] of [[800, 280, 1, 260], [600, 270, 4 / 3, 243], [240, 373, 1.5, 237]]) for (let row = 0; row < 6; row++) {
      const target = bottom - 192 + row * 32 + 16, ys = Array.from({ length: h + 1 }, (_, y) => raise({ x: w / 2, y }, { w, h }, 52 / unit).y);
      expect(ys.some((y) => Math.abs(y - target) <= 2), `linha ${row + 1} em ${w}×${h}`).toBe(true);
    }
  });
});

describe('linhas', () => {
  const step = (l: { x: number; y: number }[]) => Math.max(...l.slice(1).map((p, i) => Math.max(Math.abs(p.x - l[i].x), Math.abs(p.y - l[i].y))));
  it('reta e fio não têm falha nem fração, e chegam às pontas', () => {
    for (const [a, b] of [[{ x: 0, y: 0 }, { x: 40, y: 13 }], [{ x: 5, y: 90 }, { x: 5, y: 3 }], [{ x: 60, y: 7.5 }, { x: -20, y: 20 }]]) for (const l of [bresenham(a, b), hanging(a, b)]) {
      expect(l.every((p) => Number.isInteger(p.x) && Number.isInteger(p.y))).toBe(true);
      expect(step(l)).toBe(1);
      expect([l[0], l.at(-1)]).toEqual([a, b].map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })));
    }
    expect(Math.max(...hanging({ x: 0, y: 0 }, { x: 80, y: 0 }).map((p) => p.y))).toBe(8);
  });
});
