import { expect, type Page, test } from '@playwright/test';
import { REPAIRS } from '../src/engine/content/orders.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { freeze, drag, layout, openGame, status, stroke, walkTo, resume } from './helpers.ts';
import { officeDay, OPEN } from './office.ts';

test.setTimeout(120_000);
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const office = (page: Page) => page.getByRole('region', { name: t.strip.side.office });
const money = (page: Page, n: number) => expect(page.locator('.money')).toContainText(t.counter.money(n.toLocaleString('pt-BR')));
/** Falta só o módulo 1, e a nave já tem 2 reparos. */
const almost = { offers: [], order: { ...OPEN, modules: OPEN.modules.map((m, i) => ({ ...m, done: i > 0 })) }, filled: 2, repairs: 2, money: 5000, debt: 0 };

test('as ofertas chegam de manhã, com aviso; aceitar, desistir e esperar outras', async ({ page }) => {
  await openGame(page, officeDay({ offers: [], money: 900, debt: 0 }));
  /** O aviso fica no pátio, na barra. */
  const news = async (on: boolean) => { await page.getByRole('button', { name: t.yard.leave }).click(); await expect(page.getByText(t.yard.offers)).toHaveCount(on ? 1 : 0); };
  await walkTo(page, 'office');
  await expect(office(page)).toContainText(t.office.tomorrow);
  await news(false);
  const morning = async () => { await walkTo(page, 'counter'); await press(page, t.counter.close); await page.getByRole('dialog').getByRole('button', { name: t.counter.close }).click(); await expect(status(page)).toContainText(t.office.arrived); };
  await morning();
  await news(true);
  await walkTo(page, 'office');
  await expect(office(page).getByRole('article')).toHaveCount(2);
  await expect(office(page).getByRole('img', { name: t.office.ship[0] })).toBeVisible();
  // Recarregar não troca as ofertas.
  const name = (await office(page).getByRole('article').nth(1).getAttribute('aria-label'))!;
  await page.reload();
  await resume(page);
  await walkTo(page, 'office');
  await press(page, t.office.acceptThis(name));
  await expect(office(page)).toContainText(name);
  await expect(office(page).locator('.orders').getByRole('listitem')).toHaveCount(3);
  await news(false);
  await walkTo(page, 'office');
  await press(page, t.office.quit);
  await page.getByRole('dialog').getByRole('button', { name: t.office.quit }).click();
  await expect(office(page)).toContainText(t.office.tomorrow);
  await morning();
});

test('montar o que falta, ver no laudo que serve, entregar, consertar a nave e receber 4 visitas', async ({ page }) => {
  await openGame(page, { ...officeDay(almost), stock: officeDay().stock.slice(0, 24), fitted: [1] }); // da lista da nave só falta a Lâmpada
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
  await walkTo(page, 'office');
  const fix = page.getByRole('button', { name: t.office.fix });
  await expect(fix).toHaveCount(0); // só aparece com a lista completa
  await page.mouse.click(at.slot(2).x, at.slot(2).y);
  await expect(office(page)).toContainText(t.office.raw);
  await expect(page.locator('.tag')).toHaveCount(0); // a etiqueta cobriria os botões
  await page.mouse.click(at.slot(1).x, at.slot(1).y); // a criação ficou na primeira vaga livre
  await press(page, t.office.deliver(1));
  const { pay } = OPEN.modules[0];
  await expect(status(page)).toHaveText(t.office.complete(t.themes.cabine.name, (pay + OPEN.bonus).toLocaleString('pt-BR')));
  await money(page, 5000 + pay + OPEN.bonus);
  const { fee } = REPAIRS[2], [lamp] = [t.parts['peca.14']];
  await page.mouse.click(at.slot(14).x, at.slot(14).y);
  await press(page, t.office.installThis(lamp));
  await expect(status(page)).toHaveText(t.office.installed(lamp, fee.toLocaleString('pt-BR')));
  await money(page, 5000 + pay + OPEN.bonus - fee);
  await fix.click(); // a instalação já foi paga: consertar é grátis
  await money(page, 5000 + pay + OPEN.bonus - fee);
  await expect(status(page)).toHaveText(t.office.repaired[2]);
  await expect(office(page).getByRole('img', { name: t.office.ship[3] })).toBeVisible();
  await expect(office(page)).toContainText(t.office.ready);
  await expect(fix).toHaveCount(0);
  await walkTo(page, 'counter');
  await press(page, t.counter.close);
  await page.getByRole('dialog').getByRole('button', { name: t.counter.close }).click();
  await expect(page.getByText(t.counter.waiting(4))).toBeVisible();
});

test('a criação tocada diz o que falta e o que passou, e com o pino não se entrega', async ({ page }) => {
  await openGame(page, officeDay({ offers: [], order: OPEN }));
  const { slot } = await layout(page), creation = slot(25), rows = office(page).locator('.orders').getByRole('listitem');
  await page.mouse.click(creation.x, creation.y);
  await press(page, t.tag.pin);
  await walkTo(page, 'office');
  await page.mouse.click(creation.x, creation.y);
  await expect(office(page)).toContainText(t.counter.pinned);
  await expect(page.getByRole('button', { name: t.office.deliver(1) })).toHaveCount(0);
  await walkTo(page, 'build');
  await page.mouse.click(creation.x, creation.y);
  await press(page, t.tag.unpin);
  await walkTo(page, 'office');
  await page.mouse.click(creation.x, creation.y);
  await expect(rows.nth(0)).toContainText(t.office.fits);
  await expect(rows.nth(1)).toContainText(t.office.over(t.attributes.barulho, '8'));
  await expect(rows.nth(1)).toContainText(/falta Brilho \d+/);
  await expect(rows.nth(2)).toContainText(t.office.done);
  await page.getByRole('button', { name: t.office.deliver(1) }).press('Enter');
  await expect(status(page)).toContainText('Entregue:');
  await expect(rows.nth(0)).toContainText(t.office.done);
});
