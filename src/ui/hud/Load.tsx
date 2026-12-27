import { dateTime, t } from '../../i18n/index.ts';
import type { GameInfo } from '../../persistence/idb/atomicStore.ts';
import type { Ask } from './Confirm.tsx';

/** "Oficina 1 · Dia 1 · salva em 27/12/2026 20:00", ou o que der para ler de uma partida com problema. */
export const describe = (g: GameInfo) =>
  [g.name ?? t.load.unknown, g.day && t.common.day(g.day), g.savedAt && t.load.savedAt(dateTime(g.savedAt))].filter(Boolean).join(' · ');

export function Load({ games, onOpen, onDelete, onAsk }: { games: GameInfo[]; onOpen: (id: string) => void; onDelete: (id: string) => void; onAsk: (a: Ask) => void }) {
  if (!games.length) return <p>{t.load.none}</p>;
  return (
    <ul className="stack">
      {games.map((g) => (
        <li className="card" key={g.id}>
          <p>{describe(g)}</p>
          {g.problem && <p className="error">{t.errors[g.problem]}</p>}
          <div className="row">
            {!g.problem && <button className="primary" onClick={() => onOpen(g.id)}>{t.load.open}</button>}
            <button onClick={() => onAsk({ title: t.load.dropTitle(g.name ?? t.load.unknown), text: t.load.dropText, yes: t.load.drop, onYes: () => onDelete(g.id) })}>{t.load.drop}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
