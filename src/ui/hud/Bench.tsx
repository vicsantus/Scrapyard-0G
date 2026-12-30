import { type MouseEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fixadoresOf, OBJECTS, partOf } from '../../engine/content/objects.ts';
import { lay } from '../../engine/sim/grid.ts';
import { bring, inside, inspect, measure, spotOf, trigger } from '../../engine/sim/salvage.ts';
import { keep, loose, position, switchOn } from '../../engine/sim/worldState.ts';
import { type FixadorId, type GameState, INSPECT, type Inspector, OBJECT_IDS, type PartId, partsOf, type Tip, TIPS } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { createAir } from '../canvas/air.ts';
import type { Body } from '../canvas/effects.ts';
import { ventsOf } from '../canvas/looks.ts';
import { type Scale, watchCanvas } from '../canvas/viewportScaler.ts';
import { zoomOn } from '../canvas/zoom.ts';
import { BENCH_W, BLOCK, drawScene, type Point, SHELF_COLS, slotCorner, type View } from '../canvas/workbenchRenderer.ts';
import { distance, tipPoint, toBlocks } from '../input/aim.ts';
import { createHands, type Host, nameOf } from '../input/hands.ts';
import { type Action, bindController, createController, type Side, SLOTS, type Tool } from '../input/pointerController.ts';
import { createStrip } from '../input/strip.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Report } from './Report.tsx';
import { frameAt, type Run } from './run.ts';
import { isSteady } from './steady.ts';
import { type Anchor, Tag } from './Tag.tsx';

/** `IDLE_MS`: sem gesto, a bancada fumega e pisca nesse passo, o da simulação; não precisa de 60 quadros. */
const HOVER_MS = 350, SLOT = 36, SLOT_CSS = 44, IDLE_MS = 45;

/** Botão que se aperta no meio do trabalho das mãos. O navegador não gera click para o segundo dedo, e às vezes nem para o toque seguinte a um gesto de dois dedos.
 * detail 0 é teclado ou leitor de tela. */
const press = (run: () => void) => ({ onPointerDown: (e: PointerEvent) => e.button === 0 && run(), onClick: (e: MouseEvent) => e.detail === 0 && run() });
type Timer = ReturnType<typeof setTimeout> | undefined;
const isInspector = (tool: Tool): tool is Inspector => (INSPECT as readonly Tool[]).includes(tool);
/** Onde a partida abre: no objeto, a não ser que haja montagem à espera. */
const sideOf = (g: GameState | null): Side => (g && (g.bench.length || (!g.salvage && g.stock.length)) ? 'build' : 'strip');

/** O que a ferramenta de inspeção está lendo: uma peça ou um fio, e onde mostrar, em px CSS. */
interface Reading { id: string; wire?: FixadorId; x: number; y: number }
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
  const [side, setSide] = useState<Side>(() => sideOf(game)), [tool, setTool] = useState<Tool>('hand'), [tip, setTip] = useState<Tip>('hex'), [fan, setFan] = useState(false), [reading, setReading] = useState<Reading | null>(null), [zoom, setZoom] = useState<FixadorId | null>(null);
  const [selected, setSelected] = useState<string | null>(null), [preview, setPreview] = useState<string | null>(null);
  const [top, setTop] = useState(0), [holding, setHolding] = useState(false), [message, setMessage] = useState(''), [view, setView] = useState<View | null>(null);
  /** A alavanca puxada, e se os ticks já acabaram: aí o laudo abre. */
  const [run, setRun] = useState<Run | null>(null), [ended, setEnded] = useState(false), [missing, setMissing] = useState<string[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null), bench = useRef<HTMLDivElement>(null), shelf = useRef<HTMLDivElement>(null);
  const redraw = useRef(() => {}), remeasure = useRef(() => {}), turn = useRef(() => {}), scaleRef = useRef<Scale | null>(null);

  /** Sempre uma linha vazia embaixo, para arrumar. */
  const rows = view?.shelf.rows ?? 1, total = Math.floor(Math.max(0, ...(game?.stock.map((o) => o.slot) ?? [])) / SHELF_COLS) + 2, first = Math.min(top, Math.max(0, total - rows));
  const scroll = (down: boolean) => setTop(Math.max(0, Math.min(total - rows, first + (down ? rows : -rows))));
  const exists = (id: string | null) => !!id && !!game && (game.stock.some((o) => o.peca.id === id) || (side === 'strip' && !!game.salvage && id in OBJECTS[game.salvage.object].spots && !game.salvage.out.includes(id as PartId)));
  const chosen = exists(selected) ? selected : null;
  /** A linha de corte ampliada. Solta, a ampliação fecha sozinha. */
  const zoomed = zoom && game?.salvage && fixadoresOf(game.salvage.object).some((f) => f.id === zoom) && !game.salvage.loose.includes(zoom) ? zoom : null;
  const stop = () => (setRun(null), setEnded(false), setMessage(''));
  const pull = () =>
    props.onChange((g) => {
      const on = switchOn(g), free = on ? [] : loose(g);
      setSelected(null);
      setMissing(free);
      if (!on) return setMessage(free.length ? t.game.looseParts(free.map((id) => nameOf(g, id)).join(', ')) : t.invalid.EMPTY), g;
      setTool('hand');
      setEnded(false);
      setRun({ before: g, result: on.result, start: performance.now() });
      return on.state;
    });
  const pick = (next: Tool) => (setTool(tool === next ? 'hand' : next), setMessage(''), setReading(null), setFan(false), setSelected(null));
  const turnOver = () => {
    const to: Side = side === 'strip' ? 'build' : 'strip';
    setSide(to);
    if (!SLOTS[to].includes(tool) || tool === 'polish') setTool('hand');
    setSelected(null);
    setReading(null);
    setMessage('');
  };
  const latest = useRef({ props, side, tool, tip, first, chosen, zoomed, scroll, run, ended, missing, pull, stop, pick, turnOver });
  latest.current = { props, side, tool, tip, first, chosen, zoomed, scroll, run, ended, missing, pull, stop, pick, turnOver };

  // Antes de pintar: num useEffect a bancada apareceria alguns quadros antes de ouvir a mão, e o primeiro toque se perderia.
  useLayoutEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d', { alpha: false })!, steady = isSteady();
    let scale = scaleRef.current, lens: Scale | null = null, now: View | null = null, pan: number | null = null, frame = 0, idle: Timer, hovered: string | undefined, hover: Timer;
    const measureView = () => {
      if (!scale || !bench.current || !shelf.current) return;
      const whole = el.getBoundingClientRect(), unit = (scale.k * whole.width) / el.width, b = bench.current.getBoundingClientRect(), s = shelf.current.getBoundingClientRect();
      const line = strip.near(), near = line && zoomOn(line, scale, unit, { x: b.left, y: b.top, w: b.width, h: b.height });
      lens = near?.scale ?? null;
      if (near) return void (now = near.view); // fora do estado: a prateleira continua com as linhas de antes
      const slot = Math.max(SLOT, Math.ceil(SLOT_CSS / unit)), room = Math.min(0, Math.floor(b.width / unit) - BENCH_W);
      pan = room ? Math.max(room, Math.min(0, pan ?? Math.round(room / 2))) : null; // não coube: começa no meio e rola arrastando o vazio
      const next: View = {
        w: scale.w, h: scale.h, unit, bench: { x: Math.floor(b.left / unit) + (pan ?? 0), y: Math.floor(b.top / unit) },
        shelf: { x: Math.floor(s.left / unit + (s.width / unit - slot * SHELF_COLS) / 2), y: Math.floor(s.top / unit), slot, rows: Math.max(1, Math.floor(s.height / unit / slot)) },
      };
      if (JSON.stringify(next) !== JSON.stringify(now)) setView((now = next));
    };
    const host: Host = {
      game: () => latest.current.props.game, view: () => now!, side: () => latest.current.side, tool: () => latest.current.tool, tip: () => latest.current.tip, steady: () => steady, top: () => latest.current.first, selected: () => latest.current.chosen,
      change: (f) => latest.current.props.onChange(f), select: setSelected, setTool, scroll: (down) => latest.current.scroll(down), menu: () => latest.current.props.onMenu(), say: setMessage, holding: setHolding, zoom: () => latest.current.zoomed, setZoom,
      pan: (by) => { pan = (pan ?? 0) + by; measureView(); },
    };
    const hands = createHands(host), strip = createStrip(host, hands), onSide = () => (latest.current.side === 'strip' ? strip : hands);
    const air = createAir(), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const draw = () => {
      frame = 0;
      clearTimeout(idle);
      if (!scale) return;
      measureView();
      const time = performance.now(), { props: { game: g }, side: at, first: line, chosen: id, run: r, ended: over, missing: free } = latest.current, f = r && frameAt(r, time), live = f && !over;
      if (live) {
        if (f.over) setEnded(true);
        const names = [...new Set(f.reactions.map((x) => t.reactions[x.reacao_id]))].join(', ');
        setMessage(t.game.running(f.tick, f.instability.toLocaleString(lang, { maximumFractionDigits: 0 }), names));
      }
      const seen = live ? r.before : g, scene = { ...hands.scene(time), strip: strip.scene(time) }, bodies = seen ? bodiesOf(seen, at, [...(scene.hand?.parts.map((b) => b.id) ?? []), scene.strip.carried?.part ?? '']) : [];
      if (now) drawScene(ctx, lens ?? scale, now, {
        game: seen, side: at, time, top: line, selected: id, ...scene, loose: free, bodies, air: air.update(bodies, time, calm.matches), still: calm.matches,
        lit: live ? f.reactions.flatMap((x) => x.pecas_envolvidas_ids) : [], gauge: live ? f.instability : null,
      });
      if (!now || !g) return;
      if (onSide().tick(time) || live) request();
      else if (bodies.length || air.update(bodies, time, calm.matches)) idle = setTimeout(request, IDLE_MS);
    };
    const request = () => void (frame ||= requestAnimationFrame(draw));

    /** A ferramenta de inspeção passou por aqui: mostra o número, e confirma o tesouro se for o caso. */
    const read = (a: Action & Point & { touch: boolean }, lifted: boolean) => {
      const { props: { game: g, onChange }, side: at, tool: using } = latest.current, p = lifted ? tipPoint(a, a.touch, now!) : a, q = toBlocks(now!, p);
      if (!g || !isInspector(using)) return;
      const wire = using === 'geiger' && at === 'strip' && g.salvage ? OBJECTS[g.salvage.object].fixadores.find((f) => f.kind === 'wire' && f.role === 'pirate' && !g.salvage!.loose.includes(f.id) && distance(f.at, q) < 0.6) : undefined;
      const id = wire ? partOf(wire.id) : onSide().pieceAt(p);
      setReading(id ? { id, wire: wire?.id, x: p.x * now!.unit, y: p.y * now!.unit } : null);
      if (id && !wire && at === 'strip' && g.salvage && id in OBJECTS[g.salvage.object].spots) onChange((s) => { const next = inspect(s, id as PartId, using); if (next !== s) setMessage(t.found[OBJECTS[s.salvage!.object].treasure.id]); return next; });
    };
    const act = (a: Action) => {
      const { run: r, ended: done, side: at, tool: using, tip: bit } = latest.current;
      // Com a alavanca puxada nada mais recebe entrada: qualquer toque pula para o laudo, e Esc fecha o laudo.
      if (r) return ['point', 'move', 'drop', 'release'].includes(a.type) ? undefined : !done ? setEnded(true) : a.type === 'escape' ? latest.current.stop() : undefined;
      const over = a.type === 'point' && using === 'hand' ? onSide().pieceAt(a) : undefined;
      if (over !== hovered || a.type !== 'point') {
        clearTimeout(hover);
        setPreview(null);
        hovered = over;
        if (over) hover = setTimeout(() => setPreview(over), HOVER_MS);
      }
      if (isInspector(using)) {
        if (a.type === 'point' || a.type === 'tap' || a.type === 'hold') return read(a, false);
        if (a.type === 'grab' || a.type === 'move') return read(a, true);
        if (a.type === 'miss') return setReading(null);
        if (a.type === 'press' || a.type === 'drop' || a.type === 'release') return;
      }
      if (a.type === 'point') return;
      if (latest.current.missing.length) setMissing([]);
      const busy = strip.busy();
      switch (a.type) {
        case 'power': return busy || at !== 'build' ? undefined : latest.current.pull();
        case 'flip': return busy ? undefined : latest.current.turnOver();
        case 'tip': return busy || using !== 'wrench' ? undefined : setTip(TIPS[(TIPS.indexOf(bit) + 1) % TIPS.length]);
        case 'slot': { const next = SLOTS[at][a.slot - 1]; return busy || (at === 'build' && next === 'polish') ? undefined : latest.current.pick(next); }
      }
      if (a.type === 'escape' && !busy) setReading(null);
      onSide().act(a);
      request();
    };
    redraw.current = request;
    remeasure.current = measureView;
    turn.current = () => act({ type: 'rotate' });

    const stopWatching = watchCanvas(el, (s) => {
      scale = scaleRef.current = s;
      setZoom(null); // girou o aparelho
      // A barra e os botões crescem junto com o pixel de arte; em 4K sumiriam.
      document.documentElement.style.setProperty('--unit', `${s.k / devicePixelRatio}px`);
      latest.current.props.onScale(s);
      draw(); // já: mudar o tamanho apagou o canvas
    });
    if (!active) return () => (stopWatching(), clearTimeout(idle));
    measureView();
    const places = new ResizeObserver(request);
    places.observe(bench.current!);
    places.observe(shelf.current!);
    const toLogical = (x: number, y: number) => {
      const r = el.getBoundingClientRect(), unit = now?.unit ?? (scale!.k * r.width) / el.width;
      return { x: (x - r.left) / unit, y: (y - r.top) / unit, unit };
    };
    const unbind = bindController(el, createController(act, (x, y) => now !== null && (isInspector(latest.current.tool) || onSide().hits(x, y))), toLogical);
    return () => (stopWatching(), places.disconnect(), unbind(), cancelAnimationFrame(frame), clearTimeout(idle), clearTimeout(hover));
  }, [active, game?.id]);

  useEffect(() => { if (zoom && !zoomed) setZoom(null); });
  useLayoutEffect(() => remeasure.current(), [zoomed]); // já: esperar o quadro deixaria o próximo toque com a medida velha
  useEffect(() => redraw.current());
  useLayoutEffect(() => (setSide(sideOf(game)), setTool('hand'), setFan(false), setReading(null), setZoom(null), setSelected(null), setTop(0), setMissing([]), stop()), [game?.id]);

  const shown = chosen ?? (exists(preview) ? preview : null), anchor = shown && view && game && !holding && !run && !zoomed ? anchorOf(game, view, first, shown) : null;
  const hint = side === 'strip' || isInspector(tool) ? t.strip.hints[tool as keyof typeof t.strip.hints] : tool === 'torch' ? t.game.torchHint : tool === 'patch' ? t.game.patchHint : tool === 'wrench' ? t.game.boltHint : t.game.hint;
  const other: Side = side === 'strip' ? 'build' : 'strip', choosing = side === 'strip' && !!game && !game.salvage;
  const slot = (id: Tool, key: number, off = false) => (
    <button key={id} disabled={run !== null || off} aria-label={t.strip.tools[id]} title={`${t.strip.tools[id]} (${key})`} aria-pressed={tool === id} aria-keyshortcuts={String(key)} {...press(() => !off && pick(id))}><Icon name={id as IconName} /></button>
  );
  const paged = total > rows, pages = `${Math.ceil(first / rows) + 1}/${Math.ceil(total / rows)}`;
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" style={{ cursor: tool === 'hand' ? undefined : 'crosshair' }} />
      {active && game && (
        <>
          <div className={zoomed ? 'hud near' : 'hud'} onMouseDown={(e) => e.preventDefault() /* o clique não prende o foco no botão, e Espaço continua sendo a alavanca */}>
            <header className="bar">
              {/* No dedo vale o soltar: num toque demorado o click não vem, e quando vem acerta o Menu, que volta a este lugar. */}
              {zoomed && <button key="back" className="back" onTouchEnd={(e) => (e.preventDefault(), setZoom(null))} onClick={() => setZoom(null)}>{t.common.back}</button>}
              <button key="menu" aria-label={t.game.menu} onClick={props.onMenu}><span className="long">{t.game.menu}</span><span className="brief">≡</span></button>
              <strong>{game.name}</strong>
              <span className="long">{t.common.day(game.day)}</span>
              <button className="flip" aria-label={t.strip.flip(t.strip.side[other])} aria-keyshortcuts="M" disabled={run !== null || holding} {...press(turnOver)}><span className="long">{t.strip.side[other]}</span><span className="brief">{t.strip.short[other]}</span></button>
              {side === 'build' && <button className="power" aria-keyshortcuts="Space" disabled={run !== null} {...press(pull)}>{t.game.power}</button>}
            </header>
            <div className="bench" ref={bench} />
            {choosing && (
              <div className="chooser" role="group" aria-label={t.strip.choose}>
                <h2>{t.strip.choose}</h2>
                {OBJECT_IDS.map((n) => <button key={n} disabled={n > game.unlocked} title={n > game.unlocked ? t.strip.closed : undefined} onClick={() => (props.onChange((g) => bring(g, n)), setMessage(''))}>{t.objects[n]}</button>)}
              </div>
            )}
            <p className={message ? 'status said' : 'status'} role="status">{message || hint}</p>
            {paged && <span className="count" aria-hidden="true">{pages}</span>}
            <div className="slots">
              <button className="inspect" disabled={run !== null} aria-label={t.strip.inspect} aria-expanded={fan} aria-pressed={isInspector(tool)} {...press(() => (isInspector(tool) ? pick(tool) : setFan(!fan)))}><Icon name={isInspector(tool) ? tool : 'inspect'} /></button>
              {side === 'build' && (holding || game.bench.some((b) => b.id === chosen)) && (
                <button className="rotate" aria-label={t.game.rotate} aria-keyshortcuts="R" {...press(() => turn.current())}>⟳</button>
              )}
              {SLOTS[side].slice(5).map((id, i) => slot(id, i + 6, side === 'build' && id === 'polish'))}
            </div>
            <div className={fan ? 'inspectors open' : 'inspectors'}>{INSPECT.map((id, i) => slot(id, i + 1))}</div>
            {tool === 'wrench' && side === 'strip' && (
              <div className="tips" role="group">{TIPS.map((id) => <button key={id} aria-label={t.strip.tips[id]} title={`${t.strip.tips[id]} (T)`} aria-pressed={tip === id} aria-keyshortcuts="T" {...press(() => setTip(id))}><Icon name={id} /></button>)}</div>
            )}
            <div className="side">
              <div className="shelf" ref={shelf} />
              <div className="pages">
                {paged && (
                  <>
                    <button aria-label={t.game.up} disabled={first === 0} {...press(() => scroll(false))}>▲</button>
                    <span aria-label={t.game.page(Math.ceil(first / rows) + 1, Math.ceil(total / rows))}>{pages}</span>
                    <button aria-label={t.game.down} disabled={first >= total - rows} {...press(() => scroll(true))}>▼</button>
                  </>
                )}
              </div>
            </div>
            {run && ended && <Report run={run} onClose={stop} onKeep={() => (stop(), props.onChange((g) => { const next = keep(g); setMessage(t.game.shelved(nameOf(next, next.stock.at(-1)!.peca.id))); return next; }))} />}
          </div>
          {anchor && <Tag key={shown} game={game} id={shown!} anchor={anchor} preview={!chosen} onAct={(f, text) => (props.onChange(f), setSelected(null), setMessage(text))} />}
          {reading && isInspector(tool) && exists(reading.id) && <Readout game={game} tool={tool} reading={reading} />}
        </>
      )}
    </>
  );
}

/** As peças à vista na bancada, menos as que estão na mão. São elas que soltam fumaça e faísca. */
function bodiesOf(g: GameState, side: Side, carried: readonly string[]): Body[] {
  if (side === 'strip') return g.salvage ? partsOf(g.salvage.object).filter((id) => !g.salvage!.out.includes(id) && !carried.includes(id)).map((id) => { const peca = inside(g, id); return { id, ...spotOf(g, id), attrs: peca.atributos_base, vents: ventsOf(peca, 0) }; }) : [];
  return g.bench.filter((b) => !carried.includes(b.id)).map((b) => {
    const q = position(g, b), { cells } = lay(q), z = cells.at(-1)!;
    return { id: b.id, x: b.x, y: b.y, w: z.x - b.x + 1, h: z.y - b.y + 1, attrs: q.peca.atributos_base, vents: ventsOf(q.peca, b.turns) };
  });
}

/** O mostrador da ferramenta: o número exato do que ela mede. O achado vem à parte, e o número continua o verdadeiro. */
function Readout({ game, tool, reading: { id, wire, x, y } }: { game: GameState; tool: Inspector; reading: Reading }) {
  const owned = game.stock.find((o) => o.peca.id === id)?.peca, peca = owned ?? inside(game, id as PartId), treasure = game.salvage && OBJECTS[game.salvage.object].treasure;
  const values = measure(peca.atributos_base, tool).map(([a, v]) => `${t.attributes[a]} ${v.toLocaleString(lang, { maximumFractionDigits: 0 })}`).join(', ') || t.strip.nothing;
  const found = !owned && !wire && !!game.salvage?.found && treasure!.part === id && treasure!.tools.includes(tool);
  return (
    <output className={found ? 'readout found' : 'readout'} style={{ left: Math.max(4, Math.min(x + 14, innerWidth - 180)), top: Math.max(4, y - 60) }}>
      <strong>{writeName(peca.nome, lang)}</strong>
      <span>{wire ? (wire === trigger(game) ? t.strip.live : t.strip.dead) : values}</span>
      {found && <em>{t.found[treasure!.id]}</em>}
    </output>
  );
}

/** A peça na tela, em px CSS; null se a linha dela não está à vista. */
function anchorOf(game: GameState, view: View, top: number, id: string): Anchor | null {
  const { unit, bench, shelf } = view, scale = (x: number, y: number, w: number, h: number) => ({ x: x * unit, y: y * unit, w: w * unit, h: h * unit });
  if (id.startsWith('peca.')) { const b = spotOf(game, id as PartId); return scale(bench.x + b.x * BLOCK, bench.y + b.y * BLOCK, b.w * BLOCK, b.h * BLOCK); }
  const placed = game.bench.find((b) => b.id === id);
  if (placed) {
    const { cells } = lay(position(game, placed)), z = cells.at(-1)!;
    return scale(bench.x + placed.x * BLOCK, bench.y + placed.y * BLOCK, (z.x - placed.x + 1) * BLOCK, (z.y - placed.y + 1) * BLOCK);
  }
  const { slot } = game.stock.find((o) => o.peca.id === id)!, row = Math.floor(slot / SHELF_COLS) - top, at = slotCorner(view, top, slot);
  return row >= 0 && row < shelf.rows ? scale(at.x, at.y, shelf.slot, shelf.slot) : null;
}
