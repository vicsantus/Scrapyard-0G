import { useState } from 'react';
import type { GameState } from '../../engine/types/schema.ts';
import { dateTime, t } from '../../i18n/index.ts';
import { fromText, toCode, toJson } from '../../persistence/backup/portableExport.ts';
import type { GameInfo } from '../../persistence/idb/atomicStore.ts';
import type { SaveEnvelope } from '../../persistence/migrations/registry.ts';
import { lastBackup, markBackup } from '../../persistence/storage/quotaGuard.ts';
import type { Ask } from './Confirm.tsx';
import { describe } from './Load.tsx';

export function download(env: SaveEnvelope, id: string, name: string) {
  const slug = name.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || id;
  const link = document.createElement('a'), url = URL.createObjectURL(new Blob([toJson(env)], { type: 'application/json' }));
  link.href = url;
  link.download = `scrapyard-0g-${slug}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // o iOS lê o arquivo depois do clique
  markBackup(id, Date.now());
}

interface Props {
  games: GameInfo[];
  /** O estado de agora de uma partida, pronto para sair. */
  onExport: (id: string) => Promise<SaveEnvelope>;
  onImport: (game: GameState) => Promise<void>;
  onAsk: (a: Ask) => void;
  onError: (e: unknown) => void;
}

export function Backup({ games, onExport, onImport, onAsk, onError }: Props) {
  const [out, setOut] = useState<{ id: string; name: string; code: string; copied: boolean } | null>(null);
  const [text, setText] = useState('');
  const [done, setDone] = useState('');
  const [, redraw] = useState(0); // a data do último backup mora no localStorage

  const copy = async ({ id, name = '' }: GameInfo) => {
    const code = await toCode(await onExport(id));
    const copied = await navigator.clipboard?.writeText(code).then(() => true, () => false) ?? false;
    markBackup(id, Date.now());
    setOut({ id, name, code, copied });
  };
  const bring = async (source: string) => {
    setDone('');
    const { game, savedAt } = await fromText(source), here = games.find((g) => g.id === game.id);
    const accept = () => onImport(game).then(() => (setText(''), setDone(t.backup.imported(game.name))));
    if (!here) return accept();
    onAsk({
      title: t.backup.replaceTitle,
      text: <><p>{t.backup.here(describe(here))}</p><p>{t.backup.incoming(describe({ ...game, savedAt }))}</p></>,
      yes: t.backup.replace,
      onYes: () => void accept().catch(onError),
    });
  };

  return (
    <div className="stack">
      <p className="muted">{t.backup.about}</p>
      {games.filter((g) => !g.problem).map((g) => {
        const last = lastBackup(g.id);
        return (
          <section className="card" key={g.id}>
            <p>{describe(g)}</p>
            <p className="muted">{last ? t.backup.last(dateTime(last)) : t.backup.never}</p>
            <div className="row">
              <button onClick={() => void onExport(g.id).then((env) => (download(env, g.id, g.name!), redraw((n) => n + 1))).catch(onError)}>{t.backup.file}</button>
              <button onClick={() => void copy(g).catch(onError)}>{t.backup.code}</button>
            </div>
            {out?.id === g.id && (
              <>
                <p role="status">{out.copied ? t.backup.copied : t.backup.copyByHand}</p>
                <textarea readOnly rows={3} value={out.code} aria-label={t.backup.codeOf(out.name)} onFocus={(e) => e.target.select()} />
              </>
            )}
          </section>
        );
      })}
      <h2>{t.backup.importTitle}</h2>
      {/* O botão nativo de arquivo fala o idioma do navegador, e não o do jogo: fica escondido dentro do nosso. */}
      <label className="button">
        {t.backup.chooseFile}
        <input className="sr-only" type="file" accept=".json,application/json" onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // escolher o mesmo arquivo de novo precisa valer
          if (file) void file.text().then(bring).catch(onError);
        }} />
      </label>
      <label>
        {t.backup.paste}
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      </label>
      <button disabled={!text.trim()} onClick={() => void bring(text).catch(onError)}>{t.backup.import}</button>
      {done && <p role="status">{done}</p>}
    </div>
  );
}
