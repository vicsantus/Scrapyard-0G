// O corte no celular: a mesma cena, em outra escala e em outro lugar. Com a bancada no tamanho normal, a folga da costura mede uns 8 px de tela. Regra: docs/regras/tecnico/mobile.md
import type { Spot } from '../../engine/content/objects.ts';
import type { Scale } from './viewportScaler.ts';
import { BLOCK, type View } from './workbenchRenderer.ts';

/** `MOST`: ampliação máxima. `DIAL` e `ROOM`, em pixels de arte: a largura do mostrador, e o que sobra em volta da linha; em cima cabe ele. */
const MOST = 3, DIAL = 30, ROOM = { side: 12, top: 26, bottom: 14 };

/** `unit`: px CSS por pixel de arte, sem ampliar. `area`: o lugar livre na tela, em px CSS. A escala continua inteira, então o pixel continua nítido. */
export function zoomOn(path: readonly Spot[], { k, w, h }: Scale, unit: number, area: { x: number; y: number; w: number; h: number }): { scale: Scale; view: View } {
  const xs = path.map((p) => p.x * BLOCK), ys = path.map((p) => p.y * BLOCK), left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys) - ROOM.top, bottom = Math.max(...ys) + ROOM.bottom;
  const physical = k / unit, big = Math.max(k, Math.min(MOST * k, Math.floor((area.w * physical) / (Math.max(right - left, DIAL) + 2 * ROOM.side)), Math.floor((area.h * physical) / (bottom - top)))), near = big / physical;
  const scale = { k: big, w: Math.floor((w * k) / big), h: Math.floor((h * k) / big) };
  const bench = { x: Math.round((area.x + area.w / 2) / near - (left + right) / 2), y: Math.round((area.y + area.h / 2) / near - (top + bottom) / 2) };
  return { scale, view: { w: scale.w, h: scale.h, unit: near, bench, shelf: { x: scale.w, y: 0, slot: 1, rows: 0 } } };
}
