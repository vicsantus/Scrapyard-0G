import { useEffect, useRef, useState } from 'react';
import { newGame } from '../../engine/sim/worldState.ts';
import type { GameState } from '../../engine/types/schema.ts';
import { type Lang, storeLang, t } from '../../i18n/index.ts';
import { deleteGame, type GameInfo, listGames, loadGame, saveGame } from '../../persistence/idb/atomicStore.ts';
import { seal, type SaveError, SaveFailure } from '../../persistence/migrations/registry.ts';
import { markBackup, requestPersistence } from '../../persistence/storage/quotaGuard.ts';
import type { Scale } from '../canvas/viewportScaler.ts';
import { Backup, download } from './Backup.tsx';
import { Bench } from './Bench.tsx';
import { type Ask, Confirm } from './Confirm.tsx';
import { Load } from './Load.tsx';
import { Menu } from './Menu.tsx';
import { NewGame } from './NewGame.tsx';
import { Options } from './Options.tsx';

export type Screen = 'menu' | 'new' | 'load' | 'options' | 'backup' | 'game';
const TITLES = { new: t.newGame.title, load: t.load.title, options: t.options.title, backup: t.backup.title };

const codeOf = (e: unknown): SaveError => (e instanceof SaveFailure ? e.code : 'FAILED');
const randomHex = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

/** `update` se resolve quando há versão nova baixada, com a função que troca para ela. */
export function AppShell({ update }: { update: Promise<() => void> }) {
  const [screen, setScreen] = useState<Screen>('menu');
  const [games, setGames] = useState<GameInfo[]>([]);
  const [game, setGame] = useState<GameState | null>(null);
  const [scale, setScale] = useState<Scale | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [notice, setNotice] = useState('');
  const [unsaved, setUnsaved] = useState<SaveError | null>(null);
  const [apply, setApply] = useState<(() => void) | null>(null);
  const [updating, setUpdating] = useState(false);
  // O que está na mão agora. Em ref porque a gravação corre fora da renderização.
  const live = useRef<GameState | null>(null), dirty = useRef(false), saving = useRef(Promise.resolve(true));

  const fail = (e: unknown) => setNotice(t.errors[codeOf(e)]);
  const refresh = () => listGames().then(setGames).catch(fail);

  /** Grava o que mudou e espera a gravação que já estiver correndo. Falso: não gravou, e a partida segue só na memória. */
  const flush = () =>
    (saving.current = saving.current.then(async () => {
      if (!dirty.current) return true;
      dirty.current = false;
      try {
        await saveGame(live.current!, Date.now());
        setUnsaved(null);
        return true;
      } catch (e) {
        dirty.current = true;
        setUnsaved(codeOf(e));
        return false;
      }
    }));
  const hold = (g: GameState | null) => {
    live.current = g;
    dirty.current = false;
    setUnsaved(null);
    setGame(g);
  };
  const change = (g: GameState) => {
    if (g === live.current) return;
    live.current = g;
    dirty.current = true;
    setGame(g);
    void flush();
  };
  const go = (s: Screen) => {
    setNotice('');
    setScreen(s);
    if (s !== 'game') void flush().then(refresh);
  };

  const open = async (id: string) => {
    if (live.current?.id === id) return go('game');
    if (!(await flush())) return; // trocar agora perderia o que não foi gravado
    const loaded = await loadGame(id);
    hold(loaded.game);
    go('game');
    if (loaded.recovered) setNotice(t.notice.recovered);
  };
  const start = async (name: string) => {
    void requestPersistence();
    if (!(await flush())) return;
    change(newGame(randomHex(), name, crypto.getRandomValues(new Uint32Array(1))[0]));
    go('game');
  };
  const drop = async (id: string) => {
    await flush();
    if (live.current?.id === id) hold(null);
    await deleteGame(id);
    markBackup(id, null);
    await refresh();
  };
  const exportGame = async (id: string) => {
    if (live.current?.id === id && !(await flush())) return seal(live.current, 0, Date.now());
    return (await loadGame(id)).env;
  };
  const importGame = async (g: GameState) => {
    await flush();
    await saveGame(g, Date.now());
    if (live.current?.id === g.id) hold(g);
    await refresh();
  };
  const changeLang = async (l: Lang) => {
    if (!(await flush())) return;
    storeLang(l);
    location.reload();
  };
  const applyUpdate = async () => {
    setUpdating(true);
    if (await flush()) apply!();
    else setUpdating(false);
  };

  useEffect(() => {
    void refresh();
    void update.then((fn) => setApply(() => fn));
    const onHide = () => document.visibilityState === 'hidden' && void flush();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // Esc na bancada é da entrada do jogo, que primeiro devolve a peça da mão.
  useEffect(() => {
    if (screen === 'game') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (screen !== 'menu') go('menu');
      else if (live.current) go('game');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const last = game ? { id: game.id, name: game.name, savedAt: 0 } : games.find((g) => !g.problem);
  return (
    <>
      <Bench game={game} active={screen === 'game'} onChange={(f) => live.current && change(f(live.current))} onMenu={() => go('menu')} onScale={setScale} />
      {screen !== 'game' && (
        <main className="screen">
          <div className="page">
            {screen !== 'menu' && (
              <header className="row">
                <button onClick={() => go('menu')}>{t.common.back}</button>
                <h1>{TITLES[screen]}</h1>
              </header>
            )}
            {screen === 'menu' && <Menu last={last} onResume={() => void open(last!.id).catch(fail)} onScreen={go} />}
            {screen === 'new' && <NewGame taken={games.map((g) => g.name)} onStart={(name) => void start(name)} />}
            {screen === 'load' && <Load games={games} onOpen={(id) => void open(id).catch(fail)} onDelete={(id) => void drop(id).catch(fail)} onAsk={setAsk} />}
            {screen === 'options' && <Options scale={scale} onLang={(l) => void changeLang(l)} />}
            {screen === 'backup' && <Backup games={games} onExport={exportGame} onImport={importGame} onAsk={setAsk} onError={fail} />}
          </div>
        </main>
      )}
      <div className="notices">
        {unsaved && game && (
          <div className="card" role="alert">
            <p className="error">{t.notice.notSaved} {t.errors[unsaved]}</p>
            <button onClick={() => void exportGame(game.id).then((env) => download(env, game.id, game.name)).catch(fail)}>{t.notice.saveBackup}</button>
          </div>
        )}
        {notice && (
          <div className="card" role="alert">
            <p>{notice}</p>
            <button onClick={() => setNotice('')}>{t.common.close}</button>
          </div>
        )}
        {apply && (
          <div className="card" role="status">
            <p>{t.notice.update}</p>
            <div className="row">
              <button className="primary" disabled={updating} onClick={() => void applyUpdate()}>{t.notice.apply}</button>
              <button disabled={updating} onClick={() => setApply(null)}>{t.common.close}</button>
            </div>
          </div>
        )}
      </div>
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </>
  );
}
