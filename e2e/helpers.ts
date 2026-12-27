import { expect, type Page } from '@playwright/test';
import { BENCH } from '../src/engine/types/schema.ts';
import { scaleFor } from '../src/ui/canvas/viewportScaler.ts';
import { benchOrigin, BLOCK, PALETTE } from '../src/ui/canvas/workbenchRenderer.ts';

export const START = 'Bloco de teste na coluna 4, linha 3, sem giro.';
/** A frase que o leitor de tela ouve é também a prova de onde o bloco está. */
export const block = (page: Page) => page.getByText(/^(Bloco de teste|Test block)/);

export async function startGame(page: Page, name?: string) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  if (name) await page.getByLabel('Nome da oficina').fill(name);
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(block(page)).toHaveText(START);
}

/** Centro de uma casa da bancada em px CSS. Coluna e linha a partir de 1, como na tela. */
export async function cell(page: Page, col: number, row: number) {
  const m = await page.evaluate(() => {
    const c = document.querySelector('canvas')!;
    return { w: c.width, h: c.height, css: c.getBoundingClientRect().width, bar: document.querySelector('header')!.getBoundingClientRect().bottom };
  });
  const s = scaleFor(m.w, m.h), ratio = m.w / m.css, o = benchOrigin(s, (m.bar * ratio) / s.k);
  const at = (start: number, n: number) => ((start + (n - 0.5) * BLOCK) * s.k) / ratio;
  return { x: at(o.x, col), y: at(o.y, row) };
}

/** Espera a gravação: a revisão mais alta no banco é a pedida. */
export const revision = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const all = await new Promise<{ revision: number }[]>((r) => { const q = db.transaction('saves').objectStore('saves').getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    return Math.max(0, ...all.map((e) => e.revision));
  });

/** A captura da tela só tem cores da paleta, e cada trecho da grade mede um número inteiro de pixels de arte. */
export async function expectCrisp(page: Page) {
  await page.addStyleTag({ content: 'header, button, .notices { visibility: hidden }' });
  const [size, physical] = await page.evaluate(() => {
    const c = document.querySelector('canvas')!, r = c.getBoundingClientRect();
    return [[c.width, c.height], [r.width, r.height].map((v) => Math.round(v * devicePixelRatio))];
  });
  expect(size).toEqual(physical);
  const png = (await page.screenshot()).toString('base64');
  /** Cores de toda a captura e os trechos de cor igual na linha do meio, da primeira à última borda da grade. */
  const seen = await page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const px = new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer), colors = new Set<number>();
    for (const p of px) colors.add(p);
    const hex = (p: number) => `#${[p, p >> 8, p >> 16].map((v) => (v & 255).toString(16).padStart(2, '0')).join('')}`;
    const row = [...px.slice(c.width * (c.height >> 1), c.width * ((c.height >> 1) + 1))].map(hex), runs: [string, number][] = [];
    for (const color of row) runs.at(-1)?.[0] === color ? runs.at(-1)![1]++ : runs.push([color, 1]);
    return { width: c.width, height: c.height, colors: [...colors].map(hex), runs };
  }, png);
  const { k } = scaleFor(size[0], size[1]), allowed: string[] = Object.values(PALETTE);
  // A captura do Playwright parte da largura CSS arredondada: com densidade quebrada, perde até 1 pixel da borda.
  expect(Math.max(Math.abs(seen.width - size[0]), Math.abs(seen.height - size[1]))).toBeLessThanOrEqual(1);
  expect(seen.colors.filter((c) => !allowed.includes(c))).toEqual([]);
  const first = seen.runs.findIndex(([c]) => c === PALETTE.line), last = seen.runs.findLastIndex(([c]) => c === PALETTE.line);
  const grid = seen.runs.slice(first, last + 1);
  expect(grid.filter(([, n]) => n % k !== 0)).toEqual([]);
  expect(grid.reduce((sum, [, n]) => sum + n, 0)).toBe(BENCH.cols * BLOCK * k);
}
