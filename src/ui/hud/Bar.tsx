// A barra de cima, a mesma no pátio e em toda estação: menu, oficina, dia e dinheiro. O que é de cada lugar vem em `children`.
import type { ReactNode } from 'react';
import type { GameState } from '../../engine/types/schema.ts';
import { t } from '../../i18n/index.ts';
import { credits } from './credits.ts';

/** `first`: vai antes do Menu, como o Sair de uma estação. */
export function Bar({ game, onMenu, first, children }: { game: GameState; onMenu: () => void; first?: ReactNode; children?: ReactNode }) {
  return (
    <header className="bar">
      {first}
      <button key="menu" aria-label={t.game.menu} onClick={onMenu}><span className="long">{t.game.menu}</span><span className="brief">≡</span></button>
      <strong className="long">{game.name}</strong>
      <span className="long">{t.common.day(game.day)}</span>
      <span className="money"><span className="sr-only">{t.counter.money(credits(game.money))}</span><span aria-hidden="true"><span className="long">{t.report.credits(credits(game.money))}</span><span className="brief">{credits(game.money)}</span></span>{game.debt > 0 && <span className="error"><span className="sr-only">{t.counter.debt(credits(game.debt))}</span><span aria-hidden="true"> −{credits(game.debt)}</span></span>}</span>
      {children}
    </header>
  );
}
