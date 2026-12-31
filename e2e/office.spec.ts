import { expect, type Page, test } from '@playwright/test';
import { SHIP } from '../src/engine/content/orders.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { freeze, drag, layout, openGame, status, stroke } from './helpers.ts';
import { officeDay, OPEN } from './office.ts';

test.setTimeout(120_000);
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const office = (page: Page) => page.getByRole('region', { name: t.strip.side.office });
const money = (page: Page, n: number) => expect(page.locator('.money')).toContainText(t.counter.money(n.toLocaleString('pt-BR')));
/** Falta só o módulo 1, e a nave já tem 2 reparos. */
const almost = { offers: [], order: { ...OPEN, modules: OPEN.modules.map((m, i) => ({ ...m, done: i > 0 })) }, filled: 2, repairs: 2, money: 5000, debt: 0 };

test('as ofertas chegam de manhã, com aviso; aceitar, desistir e esperar outras', async ({ page }) => {
  await openGame(page, officeDay({ offers: [], money: 900, debt: 0 }));
  const button = page.getByRole('button', { name: 'Escritório' });
  await button.click();
  await expect(office(page)).toContainText(t.office.tomorrow);
  await expect(button).not.toHaveClass(/news/);
  const morning = async () => { await press(page, 'Balcão'); await press(page, t.counter.close); await page.getByRole('dialog').getByRole('button', { name: t.counter.close }).click(); await expect(status(page)).toContainText(t.office.arrived); };
  await morning();
  await expect(button).toHaveClass(/news/);
  await button.click();
  await expect(office(page).getByRole('article')).toHaveCount(2);
  await expect(office(page).getByRole('img', { name: t.office.ship[0] })).toBeVisible();
  // Recarregar não troca as ofertas.
  const name = (await office(page).getByRole('article').nth(1).getAttribute('aria-label'))!;
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await button.click();
  await press(page, t.office.acceptThis(name));
  await expect(office(page)).toContainText(name);
  await expect(office(page).getByRole('listitem')).toHaveCount(3);
  await expect(button).not.toHaveClass(/news/);
  await press(page, t.office.quit);
  await page.getByRole('dialog').getByRole('button', { name: t.office.quit }).click();
  await expect(office(page)).toContainText(t.office.tomorrow);
  await morning();
});

test('montar o que falta, ver no laudo que serve, entregar, consertar a nave e receber 4 visitas', async ({ page }) => {
  await openGame(page, { ...officeDay(almost), stock: officeDay().stock.slice(0, 24) });
  // Bobina e Cano, à mão.
  await freeze(page);
  const at = await layout(page);
  await drag(page, at.slot(4), at.bench(2.5, 2.5));
  await drag(page, at.slot(1), at.bench(4, 2.5));
  await page.keyboard.press('8');
  await stroke(page, at.bench(3, 2), at.bench(3, 3), 1000);
  await expect(status(page)).toHaveText(t.game.joined(t.finishes.SOLDA_LIMPA));
  await press(page, 'Ligar');
  await page.clock.runFor(300);
  await page.mouse.click(at.bench(1, 5.5).x, at.bench(1, 5.5).y);
  await page.clock.runFor(50);
  const lines = page.locator('.report .order');
  await expect(lines).toContainText(`${t.office.module(1)}${t.office.fits}`);
  await expect(lines).not.toContainText(t.office.module(2)); // já foi entregue
  await press(page, t.report.keep);
  await press(page, 'Escritório');
  const fix = page.getByRole('button', { name: t.office.fix });
  await expect(fix).toBeDisabled();
  await page.mouse.click(at.slot(2).x, at.slot(2).y);
  await expect(office(page)).toContainText(t.office.raw);
  await expect(page.locator('.tag')).toHaveCount(0); // a etiqueta cobriria os botões
  await page.mouse.click(at.slot(1).x, at.slot(1).y); // a criação ficou na primeira vaga livre
  await press(page, t.office.deliver(1));
  const { pay } = OPEN.modules[0];
  await expect(status(page)).toHaveText(t.office.complete(t.themes.cabine.name, (pay + OPEN.bonus).toLocaleString('pt-BR')));
  await money(page, 5000 + pay + OPEN.bonus);
  await fix.click();
  await money(page, 5000 + pay + OPEN.bonus - SHIP.cost);
  await expect(status(page)).toHaveText(t.office.repaired[2]);
  await expect(office(page).getByRole('img', { name: t.office.ship[3] })).toBeVisible();
  await expect(office(page)).toContainText(t.office.ready);
  await expect(fix).toHaveCount(0);
  await press(page, 'Balcão');
  await press(page, t.counter.close);
  await page.getByRole('dialog').getByRole('button', { name: t.counter.close }).click();
  await expect(page.getByText(t.counter.waiting(4))).toBeVisible();
});

test('a criação tocada diz o que falta e o que passou, e com o pino não se entrega', async ({ page }) => {
  await openGame(page, officeDay({ offers: [], order: OPEN }));
  const { slot } = await layout(page), creation = slot(25), rows = office(page).getByRole('listitem');
  await page.mouse.click(creation.x, creation.y);
  await press(page, t.tag.pin);
  await press(page, 'Escritório');
  await page.mouse.click(creation.x, creation.y);
  await expect(office(page)).toContainText(t.counter.pinned);
  await expect(page.getByRole('button', { name: t.office.deliver(1) })).toHaveCount(0);
  await press(page, 'Montar');
  await page.mouse.click(creation.x, creation.y);
  await press(page, t.tag.unpin);
  await page.keyboard.press('m'); // o Escritório vem depois de Montar
  await page.mouse.click(creation.x, creation.y);
  await expect(rows.nth(0)).toContainText(t.office.fits);
  await expect(rows.nth(1)).toContainText(t.office.over(t.attributes.barulho, '8'));
  await expect(rows.nth(1)).toContainText(/falta Brilho \d+/);
  await expect(rows.nth(2)).toContainText(t.office.done);
  await page.getByRole('button', { name: t.office.deliver(1) }).press('Enter');
  await expect(status(page)).toContainText('Entregue:');
  await expect(rows.nth(0)).toContainText(t.office.done);
});
