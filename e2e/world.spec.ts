// O pátio: andar por teclado, por clique e pela lista; abrir e sair de cada estação; o sino e a chegada do cliente.
import { expect, type Page, test } from '@playwright/test';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { busyDay } from './counter.ts';
import { layout, openGame, resize, startGame, status, walkTo } from './helpers.ts';
import { eye, where } from './world.ts';

const SIDES = ['strip', 'build', 'counter', 'office'] as const;
const here = (page: Page) => page.locator('.here');
/** Partida nova, sem guia, no pátio. */
async function newGame(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  const guide = page.getByRole('switch', { name: 'Com guia: sim' });
  await guide.click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page.locator('.yard-hud')).toBeVisible();
}
const hold = async (page: Page, key: string, until: () => Promise<boolean>) => { await page.keyboard.down(key); await expect.poll(until, { timeout: 15_000, intervals: [30] }).toBe(true); await page.keyboard.up(key); };

test('teclado: começa na porta, entra, bate na parede, abre com E e sai com Esc', async ({ page }) => {
  await newGame(page);
  expect(await where(page)).toEqual({ x: 9, y: 10 });
  await hold(page, 'ArrowUp', async () => (await where(page)).y === 7);
  // O balcão barra: insistir não atravessa.
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await page.keyboard.up('w');
  expect((await where(page)).y).toBe(7);
  await hold(page, 'd', async () => (await where(page)).x >= 13);
  await hold(page, 'ArrowUp', async () => (await where(page)).y === 6);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('e');
  await expect(here(page)).toHaveText(t.strip.side.build);
  const before = await status(page).textContent();
  expect(before).toBe(t.game.hint);
  await page.keyboard.press('Escape');
  await expect(page.locator('.yard-hud')).toBeVisible();
  expect((await where(page)).y).toBe(6); // continua na frente da bancada
});

test('mouse: clicar no chão anda até lá, e clicar na estação anda e já abre', async ({ page }) => {
  await newGame(page);
  const a = (await eye(page)).block(12, 11);
  await page.mouse.click(a.x, a.y);
  await expect.poll(() => where(page)).toEqual({ x: 12, y: 11 });
  await page.waitForTimeout(700); // a câmera termina de chegar
  const b = (await eye(page)).block(9, 8);
  await page.mouse.click(b.x, b.y);
  await expect.poll(() => where(page)).toEqual({ x: 9, y: 8 });
  await page.waitForTimeout(900);
  for (const side of SIDES) {
    const q = (await eye(page)).station(side);
    await page.mouse.click(q.x, q.y);
    await expect(here(page)).toHaveText(t.strip.side[side], { timeout: 15_000 });
    await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
    await expect(page.locator('.yard-hud')).toBeVisible();
    await page.waitForTimeout(100);
  }
});

test('a lista leva a cada estação, e o que ainda não funciona diz o que é', async ({ page }) => {
  await newGame(page);
  for (const side of SIDES) { await walkTo(page, side); await expect(here(page)).toHaveText(t.strip.side[side]); }
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await page.waitForTimeout(200);
  for (const id of ['board'] as const) {
    const q = (await eye(page)).station(id);
    await page.mouse.click(q.x, q.y);
    await expect(status(page)).toHaveText(t.yard.says[id], { timeout: 15_000 });
  }
});

test('o sino chama quem espera na doca; ele vem andando, e o Balcão abre quando chega', async ({ page }) => {
  await openGame(page, busyDay());
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await expect(page.getByText(t.yard.waiting(3))).toBeVisible();
  await page.getByRole('button', { name: t.counter.bell }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(t.yard.waiting(3))).toBeHidden({ timeout: 15_000 }); // tocou: ele já é o cliente
  await expect(here(page)).toHaveCount(0); // mas ainda vem vindo
  await expect(page.getByRole('region', { name: t.clients.novato.name })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await page.getByRole('button', { name: t.counter.bell }).focus();
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(t.yard.busy, { timeout: 15_000 });
});

test('abrir o Balcão com ele a caminho já o atende; e com movimento reduzido ele aparece direto', async ({ page }) => {
  await openGame(page, busyDay());
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await page.getByRole('button', { name: t.counter.bell }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(t.yard.waiting(3))).toBeHidden({ timeout: 15_000 });
  await walkTo(page, 'counter');
  await expect(page.getByRole('region', { name: t.clients.novato.name })).toBeVisible();
  await page.getByRole('button', { name: t.counter.refuse }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await page.getByRole('button', { name: t.counter.bell }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: t.clients.contrabandista.name })).toBeVisible({ timeout: 15_000 });
});

test('girar no meio de uma barganha: o aviso tapa tudo, e de volta nada mudou', async ({ page }) => {
  await openGame(page, busyDay());
  await walkTo(page, 'bell');
  await resize(page, 740, 360);
  const rookie = page.getByRole('region', { name: t.clients.novato.name }), { x, y } = (await layout(page)).slot(2);
  await page.mouse.click(x, y);
  for (let i = 0; i < 4; i++) await rookie.getByRole('button', { name: t.counter.more }).click();
  const offer = await rookie.getByLabel(t.counter.you).textContent();
  await resize(page, 360, 740);
  await expect(page.locator('.turn')).toBeVisible();
  const top = await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.turn'));
  expect(top).toBe(true);
  await resize(page, 740, 360);
  await expect(page.locator('.turn')).toBeHidden();
  await expect(rookie.getByLabel(t.counter.you)).toHaveText(offer!);
  await expect(rookie).toContainText(t.parts['peca.05']);
  await expect(rookie).toContainText(t.counter.round(1, 3));
});

test('no pátio a bancada escondida não desenha, e volta com a ferramenta e a peça como estavam', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { bench: number }, draw = CanvasRenderingContext2D.prototype.fillRect;
    w.bench = 0;
    CanvasRenderingContext2D.prototype.fillRect = function (...a) { if (this.canvas.classList.contains('bench-canvas')) w.bench++; draw.apply(this, a); };
  });
  await startGame(page);
  await page.keyboard.press('8');
  await expect(page.getByRole('button', { name: 'Maçarico' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: t.yard.leave, exact: true }).click();
  await expect(page.locator('.yard-hud')).toBeVisible();
  const count = () => page.evaluate(() => (window as unknown as { bench: number }).bench), before = await count();
  await hold(page, 'ArrowLeft', async () => (await where(page)).x <= 12);
  expect(await count()).toBe(before);
  await walkTo(page, 'build');
  await expect(page.getByRole('button', { name: 'Maçarico' })).toHaveAttribute('aria-pressed', 'true');
});
