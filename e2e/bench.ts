// Desmonta um objeto inteiro, fixador por fixador, com o mouse ou com o dedo. O relógio fica parado: cada passo leva exatamente o tempo pedido.
import { type CDPSession, expect, type Page } from '@playwright/test';
import { type Fixador, fixadoresOf } from '../src/engine/content/objects.ts';
import { bring, spotOf, trigger, valveCenter } from '../src/engine/sim/salvage.ts';
import type { FixadorId, GameState, ObjectId, PartId } from '../src/engine/types/schema.ts';
import { stocked } from '../test/helpers.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { freeze, layout, nearLayout, openGame, type Spot, status } from './helpers.ts';

export interface Pointer { touch: boolean; down(p: Spot): Promise<void>; move(p: Spot): Promise<void>; up(p: Spot): Promise<void> }
export const mouse = (page: Page): Pointer => ({ touch: false, down: async (p) => { await page.mouse.move(p.x, p.y); await page.mouse.down(); }, move: (p) => page.mouse.move(p.x, p.y), up: () => page.mouse.up() });
export async function finger(page: Page): Promise<Pointer> {
  const cdp: CDPSession = await page.context().newCDPSession(page), send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...p: Spot[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(({ x, y }) => ({ x, y, id: 0 })) }).then(() => {});
  /** Quantos movimentos a página já recebeu. Instala na hora de contar: quem abre a partida depois de criar o dedo troca de página, e o contador iria junto. */
  const count = () => page.evaluate(() => {
    const w = window as unknown as { moves?: number };
    if (w.moves === undefined) { w.moves = 0; addEventListener('pointermove', () => w.moves!++, true); }
    return w.moves;
  });
  let last: Spot | null = null;
  return {
    touch: true, down: (p) => ((last = p), send('touchStart', p)), up: () => send('touchEnd'),
    async move(p) {
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 1.5) return; // o Chrome engole movimento menor que isso
      const before = await count();
      last = p;
      await send('touchMove', p);
      // Entregue só no quadro seguinte, que numa máquina lenta demora. Sem esperar, dois movimentos viram um, e o gesto encolhe.
      const limit = Date.now() + 2000;
      while ((await count()) === before) if (Date.now() > limit) throw new Error('o Chrome não entregou o movimento do dedo');
    },
  };
}

/** O objeto `n` recém-aberto, com a prateleira vazia. */
export const fresh = (n: ObjectId): GameState => bring({ ...stocked('teste', 'Oficina 1', 12345), stock: [], nextId: 1, opened: 4 }, n);
export const ORDER: Record<ObjectId, number[]> = { 1: [2, 1, 3, 4], 2: [5, 6, 7, 8], 3: [9, 10, 11, 12], 4: [13, 14, 15, 16], 5: [17, 18, 19, 20], 6: [23, 24, 22, 21] };
export const partId = (n: number) => `peca.${String(n).padStart(2, '0')}` as PartId;
const TIP = { hex: 'Ponteira sextavada', cross: 'Ponteira fenda-cruz', tri: 'Ponteira tri-lobada' };
const KEY: Record<Fixador['kind'], string | null> = { screw: '6', valve: '6', crust: '7', seam: '8', wire: '9', pin: '9', core: '9', living: null };
/** Na ordem que não marca nada. */
export function sequence(game: GameState, part: PartId): Fixador[] {
  const all = fixadoresOf(game.salvage!.object, part), first = trigger(game), order: FixadorId[] = all.some((f) => f.id === first) ? [first, ...all.map((f) => f.id).filter((id) => id !== first)] : all[0].id === '21.1' ? ['21.1', '21.4', '21.2', '21.3'] : all.map((f) => f.id);
  return order.map((id) => all.find((f) => f.id === id)!);
}

export async function begin(page: Page, game: GameState) {
  await openGame(page, game);
  await expect(status(page)).toHaveText('Solte o que prende cada peça.');
  await freeze(page);
}

/** No dedo: toca na costura, a tela amplia, e o corte é feito com o dedo longe da linha. `until`: solta antes do fim. */
export async function cutNear(page: Page, path: readonly Spot[], p: Pointer, until = 1, from = 0) {
  if (!(await page.locator('.near').count())) {
    const q = (await layout(page)).bench(pointAt(path, 0.5).x, pointAt(path, 0.5).y);
    await p.down(q);
    await p.up(q);
    await expect(status(page)).toHaveText(t.strip.zoomed);
  }
  const { unit, area } = await nearLayout(page, path), start = pointAt(path, from), at = (k: number) => { const q = pointAt(path, from + k * (1 - from)); return { x: area.x + 20 + (q.x - start.x) * 32 * unit, y: area.y + area.h - 40 + (q.y - start.y) * 32 * unit }; };
  await p.down({ x: at(0).x - 10, y: at(0).y }); // a folga do toque
  const ms = lengthOf(path) * (1 - from) * 900;
  for (let time = 0; time <= ms * until; time += 80) { await p.move(at(time / ms)); await page.clock.runFor(80); }
  if (until === 1) await p.move({ x: at(1).x + 4, y: at(1).y });
  await page.clock.runFor(20);
  await p.up(at(until));
  await page.clock.runFor(50);
}

/** Solta um fixador. `hold`: segura parado, na opção de acessibilidade. */
export async function undo(page: Page, game: GameState, f: Fixador, p: Pointer, hold = false) {
  const at = await layout(page), b = spotOf(game, `peca.${f.id.slice(0, 2)}` as PartId), current = await page.evaluate(() => document.querySelector('.slots button[aria-pressed="true"]')?.getAttribute('aria-keyshortcuts') ?? null);
  const wanted = KEY[f.kind];
  if (current !== wanted) await page.keyboard.press(wanted ?? 'Escape');
  if (f.kind === 'screw') await page.getByRole('button', { name: TIP[f.tip] }).click();
  const run = (ms: number) => page.clock.runFor(ms), raw = f.kind === 'living' || f.kind === 'crust', place = (x: number, y: number) => { const q = at.bench(x, y); return p.touch && !raw && !hold ? at.under(q) : q; };
  if (f.kind === 'wire' || f.kind === 'pin') { const q = at.bench(f.at.x, f.at.y); await p.down(q); await p.up(q); return void (await run(50)); }
  if (hold) {
    const ms = { screw: 2150, valve: f.kind === 'valve' ? (valveCenter(game, f.id) / 0.25) * 1000 : 0, crust: 2400, seam: f.kind === 'seam' ? lengthOf(f.path) * 1000 + 150 : 0, core: 1800, living: 2800 }[f.kind];
    if (f.kind === 'core') await run(4000 - (await page.evaluate(() => performance.now() % 4000)));
    const q = f.kind === 'seam' ? at.bench(f.path[0].x, f.path[0].y) : at.bench(f.at.x, f.at.y);
    await p.down(q);
    await run(ms);
    await p.up(q);
    return void (await run(50));
  }
  /** Percorre `path`, de 0 a 1, em `ms`. */
  const sweep = async (path: (k: number) => Spot, ms: number, rest = 0) => {
    await p.down(path(0));
    const step = p.touch ? 80 : 40;
    for (let t = step; t <= ms; t += step) { await run(step); await p.move(path(t / ms)); }
    await run(20 + rest);
    await p.up(path(1));
    await run(50);
  };
  const circle = (turns: number) => (k: number) => place(f.at.x + 0.5 * Math.cos(2 * Math.PI * turns * k), f.at.y + 0.5 * Math.sin(2 * Math.PI * turns * k));
  const rub = (speed: number, seconds: number, rows: number) => (k: number) => { const x0 = b.x + 0.12, w = b.w - 0.24, d = (k * seconds * speed) % (2 * w); return place(x0 + Math.min(d, 2 * w - d), b.y + 0.12 + ((k * rows) % 1) * (b.h - 0.24)); };
  if (f.kind === 'screw') return sweep(circle(f.tip === 'tri' ? 2.2 : -2.2), 2000);
  if (f.kind === 'valve') return sweep(circle(valveCenter(game, f.id) * 2), 1600, 900);
  if (f.kind === 'seam' && p.touch) return cutNear(page, f.path, p);
  if (f.kind === 'seam') return sweep((k) => { const q = pointAt(f.path, k); return place(q.x, q.y); }, lengthOf(f.path) * 900);
  if (f.kind === 'core') { await run(4000 - (await page.evaluate(() => performance.now() % 4000))); return sweep((k) => place(f.at.x, f.at.y - 1.6 * k), 1600); }
  if (f.kind === 'living') return sweep(rub(1.1, 3, 1), 3000);
  for (let i = 0; i < 6 && !(await status(page).innerText()).includes('está solta'); i++) await sweep(rub(8, 1.6, 1), 1600);
}
const lengthOf = (path: readonly Spot[]) => path.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - path[i].x, q.y - path[i].y), 0);
function pointAt(path: readonly Spot[], k: number): Spot {
  let d = k * lengthOf(path);
  for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], n = Math.hypot(b.x - a.x, b.y - a.y); if (d <= n || i === path.length - 1) return { x: a.x + ((b.x - a.x) * d) / n, y: a.y + ((b.y - a.y) * d) / n }; d -= n; }
  return path[0];
}

/** Desmonta tudo e guarda cada peça. Devolve a ordem em que ficaram na prateleira. */
export async function dismantle(page: Page, n: ObjectId, p: Pointer, hold = false) {
  const game = fresh(n), names: number[] = [];
  await begin(page, game);
  for (const part of ORDER[n]) {
    for (const f of sequence(game, partId(part))) await undo(page, game, f, p, hold);
    await expect(status(page)).toContainText('está solta');
    if ((await page.locator('.slots button[aria-pressed="true"]').count()) > 0) await page.keyboard.press('Escape');
    const at = await layout(page), b = spotOf(game, partId(part)), from = at.bench(b.x + b.w / 2, b.y + b.h / 2), to = at.slot(names.length + 1);
    if (hold) { for (const q of [from, to]) { await p.down(q); await p.up(q); await page.clock.runFor(50); } }
    else { const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, end = p.touch ? at.under(to) : to; await p.down(from); await p.move(mid); await page.clock.runFor(200); await p.move(end); await p.up(end); await page.clock.runFor(50); }
    names.push(part);
    await expect(status(page)).toContainText(names.length < 4 ? 'está na prateleira' : 'desmontada por inteiro');
  }
  return names;
}
