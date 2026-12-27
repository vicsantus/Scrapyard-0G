import { expect, test } from '@playwright/test';
import { block, cell, expectCrisp, revision, START, startGame } from './helpers.ts';

test('o sorteio deste navegador bate com a tabela', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Opções' }).click();
  await expect(page.locator('dl > div', { hasText: 'Sorteio igual' }).locator('dd')).toHaveText('sim');
});

test('arrastar, girar com o botão direito e recarregar: o bloco fica onde estava', async ({ page }) => {
  await startGame(page, 'Oficina da Lua');
  const from = await cell(page, 4, 3), to = await cell(page, 7, 5);
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.mouse.up();
  await expect(block(page)).toHaveText('Bloco de teste na coluna 7, linha 5, girado 90°.');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('r');
  const now = 'Bloco de teste na coluna 6, linha 5, girado 180°.';
  await expect(block(page)).toHaveText(now);
  await expect.poll(() => revision(page)).toBeGreaterThan(1);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar: Oficina da Lua' }).click();
  await expect(block(page)).toHaveText(now);
});

test('soltar fora da bancada e Esc com o bloco na mão devolvem à origem; Esc de novo abre e fecha o menu', async ({ page }) => {
  await startGame(page);
  const from = await cell(page, 4, 3), out = await cell(page, 0, 3), to = await cell(page, 6, 3);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(out.x, out.y);
  await page.mouse.up();
  await expect(block(page)).toHaveText(START);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(block(page)).toHaveText(START);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Scrapyard 0G' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(block(page)).toHaveText(START);
});

test('a cópia mais nova estragada: abre a outra e avisa', async ({ page }) => {
  await startGame(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => revision(page)).toBe(2);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const store = db.transaction('saves', 'readwrite').objectStore('saves'), keys = store.getAllKeys(), all = store.getAll();
    await new Promise<void>((done) => {
      all.onsuccess = () => {
        const i = all.result.findIndex((e) => e.revision === 2), bad = all.result[i];
        bad.payload.testBlock.x = 0;
        store.put(bad, keys.result[i]).onsuccess = () => done();
      };
    });
    db.close();
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(page.getByRole('alert')).toContainText('danificada');
  await expect(block(page)).toHaveText(START);
});

test('backup: o código entra em outro aparelho, e por cima da mesma partida pede confirmação', async ({ page, browser }) => {
  await startGame(page, 'Órbita & Cia');
  await page.keyboard.press('ArrowRight');
  const moved = 'Bloco de teste na coluna 5, linha 3, sem giro.';
  await expect(block(page)).toHaveText(moved);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Backup' }).click();
  await page.getByRole('button', { name: 'Copiar código' }).click();
  const code = await page.getByLabel('Código de Órbita & Cia').inputValue();
  expect(code).toMatch(/^S0G1-/);

  const other = await browser.newContext({ locale: 'pt-BR' }), there = await other.newPage();
  await there.goto('./');
  await there.getByRole('button', { name: 'Backup' }).click();
  await there.getByLabel('Ou cole o código aqui').fill(code.slice(0, -9));
  await there.getByRole('button', { name: 'Importar' }).click();
  await expect(there.getByRole('alert')).toContainText('não é um backup');
  await there.getByLabel('Ou cole o código aqui').fill(code);
  await there.getByRole('button', { name: 'Importar' }).click();
  await expect(there.getByText('Órbita & Cia está neste aparelho.')).toBeVisible();
  await there.getByRole('button', { name: 'Voltar' }).click();
  await there.getByRole('button', { name: 'Continuar: Órbita & Cia' }).click();
  await expect(block(there)).toHaveText(moved);

  await there.keyboard.press('ArrowRight');
  await there.keyboard.press('Escape');
  await there.getByRole('button', { name: 'Backup' }).click();
  await there.getByLabel('Ou cole o código aqui').fill(code);
  await there.getByRole('button', { name: 'Importar' }).click();
  await expect(there.getByRole('dialog')).toContainText('No backup: Órbita & Cia · Dia 1');
  await there.getByRole('button', { name: 'Trocar' }).click();
  await expect(there.getByText('Órbita & Cia está neste aparelho.')).toBeVisible();
  await there.keyboard.press('Escape');
  await there.getByRole('button', { name: /^Continuar/ }).click();
  await expect(block(there)).toHaveText(moved);
  await other.close();
});

test('backup em arquivo vai e volta', async ({ page }) => {
  await startGame(page, 'São João');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Backup' }).click();
  await expect(page.getByText('Nunca saiu deste aparelho')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar arquivo' }).click()]);
  expect(file.suggestedFilename()).toBe('scrapyard-0g-sao-joao.json');
  await expect(page.getByText(/^Último backup/)).toBeVisible();
  const path = await file.path();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Carregar' }).click();
  await page.getByRole('button', { name: 'Apagar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Apagar' }).click();
  await expect(page.getByText('Nenhuma partida neste aparelho.')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Backup' }).click();
  await page.getByLabel('Escolher arquivo').setInputFiles(path);
  await expect(page.getByText('São João está neste aparelho.')).toBeVisible();
});

test('trocar o idioma no meio da partida muda tudo e não perde nada', async ({ page }) => {
  await startGame(page);
  await page.keyboard.press('r');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Continue: Oficina 1' }).click();
  await expect(block(page)).toHaveText('Test block in column 4, row 3, rotated 90°.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Backups' }).click();
  expect(await page.locator('main').innerText()).not.toMatch(/[ãçõáéíóú]/i); // nada em português, nem do navegador
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByLabel('Workshop name')).toHaveValue('Workshop 1');
});

test('digitar R no nome não gira nada, e o nome sugerido não repete', async ({ page }) => {
  await startGame(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  await expect(page.getByLabel('Nome da oficina')).toHaveValue('Oficina 2');
  await page.getByLabel('Nome da oficina').fill('');
  await expect(page.getByRole('button', { name: 'Começar' })).toBeDisabled();
  await page.getByLabel('Nome da oficina').pressSequentially('rR');
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(block(page)).toHaveText(START);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Carregar' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('segunda aba espera a primeira fechar e abre com o save dela', async ({ page, context }) => {
  await startGame(page);
  const second = await context.newPage();
  await second.goto('./');
  await expect(second.getByRole('alert')).toContainText('já está aberto em outra aba');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => revision(page)).toBe(2);
  await page.close();
  await second.getByRole('button', { name: /^Continuar/ }).click();
  await expect(block(second)).toHaveText('Bloco de teste na coluna 4, linha 4, sem giro.');
});

// Medidas que dão pixel físico inteiro, como em toda tela real: 412 × 2.625 teria meia coluna na borda.
const SCREENS: [string, number, number, number][] = [
  ['720p', 1280, 720, 1], ['1080p', 1920, 1080, 1], ['1440p', 2560, 1440, 1], ['4K', 3840, 2160, 1], ['4K a 150%', 2560, 1440, 1.5],
  ['janela qualquer', 1111, 777, 1], ['iPhone em pé', 393, 852, 3], ['iPhone deitado', 852, 393, 3],
  ['Android em pé', 360, 800, 3], ['Android deitado', 800, 360, 3], ['Android 2.625 em pé', 408, 912, 2.625], ['Android 2.625 deitado', 912, 408, 2.625],
];
for (const [name, width, height, deviceScaleFactor] of SCREENS) {
  test(`pixel nítido: ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, locale: 'pt-BR' }), page = await context.newPage();
    await startGame(page);
    if (name === 'janela qualquer') await page.setViewportSize({ width: 1003, height: 701 });
    await expectCrisp(page);
    await context.close();
  });
}
