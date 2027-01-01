// Onde as coisas do pátio estão na tela. A conta é a da câmera do jogo.
import type { Page } from '@playwright/test';
import type { StationId } from '../src/engine/content/yard.ts';
import { middle } from '../src/engine/sim/walk.ts';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { aim } from '../src/ui/world/camera.ts';
import { centerOf } from '../src/ui/world/yardInput.ts';
import type { Spot } from './helpers.ts';

/** O bloco em que o personagem está. */
export const where = async (page: Page) => { const [x, y] = (await page.locator('.world').getAttribute('data-at'))!.split(',').map(Number); return { x, y }; };
/** Com a câmera parada, leva de blocos do mapa a px CSS. */
export async function eye(page: Page) {
  const m = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.world')!; return { w: c.width, h: c.height, css: c.getBoundingClientRect().width, bar: document.querySelector('.yard-hud .bar')!.getBoundingClientRect().bottom }; });
  const s = scaleFor(m.w, m.h), unit = (s.k * m.css) / m.w, lens = { w: s.w, h: s.h, top: m.bar / unit }, at = aim(middle(await where(page)), lens), to = (x: number, y: number): Spot => ({ x: (x - Math.round(at.x)) * unit, y: (y - Math.round(at.y)) * unit });
  return {
    unit, lens, camera: at,
    /** O meio de um bloco. */
    block: (x: number, y: number) => to((x + 0.5) * 32, (y + 0.5) * 32),
    /** O meio de uma estação, um pouco abaixo do topo dela. */
    station: (id: StationId, down = 24) => { const c = centerOf(id); return to(c.x, c.y + down); },
  };
}
