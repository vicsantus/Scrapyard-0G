import { useState } from 'react';
import { NAME_MAX } from '../../engine/types/schema.ts';
import { t } from '../../i18n/index.ts';

export function NewGame({ taken, onStart }: { taken: (string | undefined)[]; onStart: (name: string) => void }) {
  const [name, setName] = useState(() => {
    let n = 1;
    while (taken.includes(t.newGame.suggestion(n))) n++;
    return t.newGame.suggestion(n);
  });
  return (
    <form className="stack" onSubmit={(e) => (e.preventDefault(), onStart(name.trim()))}>
      <label>
        {t.newGame.name}
        <input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" enterKeyHint="go" />
      </label>
      <button className="primary" disabled={!name.trim()}>{t.newGame.start}</button>
    </form>
  );
}
