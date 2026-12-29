import { useEffect, useState } from 'react';
import { vectorsPass } from '../../engine/rng/vectors.ts';
import { lang, type Lang, LANGS, t } from '../../i18n/index.ts';
import { isPersisted } from '../../persistence/storage/quotaGuard.ts';
import type { Scale } from '../canvas/viewportScaler.ts';
import { BLOCK } from '../canvas/workbenchRenderer.ts';
import { isInstalled } from '../pwa/mobileGuards.ts';
import { isSteady, setSteady } from './steady.ts';

/** `onLang` salva e recarrega a página. */
export function Options({ scale, onLang }: { scale: Scale | null; onLang: (l: Lang) => void }) {
  const [persisted, setPersisted] = useState(false), [steady, hold] = useState(isSteady);
  useEffect(() => void isPersisted().then(setPersisted), []);
  const yes = (b: boolean) => (b ? t.common.yes : t.common.no);
  const rows: [string, string][] = [
    [t.options.installed, yes(isInstalled())],
    [t.options.persisted, yes(persisted)],
    [t.options.draw, yes(vectorsPass())],
    [t.options.version, __APP_VERSION__],
  ];
  if (scale) rows.unshift(
    [t.options.scale, `${scale.k}×`],
    [t.options.area, `${scale.w}×${scale.h}`],
    [t.options.blockSize, `${Math.round((BLOCK * scale.k) / devicePixelRatio)} px`],
  );
  return (
    <>
      <h2 id="lang">{t.options.language}</h2>
      <div className="row" role="group" aria-labelledby="lang">
        {LANGS.map(([l, name]) => <button key={l} lang={l} aria-pressed={l === lang} onClick={() => l !== lang && onLang(l)}>{name}</button>)}
      </div>
      <h2>{t.options.controls}</h2>
      <div className="row"><button role="switch" aria-checked={steady} aria-describedby="hold" onClick={() => (setSteady(!steady), hold(!steady))}>{t.options.hold}: {yes(steady)}</button></div>
      <p id="hold" className="muted">{t.options.holdText}</p>
      <h2>{t.options.device}</h2>
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </>
  );
}
