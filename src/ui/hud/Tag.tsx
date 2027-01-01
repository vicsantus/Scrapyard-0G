import { useLayoutEffect, useRef, useState } from 'react';
import { extract, free, inside } from '../../engine/sim/salvage.ts';
import { pin, shelve, tear } from '../../engine/sim/worldState.ts';
import { ATTRS, type GameState, type PartId } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { techBand } from '../canvas/looks.ts';
import { writeLevel, writeName } from '../../i18n/names.ts';
import { heldBy } from '../input/strip.ts';

/** Onde a peça está na tela, em px CSS. */
export interface Anchor { x: number; y: number; w: number; h: number }
interface Props {
  game: GameState;
  id: string;
  anchor: Anchor;
  /** Só pairando: mostra, sem botões e sem atrapalhar o ponteiro. */
  preview: boolean;
  /** Um lugar que os botões não podem cobrir: em "Segurar", o próximo toque na bancada é onde a peça vai pousar. */
  clear?: Anchor;
  /** Aplica a mudança e diz `text` na linha de leitura, ou `refused` se nada mudou. */
  onAct: (change: (g: GameState) => GameState, text: string, refused?: string) => void;
}

/** A etiqueta de barbante. Peça ainda no objeto não está em `stock`: lê a que nasceria agora. */
export function Tag({ game, id, anchor: a, preview, clear, onAct }: Props) {
  const box = useRef<HTMLElement>(null), [at, setAt] = useState<{ left: number; top: number; maxWidth?: number }>({ left: 0, top: 0 });
  const owned = game.stock.find((o) => o.peca.id === id), part = id as PartId, peca = owned?.peca ?? inside(game, part), day = owned?.day ?? game.day, pinned = owned?.pinned ?? false, name = writeName(peca.nome, lang), parts = peca.pecas_consumidas_resumo;
  const joints = game.joints.filter((c) => c.peca_a_id === id || c.peca_b_id === id), welds = joints.filter((c) => c.tipo_acabamento !== 'GAMBIARRA').length, onBench = game.bench.some((b) => b.id === id);
  const levels = ATTRS.flatMap((attr, i) => writeLevel(attr, peca.atributos_base[i], lang) ?? []);
  const notes = [...(peca.tesouro?.revelado ? [t.treasures[peca.tesouro.id]] : []), ...peca.tags_material.map((m) => t.materials[m]), ...(peca.eh_fundida ? [t.tag.unstable] : []), ...(peca.esgotada ? [t.tag.spent] : []), ...[...new Set(peca.defeitos)].map((d) => { const n = peca.defeitos.filter((x) => x === d).length; return t.defects[d] + (n > 1 ? ` ×${n}` : ''); })];

  // Do lado que couber, sem tapar a peça; se nenhum couber, encosta na borda.
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = box.current!, gap = 6, fit = (v: number, size: number, max: number) => Math.max(gap, Math.min(v, max - size - gap));
    if (clear) {
      const left = clear.x + clear.w + gap, below = a.y + a.h + gap;
      return setAt({ left, top: below + h + gap <= innerHeight ? below : fit(a.y - h - gap, h, innerHeight), maxWidth: innerWidth - left - gap });
    }
    const sides = [[a.x + a.w + gap, a.y], [a.x - w - gap, a.y], [a.x, a.y - h - gap], [a.x, a.y + a.h + gap]];
    const [left, top] = sides.find(([x, y], i) => (i < 2 ? x >= gap && x + w + gap <= innerWidth : y >= gap && y + h + gap <= innerHeight)) ?? sides[3];
    setAt({ left: fit(left, w, innerWidth), top: fit(top, h, innerHeight) });
  }, [a.x, a.y, a.w, a.h, game, id, preview, clear?.x, clear?.w]);

  return (
    <section ref={box} className={preview ? 'tag preview' : 'tag'} style={at} aria-label={name}>
      <strong>{name}</strong>
      <span className="muted">{parts ? t.tag.madeOf(parts.map((p) => writeName(p.nome, lang)).join(', '), day) : t.tag.from(t.objects[Math.ceil(Number(peca.blueprint_id.slice(5)) / 4)], day)}</span>
      <span>{[...levels, t.tag.tech(techBand(peca.tecnologia))].join(', ')}</span>
      {notes.length > 0 && <span className="muted">{notes.join(', ')}</span>}
      {preview ? null : !owned ? (
        free(game, part) ? <button onClick={() => onAct((g) => extract(g, part), game.salvage!.out.length === 3 ? t.strip.finished(t.objects[game.salvage!.object]) : t.game.bagged(name), t.game.full)}>{t.tag.shelve}</button> : <span className="muted">{heldBy(game, part)}</span>
      ) : !onBench ? (
        <button onClick={() => onAct((g) => pin(g, id), pinned ? t.game.unpinned(name) : t.game.pinned(name))}>{pinned ? t.tag.unpin : t.tag.pin}</button>
      ) : joints.length ? (
        <button className={welds ? 'danger' : undefined} onClick={() => onAct((g) => tear(g, id), t.game.torn(welds))}>{welds ? t.tag.tear(welds) : t.tag.loosen}</button>
      ) : (
        <button onClick={() => onAct((g) => shelve(g, id), t.game.bagged(name))}>{t.tag.shelve}</button>
      )}
    </section>
  );
}
