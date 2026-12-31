// O Balcão nos celulares, com o dedo.
import { expect, test } from '@playwright/test';
import { visitOf } from '../src/engine/content/clients.ts';
import { whole } from '../src/engine/content/objects.ts';
import { CLIENT_IDS } from '../src/engine/types/schema.ts';
import { en } from '../src/i18n/en.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';
import { stocked } from '../test/helpers.ts';
import { busyDay, misplaced } from './counter.ts';
import { officeDay } from './office.ts';
import { layout, openGame } from './helpers.ts';

const PHONES = [['em pé', 360, 740, 3], ['deitado', 740, 360, 3], ['720p em pé, no navegador', 360, 560, 2], ['deitado, no navegador', 800, 280, 3], ['deitado, tela HD', 740, 360, 2]] as const;
for (const [name, width, height, deviceScaleFactor] of PHONES) for (const [lang, t] of [['pt-BR', ptBR], ['en', en]] as const) {
  test(`celular ${name}, ${lang}: os lados e o painel do cliente cabem na tela, e o dedo faz tudo`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
    // Saldo de 5 dígitos e dívida: o pior caso da barra. A Colecionadora tem a fala mais comprida, e o Motor, o nome.
    await openGame(page, { ...stocked('teste', 'Oficina 1', 12345), money: 12846, debt: 130, unlocked: 6, queue: [whole(5, 4)], met: ['novato'], visits: [visitOf('colecionadora'), { ...visitOf('contrabandista'), kind: 'sell', offer: whole(5, 9, true), ask: 1318 }, visitOf('cientista')] });
    if (lang === 'en') { await page.evaluate(() => localStorage.setItem('scrapyard-0g:lang', 'en')); await page.reload(); await page.getByRole('button', { name: en.menu.resume('Oficina 1') }).tap(); }
    const tap = (label: string) => page.getByRole('button', { name: label, exact: true }).tap(), check = async (what: string) => expect(await page.evaluate(misplaced), what).toEqual([]);
    await expect(page.getByRole('button', { name: t.game.power })).toBeVisible();
    await check('montar');
    await tap(t.strip.side.counter);
    await check('sem cliente');
    await tap(t.counter.bell);
    const { x, y } = (await layout(page)).slot(2);
    await page.touchscreen.tap(x, y);
    const buyer = page.getByRole('region', { name: t.clients.colecionadora.name });
    await expect(buyer).toContainText(t.parts['peca.02']);
    await check('comprador');
    // O retrato carregou, e cada pixel de arte ocupa um número inteiro de pixels do aparelho.
    const face = await buyer.locator('.portrait').evaluate((e: HTMLImageElement) => [e.naturalWidth, (e.getBoundingClientRect().width * devicePixelRatio) / 64]);
    expect([face[0], Math.abs(face[1] - Math.round(face[1])) < 0.01, Math.round(face[1]) >= 1]).toEqual([64, true, true]);
    await tap(t.counter.closed);
    await expect(buyer).toContainText(t.objects[5]);
    await check('objeto fechado');
    await tap(t.counter.refuse);
    await tap(t.counter.bell);
    const seller = page.getByRole('region', { name: t.clients.contrabandista.name });
    await expect(seller).toContainText(t.counter.asks((1318).toLocaleString(lang)));
    await check('vendedor');
    await tap(t.strip.inspect);
    await check('leque aberto');
    await tap(t.strip.tools.stetho);
    const part = (await layout(page)).bench(5.5, 1.5);
    await page.touchscreen.tap(part.x, part.y);
    await expect(page.locator('.readout')).toBeVisible();
    await expect(seller.getByRole('img', { name: t.counter.patience(2) })).toBeVisible();
    await tap(t.counter.accept((1318).toLocaleString(lang)));
    await expect(page.locator('.money')).toContainText((12846 - 1318).toLocaleString(lang));
    await expect(page.locator('.status')).toHaveText(t.counter.bought(t.objects[5], (1318).toLocaleString(lang)));
    await check('depois da compra, com a frase embaixo');
    await context.close();
  });
}

test('a prateleira continua arrumável no Balcão, e a peça mostrada volta com o dedo', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
  await openGame(page, busyDay());
  await page.getByRole('button', { name: 'Balcão' }).tap();
  await page.getByRole('button', { name: ptBR.counter.bell }).tap();
  const at = await layout(page);
  await page.touchscreen.tap(at.slot(1).x, at.slot(1).y);
  await expect(page.getByRole('region', { name: 'Novato' })).toContainText(ptBR.parts['peca.01']);
  await page.touchscreen.tap(at.slot(9).x, at.slot(9).y); // vaga vazia
  await expect(page.getByRole('region', { name: 'Novato' })).toContainText(ptBR.counter.show);
  await context.close();
});

for (const [name, width, height, deviceScaleFactor] of PHONES) for (const [lang, t] of [['pt-BR', ptBR], ['en', en]] as const) {
  test(`celular ${name}, ${lang}: a Lupa mostra os 8 compradores dentro da tela, e tocar de novo fecha`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage(), day = officeDay({ met: [...CLIENT_IDS] });
    // A criação na primeira vaga: não precisa passar a página da prateleira.
    await openGame(page, { ...day, stock: day.stock.map((o) => ({ ...o, slot: o.slot === 24 ? 0 : o.slot === 0 ? 24 : o.slot })) });
    if (lang === 'en') { await page.evaluate(() => localStorage.setItem('scrapyard-0g:lang', 'en')); await page.reload(); await page.getByRole('button', { name: en.menu.resume('Oficina 1') }).tap(); }
    await page.getByRole('button', { name: t.strip.inspect }).tap();
    await page.getByRole('button', { name: t.strip.tools.lens }).tap();
    const at = await layout(page), box = page.locator('.readout.priced');
    for (const spot of [at.slot(1), at.slot(6), at.slot(Math.min(24, at.rows * 6))]) {
      await page.touchscreen.tap(spot.x, spot.y);
      await expect(box.locator('dd')).toHaveCount(1 + CLIENT_IDS.length);
      const r = (await box.boundingBox())!;
      expect([r.x >= 0, r.y >= 0, r.x + r.width <= width, r.y + r.height <= height], JSON.stringify(r)).toEqual([true, true, true, true]);
      await page.touchscreen.tap(spot.x, spot.y);
      await expect(box).toHaveCount(0);
    }
    await context.close();
  });
}
