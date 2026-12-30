// Um dia de Balcão com tudo marcado: quem vem, o que traz e quanto se tem.
import { visitOf } from '../src/engine/content/clients.ts';
import { whole } from '../src/engine/content/objects.ts';
import { newPart } from '../src/engine/content/parts.ts';
import { receive } from '../src/engine/sim/worldState.ts';
import type { GameState, Visit } from '../src/engine/types/schema.ts';
import { stocked } from '../test/helpers.ts';

export const ASK = 308;
const pistol: Visit = { ...visitOf('contrabandista'), kind: 'sell', offer: whole(1, 9, true), ask: ASK };
/** Cano e Antena na prateleira, e três visitas: o Novato compra, o Contrabandista traz uma Pistola com segredo, e o Caminhoneiro compra. */
export const busyDay = (more: Partial<GameState> = {}): GameState => {
  const empty: GameState = { ...stocked('teste', 'Oficina 1', 12345), stock: [], nextId: 1, queue: [], unlocked: 1, opened: 9, money: 400, day: 3, visits: [visitOf('novato'), pistol, visitOf('caminhoneiro')] };
  return { ...receive(receive(empty, newPart('peca.01', 'p1')), newPart('peca.05', 'p2')), ...more };
};
/** Todo botão à vista: com 48 px, dentro da tela, e sem nada por cima, nem num canto. O leque de inspeção pode: ele fecha ao escolher. */
export const misplaced = () =>
  [...document.querySelectorAll('.hud button')].map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ e, r }) => r.width && getComputedStyle(e).visibility !== 'hidden').filter(({ e, r }) => {
    const free = (x: number, y: number) => { const top = document.elementFromPoint(x, y); return !!top && (e.contains(top) || top.contains(e) || !!top.closest('.inspectors.open')); };
    // A frase do que aconteceu não recebe clique, e `elementFromPoint` não a vê.
    const said = document.querySelector('.status.said')?.getBoundingClientRect(), hidden = !!said && said.x < r.right && said.right > r.x && said.y < r.bottom && said.bottom > r.y;
    return hidden || Math.min(r.width, r.height) < 47.9 || r.x < 0 || r.y < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || ![[r.x + r.width / 2, r.y + r.height / 2], [r.x + 4, r.y + 4], [r.right - 4, r.y + 4], [r.x + 4, r.bottom - 4], [r.right - 4, r.bottom - 4]].every(([x, y]) => free(x, y));
  }).map(({ e, r }) => `${e.getAttribute('aria-label') ?? e.textContent} ${[r.x, r.y, r.width, r.height].map(Math.round)}`);
