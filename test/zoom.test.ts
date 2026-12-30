import { describe, expect, it } from 'vitest';
import { OBJECTS } from '../src/engine/content/objects.ts';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { zoomOn } from '../src/ui/canvas/zoom.ts';

/** Os mesmos de e2e/chrome.spec.ts. A barra com o botão Voltar ocupa 68 px CSS no alto. */
const PHONES = [[360, 740, 3, 25.6], [740, 360, 3, 25.6], [360, 560, 2, 25.6], [800, 280, 3, 19.2]] as const;
const SEAMS = Object.values(OBJECTS).flatMap((o) => o.fixadores).flatMap((f) => (f.kind === 'seam' ? [f.path] : []));
const HEAD = [{ x: 4.25, y: 3.6 }, { x: 4.75, y: 3.6 }];

describe('zoom do corte', () => {
  it('são 4 costuras no jogo', () => expect(SEAMS.length).toBe(4));
  it.each(PHONES)('%i×%i a %f: escala inteira, linha e mostrador inteiros na área livre, e a folga prometida', (w, h, dpr, slack) => {
    for (const path of [...SEAMS, HEAD]) {
      const base = scaleFor(w * dpr, h * dpr), area = { x: 0, y: 68, w, h: h - 68 }, { scale, view } = zoomOn(path, base, base.k / dpr, area), at = (x: number, y: number) => ({ x: (view.bench.x + x * 32) * view.unit, y: (view.bench.y + y * 32) * view.unit });
      expect(Number.isInteger(scale.k) && scale.k > base.k && scale.k <= base.k * 3).toBe(true);
      expect(view.unit).toBeCloseTo(scale.k / dpr);
      expect([view.bench.x, view.bench.y].every(Number.isInteger)).toBe(true);
      expect(0.2 * 32 * view.unit).toBeGreaterThanOrEqual(slack - 0.01);
      const xs = path.map((p) => p.x), ys = path.map((p) => p.y), a = at(Math.min(...xs), Math.min(...ys)), b = at(Math.max(...xs), Math.max(...ys));
      expect(a.x >= 0 && b.x <= w && a.y - 25 * view.unit >= area.y - 0.01 && b.y + 5 * view.unit <= h).toBe(true); // o mostrador fica 25 px de arte acima da linha
      expect(view.shelf.rows).toBe(0);
    }
  });
  it('em tela grande para no triplo', () => expect(zoomOn(HEAD, scaleFor(2560, 1440), 5, { x: 0, y: 0, w: 2560, h: 1440 }).scale.k).toBe(15));
});
