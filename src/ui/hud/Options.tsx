import { useEffect, useState } from 'react';
import { vectorsPass } from '../../engine/rng/vectors.ts';
import { lang, type Lang, LANGS, t } from '../../i18n/index.ts';
import { isPersisted } from '../../persistence/storage/quotaGuard.ts';
import type { Scale } from '../canvas/viewportScaler.ts';
import { BLOCK } from '../canvas/workbenchRenderer.ts';
import { isInstalled } from '../pwa/mobileGuards.ts';
import { type Buzz, canBuzz } from '../audio/buzz.ts';
import { sound } from '../audio/sound.ts';
import { meter } from './meter.ts';
import { highContrast, prefs, setPrefs } from './prefs.ts';
import { isSteady, setSteady } from './steady.ts';

/** `onLang` salva e recarrega a página. */
/** `onReview`: null se não há nada para rever. */
export function Options({ scale, onLang, onReview }: { scale: Scale | null; onLang: (l: Lang) => void; onReview: (() => void) | null }) {
  const [persisted, setPersisted] = useState(false), [steady, hold] = useState(isSteady), [mine, show] = useState(prefs), contrast = highContrast();
  const change = (more: Parameters<typeof setPrefs>[0]) => (setPrefs(more), show(prefs()));
  useEffect(() => void isPersisted().then(setPersisted), []);
  const yes = (b: boolean) => (b ? t.common.yes : t.common.no);
  const rows: [string, string][] = [
    [t.options.installed, yes(isInstalled())],
    [t.options.persisted, yes(persisted)],
    [t.options.draw, yes(vectorsPass())],
    [t.options.version, __APP_VERSION__],
  ];
  const pace = meter.read(), number = (v: number, digits: number) => v.toLocaleString(lang, { maximumFractionDigits: digits });
  rows.unshift([t.options.frames, pace ? t.options.pace(number(pace.fps, 0), number(pace.cost, 1)) : t.options.noPace]);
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
      <h2>{t.options.sound}</h2>
      {(['effects', 'ambience', 'music'] as const).map((k) => (
        // Ao soltar o de efeitos, um estalo serve de prova.
        <label key={k} className="level"><span>{t.options[k]}</span><span aria-hidden="true">{mine[k]}</span><input type="range" min={0} max={100} step={5} value={mine[k]} onChange={(e) => change({ [k]: Number(e.target.value) })} onPointerUp={() => k === 'effects' && sound.cue(['snap'])} /></label>
      ))}
      {canBuzz() && (
        <>
          <h2 id="buzz">{t.options.buzz}</h2>
          <div className="row" role="group" aria-labelledby="buzz">
            {(Object.keys(t.options.buzzLevels) as Buzz[]).map((b) => <button key={b} aria-pressed={mine.buzz === b} onClick={() => (change({ buzz: b }), sound.cue(['snap']))}>{t.options.buzzLevels[b]}</button>)}
          </div>
        </>
      )}
      <h2>{t.options.controls}</h2>
      <div className="row"><button role="switch" aria-checked={steady} aria-describedby="hold" onClick={() => (setSteady(!steady), hold(!steady))}>{t.options.hold}: {yes(steady)}</button></div>
      <p id="hold" className="muted">{t.options.holdText}</p>
      <div className="row"><button role="switch" aria-checked={contrast} aria-describedby="contrast" onClick={() => change({ contrast: !contrast })}>{t.options.contrast}: {yes(contrast)}</button></div>
      <p id="contrast" className="muted">{t.options.contrastText}</p>
      <div className="row"><button role="switch" aria-checked={mine.patience} aria-describedby="patience" onClick={() => change({ patience: !mine.patience })}>{t.options.patience}: {yes(mine.patience)}</button></div>
      <p id="patience" className="muted">{t.options.patienceText}</p>
      <div className="row"><button disabled={!onReview} aria-describedby="again" onClick={() => onReview?.()}>{t.guide.again}</button></div>
      <p id="again" className="muted">{t.guide.againText}</p>
      <h2>{t.options.device}</h2>
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </>
  );
}
