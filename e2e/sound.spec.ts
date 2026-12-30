import { expect, type Page, test } from '@playwright/test';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { begin, dismantle, fresh, mouse } from './bench.ts';
import { drag, layout, openGame, startGame, status } from './helpers.ts';

test.setTimeout(120_000);
test.use({ trace: 'off' }); // o desmonte são milhares de passos: o rastro fotografa a página em cada um

/** Conta o que o jogo manda tocar: laços soando agora e sons de uma vez. `quiet`: sem o fundo, que também é laço. */
async function listen(page: Page, quiet = true) {
  await page.addInitScript((quiet) => {
    const w = window as unknown as { loops: number; shots: number }, node = AudioBufferSourceNode.prototype, { start, stop } = node;
    [w.loops, w.shots] = [0, 0];
    // Conta o que o jogo manda tocar, e não o que a máquina toca: sem placa de som, como no CI, o Firefox deixa o contexto suspenso para sempre.
    Object.defineProperty(BaseAudioContext.prototype, 'state', { get: () => 'running' });
    node.start = function (...a: []) { if (this.loop) w.loops++; else if ((this.buffer?.length ?? 0) > 1) w.shots++; return start.apply(this, a); };
    node.stop = function (...a: []) { if (this.loop) w.loops--; return stop.apply(this, a); };
    if (quiet && !localStorage.getItem('scrapyard-0g:prefs')) localStorage.setItem('scrapyard-0g:prefs', JSON.stringify({ ambience: 0, music: 0 }));
  }, quiet);
}
const count = (page: Page) => page.evaluate(() => { const { loops, shots } = window as unknown as { loops: number; shots: number }; return { loops, shots }; });
const loops = (page: Page) => expect.poll(async () => (await count(page)).loops);

test('só a peça em foco soa, com os atributos dela; sair de cima cala', async ({ page }) => {
  await listen(page);
  await startGame(page);
  const at = await layout(page), cell = at.slot(2), empty = at.cell(8, 6);
  await page.mouse.move(cell.x, cell.y); // Célula: Energia, Temperatura e Radiação
  await loops(page).toBe(3);
  await page.mouse.move(at.slot(3).x, at.slot(3).y); // Empunhadura: Vibração e Fedor
  await loops(page).toBe(2);
  await page.mouse.move(empty.x, empty.y);
  await loops(page).toBe(0);
  const before = (await count(page)).shots;
  await drag(page, cell, at.cell(3, 3));
  expect((await count(page)).shots).toBeGreaterThanOrEqual(before + 2); // pegar e soltar
  await page.mouse.move(empty.x, empty.y);
  await loops(page).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Scrapyard 0G' })).toBeVisible();
  await loops(page).toBe(0);
});

test('peça tocada soa e depois se cala, mesmo com a etiqueta aberta', async ({ page }) => {
  await listen(page);
  await startGame(page);
  const at = await layout(page), cell = at.slot(2);
  await page.mouse.click(cell.x, cell.y);
  await page.mouse.move(at.cell(8, 6).x, at.cell(8, 6).y);
  await loops(page).toBe(3);
  await expect.poll(async () => (await count(page)).loops, { timeout: 9000 }).toBe(0);
  await expect(page.getByRole('region', { name: t.parts['peca.02'] })).toBeVisible();
});

test('desmontar um objeto inteiro faz os sons dos gestos e dos acontecimentos, e nada fica soando no fim', async ({ page }) => {
  await listen(page);
  await dismantle(page, 6, mouse(page));
  expect((await count(page)).shots).toBeGreaterThan(15);
  await page.mouse.move(5, 5);
  await page.clock.runFor(200);
  expect((await count(page)).loops).toBe(0);
});

test('volumes: começam ligados, mudam com o teclado, ficam no aparelho e valem depois de recarregar', async ({ page }) => {
  await listen(page, false);
  await openGame(page, fresh(1));
  await expect(status(page)).toHaveText('Solte o que prende cada peça.');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Opções' }).click();
  const level = (name: string) => page.getByRole('slider', { name });
  for (const [name, v] of [['Efeitos', '80'], ['Ambiente', '50'], ['Música', '40']]) await expect(level(name)).toHaveValue(v);
  await loops(page).toBe(1); // só o ar da estação
  expect((await level('Música').boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await level('Música').press('ArrowRight');
  await level('Efeitos').fill('0');
  await expect(page.getByRole('heading', { name: 'Vibração' })).toBeHidden(); // sem toque não há motor
  await page.getByRole('switch', { name: /Fios em alto contraste/ }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Opções' }).click();
  await expect(level('Música')).toHaveValue('45');
  await expect(level('Efeitos')).toHaveValue('0');
  await expect(page.getByRole('switch', { name: 'Fios em alto contraste: sim' })).toBeVisible();
});

test('sem AudioContext, o jogo segue mudo e sem erro', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { Object.assign(window, { AudioContext: class { constructor() { throw new Error('sem som'); } } }); });
  await begin(page, fresh(1));
  await page.keyboard.press('6');
  await expect(status(page)).toContainText('Chave');
  expect(errors).toEqual([]);
});
