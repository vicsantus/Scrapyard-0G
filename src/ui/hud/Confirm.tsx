import { type ReactNode, useEffect, useRef } from 'react';
import { t } from '../../i18n/index.ts';

export interface Ask { title: string; text: ReactNode; yes: string; onYes: () => void }

/** Janela de confirmação nativa: prende o foco e fecha com Esc. */
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current!.showModal(), []);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="ask">
      <h2 id="ask">{ask.title}</h2>
      <div>{ask.text}</div>
      <div className="row">
        <button autoFocus onClick={onClose}>{t.common.cancel}</button>
        <button className="danger" onClick={() => (onClose(), ask.onYes())}>{ask.yes}</button>
      </div>
    </dialog>
  );
}
