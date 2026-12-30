import { useState } from 'react';
import { NAME_MAX } from '../../engine/types/schema.ts';
import { t } from '../../i18n/index.ts';

/** `guide`: já vem ligado? */
export function NewGame({ taken, guide, onStart }: { taken: (string | undefined)[]; guide: boolean; onStart: (name: string, guided: boolean) => void }) {
  const [guided, setGuided] = useState(guide);
  const [name, setName] = useState(() => {
    let n = 1;
    while (taken.includes(t.newGame.suggestion(n))) n++;
    return t.newGame.suggestion(n);
  });
  return (
    <form className="stack" onSubmit={(e) => (e.preventDefault(), onStart(name.trim(), guided))}>
      <label>
        {t.newGame.name}
        <input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" enterKeyHint="go" />
      </label>
      <button type="button" role="switch" aria-checked={guided} aria-describedby="guided" onClick={() => setGuided(!guided)}>{t.guide.with}: {guided ? t.common.yes : t.common.no}</button>
      <p id="guided" className="muted">{t.guide.withText}</p>
      <button className="primary" disabled={!name.trim()}>{t.newGame.start}</button>
    </form>
  );
}
