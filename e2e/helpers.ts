import { expect, type Page } from '@playwright/test';
import { ptBR } from '../src/i18n/pt-BR.ts';
import type { Dict } from '../src/i18n/index.ts';
import type { Side } from '../src/ui/input/pointerController.ts';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { benchSockets, seamOf } from '../src/engine/sim/weld.ts';
import { facingJoints } from '../src/engine/sim/grid.ts';
import { powerOn } from '../src/engine/sim/workbench.ts';
import { BENCH, type GameState, type Posicionada, type TipoAcabamento } from '../src/engine/types/schema.ts';
import { toJson } from '../src/persistence/backup/portableExport.ts';
import { seal } from '../src/persistence/migrations/registry.ts';
import { stocked } from '../test/helpers.ts';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { zoomOn } from '../src/ui/canvas/zoom.ts';
import { MASTER, PALETTE } from '../src/ui/canvas/palette.ts';
import { BLOCK, SHELF_COLS } from '../src/ui/canvas/workbenchRenderer.ts';

/** A linha de leitura, que o leitor de tela também ouve, é a prova do que aconteceu na bancada. */
export const status = (page: Page) => page.locator('.status');
export const HINT = ptBR.game.hint;

/** As páginas com o relógio parado: nelas, esperar é andar com ele. */
const still = new WeakSet<Page>();
async function until(page: Page, what: string, seen: () => Promise<boolean>) {
  for (const end = Date.now() + 25_000; !(await seen());) {
    if (Date.now() > end) throw new Error(`não aconteceu: ${what}`);
    await (still.has(page) ? page.clock.runFor(200) : page.waitForTimeout(40));
  }
}
const shown = (page: Page, q: string) => async () => (await page.locator(q).count()) > 0;
/** No pátio, na frente da estação em que a partida abre: entra nela. */
export async function enter(page: Page) {
  await until(page, 'o pátio aparecer', shown(page, '.yard-hud'));
  await until(page, 'o personagem estar no pátio', shown(page, '.world[data-at]')); // o lugar sai no primeiro quadro, e o WebKit demora
  if ((await page.locator('.world').getAttribute('data-at')) === '9,10') return walkTo(page, 'strip'); // partida intocada: começa na porta
  await page.keyboard.press('e');
  await until(page, 'a estação abrir', shown(page, '.here'));
}
/** Sai de onde está, anda até a estação pela lista "Ir até..." e entra. Com o sino, espera o cliente chegar ao Balcão. */
export async function walkTo(page: Page, to: Side | 'bell', t: Dict = ptBR) {
  if (await page.locator('.here').count()) await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await until(page, 'o pátio aparecer', shown(page, '.yard-hud'));
  await page.getByRole('button', { name: to === 'bell' ? t.counter.bell : t.yard.go[to], exact: true }).focus();
  await page.keyboard.press('Enter');
  await until(page, `chegar: ${to}`, to === 'bell' ? shown(page, '.client:is(.buying, .selling)') : async () => (await page.locator('.here').allInnerTexts())[0] === t.strip.side[to]);
}
/** Do menu, volta à partida e entra na estação em que ela abre. */
export async function resume(page: Page) {
  await page.getByRole('button', { name: /^(Continuar|Continue)/ }).click();
  await enter(page);
}
/** De qualquer lugar da partida, Esc até o menu. */
export async function toMenu(page: Page) {
  for (let i = 0; i < 6 && !(await page.locator('.screen').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(60); }
  await expect(page.locator('.screen')).toBeVisible();
}

/** Abre uma partida pronta por backup, como quem troca de aparelho, e entra na estação em que ela abre. */
export async function openGame(page: Page, game: GameState, url = './') {
  await page.goto(url);
  await page.getByRole('button', { name: 'Backup' }).click();
  await page.getByLabel('Escolher arquivo').setInputFiles({ name: 'partida.json', mimeType: 'application/json', buffer: Buffer.from(toJson(seal(game, 0, Date.now()))) });
  await expect(page.getByText(`${game.name} está neste aparelho.`)).toBeVisible();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: `Continuar: ${game.name}` }).click();
  await enter(page);
}
/** Uma partida com as 24 peças na prateleira, no lado Montar. */
export async function startGame(page: Page, name = 'Oficina 1', url?: string) {
  await openGame(page, stocked('teste', name, 12345), url);
  await expect(status(page)).toHaveText(HINT);
}

/** Espera o jogo receber o tamanho da janela. O aviso chega num quadro seguinte: numa máquina lenta, medir antes pega a escala velha. */
export const settled = (page: Page) => expect.poll(() => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.bench-canvas')!; return [c.width - Math.round(innerWidth * devicePixelRatio), c.height - Math.round(innerHeight * devicePixelRatio)].every((d) => Math.abs(d) <= 1); })).toBe(true);
export async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual([width, height]);
  await settled(page);
}

export interface Spot { x: number; y: number }
/** Onde as coisas estão agora, em px CSS. A conta parte dos lugares que o CSS reservou, como a do jogo. */
export async function layout(page: Page) {
  await page.locator('.bench').waitFor();
  const m = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.bench-canvas')!, r = (q: string) => { const { x, y, width, height } = document.querySelector(q)!.getBoundingClientRect(); return { x, y, width, height }; };
    return { w: c.width, h: c.height, css: c.getBoundingClientRect().width, height: innerHeight, bench: r('.bench'), shelf: r('.shelf') };
  });
  const s = scaleFor(m.w, m.h), unit = (s.k * m.css) / m.w, slot = Math.max(36, Math.ceil(44 / unit));
  const left = Math.floor(m.bench.x / unit), top = Math.floor(m.bench.y / unit), shelfX = Math.floor(m.shelf.x / unit + (m.shelf.width / unit - slot * SHELF_COLS) / 2);
  const bench = (x: number, y: number): Spot => ({ x: (left + x * BLOCK) * unit, y: (top + y * BLOCK) * unit });
  return {
    unit, k: s.k, height: m.height, rows: Math.floor(m.shelf.height / unit / slot),
    /** Ponto em blocos, a partir do canto da bancada. */
    bench,
    /** Meio de uma casa. Coluna e linha a partir de 1, como na tela. */
    cell: (col: number, row: number) => bench(col - 0.5, row - 0.5),
    /** Meio de uma vaga, contando de 1 a partir da primeira à vista. */
    slot: (n: number): Spot => ({ x: (shelfX + (((n - 1) % SHELF_COLS) + 0.5) * slot) * unit, y: (Math.floor(m.shelf.y / unit) + (Math.floor((n - 1) / SHELF_COLS) + 0.5) * slot) * unit }),
    /** Onde o dedo fica para a ponta cair em `p`: 52 px CSS abaixo, ou menos perto da borda. */
    under: (p: Spot): Spot => ({ x: p.x, y: p.y + 52 <= m.height - 52 ? p.y + 52 : (p.y + m.height) / 2 }),
  };
}

/** O mesmo com uma linha de corte ampliada na tela. */
export async function nearLayout(page: Page, path: readonly Spot[]) {
  await expect(page.locator('.near')).toBeVisible();
  const m = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.bench-canvas')!, { x, y, width, height } = document.querySelector('.bench')!.getBoundingClientRect(); return { w: c.width, h: c.height, css: c.getBoundingClientRect().width, area: { x, y, w: width, h: height } }; });
  const base = scaleFor(m.w, m.h), { scale, view } = zoomOn(path, base, (base.k * m.css) / m.w, m.area);
  return { k: scale.k, unit: view.unit, area: m.area, bench: (x: number, y: number): Spot => ({ x: (view.bench.x + x * BLOCK) * view.unit, y: (view.bench.y + y * BLOCK) * view.unit }) };
}

export async function drag(page: Page, from: Spot, to: Spot, turns = 0) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  for (let i = 0; i < turns; i++) await page.keyboard.press('r');
  await page.mouse.up();
}
/** Leva a peça de catálogo `n` da vaga dela, à vista, para a bancada: `col` e `row` são a casa do canto de cima, à esquerda. */
export async function place(page: Page, n: number, col: number, row: number, turns = 0) {
  const at = await layout(page), cells = newPart(PARTS[n - 1], 'x').forma_celulas, size = [Math.max(...cells.map((c) => c.dx)) + 1, Math.max(...cells.map((c) => c.dy)) + 1], [w, h] = turns % 2 ? size.reverse() : size;
  await drag(page, at.slot(n), at.bench(col - 1 + w / 2, row - 1 + h / 2), turns);
}

/** Com o relógio parado, cada passo leva exatamente o tempo pedido: o ritmo não depende da pressa do computador. */
export async function freeze(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  still.add(page);
}
/** Passa a ponta de `a` a `b` em `ms`, no relógio parado. `until`: solta antes do fim. */
export async function stroke(page: Page, a: Spot, b: Spot, ms: number, until = 1) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let t = 50; t <= ms * until; t += 50) {
    await page.clock.runFor(50);
    await page.mouse.move(a.x + ((b.x - a.x) * t) / ms, a.y + ((b.y - a.y) * t) / ms);
  }
  await page.mouse.up();
  await page.clock.runFor(50);
}

/** Uma montagem pronta: peças de catálogo com casa e giro, e as juntas de todo socket frente a frente. */
export type Build = [n: number, col: number, row: number, turns?: number][];
export function plan(build: Build, finish: TipoAcabamento = 'SOLDA_LIMPA') {
  const pecas: Posicionada[] = build.map(([n, col, row, turns = 0]) => ({ peca: newPart(PARTS[n - 1], `p${n}`), grid_x: col - 1, grid_y: row - 1, rotacao_graus: (turns * 90) as Posicionada['rotacao_graus'] }));
  const conexoes = facingJoints(pecas, () => finish), sockets = benchSockets({ pecas_posicionadas: pecas, conexoes: [] }), end = (id: string, socket: string) => sockets.find((q) => q.id === id && q.socket === socket)!;
  return { result: powerOn({ pecas_posicionadas: pecas, conexoes }, 'nova'), seams: conexoes.map((c) => seamOf(end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id), 0)!) };
}

/** As 3 montagens do catálogo, num arranjo estável. */
export const BUILDS: [string, Build][] = [
  ['Lanterna', [[14, 3, 3, 3], [18, 4, 3], [11, 5, 3]]],
  ['Canhão', [[1, 3, 3], [9, 5, 3], [2, 3, 4, 1]]],
  ['Ímã', [[22, 3, 2], [13, 5, 2], [21, 5, 4]]],
];
export const credits = (x: number) => `${x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} cr`;

/** Espera a gravação: a revisão mais alta no banco é a pedida. */
export const revision = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const all = await new Promise<{ revision: number }[]>((r) => { const q = db.transaction('saves').objectStore('saves').getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    return Math.max(0, ...all.map((e) => e.revision));
  });

/** A captura da tela só tem cores da paleta, e cada trecho da bancada mede um número inteiro de pixels de arte. `line`: a linha de blocos que se mede. */
export async function expectCrisp(page: Page, near?: { k: number; bench: (x: number, y: number) => Spot }, line = 5.5) {
  const at = near ?? (await layout(page));
  await page.addStyleTag({ content: '.hud, .tag, .readout, .notices { visibility: hidden }' });
  const [size, physical, ratio] = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.bench-canvas')!, r = c.getBoundingClientRect();
    return [[c.width, c.height], [r.width, r.height].map((v) => Math.round(v * devicePixelRatio)), c.width / r.width] as const;
  });
  expect(size).toEqual(physical);
  const png = (await page.screenshot()).toString('base64');
  /** Cores de toda a captura e os trechos de cor igual numa linha que cruza a bancada. */
  const seen = await page.evaluate(async ({ data, y }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const px = new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer), colors = new Set<number>();
    for (const p of px) colors.add(p);
    const hex = (p: number) => `#${[p, p >> 8, p >> 16].map((v) => (v & 255).toString(16).padStart(2, '0')).join('')}`;
    const row = [...px.slice(c.width * y, c.width * (y + 1))].map(hex), runs: [string, number][] = [];
    for (const color of row) runs.at(-1)?.[0] === color ? runs.at(-1)![1]++ : runs.push([color, 1]);
    return { width: c.width, height: c.height, colors: [...colors].map(hex), runs };
  }, { data: png, y: Math.round(at.bench(0, line).y * ratio) });
  const allowed: string[] = [...Object.values(PALETTE), ...MASTER];
  // A captura do Playwright parte da largura CSS arredondada: com densidade quebrada, perde até 1 pixel da borda.
  expect(Math.max(Math.abs(seen.width - size[0]), Math.abs(seen.height - size[1]))).toBeLessThanOrEqual(1);
  expect(seen.colors.filter((c) => !allowed.includes(c))).toEqual([]);
  // Os trechos dentro da bancada. Do lado em que ela não cabe na tela, o da ponta sai cortado.
  const from = Math.max(0, Math.round(at.bench(0, 0).x * ratio)), to = Math.min(seen.width - 1, Math.round(at.bench(BENCH.cols, 0).x * ratio)), cut: number[] = [];
  let left = 0;
  for (const [, n] of seen.runs) { const a = Math.max(from, left), b = Math.min(to, left + n); left += n; if (b > a) cut.push(b - a); }
  const whole = cut.slice(at.bench(0, 0).x >= 0 ? 0 : 1, at.bench(BENCH.cols, 0).x * ratio <= seen.width ? undefined : -1);
  expect(whole.length).toBeGreaterThan(near ? 3 : BENCH.cols);
  expect(whole.filter((n) => n % at.k !== 0)).toEqual([]);
}
