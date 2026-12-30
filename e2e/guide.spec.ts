import { expect, test } from '@playwright/test';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { STEPS } from '../src/ui/hud/guide.ts';
import { begin, fresh, mouse, undo } from './bench.ts';
import { card, expectClear, newGuided, walkGuide } from './guide.ts';
import { fixadoresOf } from '../src/engine/content/objects.ts';
import { layout, resize, status } from './helpers.ts';

test.setTimeout(120_000);
test.use({ trace: 'off' }); // são milhares de passos: o rastro fotografa a página em cada um
test('guia com o mouse: da partida nova ao dia 2, errando cada gesto uma vez, sem nenhuma marca', async ({ page }) => {
  await newGuided(page);
  await walkGuide(page, mouse(page), { check: true });
  // Sem o guia, a bancada volta ao normal, e a próxima partida já não o oferece ligado.
  await expect(page.getByText(t.common.day(2))).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tocar o sino' })).toBeEnabled();
  await page.getByRole('button', { name: 'Montar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remendo' })).toBeEnabled();
  const { x, y } = (await layout(page)).slot(1);
  await page.mouse.click(x, y);
  const tag = page.getByRole('region', { name: t.parts['peca.02'] });
  await expect(tag).toBeVisible();
  for (const d of Object.values(t.defects)) await expect(tag).not.toContainText(d);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  await expect(page.getByRole('switch', { name: 'Com guia: não' })).toBeVisible();
});

test('recarregar no meio volta ao passo certo; Pular solta tudo; Rever o guia o traz de volta', async ({ page }) => {
  await newGuided(page);
  const p = mouse(page), fix = fixadoresOf(1).find((f) => f.id === '02.1')!;
  await undo(page, fresh(1), fix, p);
  await expect(card(page)).toContainText(t.guide.step(4, STEPS));
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(card(page)).toContainText(t.guide.step(4, STEPS));
  await page.keyboard.press('Escape'); // de mão vazia, abre o Menu como sempre
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(page.getByRole('button', { name: 'Cortador' })).toBeDisabled();
  await card(page).getByRole('button', { name: 'Pular' }).click();
  await expect(card(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cortador' })).toBeEnabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'Rever o guia' }).click();
  await expect(page.getByRole('button', { name: 'Rever o guia' })).toBeDisabled();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  await expect(page.getByRole('switch', { name: 'Com guia: sim' })).toBeVisible();
});

test('lições: uma por vez, pela ferramenta na mão; o erro volta, o acerto ensina, e Pular tira todas', async ({ page }) => {
  await begin(page, fresh(2));
  await expect(card(page)).toContainText(t.guide.lessons.inspect);
  await expectClear(page, 'lição');
  await page.keyboard.press('9');
  await expect(card(page)).toContainText(t.guide.lessons.alien);
  const at = await layout(page), wire = async (id: string) => { const f = fixadoresOf(2).find((x) => x.id === id)!, q = at.bench(f.at.x, f.at.y); await page.mouse.click(q.x, q.y); };
  await wire('07.3'); // o âmbar primeiro
  await expect(status(page)).toHaveText(t.strip.why.AMBER);
  await expect(card(page)).toContainText(t.guide.undone);
  for (const id of ['07.1', '07.2', '07.3']) await wire(id);
  await expect(status(page)).toHaveText(t.strip.free(t.parts['peca.07']));
  await expect(card(page)).not.toContainText(t.guide.lessons.alien);
  // Lida e fechada, sai da frente; a de inspecionar acaba na primeira leitura.
  await card(page).getByRole('button', { name: 'Entendi' }).click();
  await page.keyboard.press('1');
  const q = at.bench(1.5, 3);
  await page.mouse.move(q.x, q.y);
  await expect(page.locator('.readout')).toBeVisible();
  await page.keyboard.press('6');
  await expect(card(page)).toContainText(t.guide.lessons.valve);
  await card(page).getByRole('button', { name: 'Pular lições' }).click();
  await expect(card(page)).toBeHidden();
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(status(page)).toHaveText(t.strip.hints.hand);
  await expect(card(page)).toBeHidden();
});

test('no computador o cartão cabe embaixo das ferramentas, da menor janela ao 1440p', async ({ page }) => {
  await begin(page, fresh(2));
  for (const [width, height] of [[1000, 700], [1366, 768], [1920, 1080], [2560, 1440]]) {
    await resize(page, width, height);
    for (const lesson of [t.guide.lessons.valve, t.guide.lessons.inspect]) {
      await page.keyboard.press('6'); // pega a Chave, que abre as ponteiras, e depois a larga
      await expect(card(page)).toContainText(lesson);
      await expectClear(page, `${width}×${height}: ${lesson}`);
    }
  }
});
