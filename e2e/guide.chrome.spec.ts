// Só no Chromium: o Playwright não controla o dedo nos outros.
import { expect, test } from '@playwright/test';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { begin, finger, fresh } from './bench.ts';
import { card, expectClear, newGuided, walkGuide } from './guide.ts';

test.setTimeout(120_000);
test.use({ trace: 'off' });
/** Os celulares de chrome.spec.ts. O cartão não pode tapar nada em nenhum deles, também no zoom e no laudo. */
for (const [width, height, deviceScaleFactor] of [[360, 740, 3], [740, 360, 3], [360, 560, 2], [800, 280, 3]] as const) {
  test(`guia com o dedo em ${width}×${height}, errando cada gesto uma vez`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
    await newGuided(page);
    await walkGuide(page, await finger(page), { check: true });
    await context.close();
  });
}
test('guia com o dedo em Segurar: as frases mudam, e o corte não amplia', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('scrapyard-0g:hold', '1'));
  await newGuided(page);
  await walkGuide(page, await finger(page), { wrong: false, check: true, hold: true });
  await context.close();
});
test('lições nos 4 celulares: o cartão cabe, com a ferramenta e com o leque abertos', async ({ browser }) => {
  for (const [width, height, deviceScaleFactor] of [[360, 740, 3], [740, 360, 3], [360, 560, 2], [800, 280, 3]] as const) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
    await begin(page, fresh(2));
    await expect(card(page)).toContainText(t.guide.lessons.inspect);
    await expectClear(page, `${width}×${height}`);
    await page.getByRole('button', { name: 'Inspecionar' }).tap();
    await expect(page.getByRole('button', { name: 'Termômetro' })).toBeVisible();
    await expectClear(page, `${width}×${height}, leque`);
    await page.getByRole('button', { name: 'Chave' }).tap();
    await expect(card(page)).toContainText(t.guide.lessons.valve);
    await expectClear(page, `${width}×${height}, ponteiras`);
    await context.close();
  }
});
