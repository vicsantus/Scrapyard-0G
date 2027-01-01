import { type MouseEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fixadoresOf, OBJECTS, partOf } from '../../engine/content/objects.ts';
import { equip, inspectOffer, referenceOf, withOffer } from '../../engine/sim/counter.ts';
import { lay } from '../../engine/sim/grid.ts';
import { bring, inside, inspect, measure, spotOf, treasureOf, trigger } from '../../engine/sim/salvage.ts';
import { keep, loose, position, stored, stow, switchOn } from '../../engine/sim/worldState.ts';
import { BAG, type FixadorId, type GameState, INSPECT, type Inspector, type PartId, partsOf, type Salvage, type Tip, TIPS } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { runCues } from '../audio/cues.ts';
import { createEar } from '../audio/ear.ts';
import { gestureSound } from '../audio/gestures.ts';
import { sound } from '../audio/sound.ts';
import { soundsOf } from '../audio/voices.ts';
import { createAir } from '../canvas/air.ts';
import type { Body } from '../canvas/effects.ts';
import { ventsOf } from '../canvas/looks.ts';
import { faceSize, type Scale, shipSize, watchCanvas } from '../canvas/viewportScaler.ts';
import { zoomOn } from '../canvas/zoom.ts';
import { BENCH_W, BLOCK, drawScene, type Point, RACK, RACK_SIZE, rackCorner, SHELF_COLS, slotCorner, type View } from '../canvas/workbenchRenderer.ts';
import { distance, tipPoint, toBlocks } from '../input/aim.ts';
import { createHands, type Host, nameOf } from '../input/hands.ts';
import { type Action, bindController, createController, type Side, SLOTS, type Tool } from '../input/pointerController.ts';
import { createStrip, pliersRule } from '../input/strip.ts';
import { attempt, graduated, type Knob, type LessonId, lessonOf, LESSONS, placeFor, stepOf, type Ui } from './guide.ts';
import { LessonCard, StepCard } from './Guide.tsx';
import type { Ask } from './Confirm.tsx';
import { Bar } from './Bar.tsx';
import { Counter, QUIET, type Talk } from './Counter.tsx';
import { credits } from './credits.ts';
import { Icon, type IconName } from './Icon.tsx';
import { meter } from './meter.ts';
import { Office } from './Office.tsx';
import { highContrast, prefs } from './prefs.ts';
import { Buyers, Report } from './Report.tsx';
import { frameAt, type Run } from './run.ts';
import { isSteady } from './steady.ts';
import { type Anchor, Tag } from './Tag.tsx';

/** `IDLE_MS`: sem gesto, a bancada fumega e pisca nesse passo, o da simulação; não precisa de 60 quadros. */
const HOVER_MS = 350, SLOT = 36, SLOT_CSS = 44, IDLE_MS = 45;
/** Peça tocada soa por este tempo: a etiqueta pode ficar aberta, o som não. `REST`: o volume da criação enquanto se lê o laudo. */
const FOCUS_MS = 5000, REST = 0.35;

/** Botão que se aperta no meio do trabalho das mãos. O navegador não gera click para o segundo dedo, e às vezes nem para o toque seguinte a um gesto de dois dedos.
 * detail 0 é teclado ou leitor de tela. */
const press = (run: () => void) => ({ onPointerDown: (e: PointerEvent) => e.button === 0 && run(), onClick: (e: MouseEvent) => e.detail === 0 && run() });
type Timer = ReturnType<typeof setTimeout> | undefined;
const isInspector = (tool: Tool): tool is Inspector => (INSPECT as readonly Tool[]).includes(tool);
/** O que está na bancada deste lado: no Balcão, o objeto do cliente; no Escritório e na Prateleira, nada. */
const seenFrom = <G extends GameState | null>(g: G, side: Side) => (g && side === 'counter' ? withOffer(g) : g && (side === 'office' || side === 'shelf') ? { ...g, salvage: null } : g) as G;

/** O que a ferramenta de inspeção está lendo: uma peça ou um fio, e onde mostrar, em px CSS. */
interface Reading { id: string; wire?: FixadorId; x: number; y: number }
interface Props {
  game: GameState | null;
  /** A estação aberta; no pátio, a última que esteve. */
  side: Side;
  /** Falso no pátio e com o menu aberto: a bancada não recebe entrada, não desenha nem soa, mas nada do que estava em curso se perde. */
  active: boolean;
  /** Sai para o pátio. */
  onLeave: () => void;
  /** Recebe a mudança, e não o estado pronto: dois eventos podem chegar antes de a tela redesenhar. */
  onChange: (change: (g: GameState) => GameState) => void;
  onMenu: () => void;
  onScale: (s: Scale) => void;
  onAsk: (ask: Ask) => void;
  /** Esta partida está no guia, e que lições o aparelho já deu. */
  guided: boolean;
  learned: readonly LessonId[];
  onGuideEnd: () => void;
  onLearn: (lessons: readonly LessonId[]) => void;
}

/** O canvas ocupa a tela inteira, por baixo do notch. O CSS decide onde ficam a bancada e a prateleira; aqui se mede e se desenha. */
export function Bench(props: Props) {
  const { game, active, side } = props;
  const [tool, setTool] = useState<Tool>('hand'), [tip, setTip] = useState<Tip>('hex'), [fan, setFan] = useState(false), [reading, setReading] = useState<Reading | null>(null), [zoom, setZoom] = useState<FixadorId | null>(null);
  const [selected, setSelected] = useState<string | null>(null), [preview, setPreview] = useState<string | null>(null);
  const [top, setTop] = useState(0), [page, setPage] = useState(0), [holding, setHolding] = useState(false), [message, setMessage] = useState(''), [view, setView] = useState<View | null>(null);
  /** A alavanca puxada, e se os ticks já acabaram: aí o laudo abre. */
  const [run, setRun] = useState<Run | null>(null), [ended, setEnded] = useState(false), [missing, setMissing] = useState<string[]>([]);
  /** O guia acabou de desfazer um erro; e as lições que a pessoa já leu, e fechou. */
  const [undone, setUndone] = useState(false), [got, setGot] = useState<readonly LessonId[]>([]);
  /** A barganha em curso, e a peça que estava à mostra: ir buscar outra no lado Montar não desfaz nada. */
  const [talk, setTalk] = useState<Talk>(QUIET), kept = useRef<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), bench = useRef<HTMLDivElement>(null), shelf = useRef<HTMLDivElement>(null);
  const redraw = useRef(() => {}), remeasure = useRef(() => {}), turn = useRef(() => {}), scaleRef = useRef<Scale | null>(null);

  const rows = view?.shelf.rows ?? 1, total = BAG / SHELF_COLS, first = Math.min(top, Math.max(0, total - rows));
  /** As telas da estante: as que têm peça. */
  const leaves = Math.floor(Math.max(0, ...(game ? stored(game, 'shelf').map((o) => o.slot) : [])) / RACK_SIZE) + 1, leaf = Math.min(page, leaves - 1), turnLeaf = (next: boolean) => setPage(Math.max(0, Math.min(leaves - 1, leaf + (next ? 1 : -1))));
  const scroll = (down: boolean) => setTop(Math.max(0, Math.min(total - rows, first + (down ? rows : -rows))));
  const table = seenFrom(game, side)?.salvage, exists = (id: string | null) => !!id && !!game && (game.stock.some((o) => o.peca.id === id) || (side !== 'build' && !!table && id in OBJECTS[table.object].spots && !table.out.includes(id as PartId)));
  const chosen = exists(selected) ? selected : null;
  /** A linha de corte ampliada. Solta, a ampliação fecha sozinha. */
  const zoomed = zoom && game?.salvage && fixadoresOf(game.salvage.object).some((f) => f.id === zoom) && !game.salvage.loose.includes(zoom) ? zoom : null;
  const ui: Ui = { side, tool, tip, report: run !== null && ended, shown: game?.stock.find((o) => o.peca.id === chosen)?.peca.blueprint_id === 'BAKED' }, step = props.guided && game ? stepOf(game, ui) : null, lesson = !props.guided && game && !run ? lessonOf(game, ui, props.learned) : null;
  /** O guia só deixa apertar o que o passo pede, e largar o que está na mão. */
  const can = (knob: Knob) => !step || step.may.includes(knob) || (knob === tool && tool !== 'hand');
  /** Toda mudança da partida passa por aqui: no guia e nas lições, o erro é recusado e a partida continua como estava. Falso: nada mudou. */
  const change = (f: (g: GameState) => GameState): boolean => {
    let changed = false;
    props.onChange((g) => {
      const { game: after, spoiled, lessons } = attempt(g, f, ui, props.guided, props.learned);
      if (after === g && !spoiled) return g;
      changed = after !== g;
      setUndone(spoiled);
      if (spoiled) sound.cue(['error']);
      if (lessons.length) props.onLearn(lessons);
      return after;
    });
    return changed;
  };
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
  const pick = (next: Tool) => {
    setMessage('');
    if (side === 'counter' && tool !== next && isInspector(next)) {
      // A ferramenta gasta a paciência de quem espera, e o último ponto é das ofertas.
      let tired = false;
      change((g) => { const on = equip(g, next, prefs().patience); tired = !on; return on ?? g; });
      if (tired) return setFan(false), setMessage(t.counter.tired);
    }
    setUndone(false);
    setTool(tool === next ? 'hand' : next);
    setReading(null);
    setFan(false);
    setSelected(null);
  };
  // Outra estação: larga o que não serve nela. Sair para o pátio e voltar à mesma não muda nada.
  const from = useRef(side);
  useLayoutEffect(() => {
    const before = from.current;
    if (before === side) return;
    from.current = side;
    // No Balcão a ferramenta custa paciência: quem chega lá com uma na mão a larga.
    if (!SLOTS[side].includes(tool) || tool === 'polish' || side === 'counter' || before === 'counter') setTool('hand');
    if (before === 'counter') kept.current = selected;
    setSelected(side === 'counter' && game?.client?.kind === 'buy' ? kept.current : null);
    setReading(null);
    setFan(false);
    setMessage('');
  }, [side]);
  const latest = useRef({ props, step, change, can, side, tool, tip, first, leaf, chosen, reading, zoomed, scroll, turnLeaf, run, ended, missing, pull, stop, pick });
  latest.current = { props, step, change, can, side, tool, tip, first, leaf, chosen, reading, zoomed, scroll, turnLeaf, run, ended, missing, pull, stop, pick };

  // Antes de pintar: num useEffect a bancada apareceria alguns quadros antes de ouvir a mão, e o primeiro toque se perderia.
  useLayoutEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d', { alpha: false })!, steady = isSteady(), contrast = highContrast();
    let scale = scaleRef.current, lens: Scale | null = null, now: View | null = null, frame = 0, idle: Timer, hovered: string | undefined, quiet: string | undefined, hover: Timer, flowing = false;
    const measureView = () => {
      if (!scale || !bench.current || !shelf.current) return;
      const whole = el.getBoundingClientRect(), unit = (scale.k * whole.width) / el.width, b = bench.current.getBoundingClientRect(), s = shelf.current.getBoundingClientRect();
      const line = strip.near(), near = line && zoomOn(line, scale, unit, { x: b.left, y: b.top, w: b.width, h: b.height });
      lens = near?.scale ?? null;
      if (near) return void (now = near.view); // fora do estado: a prateleira continua com as linhas de antes
      const slot = Math.max(SLOT, Math.ceil(SLOT_CSS / unit));
      const next: View = {
        w: scale.w, h: scale.h, unit, bench: { x: Math.floor(b.left / unit), y: Math.floor(b.top / unit) },
        shelf: { x: Math.floor(s.left / unit + (s.width / unit - slot * SHELF_COLS) / 2), y: Math.floor(s.top / unit), slot, rows: Math.max(1, Math.min(BAG / SHELF_COLS, Math.floor(s.height / unit / slot))) },
      };
      if (JSON.stringify(next) !== JSON.stringify(now)) setView((now = next));
    };
    const host: Host = {
      game: () => seenFrom(latest.current.props.game, latest.current.side), view: () => now!, side: () => latest.current.side, tool: () => latest.current.tool, tip: () => latest.current.tip, steady: () => steady, top: () => latest.current.first, page: () => latest.current.leaf, selected: () => latest.current.chosen,
      change: (f) => void latest.current.change(f), select: setSelected, setTool, scroll: (down) => latest.current.scroll(down), leaf: (next) => latest.current.turnLeaf(next), leave: () => latest.current.props.onLeave(), say: setMessage, holding: setHolding, zoom: () => latest.current.zoomed, setZoom, play: (cue) => sound.cue([cue]),
      open: (id) => { const { step: now, props: { game: g } } = latest.current, part = g?.stock.find((o) => o.peca.id === id)?.peca.blueprint_id ?? id; return !now || (now.fix as readonly string[]).includes(part) || (now.parts as readonly string[]).includes(part); },
    };
    const hands = createHands(host), strip = createStrip(host, hands), onSide = () => (latest.current.side === 'build' || latest.current.side === 'shelf' ? hands : strip);
    const ear = createEar();
    let ticked = -1, heard: Run | null = null, touched: { id: string; since: number } | null = null;
    /** O que soa agora: a criação ligada, o gesto ou a peça em foco, nesta ordem. Verdadeiro: precisa de outro quadro para saber a hora de calar. */
    const listen = (time: number, g: GameState, scene: ReturnType<typeof hands.scene> & { strip: ReturnType<typeof strip.scene> }): boolean => {
      const { run: r, ended: over, side: at, chosen: id } = latest.current;
      if (r) {
        const f = frameAt(r, time), last = r.result.ticks_ate_resolucao, done = over || f.over;
        if (r !== heard) [heard, ticked] = [r, -1];
        if (ticked <= last) { sound.cue(runCues(r.result, ticked, f.tick, done)); ticked = done ? last + 1 : f.tick; }
        const gain = done ? (r.result.falha ? 0 : REST) : 0.4 + (0.6 * f.tick) / last;
        sound.sustain(gain ? soundsOf(r.result.vetor_resultante).map((x) => ({ ...x, gain })) : []);
        return false;
      }
      const { doing, strain, clicks } = ear(g, { active: scene.strip.active, flame: scene.flame, bead: scene.bead, dial: scene.dial }, time);
      if (clicks) sound.cue(['ratchet']);
      if (doing) return sound.sustain(gestureSound(doing, strain)), true;
      if (id !== (touched?.id ?? null)) touched = id ? { id, since: time } : null;
      const focus = scene.strip.carried?.part ?? scene.hand?.parts[0].id ?? latest.current.reading?.id ?? hovered ?? (touched && time - touched.since < FOCUS_MS ? touched.id : undefined);
      const peca = focus && (g.stock.find((o) => o.peca.id === focus)?.peca ?? (at !== 'build' && g.salvage && focus in OBJECTS[g.salvage.object].spots && !g.salvage.out.includes(focus as PartId) ? inside(g, focus as PartId) : undefined));
      sound.sustain(peca ? soundsOf(peca.atributos_base) : []);
      return !!peca && focus === touched?.id;
    };
    /** O que o passo do guia aponta no desenho. */
    const hintOf = (g: GameState | null) => {
      const { step: now, tool: using, side: at } = latest.current;
      if (!now || !g || latest.current.run) return null;
      const ids = using !== 'hand' || now.text === 'offer' ? [] : at === 'strip' ? now.parts : at === 'counter' ? g.stock.filter((o) => (now.parts as readonly string[]).includes(o.peca.blueprint_id)).map((o) => o.peca.id) : now.n === 11 ? g.stock.filter((o) => (now.parts as readonly string[]).includes(o.peca.blueprint_id) && !g.bench.some((b) => b.id === o.peca.id)).map((o) => o.peca.id) : [];
      return { ids, cells: now.n === 11 ? placeFor(g) : [] };
    };
    const air = createAir(), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const draw = () => {
      frame = 0;
      clearTimeout(idle);
      if (!scale || !active) return; // escondida, nem desenha nem entra na conta dos quadros
      measureView();
      const time = performance.now(), { props: { game: whole }, side: at, first: line, leaf: sheet, chosen: id, run: r, ended: over, missing: free } = latest.current, f = r && frameAt(r, time), live = f && !over, g = seenFrom(whole, at);
      if (live) {
        if (f.over) setEnded(true);
        const names = [...new Set(f.reactions.map((x) => t.reactions[x.reacao_id]))].join(', ');
        setMessage(t.game.running(f.tick, f.instability.toLocaleString(lang, { maximumFractionDigits: 0 }), names));
      }
      const seen = live ? r.before : g, scene = { ...hands.scene(time), strip: strip.scene(time) }, bodies = seen ? bodiesOf(seen, at, [...(scene.hand?.parts.map((b) => b.id) ?? []), scene.strip.carried?.part ?? '']) : [];
      if (now) drawScene(ctx, lens ?? scale, now, {
        game: seen, side: at, time, top: line, page: sheet, selected: id, ...scene, loose: free, bodies, air: air.update(bodies, time, calm.matches), still: calm.matches, contrast, hint: hintOf(seen),
        lit: live ? f.reactions.flatMap((x) => x.pecas_envolvidas_ids) : [], gauge: live ? f.instability : null,
      });
      meter.frame(time, performance.now() - time, flowing);
      flowing = false;
      if (!now || !g) return;
      const sounding = active && listen(time, g, scene);
      if (onSide().tick(time) || live) { flowing = true; request(); }
      else if (sounding || bodies.length || air.update(bodies, time, calm.matches)) idle = setTimeout(request, IDLE_MS);
    };
    const request = () => void (frame ||= requestAnimationFrame(draw));

    /** A ferramenta de inspeção passou por aqui: mostra o número, e confirma o tesouro se for o caso. */
    const read = (a: Action & Point & { touch: boolean }, lifted: boolean) => {
      const { props: { game: whole, onLearn }, change, side: at, tool: using } = latest.current, g = seenFrom(whole, at), p = lifted ? tipPoint(a, a.touch, now!) : a, q = toBlocks(now!, p);
      if (!g || !isInspector(using)) return;
      const wire = using === 'geiger' && at !== 'build' && g.salvage ? OBJECTS[g.salvage.object].fixadores.find((f) => f.kind === 'wire' && f.role === 'pirate' && !g.salvage!.loose.includes(f.id) && distance(f.at, q) < 0.6) : undefined;
      const id = wire ? partOf(wire.id) : onSide().pieceAt(p), open = latest.current.reading;
      // No dedo o mostrador fica na tela: tocar de novo na mesma peça o fecha.
      if (a.type === 'tap' && a.touch && id && open?.id === id && open.wire === wire?.id) return setReading(null);
      setReading(id ? { id, wire: wire?.id, x: p.x * now!.unit, y: p.y * now!.unit } : null);
      if (id && at === 'strip') onLearn(['inspect']);
      if (id && !wire && at !== 'build' && g.salvage && id in OBJECTS[g.salvage.object].spots) change((s) => { const next = (at === 'counter' ? inspectOffer : inspect)(s, id as PartId, using); if (next !== s) setMessage(t.found[treasureOf(g.salvage)!.id]); return next; });
    };
    const act = (a: Action) => {
      const { run: r, ended: done, side: at, tool: using, tip: bit, can: may } = latest.current;
      // Com a alavanca puxada nada mais recebe entrada: qualquer toque pula para o laudo, e Esc fecha o laudo.
      if (r) return ['point', 'move', 'drop', 'release'].includes(a.type) ? undefined : !done ? setEnded(true) : a.type === 'escape' ? latest.current.stop() : undefined;
      const over = a.type === 'point' && using === 'hand' ? onSide().pieceAt(a) : undefined;
      // Quem acabou de desmarcar continua com o mouse em cima: a etiqueta só volta depois de sair da peça.
      if (a.type === 'point' && over !== quiet) quiet = undefined;
      if (a.type === 'tap' && using === 'hand') { const id = onSide().pieceAt(a); quiet = id === latest.current.chosen ? id : undefined; }
      if (over !== hovered || a.type !== 'point') {
        clearTimeout(hover);
        setPreview(null);
        hovered = over;
        request(); // a peça em foco soa
        if (over && over !== quiet) hover = setTimeout(() => setPreview(over), HOVER_MS);
      }
      if (isInspector(using)) {
        if (a.type === 'point' || a.type === 'tap' || a.type === 'hold') return read(a, false);
        if (a.type === 'grab' || a.type === 'move') return read(a, true);
        if (a.type === 'miss') return setReading(null);
        if (a.type === 'press' || a.type === 'drop' || a.type === 'release') return;
      }
      if (a.type === 'point') return;
      if (a.type === 'press' || a.type === 'slot') setUndone(false);
      if (latest.current.missing.length) setMissing([]);
      const busy = strip.busy();
      switch (a.type) {
        case 'power': return busy || at !== 'build' || !may('power') ? undefined : latest.current.pull();
        case 'tip': return busy || using !== 'wrench' || !may('tips') ? undefined : setTip(TIPS[(TIPS.indexOf(bit) + 1) % TIPS.length]);
        case 'slot': { const next = SLOTS[at][a.slot - 1]; return busy || !next || (at === 'counter' && latest.current.props.game?.client?.kind !== 'sell') || (at === 'build' && next === 'polish') || !may(next) ? undefined : latest.current.pick(next); }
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
      setZoom(null); // mudou de tamanho
      // A barra e os botões crescem junto com o pixel de arte; em 4K sumiriam.
      document.documentElement.style.setProperty('--unit', `${s.k / devicePixelRatio}px`);
      const small = matchMedia('(max-height: 500px)').matches, { style } = document.documentElement;
      style.setProperty('--face', `${faceSize(s.k, devicePixelRatio, small)}px`);
      style.setProperty('--bust', `${faceSize(s.k, devicePixelRatio, true)}px`);
      style.setProperty('--ship', `${shipSize(s.k, devicePixelRatio, small ? 180 : Infinity)}px`);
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
    return () => (stopWatching(), places.disconnect(), unbind(), sound.sustain([]), cancelAnimationFrame(frame), clearTimeout(idle), clearTimeout(hover));
  }, [active, game?.id]);

  useEffect(() => { if (zoom && !zoomed) setZoom(null); });
  useLayoutEffect(() => remeasure.current(), [zoomed]); // já: esperar o quadro deixaria o próximo toque com a medida velha
  useEffect(() => redraw.current());
  useLayoutEffect(() => (setTool('hand'), setFan(false), setReading(null), setZoom(null), setSelected(null), setTop(0), setPage(0), setMissing([]), setUndone(false), setTalk(QUIET), stop()), [game?.id]);
  // Quem acaba de chegar não herda a fala, a oferta nem a peça à mostra do anterior.
  useLayoutEffect(() => { if (game?.client) setTalk(QUIET), setSelected(null), setMessage(''), (kept.current = null); }, [game?.id, game?.client?.client]);
  // Outro cliente, outra paciência: a ferramenta paga ao anterior volta para a barra.
  useLayoutEffect(() => { if (side === 'counter') setTool('hand'), setReading(null); }, [game?.day, game?.client?.client]);
  // A partida saiu do caminho do guia, por exemplo ao trocar de objeto: ele termina.
  useEffect(() => { if (active && props.guided && game && !step) { if (graduated(game)) setMessage(t.guide.done); props.onGuideEnd(); } });

  // Com um comprador no balcão, a peça tocada é a que se mostra a ele, e no Escritório, a que se quer entregar: o painel já diz o nome dela.
  const showing = side === 'office' || (side === 'counter' && game?.client?.kind === 'buy'), shown = (showing ? null : chosen) ?? (exists(preview) ? preview : null), anchor = shown && view && game && !holding && !run && !zoomed ? anchorOf(seenFrom(game, side), view, first, leaf, shown) : null;
  const hint = side === 'office' ? '' : side === 'shelf' && tool === 'hand' ? t.game.pass : side === 'counter' && tool === 'hand' ? (game?.client?.kind === 'sell' ? t.counter.look : '') : side === 'strip' && tool === 'pliers' && game ? pliersRule(game) : side !== 'build' || isInspector(tool) ? t.strip.hints[tool as keyof typeof t.strip.hints] : tool === 'torch' ? t.game.torchHint : tool === 'patch' ? t.game.patchHint : tool === 'wrench' ? t.game.boltHint : t.game.hint;
  const choosing = side === 'strip' && !!game && !game.salvage, looking = side === 'counter' ? game?.client?.kind === 'sell' : side !== 'office';
  const next = step?.next ?? (lesson && !got.includes(lesson.id) ? lesson.next : null), glow = (knob: Knob) => (next === knob ? 'next' : undefined);
  const slot = (id: Tool, key: number, off = false) => (
    <button key={id} className={glow(id)} disabled={run !== null || off || !looking || !can(id)} aria-label={t.strip.tools[id]} title={`${t.strip.tools[id]} (${key})`} aria-pressed={tool === id} aria-keyshortcuts={String(key)} {...press(() => !off && pick(id))}><Icon name={id as IconName} /></button>
  );
  /** As ponteiras e o leque abrem embaixo no celular: aí o cartão sobe. */
  const high = (tool === 'wrench' && side === 'strip') || fan ? 'top' : '', coarse = matchMedia('(pointer: coarse)').matches;
  const card = step ? <StepCard step={step} manner={{ touch: coarse, hold: isSteady(), near: zoomed !== null, tool }} undone={undone} onSkip={props.onGuideEnd} className={high} />
    : lesson && !got.includes(lesson.id) ? <LessonCard lesson={lesson} undone={undone} onGot={() => setGot([...got, lesson.id])} onSkip={() => props.onLearn(LESSONS)} className={high} /> : null;
  const paged = total > rows, pages = `${Math.ceil(first / rows) + 1}/${Math.ceil(total / rows)}`;
  return (
    <>
      <canvas ref={canvas} className={game?.debt ? 'bench-canvas dim' : 'bench-canvas'} aria-hidden="true" style={{ cursor: tool === 'hand' ? undefined : 'crosshair', visibility: active ? undefined : 'hidden' }} />
      {active && game && (
        <>
          <div className={zoomed ? 'hud near' : 'hud'} onMouseDown={(e) => e.preventDefault() /* o clique não prende o foco no botão, e Espaço continua sendo a alavanca */}>
            <Bar game={game} onMenu={props.onMenu} first={zoomed
              // No dedo vale o soltar: num toque demorado o click não vem, e quando vem acerta o botão que volta a este lugar.
              ? <button key="back" className="back" onTouchEnd={(e) => (e.preventDefault(), setZoom(null))} onClick={() => setZoom(null)}>{t.common.back}</button>
              : <button key="leave" className={glow('leave')} title={`${t.yard.leave} (Esc)`} disabled={run !== null || holding} onClick={props.onLeave}>{t.yard.leave}</button>}>
              <span className="here">{t.strip.side[side]}</span>
              {side === 'shelf' && <button onClick={() => setMessage(change(stow) ? t.game.stowed : hint)}>{t.game.stow}</button>}
              {side === 'build' && <button className={next === 'power' ? 'power next' : 'power'} aria-label={t.game.power} aria-keyshortcuts="Space" disabled={run !== null || !can('power')} {...press(pull)}><span className="long">{t.game.power}</span><span className="brief"><Icon name="power" /></span></button>}
            </Bar>
            <div className="bench" ref={bench} />
            {choosing && (
              <div className="chooser" role="group" aria-label={t.strip.choose}>
                <h2>{game.queue.length ? t.strip.choose : t.strip.noQueue}</h2>
                {game.queue.map((o, i) => <button key={o.seed} onClick={() => (change((g) => bring(g, i)), setMessage(''), setGot([]))}>{queued(o)}</button>)}
                {!game.queue.length && <button className="primary" onClick={props.onLeave}>{t.yard.leave}</button>}
              </div>
            )}
            {side === 'counter' && <Counter game={game} shown={chosen} onShow={setSelected} talk={talk} onTalk={(more) => setTalk((now) => ({ ...now, ...more }))} onChange={change} onSay={setMessage} onAsk={props.onAsk} can={can} next={next} />}
            {side === 'office' && <Office game={game} shown={chosen} onShow={setSelected} onChange={change} onSay={setMessage} onAsk={props.onAsk} />}
            <p className={message ? 'status said' : 'status'} role="status">{message || hint}</p>
            <div className="slots">
              <button className={next && isInspector(next as Tool) ? 'inspect next' : 'inspect'} disabled={run !== null || !!step || !looking} aria-label={t.strip.inspect} aria-expanded={fan} aria-pressed={isInspector(tool)} {...press(() => (isInspector(tool) ? pick(tool) : setFan(!fan)))}><Icon name={isInspector(tool) ? tool : 'inspect'} /></button>
              {side === 'build' && (holding || game.bench.some((b) => b.id === chosen)) && (
                <button className="rotate" aria-label={t.game.rotate} aria-keyshortcuts="R" {...press(() => turn.current())}>⟳</button>
              )}
              {side === 'shelf' && leaves > 1 && (
                <>
                  <button aria-label={t.game.back} disabled={leaf === 0} {...press(() => turnLeaf(false))}>▲</button>
                  <button aria-label={t.game.forth} disabled={leaf === leaves - 1} {...press(() => turnLeaf(true))}>▼</button>
                  <span className="leaf" aria-label={t.game.rack(leaf + 1, leaves)}>{leaf + 1}/{leaves}</span>
                </>
              )}
              {SLOTS[side].slice(5).map((id, i) => slot(id, i + 6, side === 'build' && id === 'polish'))}
            </div>
            <div className={fan ? 'inspectors open' : 'inspectors'}>{INSPECT.map((id, i) => slot(id, i + 1))}</div>
            {tool === 'wrench' && side === 'strip' && (
              <div className="tips" role="group">{TIPS.map((id) => <button key={id} className={next === 'tips' && id === 'tri' ? 'next' : undefined} disabled={!can('tips')} aria-label={t.strip.tips[id]} title={`${t.strip.tips[id]} (T)`} aria-pressed={tip === id} aria-keyshortcuts="T" {...press(() => setTip(id))}><Icon name={id} /></button>)}</div>
            )}
            <div className="side">
              <div className="shelf" ref={shelf} />
              <div className="pages">
                <span className="count">{t.game.bag(stored(game, 'bag').length, BAG)}</span>
                {paged && (
                  <>
                    <button aria-label={t.game.up} disabled={first === 0} {...press(() => scroll(false))}>▲</button>
                    <span aria-label={t.game.page(Math.ceil(first / rows) + 1, Math.ceil(total / rows))}>{pages}</span>
                    <button aria-label={t.game.down} disabled={first >= total - rows} {...press(() => scroll(true))}>▼</button>
                  </>
                )}
              </div>
            </div>
            {run && ended ? (
              <Report run={run} onClose={stop} onKeep={() => {
                stop();
                change((g) => { const after = keep(g); setMessage(t.game.kept(nameOf(after, after.stock.at(-1)!.peca.id))); return after; });
              }}>{card}</Report>
            ) : card}
          </div>
          {anchor && <Tag key={shown} game={seenFrom(game, side)} id={shown!} anchor={anchor} preview={!chosen} clear={isSteady() && side === 'build' && !game.bench.some((b) => b.id === shown) && view ? { x: view.bench.x * view.unit, y: view.bench.y * view.unit, w: BENCH_W * view.unit, h: 0 } : undefined} onAct={(f, text, refused) => { const done = change(f); if (done || refused) setMessage(done ? text : refused!); setSelected(null); }} />}
          {reading && isInspector(tool) && exists(reading.id) && <Readout game={seenFrom(game, side)} tool={tool} reading={reading} priced={tool === 'lens' && side !== 'counter' && game.stock.some((o) => o.peca.id === reading.id)} />}
        </>
      )}
    </>
  );
}

/** O nome de um objeto da fila. O que veio da sucata avisa que tem marcas. */
export const queued = ({ object, marks }: Salvage) => (marks.length ? t.yard.wrecked : String)(t.objects[object]);
/** As peças à vista na bancada, menos as que estão na mão. São elas que soltam fumaça e faísca. */
function bodiesOf(g: GameState, side: Side, carried: readonly string[]): Body[] {
  if (side !== 'build') return g.salvage ? partsOf(g.salvage.object).filter((id) => !g.salvage!.out.includes(id) && !carried.includes(id)).map((id) => { const peca = inside(g, id); return { id, ...spotOf(g, id), attrs: peca.atributos_base, vents: ventsOf(peca, 0) }; }) : [];
  return g.bench.filter((b) => !carried.includes(b.id)).map((b) => {
    const q = position(g, b), { cells } = lay(q), z = cells.at(-1)!;
    return { id: b.id, x: b.x, y: b.y, w: z.x - b.x + 1, h: z.y - b.y + 1, attrs: q.peca.atributos_base, vents: ventsOf(q.peca, b.turns) };
  });
}

/** O mostrador da ferramenta: o número exato do que ela mede. O achado vem à parte, e o número continua o verdadeiro. `priced`: a Lupa numa peça do jogador diz também quanto pagam por ela. */
function Readout({ game, tool, reading: { id, wire, x, y }, priced }: { game: GameState; tool: Inspector; reading: Reading; priced: boolean }) {
  const box = useRef<HTMLOutputElement>(null), [at, setAt] = useState({ left: 0, top: 0 });
  // À direita da ponta ou, sem espaço, à esquerda. O que traz preço é grande: abre para cima, onde o dedo não tapa, e para o meio da tela, longe das outras peças da prateleira.
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = box.current!, fit = (v: number, size: number, max: number) => Math.max(4, Math.min(v, max - size - 4));
    setAt({ left: fit((priced ? x > innerWidth / 2 : x + w + 18 > innerWidth) ? x - w - 14 : x + 14, w, innerWidth), top: fit(priced ? y - h - 14 : y - 60, h, innerHeight) });
  }, [x, y, id, tool, priced, game]);
  const owned = game.stock.find((o) => o.peca.id === id)?.peca, peca = owned ?? inside(game, id as PartId), treasure = treasureOf(game.salvage);
  const values = measure(peca.atributos_base, tool).map(([a, v]) => `${t.attributes[a]} ${v.toLocaleString(lang, { maximumFractionDigits: 0 })}`).join(', ') || t.strip.nothing;
  const tech = tool === 'lens' && !wire && `${t.report.factors.m_tecnologia} ${peca.tecnologia}`;
  const found = !owned && !wire && !!game.salvage?.found && treasure?.part === id && treasure.tools.includes(tool);
  return (
    <output ref={box} className={['readout', found && 'found', priced && 'priced'].filter(Boolean).join(' ')} style={at}>
      <strong>{writeName(peca.nome, lang)}</strong>
      <span>{wire ? (wire === trigger(game) ? t.strip.live : t.strip.dead) : values}</span>
      {tech && <span>{tech}</span>}
      {found && <em>{t.found[treasure!.id]}</em>}
      {priced && <><dl><div><dt>{t.report.price}</dt><dd>{t.report.credits(credits(referenceOf(game, id)))}</dd></div></dl><Buyers game={game} peca={peca} /></>}
    </output>
  );
}

/** A peça na tela, em px CSS; null se a linha dela não está à vista. */
function anchorOf(game: GameState, view: View, top: number, page: number, id: string): Anchor | null {
  const { unit, bench, shelf } = view, scale = (x: number, y: number, w: number, h: number) => ({ x: x * unit, y: y * unit, w: w * unit, h: h * unit });
  if (id.startsWith('peca.')) { const b = spotOf(game, id as PartId); return scale(bench.x + b.x * BLOCK, bench.y + b.y * BLOCK, b.w * BLOCK, b.h * BLOCK); }
  const placed = game.bench.find((b) => b.id === id);
  if (placed) {
    const { cells } = lay(position(game, placed)), z = cells.at(-1)!;
    return scale(bench.x + placed.x * BLOCK, bench.y + placed.y * BLOCK, (z.x - placed.x + 1) * BLOCK, (z.y - placed.y + 1) * BLOCK);
  }
  const { slot, place } = game.stock.find((o) => o.peca.id === id)!;
  if (place === 'shelf') { const at = rackCorner(view, slot); return Math.floor(slot / RACK_SIZE) === page ? scale(at.x, at.y, RACK.slot, RACK.slot) : null; }
  const row = Math.floor(slot / SHELF_COLS) - top, at = slotCorner(view, top, slot);
  return row >= 0 && row < shelf.rows ? scale(at.x, at.y, shelf.slot, shelf.slot) : null;
}
