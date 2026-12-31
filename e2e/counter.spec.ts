import { expect, type Page, test } from '@playwright/test';
import { CLIENTS, ECONOMY } from '../src/engine/content/clients.ts';
import { clientPrice, limitOf, referenceOf, ringBell } from '../src/engine/sim/counter.ts';
import { en } from '../src/i18n/en.ts';
import { ptBR as t } from '../src/i18n/pt-BR.ts';
import { stocked } from '../test/helpers.ts';
import { mouse, sequence, undo } from './bench.ts';
import { ASK, busyDay } from './counter.ts';
import { drag, freeze, HINT, layout, openGame, plan, resize, status, stroke } from './helpers.ts';

test.setTimeout(120_000);
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const client = (page: Page, id: keyof typeof t.clients) => page.getByRole('region', { name: t.clients[id].name });
const money = (page: Page, n: number) => expect(page.locator('.money')).toContainText(t.counter.money(n.toLocaleString('pt-BR')));
const times = async (page: Page, name: string, n: number) => { for (let i = 0; i < n; i++) await press(page, name); };

test('um dia inteiro com o mouse: vender, comprar, desmontar, montar, vender de novo e fechar', async ({ page }) => {
  const game = busyDay(), at0 = ringBell(game), limit = limitOf(at0, 'p2')!, fair = referenceOf(at0, 'p2'), step = Math.max(1, Math.round(fair * ECONOMY.step));
  await openGame(page, game);
  await press(page, 'Balcão');
  await expect(page.getByText(t.counter.waiting(3))).toBeVisible();
  await press(page, t.counter.bell);
  const rookie = client(page, 'novato');
  await expect(rookie).toContainText(t.clients.novato.buying.hello);
  await expect(rookie.getByRole('button', { name: t.counter.offer })).toBeDisabled(); // ainda não mostrou nada
  const antenna = (await layout(page)).slot(2);
  await page.mouse.click(antenna.x, antenna.y);
  await expect(rookie).toContainText(t.parts['peca.05']);
  // Uma oferta absurda irrita; recarregar não devolve a paciência, nem troca o cliente.
  const up = Math.floor((limit * 1.15 - fair) / step) + 2;
  await times(page, t.counter.more, up);
  await press(page, t.counter.offer);
  await expect(rookie).toContainText(t.clients.novato.buying.angry);
  await expect(rookie.getByRole('img', { name: t.counter.patience(4) })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await expect(rookie.getByRole('img', { name: t.counter.patience(4) })).toBeVisible();
  await expect(rookie).toContainText(t.counter.round(2, 3));
  await page.mouse.click(antenna.x, antenna.y);
  const down = Math.max(0, Math.ceil((fair - limit) / step)), first = fair - down * step;
  await times(page, t.counter.less, down);
  await press(page, t.counter.offer);
  await expect(status(page)).toHaveText(t.counter.sold(t.parts['peca.05'], String(first)));
  await money(page, 400 + first);

  // O vendedor: a Lupa gasta um ponto, acha o segredo, e a segunda oferta fecha.
  await press(page, t.counter.bell);
  const smuggler = client(page, 'contrabandista');
  await expect(smuggler).toContainText(t.counter.asks(String(ASK)));
  await page.keyboard.press('4');
  await expect(smuggler.getByRole('img', { name: t.counter.patience(2) })).toBeVisible();
  const barrel = (await layout(page)).bench(6, 1.5);
  await page.mouse.move(barrel.x, barrel.y);
  await expect(page.locator('.readout.found')).toContainText(t.found.LIGA_RARA);
  await expect(page.locator('.readout.priced')).toHaveCount(0); // no Balcão, o preço se descobre pela cara
  await page.keyboard.press('4');
  await page.keyboard.press('4'); // de novo, de graça
  await expect(smuggler.getByRole('img', { name: t.counter.patience(2) })).toBeVisible();
  await press(page, t.counter.offer);
  await expect(smuggler).toContainText(t.clients.contrabandista.selling.sigh);
  await press(page, t.counter.more);
  await press(page, t.counter.offer);
  const paid = Math.round(ASK * ECONOMY.open) + Math.round(ASK * ECONOMY.step);
  await expect(status(page)).toHaveText(t.counter.bought(t.objects[1], String(paid)));
  await money(page, 400 + first - paid);
  await expect(page.getByRole('button', { name: 'Lupa' })).toHaveAttribute('aria-pressed', 'false'); // paga a um cliente, não serve ao próximo

  // Desmontar a Pistola comprada: a Bobina vai para a prateleira.
  await press(page, 'Desmontar');
  await page.getByRole('button', { name: t.objects[1] }).click();
  await freeze(page);
  const open = { ...game, salvage: { object: 1, seed: 9, secret: true, loose: [], stripped: [], out: [], marks: [], found: true, polished: false } as NonNullable<typeof game.salvage> };
  for (const f of sequence(open, 'peca.04')) await undo(page, open, f, mouse(page));
  await page.keyboard.press('Escape');
  const at = await layout(page);
  await drag(page, at.bench(1.5, 1.5), at.slot(2));
  await expect(status(page)).toContainText('está na prateleira');

  // Montar: Bobina e Cano. O laudo diz quanto cada conhecido pagaria, do que paga mais ao que paga menos.
  await press(page, 'Montar');
  await drag(page, at.slot(2), at.bench(2.5, 2.5));
  await drag(page, at.slot(1), at.bench(4, 2.5));
  await page.keyboard.press('8');
  await stroke(page, at.bench(3, 2), at.bench(3, 3), 1000);
  await expect(status(page)).toHaveText(t.game.joined(t.finishes.SOLDA_LIMPA));
  await press(page, 'Ligar');
  await page.clock.runFor(300);
  await page.mouse.click(at.bench(1, 5.5).x, at.bench(1, 5.5).y);
  await page.clock.runFor(50);
  const { peca } = plan([[4, 3, 3], [1, 4, 3]]).result, sales = [game.stock[1].peca.atributos_base];
  const [best, worst] = (['contrabandista', 'novato'] as const).map((id) => Math.round(clientPrice(id, peca, sales)));
  expect(best).toBeGreaterThan(worst);
  await expect(page.locator('.buyers dd')).toHaveText([t.report.credits(String(best)), t.report.credits(String(worst))]);
  await press(page, t.report.keep);

  // A Lupa diz o mesmo que o laudo dizia, e a peça ainda no objeto não tem preço.
  await page.keyboard.press('4');
  await page.mouse.move(at.slot(1).x, at.slot(1).y);
  const priced = page.locator('.readout.priced');
  await expect(priced.locator('dd')).toHaveText([referenceOf({ ...game, sales, stock: [{ ...game.stock[0], peca: { ...peca, id: 'nova' } }] }, 'nova'), best, worst].map((n) => t.report.credits(String(n))));
  await press(page, 'Desmontar'); // a Lupa continua na mão
  await page.mouse.move(at.bench(6, 1.5).x, at.bench(6, 1.5).y);
  await expect(page.locator('.readout')).toBeVisible();
  await expect(priced).toHaveCount(0);
  await page.mouse.move(at.slot(1).x, at.slot(1).y);
  await expect(priced).toBeVisible();
  await page.keyboard.press('Escape');

  // Vender a criação, e fechar.
  await press(page, 'Balcão');
  await press(page, t.counter.bell);
  await page.mouse.click(at.slot(1).x, at.slot(1).y);
  const most = Math.round(clientPrice('caminhoneiro', peca, sales)), less = Math.max(0, Math.ceil((152 - most) / 8)), second = 152 - less * 8;
  expect(CLIENTS.caminhoneiro.patience).toBe(3);
  await times(page, t.counter.less, less);
  await press(page, t.counter.offer);
  await expect(page.getByText(t.counter.empty)).toBeVisible();
  const left = 400 + first - paid + second;
  await money(page, left);
  await press(page, t.counter.close);
  const dialog = page.getByRole('dialog', { name: `${t.counter.close}: Dia 3` });
  await expect(dialog.locator('dd')).toHaveText([String(first + second), `-${paid}`, '0', `-${ECONOMY.light}`, t.report.credits(String(left - ECONOMY.light))]);
  await dialog.getByRole('button', { name: t.counter.close }).click();
  await expect(status(page)).toHaveText(t.counter.morning(4));
  await expect(page.getByText('Dia 4', { exact: true })).toBeVisible();
  await money(page, left - ECONOMY.light);
  await expect(page.getByText(t.counter.waiting(3))).toBeVisible();
});

test('sem dinheiro: a luz vira dívida, a tela escurece, chega o lote do governo, e metade da venda paga', async ({ page }) => {
  await openGame(page, busyDay({ stock: [], money: 15, visits: [] }));
  await press(page, t.counter.close);
  await expect(page.getByRole('dialog')).toContainText(t.counter.day.owed);
  await page.getByRole('dialog').getByRole('button', { name: t.counter.close }).click();
  await expect(status(page)).toHaveText(`${t.counter.dark(4)} ${t.counter.help(t.objects[1])}`);
  await expect(page.locator('.money')).toContainText(t.counter.debt(String(ECONOMY.light - 15)));
  await expect(page.locator('canvas')).toHaveClass('dim');
  await press(page, 'Desmontar');
  await expect(page.getByRole('group', { name: t.strip.choose })).toBeHidden(); // a Pistola já está na bancada
});

test('com a paciência desligada, nada a mostra, e só vale o limite de 3 ofertas', async ({ page }) => {
  await openGame(page, busyDay());
  await expect(status(page)).toHaveText(HINT); // antes disso a bancada ainda não ouve o teclado
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Opções' }).click();
  await page.getByRole('switch', { name: `${t.options.patience}: sim` }).click();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: /^Continuar/ }).click();
  await page.keyboard.press('m');
  await page.keyboard.press('m'); // passa pelo Escritório
  await press(page, t.counter.bell);
  await press(page, t.counter.refuse);
  await press(page, t.counter.bell);
  const smuggler = client(page, 'contrabandista');
  for (const key of ['1', '2', '3', '4', '5']) await page.keyboard.press(key); // cinco ferramentas, com quem só tem 3 pontos
  await expect(page.getByRole('button', { name: 'Balança' })).toHaveAttribute('aria-pressed', 'true');
  await expect(smuggler.getByRole('img')).toHaveCount(0);
  await times(page, t.counter.less, 5);
  for (const n of [1, 2, 3]) { await expect(smuggler).toContainText(t.counter.round(n, 3)); await press(page, t.counter.offer); }
  await expect(page.getByText(t.counter.gone(t.clients.contrabandista.name))).toBeVisible();
});

test('trocar de lado no meio da barganha não apaga nada, e ninguém paga mais do que ele pede', async ({ page }) => {
  await openGame(page, busyDay());
  await press(page, 'Balcão');
  await press(page, t.counter.bell);
  const rookie = client(page, 'novato'), offer = rookie.getByLabel(t.counter.you), antenna = (await layout(page)).slot(2);
  await page.mouse.click(antenna.x, antenna.y);
  await times(page, t.counter.more, 30);
  await press(page, t.counter.offer);
  await expect(rookie).toContainText(t.clients.novato.buying.angry);
  const amount = await offer.textContent();
  await press(page, 'Montar');
  await press(page, 'Balcão');
  for (const text of [t.clients.novato.buying.angry, t.parts['peca.05'], t.counter.round(2, 3)]) await expect(rookie).toContainText(text);
  await expect(offer).toHaveText(amount!);
  // Outro cliente começa do zero.
  await press(page, t.counter.refuse);
  await press(page, t.counter.bell);
  const smuggler = client(page, 'contrabandista'), more = smuggler.getByRole('button', { name: t.counter.more });
  await expect(smuggler).toContainText(t.clients.contrabandista.selling.hello);
  for (let i = 0; i < 20 && (await more.isEnabled()); i++) await more.click();
  await expect(smuggler.getByLabel(t.counter.you)).toHaveText(String(ASK)); // e ele tem 400
  await expect(more).toBeDisabled();
});

test('em 360 px, as dicas do vendedor, da Lupa e dos fios cabem inteiras, ao lado do contador da prateleira', async ({ page }) => {
  await openGame(page, stocked('teste', 'Oficina 1', 12345));
  await resize(page, 360, 560); // baixo o bastante para a prateleira ter páginas em qualquer densidade
  await expect(page.locator('.count')).toBeVisible();
  const cut = await page.evaluate((list) => {
    const line = document.querySelector('.status')!, probe = line.cloneNode() as HTMLElement, end = document.querySelector('.count')!.getBoundingClientRect().x;
    Object.assign(probe.style, { position: 'absolute', width: 'max-content', minWidth: '0' });
    line.after(probe);
    return list.filter((text) => { probe.textContent = text; return line.getBoundingClientRect().x + probe.getBoundingClientRect().width > end; });
  }, [t, en].flatMap((d) => [d.counter.look, d.strip.hints.lens, ...Object.values(d.strip.order)]));
  expect(cut).toEqual([]);
});
