import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { drag, expectCrisp, freeze, HINT, layout, place, revision, startGame, status, stroke } from './helpers.ts';

const CANO = 'Cano Colimador Rachado', CELULA = 'Célula de Plasma Vazando';
const tag = (page: Page, name: string) => page.getByRole('region', { name });
/** Toca na casa e confere, pela etiqueta, que peça está lá. */
async function expectPart(page: Page, name: string, col: number, row: number) {
  const { x, y } = (await layout(page)).cell(col, row);
  await page.mouse.click(x, y);
  await expect(tag(page, name)).toBeVisible();
  await page.keyboard.press('Escape');
}

test('o sorteio deste navegador bate com a tabela', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Opções' }).click();
  await expect(page.locator('dl > div', { hasText: 'Sorteio igual' }).locator('dd')).toHaveText('sim');
});

test('levar à bancada, girar com o botão direito e recarregar: a peça fica onde estava', async ({ page }) => {
  await startGame(page, 'Oficina da Lua');
  const at = await layout(page), from = at.slot(1), to = at.bench(6.5, 4);
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.mouse.up();
  await expect(status(page)).toHaveText(`${CANO}: coluna 7, linha 4, girada 90°.`);
  await page.mouse.click(to.x, to.y);
  await page.keyboard.press('ArrowLeft');
  await expect(status(page)).toHaveText(`${CANO}: coluna 6, linha 4, girada 90°.`);
  await expect.poll(() => revision(page)).toBeGreaterThan(2);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar: Oficina da Lua' }).click();
  await expectPart(page, CANO, 6, 5);
  await expectPart(page, CANO, 6, 4);
});

test('soltar fora da bancada e Esc com a peça na mão devolvem à origem; Esc de novo abre e fecha o menu', async ({ page }) => {
  await startGame(page);
  await place(page, 1, 3, 3);
  const said = `${CANO}: coluna 3, linha 3, sem giro.`, at = await layout(page), from = at.cell(3, 3), out = at.bench(3, -0.5), to = at.cell(6, 3);
  await expect(status(page)).toHaveText(said);
  await drag(page, from, out);
  await expect(status(page)).toHaveText('Aí não cabe.');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expectPart(page, CANO, 3, 3);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Scrapyard 0G' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expectPart(page, CANO, 3, 3);
});

test('soldar em bom ritmo, soldar mal, passar fita e arrancar', async ({ page }) => {
  await startGame(page);
  await freeze(page);
  await place(page, 2, 3, 3);
  await place(page, 4, 4, 3);
  await place(page, 11, 5, 3);
  const at = await layout(page);
  await page.getByRole('button', { name: 'Maçarico' }).click();
  await stroke(page, at.bench(3, 2), at.bench(3, 3), 1000);
  await expect(status(page)).toHaveText('Junta: solda limpa.');
  await stroke(page, at.bench(4, 2), at.bench(4, 3), 200);
  await expect(status(page)).toHaveText('Junta: solda torta.');
  await page.keyboard.press('Escape'); // volta à mão
  const middle = at.cell(4, 3);
  await page.mouse.click(middle.x, middle.y);
  await page.getByRole('button', { name: 'Arrancar (2 soldas deixam marca)' }).click();
  await expect(status(page)).toHaveText('Arrancada: 2 soldas desfeitas deixaram marca.');
  await page.mouse.click(middle.x, middle.y);
  await expect(tag(page, 'Bobina de Gatilho Magnético')).toContainText('Solda torta ×2');
  await page.keyboard.press('Escape');
  await page.keyboard.press('9');
  const joint = at.bench(3, 2.5);
  await page.mouse.click(joint.x, joint.y);
  await expect(status(page)).toHaveText('Junta: gambiarra.');
  await page.mouse.click(joint.x, joint.y);
  await expect(status(page)).toHaveText('Fita ou arame fora, sem marca.');
});

test('fechar no meio de uma solda: a solda não acontece e nenhuma peça some', async ({ page }) => {
  await startGame(page);
  await place(page, 2, 3, 3);
  await place(page, 4, 4, 3);
  await expect.poll(() => revision(page)).toBe(3);
  const at = await layout(page), a = at.bench(3, 2), b = at.bench(3, 2.6);
  await page.keyboard.press('8');
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expectPart(page, CELULA, 3, 3);
  await expectPart(page, 'Bobina de Gatilho Magnético', 4, 3);
  const joined = at.cell(3, 3);
  await page.mouse.click(joined.x, joined.y);
  await expect(page.getByRole('button', { name: 'Guardar na prateleira' })).toBeVisible(); // só aparece em peça solta
});

test('redimensionar a janela com a peça na mão: ela continua no cursor', async ({ page }) => {
  await startGame(page);
  const { x, y } = (await layout(page)).slot(2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y + 10, { steps: 3 });
  await page.setViewportSize({ width: 1003, height: 701 });
  await expect.poll(async () => (await layout(page)).unit).toBe(2);
  const to = (await layout(page)).cell(2, 2);
  await page.mouse.move(to.x, to.y, { steps: 3 });
  await page.mouse.up();
  await expect(status(page)).toHaveText(`${CELULA}: coluna 2, linha 2, sem giro.`);
});

test('o primeiro toque já vale no instante em que a bancada aparece', async ({ page }) => {
  await startGame(page);
  const at = (await layout(page)).slot(2);
  await expect.poll(() => revision(page)).toBe(1);
  await page.reload(); // vinda do banco, a partida entra fora do clique, e o React demora mais para ligar os efeitos
  await page.getByRole('button', { name: /^Continuar/ }).waitFor();
  await page.evaluate(({ x, y }) => new Promise<void>((done) => {
    const canvas = document.querySelector('canvas')!;
    canvas.setPointerCapture = () => {}; // recusa ponteiro de mentira
    new MutationObserver((_, watcher) => {
      if (!document.querySelector('.bench')) return;
      watcher.disconnect();
      for (const [type, buttons] of [['pointerdown', 1], ['pointerup', 0]] as const) canvas.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', buttons, clientX: x, clientY: y }));
      done();
    }).observe(document.body, { childList: true, subtree: true });
    [...document.querySelectorAll('button')].find((b) => b.textContent!.startsWith('Continuar'))!.click();
  }), at);
  await expect(tag(page, CELULA)).toBeVisible();
});

test('peça travada não sai da prateleira, e a etiqueta conta o que ela é', async ({ page }) => {
  await startGame(page);
  const at = await layout(page), { x, y } = at.slot(11), name = 'Estabilizador de Estase Prismático';
  await page.mouse.move(x, y);
  await expect(tag(page, name)).toHaveText(`${name}Geladeira Orbital "Zero-K" · Dia 1Frio médio, Empuxo alto, Brilho médio`); // pairando, sem botão
  await page.mouse.click(x, y);
  await page.getByRole('button', { name: 'Travar' }).click();
  await drag(page, at.slot(11), at.cell(3, 3));
  await expect(status(page)).toHaveText(`${name} está travada.`);
  await page.mouse.click(x, y);
  await page.getByRole('button', { name: 'Destravar' }).click();
  await drag(page, at.slot(11), at.cell(3, 3));
  await expect(status(page)).toHaveText(`${name}: coluna 3, linha 3, sem giro.`);
});

test('save da etapa 2 abre com a prateleira vazia, e Repor traz as 24', async ({ page }) => {
  await startGame(page);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const store = db.transaction('saves', 'readwrite').objectStore('saves'), all = store.getAll(), keys = store.getAllKeys();
    await new Promise<void>((done) => {
      keys.onsuccess = () => {
        const { id, name, worldSeed, world, day } = all.result[0].payload, payload = { id, name, worldSeed, world, day, testBlock: { x: 3, y: 2, turns: 0 } };
        const table = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n; });
        let crc = -1;
        for (const b of new TextEncoder().encode(JSON.stringify([1, 9, 1000, payload]))) crc = (crc >>> 8) ^ table[(crc ^ b) & 255];
        store.put({ saveVersion: 1, revision: 9, savedAtUtcMs: 1000, crc32: ~crc >>> 0, payload }, keys.result[0]).onsuccess = () => done();
      };
    });
    db.close();
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await page.getByRole('button', { name: 'Repor' }).click();
  await expect(status(page)).toHaveText('As peças que faltavam voltaram à prateleira.');
  await expect(page.getByRole('button', { name: 'Repor' })).toBeHidden();
  await place(page, 24, 3, 3);
  await expect(status(page)).toHaveText('Selo Criostático de Contenção: coluna 3, linha 3, sem giro.');
});

test('a cópia mais nova estragada: abre a outra e avisa', async ({ page }) => {
  await startGame(page);
  await place(page, 2, 3, 3);
  await expect.poll(() => revision(page)).toBe(2);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('scrapyard-0g:v1', 1); q.onsuccess = () => r(q.result); });
    const store = db.transaction('saves', 'readwrite').objectStore('saves'), keys = store.getAllKeys(), all = store.getAll();
    await new Promise<void>((done) => {
      all.onsuccess = () => {
        const i = all.result.findIndex((e) => e.revision === 2), bad = all.result[i];
        bad.payload.bench[0].x = 0;
        store.put(bad, keys.result[i]).onsuccess = () => done();
      };
    });
    db.close();
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(page.getByRole('alert')).toContainText('danificada');
  const { x, y } = (await layout(page)).slot(2);
  await page.mouse.click(x, y);
  await expect(page.getByRole('button', { name: 'Travar' })).toBeVisible(); // na cópia anterior a peça ainda estava na prateleira
});

test('backup: o código entra em outro aparelho, e por cima da mesma partida pede confirmação', async ({ page, browser }) => {
  await startGame(page, 'Órbita & Cia');
  await place(page, 2, 5, 3);
  await expect(status(page)).toHaveText(`${CELULA}: coluna 5, linha 3, sem giro.`);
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
  await expectPart(there, CELULA, 5, 3);

  await drag(there, (await layout(there)).cell(5, 3), (await layout(there)).cell(1, 1));
  await there.keyboard.press('Escape');
  await there.getByRole('button', { name: 'Backup' }).click();
  await there.getByLabel('Ou cole o código aqui').fill(code);
  await there.getByRole('button', { name: 'Importar' }).click();
  await expect(there.getByRole('dialog')).toContainText('No backup: Órbita & Cia · Dia 1');
  await there.getByRole('button', { name: 'Trocar' }).click();
  await expect(there.getByText('Órbita & Cia está neste aparelho.')).toBeVisible();
  await there.keyboard.press('Escape');
  await there.getByRole('button', { name: /^Continuar/ }).click();
  await expectPart(there, CELULA, 5, 3);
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
  await place(page, 2, 4, 3, 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Continue: Oficina 1' }).click();
  await expect(status(page)).toHaveText('Drag a part from the shelf to the bench.');
  await expectPart(page, 'Leaking Plasma Cell', 4, 3);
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
  await expect(status(page)).toHaveText(HINT);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Carregar' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('segunda aba espera a primeira fechar e abre com o save dela', async ({ page, context }) => {
  await startGame(page);
  const second = await context.newPage();
  await second.goto('./');
  await expect(second.getByRole('alert')).toContainText('já está aberto em outra aba');
  await place(page, 2, 4, 4);
  await expect.poll(() => revision(page)).toBe(2);
  await page.close();
  await second.getByRole('button', { name: /^Continuar/ }).click();
  await expectPart(second, CELULA, 4, 4);
});

// Medidas que dão pixel físico inteiro, como em toda tela real: 412 × 2.625 teria meia coluna na borda.
const SCREENS: [string, number, number, number][] = [
  ['720p', 1280, 720, 1], ['1080p', 1920, 1080, 1], ['1440p', 2560, 1440, 1], ['4K', 3840, 2160, 1], ['4K a 150%', 2560, 1440, 1.5],
  ['janela qualquer', 1111, 777, 1], ['iPhone em pé', 393, 852, 3], ['iPhone deitado', 852, 393, 3],
  ['Android em pé', 360, 800, 3], ['Android 720p no navegador', 360, 560, 2], ['Android deitado', 800, 360, 3], ['Android 2.625 em pé', 408, 912, 2.625], ['Android 2.625 deitado', 912, 408, 2.625],
];
for (const [name, width, height, deviceScaleFactor] of SCREENS) {
  test(`pixel nítido: ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, locale: 'pt-BR' }), page = await context.newPage();
    await startGame(page);
    if (name === 'janela qualquer') await page.setViewportSize({ width: 1003, height: 701 });
    await place(page, 1, 3, 3);
    await place(page, 2, 5, 3); // com fita no meio
    const at = await layout(page), joint = at.bench(4, 2.5);
    await page.keyboard.press('9');
    await page.mouse.click(joint.x, joint.y);
    await expect(status(page)).toHaveText('Junta: gambiarra.');
    await expectCrisp(page);
    await context.close();
  });
}
