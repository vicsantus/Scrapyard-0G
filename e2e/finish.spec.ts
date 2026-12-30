import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fromText } from '../src/persistence/backup/portableExport.ts';
import { begin, fresh } from './bench.ts';
import { expectCrisp, openGame, status } from './helpers.ts';

test('a tela fica acesa só com a partida aberta', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { locks: number; asked: number; answered: number };
    [w.locks, w.asked, w.answered] = [0, 0, 0];
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { w.asked++; await new Promise((r) => setTimeout(r, 30)); w.answered++; w.locks++; const lock = { released: false, release: async () => { if (!lock.released) w.locks--; lock.released = true; } }; return lock; } } });
  });
  const locks = expect.poll(() => page.evaluate(() => (window as unknown as { locks: number }).locks));
  await openGame(page, fresh(1));
  await locks.toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Scrapyard 0G' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { locks: number }).locks)).toBe(0);
  // Entra e sai antes de o aparelho responder: a trava não pode sobrar no menu.
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Scrapyard 0G' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => { const w = window as unknown as { locks: number; asked: number; answered: number }; return [w.asked >= 2, w.asked - w.answered, w.locks]; })).toEqual([true, 0, 0]);
});

test('fios em alto contraste: pixel nítido, só com cores da paleta', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('scrapyard-0g:prefs', JSON.stringify({ contrast: true })));
  await begin(page, fresh(4));
  await page.clock.runFor(200);
  await expectCrisp(page);
});

// Densidade 1: sem placa de vídeo, em densidade 2 o WebKit do CI desenha poucos quadros, e o medidor não teria o que dizer.
test.describe('medidor', () => {
  test.use({ deviceScaleFactor: 1 });
  test('12 peças ligadas: a medida de quadros aparece em Opções', async ({ page }) => {
    const { game } = await fromText(readFileSync('docs/etapas/etapa6/doze-pecas.json', 'utf8'));
    await openGame(page, game);
    await expect(status(page)).toBeVisible();
    await page.getByRole('button', { name: 'Ligar' }).click();
    await expect(page.getByRole('dialog', { name: 'Laudo' })).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Opções' }).click();
    await expect(page.getByText(/^\d+ \([\d,]+ ms cada\)$/)).toBeVisible();
  });
});
