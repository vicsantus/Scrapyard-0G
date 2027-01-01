// O pátio com o dedo, nos celulares deitados. Só no Chromium: o Playwright não controla o dedo nos outros.
import { expect, test } from '@playwright/test';
import { ROOM } from '../src/engine/content/yard.ts';
import { en } from '../src/i18n/en.ts';
import { ptBR } from '../src/i18n/pt-BR.ts';
import { openGame, resume } from './helpers.ts';
import { officeDay, OPEN } from './office.ts';
import { eye, where } from './world.ts';

const PHONES = [['deitado', 740, 360, 3], ['deitado, no navegador', 800, 280, 3], ['deitado, tela HD', 740, 360, 2], ['800 × 360', 800, 360, 3]] as const;
for (const [name, width, height, deviceScaleFactor] of PHONES) for (const [lang, t] of [['pt-BR', ptBR], ['en', en]] as const) {
  test(`celular ${name}, ${lang}: a oficina cabe inteira, a barra também, e tocar na estação anda e abre`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
    // O pior caso da barra: saldo de 5 dígitos, dívida, clientes, encomenda e reparo ao mesmo tempo.
    await openGame(page, { ...officeDay({ order: null, filled: 1, repairs: 0 }), visits: [{ client: 'novato', kind: 'buy', patience: 6, round: 0, mood: 100, usedTools: [] }] });
    if (lang === 'en') { await page.evaluate(() => localStorage.setItem('scrapyard-0g:lang', 'en')); await page.reload(); await resume(page); }
    await page.getByRole('button', { name: t.yard.leave, exact: true }).tap();
    await expect(page.getByText(t.yard.waiting(1))).toBeVisible();
    await page.waitForTimeout(200);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.yard-hud .bar > *, .alerts > *')].map((e) => ({ r: e.getBoundingClientRect(), text: e.textContent })).filter(({ r }) => r.width && (r.x < 0 || r.right > innerWidth + 0.5)).map(({ text }) => text));
    expect(cut).toEqual([]);
    const { camera: c, lens: { w, h, top } } = await eye(page);
    expect([c.x <= ROOM.x * 32, c.x + w >= (ROOM.x + ROOM.w) * 32, c.y + top <= ROOM.y * 32, c.y + h >= (ROOM.y + ROOM.h) * 32]).toEqual([true, true, true, true]);
    for (const side of ['office', 'strip', 'counter', 'build'] as const) {
      const q = (await eye(page)).station(side);
      await page.touchscreen.tap(q.x, q.y);
      await expect(page.locator('.here')).toHaveText(t.strip.side[side], { timeout: 15_000 });
      await page.getByRole('button', { name: t.yard.leave, exact: true }).tap();
      await expect(page.locator('.yard-hud')).toBeVisible();
      await page.waitForTimeout(150);
    }
    const q = (await eye(page)).block(12, 4);
    await page.touchscreen.tap(q.x, q.y);
    await expect.poll(() => where(page), { timeout: 15_000 }).toEqual({ x: 12, y: 4 });
    await context.close();
  });
}

test('com o dedo apertado, ele segue a ponta', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 740, height: 360 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
  await openGame(page, officeDay({ offers: [], order: OPEN }));
  await page.getByRole('button', { name: ptBR.yard.leave, exact: true }).tap();
  await page.waitForTimeout(200);
  const cdp = await context.newCDPSession(page), at = await eye(page), a = at.block(12, 4), b = at.block(6, 4), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...p: { x: number; y: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p });
  await touch('touchStart', a);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 6, y: a.y }); await page.waitForTimeout(60); }
  await touch('touchEnd');
  await expect.poll(() => where(page), { timeout: 15_000 }).toEqual({ x: 6, y: 4 });
  await context.close();
});
