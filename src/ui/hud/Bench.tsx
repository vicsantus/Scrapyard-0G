import { type MouseEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PARTS } from '../../engine/content/parts.ts';
import { lay } from '../../engine/sim/grid.ts';
import { position, restock } from '../../engine/sim/worldState.ts';
import type { GameState } from '../../engine/types/schema.ts';
import { t } from '../../i18n/index.ts';
import { type Scale, watchCanvas } from '../canvas/viewportScaler.ts';
import { BENCH_W, BLOCK, drawScene, SHELF_COLS, slotCorner, type View } from '../canvas/workbenchRenderer.ts';
import { createHands, type Host } from '../input/hands.ts';
import { type Action, bindController, createController, type Tool } from '../input/pointerController.ts';
import { type Anchor, Tag } from './Tag.tsx';

const HOVER_MS = 350, SLOT = 36, SLOT_CSS = 44;

/** Botão que se aperta no meio do trabalho das mãos. O navegador não gera click para o segundo dedo, e às vezes nem para o toque seguinte a um gesto de dois dedos.
 * detail 0 é teclado ou leitor de tela. */
const press = (run: () => void) => ({ onPointerDown: (e: PointerEvent) => e.button === 0 && run(), onClick: (e: MouseEvent) => e.detail === 0 && run() });

interface Props {
  game: GameState | null;
  /** Falso com o menu aberto: a bancada não recebe entrada. */
  active: boolean;
  /** Recebe a mudança, e não o estado pronto: dois eventos podem chegar antes de a tela redesenhar. */
  onChange: (change: (g: GameState) => GameState) => void;
  onMenu: () => void;
  onScale: (s: Scale) => void;
}

/** O canvas ocupa a tela inteira, por baixo do notch. O CSS decide onde ficam a bancada e a prateleira; aqui se mede e se desenha. */
export function Bench(props: Props) {
  const { game, active } = props;
  const [tool, setTool] = useState<Tool>('hand'), [selected, setSelected] = useState<string | null>(null), [preview, setPreview] = useState<string | null>(null);
  const [top, setTop] = useState(0), [holding, setHolding] = useState(false), [message, setMessage] = useState(''), [view, setView] = useState<View | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), bench = useRef<HTMLDivElement>(null), shelf = useRef<HTMLDivElement>(null);
  const redraw = useRef(() => {}), turn = useRef(() => {}), scaleRef = useRef<Scale | null>(null);

  /** Sempre uma linha vazia embaixo, para arrumar. */
  const rows = view?.shelf.rows ?? 1, total = Math.floor(Math.max(0, ...(game?.stock.map((o) => o.slot) ?? [])) / SHELF_COLS) + 2, first = Math.min(top, Math.max(0, total - rows));
  const scroll = (down: boolean) => setTop(Math.max(0, Math.min(total - rows, first + (down ? rows : -rows))));
  const chosen = game?.stock.some((o) => o.peca.id === selected) ? selected : null;
  const latest = useRef({ props, tool, first, chosen, scroll });
  latest.current = { props, tool, first, chosen, scroll };

  // Antes de pintar: num useEffect a bancada apareceria alguns quadros antes de ouvir a mão, e o primeiro toque se perderia.
  useLayoutEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d', { alpha: false })!;
    let scale = scaleRef.current, now: View | null = null, pan: number | null = null, frame = 0, hovered: string | undefined, hover: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      if (!scale || !bench.current || !shelf.current) return;
      const whole = el.getBoundingClientRect(), unit = (scale.k * whole.width) / el.width, b = bench.current.getBoundingClientRect(), s = shelf.current.getBoundingClientRect();
      const slot = Math.max(SLOT, Math.ceil(SLOT_CSS / unit)), room = Math.min(0, Math.floor(b.width / unit) - BENCH_W);
      pan = room ? Math.max(room, Math.min(0, pan ?? Math.round(room / 2))) : null; // não coube: começa no meio e rola arrastando o vazio
      const next: View = {
        w: scale.w, h: scale.h, unit, bench: { x: Math.floor(b.left / unit) + (pan ?? 0), y: Math.floor(b.top / unit) },
        shelf: { x: Math.floor(s.left / unit + (s.width / unit - slot * SHELF_COLS) / 2), y: Math.floor(s.top / unit), slot, rows: Math.max(1, Math.floor(s.height / unit / slot)) },
      };
      if (JSON.stringify(next) !== JSON.stringify(now)) setView((now = next));
    };
    const host: Host = {
      game: () => latest.current.props.game, view: () => now!, tool: () => latest.current.tool, top: () => latest.current.first, selected: () => latest.current.chosen,
      change: (f) => latest.current.props.onChange(f), select: setSelected, setTool, scroll: (down) => latest.current.scroll(down), menu: () => latest.current.props.onMenu(), say: setMessage, holding: setHolding,
      pan: (by) => { pan = (pan ?? 0) + by; measure(); },
    };
    const hands = createHands(host);
    const draw = () => {
      frame = 0;
      if (!scale) return;
      measure();
      const time = performance.now(), { props: { game: g }, first: line, chosen: id } = latest.current;
      if (now) drawScene(ctx, scale, now, { game: g, top: line, selected: id, ...hands.scene(time) });
      if (now && g && hands.tick(time)) request();
    };
    const request = () => void (frame ||= requestAnimationFrame(draw));
    const act = (a: Action) => {
      const over = a.type === 'point' && latest.current.tool === 'hand' ? hands.pieceAt(a) : undefined;
      if (over !== hovered || a.type !== 'point') {
        clearTimeout(hover);
        setPreview(null);
        hovered = over;
        if (over) hover = setTimeout(() => setPreview(over), HOVER_MS);
      }
      if (a.type === 'point') return;
      hands.act(a);
      request();
    };
    redraw.current = request;
    turn.current = () => act({ type: 'rotate' });

    const stopWatching = watchCanvas(el, (s) => {
      scale = scaleRef.current = s;
      // A barra e os botões crescem junto com o pixel de arte; em 4K sumiriam.
      document.documentElement.style.setProperty('--unit', `${s.k / devicePixelRatio}px`);
      latest.current.props.onScale(s);
      draw(); // já: mudar o tamanho apagou o canvas
    });
    if (!active) return stopWatching;
    measure();
    const places = new ResizeObserver(request);
    places.observe(bench.current!);
    places.observe(shelf.current!);
    const toLogical = (x: number, y: number) => {
      const r = el.getBoundingClientRect(), unit = (scale!.k * r.width) / el.width;
      return { x: (x - r.left) / unit, y: (y - r.top) / unit, unit };
    };
    const unbind = bindController(el, createController(act, (x, y) => now !== null && hands.hits(x, y)), toLogical);
    return () => (stopWatching(), places.disconnect(), unbind(), cancelAnimationFrame(frame), clearTimeout(hover));
  }, [active, game?.id]);

  useEffect(() => redraw.current());
  useLayoutEffect(() => (setTool('hand'), setSelected(null), setTop(0), setMessage('')), [game?.id]);

  const pick = (next: Tool) => (setTool(tool === next ? 'hand' : next), setMessage(''));
  const missing = game && PARTS.some((id) => !game.stock.some((o) => o.peca.blueprint_id === id));
  const shown = chosen ?? preview, anchor = shown && view && game && !holding ? anchorOf(game, view, first, shown) : null;
  const hint = tool === 'torch' ? t.game.torchHint : tool === 'patch' ? t.game.patchHint : t.game.hint;
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" style={{ cursor: tool === 'hand' ? undefined : 'crosshair' }} />
      {active && game && (
        <>
          <div className="hud">
            <header className="bar">
              <button onClick={props.onMenu}>{t.game.menu}</button>
              <strong>{game.name}</strong>
              <span>{t.common.day(game.day)}</span>
            </header>
            <div className="bench" ref={bench} />
            <p className="status" role="status">{message || hint}</p>
            <div className="tools">
              <button aria-pressed={tool === 'torch'} aria-keyshortcuts="8" {...press(() => pick('torch'))}>{t.game.torch}</button>
              <button aria-pressed={tool === 'patch'} aria-keyshortcuts="9" {...press(() => pick('patch'))}>{t.game.patch}</button>
              {(holding || game.bench.some((b) => b.id === chosen)) && (
                <button className="rotate" aria-label={t.game.rotate} aria-keyshortcuts="R" {...press(() => turn.current())}>⟳</button>
              )}
            </div>
            <div className="side">
              <div className="shelf" ref={shelf} />
              <div className="pages">
                {missing && !holding && !chosen && <button onClick={() => (props.onChange(restock), setMessage(t.game.restocked))}>{t.game.restock}</button>}
                {total > rows && (
                  <>
                    <button aria-label={t.game.up} disabled={first === 0} {...press(() => scroll(false))}>▲</button>
                    <span aria-label={t.game.page(Math.ceil(first / rows) + 1, Math.ceil(total / rows))}>{Math.ceil(first / rows) + 1}/{Math.ceil(total / rows)}</span>
                    <button aria-label={t.game.down} disabled={first >= total - rows} {...press(() => scroll(true))}>▼</button>
                  </>
                )}
              </div>
            </div>
          </div>
          {anchor && <Tag key={shown} game={game} id={shown!} anchor={anchor} preview={!chosen} onAct={(f, text) => (props.onChange(f), setSelected(null), setMessage(text))} />}
        </>
      )}
    </>
  );
}

/** A peça na tela, em px CSS; null se a linha dela não está à vista. */
function anchorOf(game: GameState, view: View, top: number, id: string): Anchor | null {
  const { unit, bench, shelf } = view, scale = (x: number, y: number, w: number, h: number) => ({ x: x * unit, y: y * unit, w: w * unit, h: h * unit });
  const placed = game.bench.find((b) => b.id === id);
  if (placed) {
    const { cells } = lay(position(game, placed)), z = cells.at(-1)!;
    return scale(bench.x + placed.x * BLOCK, bench.y + placed.y * BLOCK, (z.x - placed.x + 1) * BLOCK, (z.y - placed.y + 1) * BLOCK);
  }
  const { slot } = game.stock.find((o) => o.peca.id === id)!, row = Math.floor(slot / SHELF_COLS) - top, at = slotCorner(view, top, slot);
  return row >= 0 && row < shelf.rows ? scale(at.x, at.y, shelf.slot, shelf.slot) : null;
}
