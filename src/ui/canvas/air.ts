// O ar da bancada: roda a simulação no passo dela e guarda a imagem pronta. Entre um passo e outro, a imagem é a mesma.
import { type Body, feed } from './effects.ts';
import { createFluid, FLUID } from './fluid.ts';
import { LUT } from './sprites.ts';

const WIDTH = FLUID.cols * FLUID.cell, HEIGHT = FLUID.rows * FLUID.cell;

export function createAir() {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT }), ctx = canvas.getContext('2d')!, image = ctx.createImageData(WIDTH, HEIGHT), out = new Uint8Array(WIDTH * HEIGHT), px = new Uint32Array(image.data.buffer);
  let fluid = createFluid(), last = -Infinity, still = '';
  const paint = () => { fluid.raster(out); for (let i = 0; i < out.length; i++) px[i] = LUT[out[i]]; ctx.putImageData(image, 0, 0); };
  return {
    /** `frozen`: a pessoa pediu menos movimento: a fumaça aparece já formada, e parada. */
    update(bodies: readonly Body[], time: number, frozen: boolean): HTMLCanvasElement | null {
      const key = frozen ? JSON.stringify(bodies) : '';
      if (frozen && key !== still) { fluid = createFluid(); for (let i = 0; i < 50; i++) { feed(fluid, bodies, () => 1); fluid.step(); } paint(); }
      still = key;
      if (!frozen && time - last >= 1000 / FLUID.rate) { last = time; feed(fluid, bodies, Math.random); fluid.step(); paint(); }
      return fluid.alive() ? canvas : null;
    },
  };
}
