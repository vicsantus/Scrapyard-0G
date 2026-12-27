// Só no Chromium: o Playwright não controla Service Worker, vários dedos nem densidade real nos outros.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type CDPSession, expect, test } from '@playwright/test';
import { preview } from 'vite';
import { block, cell, expectCrisp, revision, START, startGame } from './helpers.ts';

test('abre sem internet logo depois da primeira visita, também com ?i=', async ({ page, context }) => {
  await startGame(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  for (const url of ['./?i=abc', './']) {
    await page.goto(url);
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await expect(block(page)).toHaveText(START);
  }
});

test('atualização: espera o clique, não troca se o save falhar, e recarrega uma vez só', async ({ page }, info) => {
  // O Playwright não consegue desviar o sw.js de uma atualização: publica uma cópia do build e troca os arquivos dela.
  const dist = info.outputPath('dist');
  cpSync('dist', dist, { recursive: true });
  const server = await preview({ build: { outDir: dist }, preview: { port: 0 }, logLevel: 'silent' });
  try {
    await page.goto(server.resolvedUrls!.local[0]);
    await page.getByRole('button', { name: 'Novo jogo' }).click();
    await page.getByRole('button', { name: 'Começar' }).click();
    await page.evaluate(() => navigator.serviceWorker.ready);
    const edit = (file: string, from: RegExp, to: string) => {
      const text = readFileSync(join(dist, file), 'utf8');
      expect(text).toMatch(from);
      writeFileSync(join(dist, file), text.replace(from, to));
    };
    edit('index.html', /<title>.*<\/title>/, '<title>versão 2</title>');
    edit('sw.js', /(url:"index\.html",revision:")\w+/, '$1versao2');
    await page.reload();
    await expect(page).toHaveTitle('Scrapyard 0G'); // a versão velha continua até o clique
    await page.getByRole('button', { name: /^Continuar/ }).click();
    const update = page.getByRole('button', { name: 'Salvar e atualizar' });
    await expect(update).toBeVisible();

    let loads = 0;
    page.on('load', () => loads++);
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function () { return this.transaction.abort(), undefined as never; };
      Object.assign(window, { repair: () => (IDBObjectStore.prototype.put = put) });
    });
    await page.keyboard.press('r');
    await expect(page.getByRole('alert')).toContainText('A partida não foi salva.');
    await update.click();
    await expect(update).toBeEnabled();
    expect(loads).toBe(0);

    await page.evaluate(() => (window as unknown as { repair: () => void }).repair());
    await update.click();
    await expect(page).toHaveTitle('versão 2');
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await expect(block(page)).toHaveText('Bloco de teste na coluna 4, linha 3, girado 90°.');
    await expect(update).toBeHidden();
    expect(loads).toBe(1);
  } finally {
    await server.close();
  }
});

for (const [name, width, height] of [['em pé', 360, 740], ['deitado', 740, 360]] as const) {
  test(`celular ${name}: arrasta com um dedo e gira com o outro`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' });
    const page = await context.newPage();
    await startGame(page);
    const cdp: CDPSession = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: { x: number; y: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
    const from = await cell(page, 4, 3), mid = await cell(page, 5, 4), to = await cell(page, 7, 6);
    const b = (await page.getByRole('button', { name: 'Girar' }).boundingBox())!, thumb = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(48);
    await touch('touchStart', from);
    await touch('touchMove', mid);
    await touch('touchStart', mid, thumb);
    await touch('touchMove', mid); // o ponto que falta na lista é o dedo que saiu
    await touch('touchMove', to);
    await touch('touchEnd');
    await expect(block(page)).toHaveText('Bloco de teste na coluna 7, linha 6, girado 90°.');
    await expect.poll(() => revision(page)).toBeGreaterThan(1);
    await context.close();
  });
}

for (const dpr of [2.625, 1.5]) {
  test(`pixel nítido com densidade real de ${dpr}`, async ({ playwright, baseURL }, info) => {
    const { channel } = info.project.use;
    const browser = await playwright.chromium.launch({ channel, args: [`--force-device-scale-factor=${dpr}`, '--window-size=1112,776'] });
    const page = await (await browser.newContext({ viewport: null, deviceScaleFactor: undefined, baseURL, locale: 'pt-BR' })).newPage();
    await startGame(page);
    await expectCrisp(page);
    await browser.close();
  });
}
