// Só no Chromium: o Playwright não controla o dedo nos outros.
import { expect, test } from '@playwright/test';
import { en } from '../src/i18n/en.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';
import type { GameState } from '../src/engine/types/schema.ts';
import { misplaced } from './counter.ts';
import { layout, openGame, resize, walkTo, resume } from './helpers.ts';
import { officeDay, OPEN } from './office.ts';

const PHONES = [['deitado', 740, 360, 3], ['deitado, no navegador', 800, 280, 3], ['deitado, tela HD', 740, 360, 2]] as const;
for (const [name, width, height, deviceScaleFactor] of PHONES) for (const [lang, t] of [['pt-BR', ptBR], ['en', en]] as const) {
  test(`celular ${name}, ${lang}: a barra cabe, e o dedo aceita, entrega e desiste`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
    // A criação na primeira vaga, para não precisar passar a página da prateleira.
    const day = officeDay(), first = { ...day, stock: day.stock.map((o) => ({ ...o, slot: o.slot === 24 ? 0 : o.slot === 0 ? 24 : o.slot })) };
    /** Abre em português, que é como `openGame` lê a tela, e troca de idioma depois. */
    const speak = (to: string) => page.evaluate((l) => localStorage.setItem('scrapyard-0g:lang', l), to);
    const start = async (g: GameState) => { await openGame(page, g); if (lang === 'en') { await speak('en'); await page.reload(); await resume(page); await speak('pt-BR'); } };
    await start(first);
    const tap = (label: string) => page.getByRole('button', { name: label, exact: true }).tap(), check = async (what: string) => expect(await page.evaluate(misplaced), what).toEqual([]);
    await expect(page.getByRole('button', { name: t.game.power })).toBeVisible();
    await check('montar');
    expect(await page.locator('.money').evaluate((e) => e.scrollWidth - e.clientWidth), 'o saldo de 5 dígitos cabe').toBeLessThanOrEqual(0);
    await walkTo(page, 'office', t);
    const office = page.getByRole('region', { name: t.strip.side.office });
    await expect(office.getByRole('article')).toHaveCount(2);
    await check('ofertas');
    // Cada pixel da nave ocupa um número inteiro de pixels do aparelho, e a prateleira guarda 2 linhas.
    const scale = await office.locator('.ship').evaluate((e: HTMLImageElement) => [e.naturalWidth, (e.getBoundingClientRect().width * devicePixelRatio) / 224]);
    expect(scale[0]).toBe(224);
    expect(Math.abs(scale[1] - Math.round(scale[1]))).toBeLessThan(0.01);
    expect((await layout(page)).rows).toBeGreaterThanOrEqual(2);
    await tap(t.office.acceptThis((await office.getByRole('article').first().getAttribute('aria-label'))!));
    await expect(office.locator('.orders').getByRole('listitem')).toHaveCount(3);
    await check('encomenda aberta');
    await tap(t.office.quit);
    await page.getByRole('dialog').getByRole('button', { name: t.office.quit }).tap();
    await expect(office).toContainText(t.office.tomorrow);

    await start({ ...first, id: 'teste2', offers: [], order: OPEN, filled: 1, repairs: 0 });
    await walkTo(page, 'office', t);
    await check('com a encomenda e o reparo liberado');
    const { x, y } = (await layout(page)).slot(1);
    await page.touchscreen.tap(x, y);
    await expect(page.getByRole('button', { name: t.office.deliver(1) })).toBeVisible();
    await check('com a criação à mostra');
    await tap(t.office.deliver(1));
    await expect(office.locator('.orders').getByRole('listitem').first()).toContainText(t.office.done);
    await check('depois da entrega, com a frase embaixo');
    // A Carcaça, na vaga 8, é a lista inteira do casco.
    const hull = (await layout(page)).slot(8);
    await page.touchscreen.tap(hull.x, hull.y);
    await check('com a peça da nave à mostra');
    await tap(t.office.installThis(t.parts['peca.08']));
    await tap(t.office.fix);
    await expect(office.getByRole('img', { name: t.office.ship[1] })).toBeVisible();
    await check('depois do reparo');
    // O pior caso da lista: as luzes, com a peça que serve à mostra, e a sugestão do que falta na criação.
    await start({ ...first, id: 'teste3', filled: 3, repairs: 2 });
    await walkTo(page, 'office', t);
    for (const n of [14, 1]) { const q = (await layout(page)).slot(n); await page.touchscreen.tap(q.x, q.y); await check(`as luzes, com a vaga ${n} à mostra`); }
    await context.close();
  });
}

test('no computador, o Escritório inteiro cabe em 1280 × 720', async ({ page }) => {
  await openGame(page, officeDay({ offers: [], order: OPEN }));
  await resize(page, 1280, 720);
  await walkTo(page, 'office');
  const at = await layout(page);
  await page.mouse.click(at.slot(25).x, at.slot(25).y);
  await expect(page.getByRole('button', { name: ptBR.office.deliver(1) })).toBeVisible();
  expect(await page.evaluate(misplaced)).toEqual([]);
});
