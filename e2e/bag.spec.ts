// A sucata do pátio, a mochila e a estação Prateleira.
import { expect, type Page, test } from '@playwright/test';
import { SCRAP_SPOTS } from '../src/engine/content/yard.ts';
import { whole } from '../src/engine/content/objects.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { receive } from '../src/engine/sim/worldState.ts';
import type { GameState, Scrap } from '../src/engine/types/schema.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { RACK, RACK_SIZE } from '../src/ui/canvas/workbenchRenderer.ts';
import { stocked } from '../test/helpers.ts';
import { layout, openGame, resume, status, walkTo } from './helpers.ts';
import { eye, where } from './world.ts';

const PIPE = { ...newPart('peca.01', ''), valor_base: 30, defeitos: ['RISCO_LIXA' as const] };
const scrap: Scrap[] = [{ spot: 1, day: 1, peca: PIPE }, { spot: 4, day: 1, object: { ...whole(1, 1), marks: [{ part: 'peca.01', defect: 'RISCO_CORTE' }] } }];
const game = (more: Partial<GameState> = {}): GameState => ({ ...stocked('teste', 'Oficina 1', 12345), queue: [], day: 2, opened: 1, scrap, ...more });
const leave = (page: Page) => page.getByRole('button', { name: t.yard.leave, exact: true }).click();
const gather = async (page: Page) => { await page.getByRole('button', { name: t.yard.gather }).focus(); await page.keyboard.press('Enter'); };
/** O meio de uma vaga da estante, contando de 1. */
async function rack(page: Page, n: number) {
  const { bench, unit } = await layout(page), { x, y } = bench(0, 0), i = (n - 1) % RACK_SIZE;
  return { x: x + (14 + ((i % RACK.cols) + 0.5) * RACK.slot) * unit, y: y + (1 + (Math.floor(i / RACK.cols) + 0.5) * RACK.slot) * unit };
}
const count = (page: Page) => page.locator('.count');

test('clicar na sucata anda até ela e a põe na mochila; o objeto vai para o Desmontador, e recarregar não a traz de volta', async ({ page }) => {
  await openGame(page, game());
  await leave(page);
  // Perto o bastante para a peça estar à vista.
  await gather(page);
  await expect(status(page)).toHaveText(t.yard.took(t.parts['peca.01']), { timeout: 15_000 });
  expect(await where(page)).toEqual(SCRAP_SPOTS[1]);
  const { x, y } = (await eye(page)).block(SCRAP_SPOTS[4].x, SCRAP_SPOTS[4].y);
  await page.mouse.click(x, y);
  await expect(status(page)).toHaveText(t.yard.hauled(t.objects[1]), { timeout: 15_000 });
  await expect(page.getByRole('button', { name: t.yard.gather })).toHaveCount(0); // o chão ficou vazio
  await page.waitForTimeout(300);
  await page.reload();
  await resume(page);
  await expect(count(page)).toHaveText(t.game.bag(25, 36));
  await walkTo(page, 'strip');
  await expect(page.getByRole('button', { name: t.yard.wrecked(t.objects[1]) })).toBeVisible();
});

test('andar com o teclado até a sucata, e E pega', async ({ page }) => {
  await openGame(page, game({ scrap: [{ spot: 0, day: 1, peca: PIPE }] }));
  await leave(page);
  // Da Bancada até a porta da direita, e de lá até o lugar 0.
  for (const [key, there] of [['ArrowDown', (p: { y: number }) => p.y >= 6], ['ArrowRight', (p: { x: number }) => p.x >= 15], ['ArrowUp', (p: { y: number }) => p.y <= 5], ['ArrowRight', (p: { x: number }) => p.x >= 20]] as const) {
    // Toques curtos: com a tecla presa, numa máquina lenta ele passaria da porta antes de o teste ver.
    for (let n = 0; n < 200 && !there(await where(page)); n++) await page.keyboard.press(key, { delay: 60 });
    expect(there(await where(page)), key).toBe(true);
  }
  await page.keyboard.press('e');
  await expect(status(page)).toHaveText(t.yard.took(t.parts['peca.01']));
});

test('mochila cheia: a sucata fica no chão, com aviso; guardar tudo abre espaço, e ela vem', async ({ page }) => {
  let full = game({ scrap: [scrap[0]] });
  while (full.stock.length < 36) full = receive(full, newPart('peca.12', `p${full.nextId}`));
  await openGame(page, full);
  await leave(page);
  await gather(page);
  await expect(status(page)).toHaveText(t.game.full, { timeout: 15_000 });
  await walkTo(page, 'shelf');
  await expect(count(page)).toHaveText(t.game.bag(36, 36));
  await page.getByRole('button', { name: t.game.stow }).click();
  await expect(status(page)).toHaveText(t.game.stowed);
  await expect(count(page)).toHaveText(t.game.bag(0, 36));
  await expect(page.locator('.leaf')).toHaveText('1/2'); // 36 peças, 30 por tela
  await leave(page);
  await gather(page);
  await expect(status(page)).toHaveText(t.yard.took(t.parts['peca.01']), { timeout: 15_000 });
});

test('na estante, o toque passa a peça; segurar abre a etiqueta com o pino, e a peça com pino fica em "Guardar tudo"', async ({ page }) => {
  await openGame(page, game({ scrap: [] }));
  await walkTo(page, 'shelf');
  const at = await layout(page), cell = at.slot(2), name = t.parts['peca.02'];
  await page.mouse.click(cell.x, cell.y);
  await expect(status(page)).toHaveText(t.game.shelved(name));
  await expect(count(page)).toHaveText(t.game.bag(23, 36));
  const back = await rack(page, 1);
  await page.mouse.click(back.x, back.y);
  await expect(status(page)).toHaveText(t.game.bagged(name));
  await page.mouse.move(cell.x, cell.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.getByRole('button', { name: t.tag.pin }).click();
  await expect(status(page)).toHaveText(t.game.pinned(name));
  await page.getByRole('button', { name: t.game.stow }).click();
  await expect(count(page)).toHaveText(t.game.bag(1, 36));
  // Arrastar escolhe a vaga.
  const from = await rack(page, 1), to = at.slot(10);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(count(page)).toHaveText(t.game.bag(2, 36));
  // As outras estações só veem a mochila: o que está na prateleira não se leva à bancada.
  await walkTo(page, 'build');
  await page.mouse.click(at.slot(10).x, at.slot(10).y);
  await expect(page.getByRole('region', { name: t.parts['peca.01'] })).toBeVisible();
  await expect(count(page)).toHaveText(t.game.bag(2, 36));
});
