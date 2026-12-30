// Só no Chromium: o Playwright não controla o dedo nos outros.
import { expect, test } from '@playwright/test';
import { newPart, PARTS } from '../src/engine/content/parts.ts';
import { writeName } from '../src/i18n/names.ts';
import { OBJECT_IDS } from '../src/engine/types/schema.ts';
import { begin, cutNear, dismantle, finger, fresh, sequence, undo } from './bench.ts';
import { OBJECTS } from '../src/engine/content/objects.ts';
import { BUILDS, credits, expectCrisp, freeze, layout, nearLayout, plan, type Spot, startGame, status } from './helpers.ts';

test.setTimeout(120_000);
test.use({ trace: 'off' }); // são milhares de passos: o rastro fotografa a página em cada um
const PHONE = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' };
for (const hold of [false, true]) for (const n of OBJECT_IDS) {
  test(`objeto ${n} no celular, ${hold ? 'segurando em vez de arrastar' : 'arrastando com o dedo'}`, async ({ browser }) => {
    const context = await browser.newContext(PHONE), page = await context.newPage();
    if (hold) await page.addInitScript(() => localStorage.setItem('scrapyard-0g:hold', '1'));
    await dismantle(page, n, await finger(page), hold);
    await context.close();
  });
}

/** As 4 costuras do jogo, cada uma em outro aparelho de teste. */
for (const [n, id, width, height, deviceScaleFactor] of [[3, '09.1', 360, 740, 3], [2, '08.1', 740, 360, 3], [2, '08.1', 360, 560, 2], [3, '09.1', 800, 280, 3]] as const) {
  test(`corte ampliado ${id} em ${width}×${height}: nítido, larga no meio, volta e termina sem marca`, async ({ browser }) => {
    const context = await browser.newContext({ ...PHONE, viewport: { width, height }, deviceScaleFactor }), page = await context.newPage(), p = await finger(page), seam = OBJECTS[n].fixadores.find((f) => f.id === id)!, path = seam.kind === 'seam' ? seam.path : [];
    await begin(page, fresh(n));
    await page.keyboard.press('8');
    await cutNear(page, path, p, 0.5);
    const at = await nearLayout(page, path), back = page.getByRole('button', { name: 'Voltar' }), box = (await back.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
    expect(box.y + box.height).toBeLessThanOrEqual(at.area.y + 0.5);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    // Voltar e ampliar de novo: o corte continua de onde estava.
    await back.tap();
    await expect(page.locator('.near')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    await cutNear(page, path, p, 1, 0.45);
    await expect(page.locator('.near')).toHaveCount(0);
    await expect(status(page)).toContainText('está solta');
    await context.close();
  });
}
test('Voltar fecha o corte ampliado mesmo quando o navegador não gera click, e não aciona o Menu que aparece embaixo do dedo', async ({ browser }) => {
  const context = await browser.newContext(PHONE), page = await context.newPage(), p = await finger(page), seam = OBJECTS[3].fixadores[0], path = seam.kind === 'seam' ? seam.path : [];
  await begin(page, fresh(3));
  await page.keyboard.press('8');
  for (const mute of [true, false]) {
    await cutNear(page, path, p, 0.1);
    // Um toque demorado vira "segurar", e o click não vem.
    if (mute) await page.evaluate(() => { const off = (e: Event) => e.stopImmediatePropagation(); addEventListener('click', off, true); Object.assign(window, { restore: () => removeEventListener('click', off, true) }); });
    await page.getByRole('button', { name: 'Voltar' }).tap();
    await expect(page.locator('.near')).toHaveCount(0);
    if (mute) await page.evaluate(() => (window as unknown as { restore: () => void }).restore());
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  }
  await context.close();
});

test('corte ampliado: pixel nítido, e virar o aparelho fecha', async ({ browser }) => {
  const context = await browser.newContext(PHONE), page = await context.newPage(), p = await finger(page), seam = OBJECTS[3].fixadores[0], path = seam.kind === 'seam' ? seam.path : [];
  await begin(page, fresh(3));
  await page.keyboard.press('8');
  await cutNear(page, path, p, 0.5);
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(page.locator('.near')).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 740 });
  await cutNear(page, path, p, 0.2, 0.45);
  await expectCrisp(page, await nearLayout(page, path), 0.9);
  await context.close();
});

test('explicação de duas linhas aparece inteira, e a prateleira não sai do lugar', async ({ browser }) => {
  const context = await browser.newContext(PHONE), page = await context.newPage(), game = fresh(1), earth = sequence(game, 'peca.04')[2];
  await begin(page, game);
  const at = await layout(page), p = await finger(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  const before = await layout(page);
  await undo(page, game, earth, p);
  const line = status(page);
  await expect(line).toContainText('o terra sai por último');
  expect(await line.evaluate((e) => [e.scrollWidth <= e.clientWidth, e.scrollHeight <= e.clientHeight])).toEqual([true, true]);
  expect((await layout(page)).slot(1)).toEqual(before.slot(1));
  expect(at.rows).toBeGreaterThan(1);
  await context.close();
});

for (const [name, build] of BUILDS) {
  test(`${name}: da prateleira ao laudo só com o dedo`, async ({ browser }) => {
    const context = await browser.newContext(PHONE), page = await context.newPage();
    await startGame(page);
    await freeze(page);
    const p = await finger(page), at = await layout(page), { result, seams } = plan(build), report = page.getByRole('dialog', { name: 'Laudo' }), empty = at.cell(1, 1); // longe da etiqueta, que abre à direita da peça
    const tap = async (q: Spot) => { await p.down(q); await p.up(q); await page.clock.runFor(50); };
    for (const [n, col, row, turns = 0] of build) {
      const cells = newPart(PARTS[n - 1], 'x').forma_celulas, w = Math.max(...cells.map((c) => c.dx)) + 1, h = Math.max(...cells.map((c) => c.dy)) + 1, from = at.slot(n), to = at.under(at.bench(col - 1 + w / 2, row - 1 + h / 2));
      await p.down(from);
      await p.move({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
      await page.clock.runFor(200);
      await p.move(to);
      await p.up(to);
      if (!turns) continue;
      await tap(at.cell(col, row));
      for (let i = 0; i < turns; i++) await page.getByRole('button', { name: 'Girar' }).tap();
      await tap(empty);
    }
    await page.getByRole('button', { name: 'Maçarico' }).tap();
    for (const s of seams) {
      const line = (k: number) => at.under(at.bench(s.from.x + (s.to.x - s.from.x) * k, s.from.y + (s.to.y - s.from.y) * k));
      await p.down(line(0));
      for (let k = 1; k <= 20; k++) { await page.clock.runFor(50); await p.move(line(k / 20)); }
      await p.up(line(1));
      await expect(status(page)).toHaveText('Junta: solda limpa.');
    }
    await page.getByRole('button', { name: 'Ligar' }).tap();
    await page.clock.runFor(6000);
    await expect(report.getByRole('heading')).toHaveText(writeName(result.peca.nome, 'pt-BR'));
    await expect(report.locator('.total strong')).toHaveText(credits(result.avaliacao!.preco_final_creditos));
    await report.getByRole('button', { name: 'Guardar como peça' }).tap();
    await expect(report).toBeHidden();
    await context.close();
  });
}
