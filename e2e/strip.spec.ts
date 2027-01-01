import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { OBJECT_IDS } from '../src/engine/types/schema.ts';
import { ART } from '../tools/paleta.ts';
import { readPng } from '../tools/png.ts';
import { begin, dismantle, fresh, mouse, ORDER, partId, sequence, undo } from './bench.ts';
import { layout, revision, type Spot, status, walkTo, resume } from './helpers.ts';

test.setTimeout(120_000);
test.use({ trace: 'off' });
for (const n of OBJECT_IDS) {
  test(`objeto ${n}: do começo ao fim com o mouse, sem uma marca, e o próximo se abre`, async ({ page }) => {
    await dismantle(page, n, mouse(page));
    const at = await layout(page);
    for (const [i, part] of ORDER[n].entries()) {
      const { x, y } = at.slot(i + 1), tag = page.getByRole('region', { name: t.parts[partId(part)] });
      await page.mouse.click(x, y);
      await expect(tag).toBeVisible();
      for (const defect of Object.values(t.defects)) await expect(tag).not.toContainText(defect);
      await page.keyboard.press('Escape');
    }
    await expect(page.getByRole('group', { name: t.strip.choose })).toBeVisible();
    await page.getByRole('button', { name: t.objects[1] }).click(); // o que esperava na fila
    await expect(page.getByRole('group', { name: t.strip.choose })).toBeHidden();
  });
}

test('erro fica na peça: a marca, o tesouro perdido e a ordem errada continuam depois de recarregar', async ({ page }) => {
  const game = fresh(1), p = mouse(page), [red, blue, earth] = sequence(game, 'peca.04');
  await begin(page, game);
  await undo(page, game, earth, p);
  await expect(status(page)).toHaveText(t.strip.why.EARTH);
  await expect.poll(() => revision(page)).toBe(2);
  await page.reload();
  await resume(page);
  const at = await layout(page), { x, y } = at.bench(1.5, 1.5), tag = page.getByRole('region', { name: t.parts['peca.04'] });
  await page.mouse.click(x, y);
  await expect(tag).toContainText(t.defects.PONTA_CHAMUSCADA);
  await expect(tag).toContainText('2 fios');
  await page.keyboard.press('Escape');
  await page.keyboard.press('9');
  for (const f of [red, blue]) { const q = at.bench(f.at.x, f.at.y); await page.mouse.click(q.x, q.y); }
  await page.keyboard.press('Escape');
  await page.mouse.click(x, y);
  await page.getByRole('button', { name: t.tag.shelve }).click();
  await expect.poll(() => revision(page)).toBe(5);
  await page.reload();
  await resume(page);
  const slot = (await layout(page)).slot(1);
  await page.mouse.click(slot.x, slot.y);
  await expect(tag).toContainText(t.defects.PONTA_CHAMUSCADA);
});

test('inspeção: número exato, tesouro confirmado antes de abrir, e a réplica desmascarada', async ({ page }) => {
  await begin(page, fresh(3));
  const at = await layout(page), over = async (key: string, x: number, y: number) => { await page.keyboard.press(key); const q = at.bench(x, y); await page.mouse.move(q.x, q.y); }, out = page.locator('.readout');
  await over('1', 2, 1.5);
  await expect(out).toHaveText(`${t.parts['peca.09']}Temperatura -85`);
  await over('2', 2, 4);
  await expect(out).toContainText('Energia -55');
  await over('5', 2, 4);
  await expect(out).toContainText(t.strip.nothing); // o número é zero, e o achado vem à parte
  await expect(out).toContainText(t.found.REPLICA);
  await expect(status(page)).toHaveText(t.found.REPLICA);
  await expect.poll(() => revision(page)).toBe(2);
  await page.keyboard.press('Escape');
  const { x, y } = at.bench(2, 4);
  await page.mouse.click(x, y);
  await expect(page.getByRole('region', { name: t.parts['peca.10'] })).toContainText(t.treasures.REPLICA);
});

test('partida nova: começa no pátio, com a prateleira vazia, e cada estação se abre andando', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  await page.getByRole('switch', { name: 'Com guia: sim' }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page.locator('.yard-hud')).toBeVisible();
  // Sem o guia, ficam as lições: a primeira é a da sucata, e ✓ tira o cartão da frente.
  await expect(page.getByRole('region', { name: 'Guia' })).toContainText(t.guide.lessons.scrap);
  await page.getByRole('button', { name: t.guide.got }).click();
  await expect(page.getByRole('region', { name: 'Guia' })).toBeHidden();
  await walkTo(page, 'strip');
  await expect(page.getByRole('button', { name: 'Ligar' })).toBeHidden();
  const { x, y } = (await layout(page)).bench(3.5, 1.5);
  await page.mouse.click(x, y);
  await expect(page.getByRole('region', { name: t.parts['peca.02'] })).toContainText('1 parafuso, núcleo no encaixe');
  await walkTo(page, 'build');
  await expect(page.getByRole('button', { name: 'Ligar' })).toBeVisible();
  await walkTo(page, 'office');
  await expect(page.getByRole('region', { name: t.strip.side.office })).toBeVisible();
  await walkTo(page, 'counter');
  await expect(page.getByRole('button', { name: t.counter.close })).toBeVisible();
  await walkTo(page, 'strip');
  await expect(status(page)).toHaveText(t.strip.hints.hand);
});

/** Quanto de cada PNG de art/ está nesta captura, com o canto dele em `corner`: de 0 a 1 dos pixels opacos, nas cores certas. */
async function shown(page: Page, corner: (dx: number, dy: number) => Spot, name: string) {
  const { w, h, data: px } = readPng(readFileSync(join(ART, `${name}.png`))), data = (await page.screenshot()).toString('base64');
  const spots = Array.from({ length: 600 }, (_, i) => ({ x: (i * 37) % w, y: (i * 53 + Math.floor(i / 7)) % h })).filter(({ x, y }) => px[(y * w + x) * 4 + 3]);
  const seen = await page.evaluate(async ({ data, points }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const k = img.width / innerWidth;
    return points.map(({ x, y }) => [...ctx.getImageData(Math.floor(x * k), Math.floor(y * k), 1, 1).data.slice(0, 3)].join());
  }, { data, points: spots.map(({ x, y }) => corner(x + 0.5, y + 0.5)) });
  return seen.filter((c, i) => c === [...px.slice((spots[i].y * w + spots[i].x) * 4, (spots[i].y * w + spots[i].x) * 4 + 3)].join()).length / seen.length;
}

test('a arte aparece: o chassi e a peça na tela são os PNGs', async ({ page }) => {
  await begin(page, fresh(2));
  const at = await layout(page), from = (bx: number, by: number) => (dx: number, dy: number) => at.bench(bx + dx / 32, by + dy / 32);
  await page.addStyleTag({ content: '.hud { visibility: hidden }' });
  // O resto são fios, solda, limo e gotas por cima; no chassi, as 4 peças cobrem os vãos.
  expect(await shown(page, from(5, 2), 'parts/08')).toBeGreaterThan(0.9);
  expect(await shown(page, from(0, 0), 'objects/2')).toBeGreaterThan(0.6);
});

test('a peça solta passa por cima da prateleira enquanto é arrastada', async ({ page }) => {
  const game = fresh(2);
  await begin(page, { ...game, salvage: { ...game.salvage!, loose: ['08.1'] } });
  const at = await layout(page), p = mouse(page), to = at.slot(8);
  await p.down(at.bench(6, 3));
  await p.move(at.bench(6.5, 3));
  await p.move(to);
  await page.clock.runFor(200);
  await page.addStyleTag({ content: '.hud { visibility: hidden }' });
  expect(await shown(page, (dx, dy) => ({ x: to.x + (dx - 32) * at.unit, y: to.y + (dy - 32) * at.unit }), 'parts/08')).toBeGreaterThan(0.9);
});
