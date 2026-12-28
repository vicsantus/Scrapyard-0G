import { expect, type Page } from '@playwright/test';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { BENCH } from '../src/engine/types/schema.ts';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { BLOCK, PALETTE, SHELF_COLS } from '../src/ui/canvas/workbenchRenderer.ts';

/** A linha de leitura, que o leitor de tela também ouve, é a prova do que aconteceu na bancada. */
export const status = (page: Page) => page.locator('.status');
export const HINT = 'Arraste uma peça da prateleira para a bancada.';

export async function startGame(page: Page, name?: string) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  if (name) await page.getByLabel('Nome da oficina').fill(name);
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(status(page)).toHaveText(HINT);
}

export interface Spot { x: number; y: number }
/** Onde as coisas estão agora, em px CSS. A conta parte dos lugares que o CSS reservou, como a do jogo. */
export async function layout(page: Page) {
  await page.locator('.bench').waitFor();
  const m = await page.evaluate(() => {
    const c = document.querySelector('canvas')!, r = (q: string) => { const { x, y, width, height } = document.querySelector(q)!.getBoundingClientRect(); return { x, y, width, height }; };
    return { w: c.width, h: c.height, css: c.getBoundingClientRect().width, height: innerHeight, bench: r('.bench'), shelf: r('.shelf') };
  });
  const s = scaleFor(m.w, m.h), unit = (s.k * m.css) / m.w, slot = Math.max(36, Math.ceil(44 / unit)), room = Math.min(0, Math.floor(m.bench.width / unit) - BENCH.cols * BLOCK);
  const left = Math.floor(m.bench.x / unit) + Math.round(room / 2), top = Math.floor(m.bench.y / unit), shelfX = Math.floor(m.shelf.x / unit + (m.shelf.width / unit - slot * SHELF_COLS) / 2);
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

/** Espera a gravação: a revisão mais alta no banco é a pedida. */
export const revision = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const all = await new Promise<{ revision: number }[]>((r) => { const q = db.transaction('saves').objectStore('saves').getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    return Math.max(0, ...all.map((e) => e.revision));
  });

/** A captura da tela só tem cores da paleta, e cada trecho da bancada mede um número inteiro de pixels de arte. */
export async function expectCrisp(page: Page) {
  const at = await layout(page), box = await page.locator('.bench').boundingBox();
  await page.addStyleTag({ content: '.hud, .tag, .notices { visibility: hidden }' });
  const [size, physical, ratio] = await page.evaluate(() => {
    const c = document.querySelector('canvas')!, r = c.getBoundingClientRect();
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
  }, { data: png, y: Math.round(at.cell(1, 6).y * ratio) });
  const allowed: string[] = Object.values(PALETTE);
  // A captura do Playwright parte da largura CSS arredondada: com densidade quebrada, perde até 1 pixel da borda.
  expect(Math.max(Math.abs(seen.width - size[0]), Math.abs(seen.height - size[1]))).toBeLessThanOrEqual(1);
  expect(seen.colors.filter((c) => !allowed.includes(c))).toEqual([]);
  // Da primeira borda que é da bancada até ela acabar. Se ela não cabe na tela, o primeiro e o último trecho saem cortados.
  let left = 0;
  const inside = seen.runs.filter(([, n]) => { const start = left; left += n; return start >= Math.floor(box!.x * ratio) - at.k && left <= Math.ceil((box!.x + box!.width) * ratio) + at.k; });
  const first = inside.findIndex(([c]) => c === PALETTE.line), grid = inside.slice(first, inside.findLastIndex(([c]) => c === PALETTE.line) + 1);
  expect(grid.length).toBeGreaterThan(BENCH.cols);
  expect(grid.filter(([, n]) => n % at.k !== 0)).toEqual([]);
  if (at.bench(0, 0).x >= 0) expect(grid.reduce((sum, [, n]) => sum + n, 0)).toBe(BENCH.cols * BLOCK * at.k);
}
