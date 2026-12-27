import { t } from '../../i18n/index.ts';
import type { GameInfo } from '../../persistence/idb/atomicStore.ts';
import { isIosTab } from '../pwa/mobileGuards.ts';
import type { Screen } from './AppShell.tsx';

export function Menu({ last, onResume, onScreen }: { last?: GameInfo; onResume: () => void; onScreen: (s: Screen) => void }) {
  return (
    <>
      <h1>{t.menu.title}</h1>
      <p className="muted">{t.menu.about}</p>
      <nav className="stack" aria-label={t.game.menu}>
        {last && <button className="primary" onClick={onResume}>{t.menu.resume(last.name!)}</button>}
        <button onClick={() => onScreen('new')}>{t.menu.newGame}</button>
        <button onClick={() => onScreen('load')}>{t.menu.load}</button>
        <button onClick={() => onScreen('options')}>{t.menu.options}</button>
        <button onClick={() => onScreen('backup')}>{t.menu.backup}</button>
      </nav>
      {isIosTab() && <p className="card">{t.notice.ios}</p>}
    </>
  );
}
