// Só no Chromium: o Playwright não controla Service Worker, vários dedos nem densidade real nos outros.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type CDPSession, expect, test } from '@playwright/test';
import { preview } from 'vite';
import { expectCrisp, freeze, HINT, layout, place, revision, type Spot, startGame, status } from './helpers.ts';

test('abre sem internet logo depois da primeira visita, também com ?i=', async ({ page, context }) => {
  await startGame(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  for (const url of ['./?i=abc', './']) {
    await page.goto(url);
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await expect(status(page)).toHaveText(HINT);
  }
});

test('atualização: espera o clique, não troca se o save falhar, e recarrega uma vez só', async ({ page }, info) => {
  // O Playwright não consegue desviar o sw.js de uma atualização: publica uma cópia do build e troca os arquivos dela.
  const dist = info.outputPath('dist');
  cpSync('dist', dist, { recursive: true });
  const server = await preview({ build: { outDir: dist }, preview: { port: 0 }, logLevel: 'silent' });
  try {
    await startGame(page, undefined, server.resolvedUrls!.local[0]);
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
    await place(page, 2, 4, 3);
    await expect(page.getByRole('alert')).toContainText('A partida não foi salva.');
    await update.click();
    await expect(update).toBeEnabled();
    expect(loads).toBe(0);

    await page.evaluate(() => (window as unknown as { repair: () => void }).repair());
    await update.click();
    await expect(page).toHaveTitle('versão 2');
    await page.getByRole('button', { name: /^Continuar/ }).click();
    const { x, y } = (await layout(page)).cell(4, 3);
    await page.mouse.click(x, y);
    await expect(page.getByRole('region', { name: 'Célula de Plasma Vazando' })).toBeVisible();
    await expect(update).toBeHidden();
    expect(loads).toBe(1);
  } finally {
    await server.close();
  }
});

const PHONES = [['em pé', 360, 740, 3], ['deitado', 740, 360, 3], ['720p em pé, no navegador', 360, 560, 2], ['deitado, no navegador', 800, 280, 3]] as const;
for (const [name, width, height, deviceScaleFactor] of PHONES) {
  test(`celular ${name}: arrasta com um dedo, gira com o outro, solda e passa fita`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'pt-BR' });
    const page = await context.newPage();
    await startGame(page);
    await freeze(page);
    const cdp: CDPSession = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: Spot[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
    const at = await layout(page), carry = async (from: Spot, to: Spot) => { await touch('touchStart', from); await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }); await page.clock.runFor(200); await touch('touchMove', at.under(to)); await touch('touchEnd'); };
    expect(at.rows).toBeGreaterThanOrEqual(2);

    // A peça 2 vai para a última linha, a que fica mais perto do dedo; girar é com o outro polegar.
    const from = at.slot(2), mid = at.cell(5, 4), to = at.under(at.cell(7, 6));
    await touch('touchStart', from);
    await touch('touchMove', mid);
    const turn = page.getByRole('button', { name: 'Girar' });
    await expect(turn).toBeVisible();
    const b = (await turn.boundingBox())!, thumb = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await touch('touchStart', mid, thumb);
    await touch('touchMove', mid);
    await page.clock.runFor(200);
    await touch('touchMove', to);
    await touch('touchEnd');
    await expect(status(page)).toHaveText('Célula de Plasma Vazando: coluna 7, linha 6, girada 90°.');

    await carry(at.slot(4), at.cell(3, 3));
    await carry(at.slot(11), at.cell(4, 3));
    await expect(status(page)).toHaveText('Estabilizador de Estase Prismático: coluna 4, linha 3, sem giro.');
    await page.getByRole('button', { name: 'Maçarico' }).tap();
    const line = (k: number) => at.under(at.bench(3, 2 + k));
    await page.evaluate(() => { let n = 0; addEventListener('pointermove', () => Object.assign(window, { moves: ++n }), true); });
    await touch('touchStart', line(0));
    for (let k = 1; k <= 20; k++) {
      await page.clock.runFor(50);
      await touch('touchMove', line(k / 20));
      // O navegador entrega o movimento só no quadro seguinte: sem esperar, dois passos cairiam na mesma hora do relógio parado.
      await expect.poll(() => page.evaluate(() => (window as unknown as { moves: number }).moves), { intervals: [10] }).toBe(k);
    }
    await touch('touchEnd');
    await expect(status(page)).toHaveText('Junta: solda limpa.');

    // Nos dois lados, com o leque de inspeção e as ponteiras abertos: tudo com 48 px e dentro da tela, e nada por cima da bancada.
    const check = async () => {
      const bad = await page.evaluate(() => {
        const bench = document.querySelector('.bench')!.getBoundingClientRect();
        return [...document.querySelectorAll('.hud button')].map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ r }) => r.width).filter(({ e, r }) =>
          Math.min(r.width, r.height) < 48 || r.x < 0 || r.y < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || (r.x < bench.right - 1 && r.right > bench.x + 1 && r.y < bench.bottom - 1 && r.bottom > bench.y + 1 && !e.closest('.chooser')),
        ).map(({ e, r }) => `${e.getAttribute('aria-label') ?? e.textContent} ${[r.x, r.y, r.width, r.height].map(Math.round)}`);
      });
      expect(bad).toEqual([]);
    };
    await check();
    await page.getByRole('button', { name: 'Inspecionar' }).tap();
    await expect(page.getByRole('button', { name: 'Termômetro' })).toBeVisible();
    await check();
    await page.getByRole('button', { name: 'Termômetro' }).tap();
    await expect(page.getByRole('button', { name: 'Termômetro' })).toBeHidden(); // escolheu, o leque fecha
    await page.getByRole('button', { name: 'Virar a bancada: Desmontar' }).tap();
    await page.getByRole('button', { name: /Pistola/ }).tap();
    await page.getByRole('button', { name: 'Chave' }).tap();
    await expect(page.getByRole('button', { name: 'Ponteira tri-lobada' })).toBeVisible();
    await check();
    await context.close();
  });
}

test('tela de 240 px lógicos: arrastar o vazio traz a borda da bancada para dentro', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 560 }, deviceScaleFactor: 2, locale: 'pt-BR' }), page = await context.newPage();
  await startGame(page);
  const at = await layout(page), a = at.cell(4, 1);
  expect(at.bench(0, 0).x).toBeLessThan(0);
  await place(page, 2, 1, 3);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 100, a.y, { steps: 5 });
  await page.mouse.up();
  await page.mouse.click(6, at.cell(1, 3).y); // antes, este ponto era o meio da peça; agora é a beirada dela
  await page.keyboard.press('ArrowRight');
  await expect(status(page)).toHaveText('Célula de Plasma Vazando: coluna 2, linha 3, sem giro.');
  await context.close();
});

test('virar o celular com a peça na mão: ela não se perde', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR' }), page = await context.newPage();
  await startGame(page);
  const cdp = await context.newCDPSession(page), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: Spot[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
  const before = await layout(page);
  await touch('touchStart', before.slot(2));
  await touch('touchMove', before.cell(4, 4));
  await page.setViewportSize({ width: 740, height: 360 });
  await expect.poll(async () => (await layout(page)).height).toBe(360);
  const at = await layout(page);
  await page.waitForTimeout(150); // a peça termina de subir
  await touch('touchMove', at.under(at.cell(2, 2)));
  await touch('touchEnd');
  await expect(status(page)).toHaveText('Célula de Plasma Vazando: coluna 2, linha 2, sem giro.');
  await context.close();
});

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
