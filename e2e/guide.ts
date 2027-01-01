// Anda pelo guia inteiro, errando uma vez de propósito em cada gesto. Serve ao mouse e ao dedo.
import { expect, type Page } from '@playwright/test';
import { fixadoresOf } from '../src/engine/content/objects.ts';
import type { FixadorId } from '../src/engine/types/schema.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { STEPS } from '../src/ui/hud/guide.ts';
import { cutNear, fresh, type Pointer, undo } from './bench.ts';
import { credits, freeze, layout, type Spot, status, walkTo } from './helpers.ts';

export const card = (page: Page) => page.getByRole('region', { name: t.guide.title });
const at = (page: Page, n: number) => expect(card(page)).toContainText(t.guide.step(n, STEPS));

export async function newGuided(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Novo jogo' }).click();
  await expect(page.getByRole('switch', { name: 'Com guia: sim' })).toBeVisible();
  await page.getByRole('button', { name: 'Começar' }).click();
  await at(page, 1);
  await freeze(page);
}

/** O cartão cabe na tela, não tapa a bancada nem o que ele manda apertar, e Pular tem 48 px. */
export async function expectClear(page: Page, what: string) {
  const bad = await page.evaluate(() => {
    const box = (e: Element | null) => { const r = e?.getBoundingClientRect(); return r?.width ? r : null; }, card = box(document.querySelector('.guide'))!, out: string[] = [], over = (r: DOMRect | null) => !!r && r.x < card.right - 1 && r.right > card.x + 1 && r.y < card.bottom - 1 && r.bottom > card.y + 1;
    if (card.x < 0 || card.y < 0 || card.right > innerWidth + 0.5 || card.bottom > innerHeight + 0.5) out.push('fora da tela');
    const near = document.querySelector('.near'), report = document.querySelector('.report');
    if (!report && over(box(document.querySelector('.bench')))) out.push('sobre a bancada');
    for (const q of ['.tips', '.inspectors.open', '.slots', '.bar', '.client']) if (!near && over(box(document.querySelector(q)))) out.push(`sobre ${q}`);
    for (const e of document.querySelectorAll('.next')) if (!e.closest('.guide') && over(box(e))) out.push(`sobre ${e.getAttribute('aria-label') ?? e.textContent}`);
    // A primeira linha da prateleira tem pelo menos 44 px CSS, e as peças do guia ficam nela.
    const shelf = box(document.querySelector('.shelf'));
    if (!near && !report && shelf && !document.querySelector('.guide.top') && card.y < shelf.y + 44) out.push('sobre a primeira linha da prateleira');
    for (const b of document.querySelectorAll('.guide button')) { const r = b.getBoundingClientRect(); if (Math.min(r.width, r.height) < 48) out.push(`${b.textContent} pequeno`); }
    const p = document.querySelector('.guide p')!;
    if (p.scrollWidth > p.clientWidth + 1) out.push('texto cortado');
    return out;
  });
  expect(bad, what).toEqual([]);
}

/** `hold`: com "Segurar em vez de arrastar", sem os erros. */
export async function walkGuide(page: Page, p: Pointer, { wrong = true, check = false, hold = false } = {}) {
  const game = fresh(1), fix = (id: FixadorId) => fixadoresOf(1).find((f) => f.id === id)!, clear = async (n: number) => { await at(page, n); if (check) await expectClear(page, `passo ${n}`); };
  const undone = async (n: number) => { await expect(card(page)).toContainText(t.guide.undone); await clear(n); }, run = (ms: number) => page.clock.runFor(ms), place = async (x: number, y: number): Promise<Spot> => { const l = await layout(page), q = l.bench(x, y); return p.touch && !hold ? l.under(q) : q; };
  const press = (name: string) => (p.touch ? page.getByRole('button', { name, exact: true }).tap() : page.getByRole('button', { name, exact: true }).click());
  /** Uma passada por `path`, em `ms`. */
  const sweep = async (path: (k: number) => [number, number], ms: number, steps: number) => { await p.down(await place(...path(0))); for (let i = 1; i <= steps; i++) { await run(ms / steps); await p.move(await place(...path(i / steps))); } await run(80); await p.up(await place(...path(1))); await run(50); };
  const tapAt = async (q: Spot) => { await p.down(q); await p.up(q); await run(50); };
  const carry = async (from: Spot, to: Spot) => {
    if (hold) { await tapAt(from); return tapAt(to); }
    await p.down(from); await p.move({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }); await run(200); await p.move(to); await p.up(to); await run(50); };
  let kept = 0;
  const shelve = async (x: number, y: number) => { const l = await layout(page), to = l.slot(++kept); await carry(l.bench(x, y), p.touch && !hold ? l.under(to) : to); };

  // No pátio só a estação do passo se abre.
  await clear(1);
  await expect(card(page)).toContainText(t.guide.go.strip);
  await walkTo(page, 'strip'); await clear(1);
  await expect(page.getByRole('button', { name: 'Pinça' })).toBeDisabled();
  await press('Chave'); await clear(2);
  await press('Ponteira tri-lobada'); await clear(3);
  // Contra o relógio a tri-lobada espana.
  if (wrong) { await sweep((k) => [3.5 + 0.5 * Math.cos(-2 * Math.PI * 1.2 * k), 2.6 + 0.5 * Math.sin(-2 * Math.PI * 1.2 * k)], 1200, 14); await undone(3); }
  await undo(page, game, fix('02.1'), p, hold); await clear(4);
  await press('Pinça'); await clear(5);
  if (wrong) { await run(4000 - (await page.evaluate(() => performance.now() % 4000)) + 2700); await sweep((k) => [3.5, 1.5 - 1.5 * k], 900, 9); await undone(5); }
  await undo(page, game, fix('02.2'), p, hold); await clear(6);
  await press('Pinça'); await clear(6);
  await shelve(3.5, 1.5); await clear(7);
  await press('Cortador'); await clear(7);
  const seam = fix('01.1'), path = seam.kind === 'seam' ? seam.path : [];
  if (wrong && p.touch) {
    await cutNear(page, path, p, 0.1);
    if (check) await expectClear(page, 'zoom');
    const q = { x: 40, y: (await page.locator('.bench').boundingBox())!.y + 40 };
    await p.down(q); await p.move({ x: q.x + 12, y: q.y });
    for (let i = 1; i <= 5; i++) { await run(45); await p.move({ x: q.x + 12 + i * 45, y: q.y }); }
    await p.up(q); await run(50);
    await undone(7);
    await expect(page.locator('.near')).toBeVisible(); // errar não fecha a ampliação
  } else if (wrong) { await sweep((k) => [5 + 2 * k, 0.6], 200, 4); await undone(7); }
  if (p.touch && !hold) await cutNear(page, path, p); else await undo(page, game, seam, p, hold);
  await clear(8);
  await press('Cortador'); await shelve(6, 1.5); await clear(9);
  await press('Pinça'); await clear(9);
  const tap = async (id: FixadorId) => { const l = await layout(page), q = l.bench(fix(id).at.x, fix(id).at.y); await p.down(q); await p.up(q); await run(50); };
  if (wrong) { await tap('04.3'); await expect(status(page)).toHaveText(t.strip.why.EARTH); await undone(9); }
  for (const id of ['04.1', '04.2', '04.3'] as const) await tap(id);
  await clear(10);
  await press('Pinça'); await shelve(1.5, 1.5); await clear(11);
  await expect(card(page)).toContainText(t.guide.leave.build);
  await press(t.yard.leave); await run(200); await clear(11);
  await walkTo(page, 'build'); await clear(11);
  // Na prateleira, na ordem em que saíram: Célula, Cano, Bobina.
  let l = await layout(page);
  await carry(l.slot(3), await place(2.5, 2.5)); await clear(11);
  l = await layout(page);
  await carry(l.slot(2), await place(4, 2.5)); await clear(12);
  await press('Maçarico'); await clear(12);
  if (wrong) { await sweep((k) => [3, 2 + k], 150, 3); await undone(12); }
  if (hold) { const q = await place(3, 2.5); await p.down(q); await run(1100); await p.up(q); await run(50); } else await sweep((k) => [3, 2 + k], 1000, 20);
  await clear(13);
  await press('Ligar');
  // Tocar na bancada pula os ticks: desenhar todos, sem placa de vídeo, leva minutos no CI.
  await run(300);
  const skip = await place(1, 5.5);
  await p.down(skip); await p.up(skip); await run(50);
  await clear(14);
  await expect(page.getByRole('dialog', { name: 'Laudo' }).locator('.total strong')).toHaveText(credits(138.54));
  await press('Guardar como peça'); await clear(15);
  await expect(card(page)).toContainText(t.guide.leave.yard);
  await press(t.yard.leave); await run(200);
  await expect(card(page)).toContainText(t.guide.steps.bell);
  await walkTo(page, 'bell'); await run(50); await clear(16); // o relógio parado também segura o desenho, que mede onde está a prateleira
  // A criação foi para a vaga que o Cano deixou. O Contrabandista paga até 199 por ela, e o laudo diz 139.
  await tapAt((await layout(page)).slot(2)); await clear(16);
  await expect(card(page)).toContainText(t.guide.steps.offer);
  await expect(page.getByRole('button', { name: 'Dispensar' })).toBeDisabled();
  if (wrong) {
    for (let i = 0; i < 13; i++) await press('Mais');
    await press('Oferecer');
    await expect(card(page)).toContainText(t.guide.tooMuch);
    await expect(page.locator('.client')).toContainText(t.clients.contrabandista.buying.angry);
    await clear(16);
    for (let i = 0; i < 5; i++) await press('Menos');
  }
  await press('Oferecer'); await clear(17);
  await press('Fechar oficina');
  const bill = page.getByRole('dialog').getByRole('button', { name: 'Fechar oficina' });
  await (p.touch ? bill.tap() : bill.click());
  await expect(card(page)).toBeHidden();
  await expect(status(page)).toHaveText(t.guide.done);
}
