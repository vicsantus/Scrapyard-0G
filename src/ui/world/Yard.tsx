// O pátio: o canvas do mundo, a barra, a lista "Ir até..." e os avisos. As contas de andar são de engine/sim/walk.ts; o desenho, de yardRenderer.ts.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Cell, CLIENT, DOCK, type Facing, isSteel, SCRAP_SPOTS, START, type StationId, STATIONS, stationAt } from '../../engine/content/yard.ts';
import { ringBell } from '../../engine/sim/counter.ts';
import { canRepair } from '../../engine/sim/orders.ts';
import { pickUp } from '../../engine/sim/scrap.ts';
import { cellOf, facingOf, follow, middle, nearestFree, pathTo, type Spot, walk } from '../../engine/sim/walk.ts';
import type { ClientId, GameState } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { sound } from '../audio/sound.ts';
import { FURNACE } from '../audio/voices.ts';
import { type Scale, watchCanvas } from '../canvas/viewportScaler.ts';
import { Bar } from '../hud/Bar.tsx';
import { attempt, type Knob, type LessonId, lessonOf, LESSONS, stepOf, type Ui } from '../hud/guide.ts';
import { LessonCard, StepCard } from '../hud/Guide.tsx';
import { meter } from '../hud/meter.ts';
import { isSteady } from '../hud/steady.ts';
import type { Side } from '../input/pointerController.ts';
import { aim, glide, type Point } from './camera.ts';
import { createKeys, targetAt } from './yardInput.ts';
import { drawYard, type Walker } from './yardRenderer.ts';

/** `STEP_MS`: quanto dura cada quadro do passo. `IDLE_MS`: parado, o pátio só acompanha o fogo. */
const STEP_MS = 130, IDLE_MS = 100, STRIDES = [1, 0, 2, 0] as const;
/** Por onde o cliente some, ao ir embora. */
const AWAY: Cell = { x: 3, y: 18 };
const OPENS: readonly StationId[] = ['strip', 'build', 'counter', 'office', 'shelf'];
const LOOK: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const LIST: readonly StationId[] = ['strip', 'build', 'shelf', 'counter', 'office', 'bell'];

/** Onde a partida abre: perto da porta, se ela acaba de começar; senão, na frente de onde há trabalho. */
export const workplace = (g: GameState): Side => (g.client ? 'counter' : g.bench.length || (!g.salvage && g.stock.length) ? 'build' : g.salvage || g.queue.length ? 'strip' : 'counter');
const isNew = (g: GameState) => g.day === 1 && !g.stock.length && !!g.salvage && !g.salvage.loose.length && !g.salvage.stripped.length;
interface Body { at: Spot; face: Facing; path: readonly Cell[]; /** Há quanto tempo anda, em ms; 0 parado. */ going: number }
const placed = (cell: Cell, face: Facing): Body => ({ at: middle(cell), face, path: [], going: 0 });
const strideOf = (b: Body) => (b.going ? STRIDES[Math.floor(b.going / STEP_MS) % 4] : 0);

interface Props {
  game: GameState | null;
  /** O jogador está no pátio, com a partida aberta. */
  active: boolean;
  /** Atrás do menu: o pátio vivo, sem ninguém que se comande. */
  backdrop: boolean;
  onChange: (change: (g: GameState) => GameState) => void;
  onOpen: (side: Side) => void;
  onMenu: () => void;
  guided: boolean;
  learned: readonly LessonId[];
  onGuideEnd: () => void;
  onLearn: (lessons: readonly LessonId[]) => void;
}

export function Yard(props: Props) {
  const { game, active, backdrop, guided } = props;
  const canvas = useRef<HTMLCanvasElement>(null), hud = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState(''), [got, setGot] = useState(false), [coming, setComing] = useState(false);
  const me = useRef<Body>(placed(START, 'down')), goal = useRef<StationId | number | null>(null), guest = useRef<(Body & { who: ClientId; leaving: boolean }) | null>(null);
  const redraw = useRef(() => {}), cameraSet = useRef(false);

  const ui: Ui = { side: 'yard', tool: 'hand', tip: 'hex', report: false, shown: false, coming }, step = guided && game ? stepOf(game, ui) : null, lesson = !guided && !got && game ? lessonOf(game, ui, props.learned) : null;
  const can = (knob: Knob) => !step || step.may.includes(knob);
  const news: StationId[] = game && !step && (game.offers.length > 0 || canRepair(game)) ? ['office'] : [];
  const arrow: StationId | null = !step?.next ? null : step.next === 'bell' ? 'bell' : OPENS.includes(step.next as StationId) ? (step.next as StationId) : null;

  const ring = () => {
    const g = game!;
    if (g.client) return setMessage(t.yard.busy);
    if (!g.visits.length) return setMessage(t.counter.empty);
    if (!can('bell')) return setMessage(t.yard.later);
    setMessage('');
    props.onChange((now) => attempt(now, ringBell, ui, guided, props.learned).game);
  };
  /** Chegou à estação: abre, toca o sino ou diz o que ela é. */
  const use = (id: StationId) => {
    if (!game) return;
    if (id === 'bell') return ring();
    if (!OPENS.includes(id)) return setMessage(id === 'ship' ? `${t.office.ship[game.repairs]}.` : t.yard.says[id as keyof typeof t.yard.says]);
    if (!can(id as Side)) return setMessage(t.yard.later);
    setMessage('');
    sound.cue(['open']);
    props.onOpen(id as Side);
  };
  /** Chegou à sucata: pega, e diz o que era. */
  const gather = (spot: number) => {
    const thing = game?.scrap.find((x) => x.spot === spot);
    if (!thing) return;
    if (step) return setMessage(t.yard.later);
    let said: string = t.game.full;
    props.onChange((now) => {
      const { game: next, lessons } = attempt(now, (g) => pickUp(g, spot), ui, guided, props.learned);
      if (next !== now) said = 'object' in thing ? t.yard.hauled(t.objects[thing.object.object]) : t.yard.took(writeName(thing.peca.nome, lang));
      if (lessons.length) props.onLearn(lessons);
      return next;
    });
    setMessage(said);
  };
  /** Vai até a estação, ou até o lugar da sucata. */
  const go = (id: StationId | number) => {
    const path = pathTo(cellOf(me.current.at), typeof id === 'number' ? [SCRAP_SPOTS[id]] : STATIONS[id].front);
    if (!path) return;
    setMessage('');
    goal.current = id;
    me.current = { ...me.current, path };
    redraw.current();
  };
  /** A sucata mais perto, pelo caminho que se anda. */
  const goNearest = () => {
    const far = (spot: number) => pathTo(cellOf(me.current.at), [SCRAP_SPOTS[spot]])?.length ?? Infinity, [near] = [...game!.scrap].sort((a, b) => far(a.spot) - far(b.spot));
    go(near.spot);
  };
  const latest = useRef({ props, use, go, gather, arrow, news, coming });
  latest.current = { props, use, go, gather, arrow, news, coming };

  // Outra partida: o personagem começa no lugar dela.
  useLayoutEffect(() => {
    const g = latest.current.props.game;
    if (!g) return;
    const s = STATIONS[workplace(g)], client = g.client?.client;
    me.current = isNew(g) ? placed(START, 'up') : placed(s.front[0], s.face);
    guest.current = client ? { ...placed(CLIENT, 'up'), who: client, leaving: false } : null;
    goal.current = null;
    cameraSet.current = false;
    setMessage('');
    setComing(false);
  }, [game?.id]);
  // O cliente chamado vem da doca; o que fechou negócio volta por onde veio.
  const client = game?.client?.client ?? null, day = game?.day;
  useLayoutEffect(() => {
    const now = guest.current, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (client && now?.who !== client) {
      const walks = active && !calm;
      guest.current = { ...placed(walks ? DOCK : CLIENT, 'up'), who: client, leaving: false, path: walks ? pathTo(DOCK, [CLIENT])! : [] };
      setComing(walks);
      if (active && calm) { sound.cue([client]); latest.current.props.onOpen('counter'); }
    } else if (!client && now && !now.leaving) {
      guest.current = calm ? null : { ...now, at: middle(CLIENT), leaving: true, path: pathTo(CLIENT, [AWAY])! };
      setComing(false);
    }
  }, [client, day]);
  // Abriu o Balcão com ele a caminho: ele já está lá.
  useLayoutEffect(() => { if (!active && coming && guest.current && !backdrop) { guest.current = { ...guest.current, ...placed(CLIENT, 'up') }; setComing(false); } }, [active]);
  useEffect(() => { if (active && guided && game && !step) props.onGuideEnd(); });

  const shown = active || backdrop;
  useLayoutEffect(() => {
    if (!shown) return;
    const el = canvas.current!, ctx = el.getContext('2d', { alpha: false })!, keys = createKeys(), calm = matchMedia('(prefers-reduced-motion: reduce)'), stop = new AbortController(), { signal } = stop;
    let scale: Scale | null = null, camera: Point = { x: 0, y: 0 }, frame = 0, idle: ReturnType<typeof setTimeout> | undefined, last = performance.now(), flowing = false, pressed = false, strode = 0;
    const unitOf = () => (scale!.k * el.getBoundingClientRect().width) / el.width;
    const draw = () => {
      frame = 0;
      clearTimeout(idle);
      if (!scale) return;
      const now = performance.now(), ms = flowing ? Math.min(now - last, 1000) : 16, { props: p, arrow: to, news: fresh, coming: onWay } = latest.current, g = p.game, way = keys.way(), b = me.current;
      last = now;
      let moving = false;
      if (active && g) {
        // As teclas ganham do caminho marcado.
        if (way.x || way.y) {
          const next = walk(b.at, way.x, way.y, ms);
          goal.current = null;
          me.current = { at: next, face: facingOf(way.x, way.y), path: [], going: next.x !== b.at.x || next.y !== b.at.y ? b.going + ms : 0 };
          moving = true;
        } else if (b.path.length) {
          const next = follow(b.at, b.path, ms);
          me.current = { at: next.at, face: next.face ?? b.face, path: next.path, going: b.going + ms };
          moving = true;
        } else if (b.going) me.current = { ...b, going: 0 };
        if (!me.current.path.length && goal.current !== null) {
          const id = goal.current, face = typeof id === 'number' ? 'down' : STATIONS[id].face;
          goal.current = null;
          me.current = { ...me.current, going: 0, face: id === 'ship' && me.current.at.y > 18 ? 'up' : face };
          if (typeof id === 'number') latest.current.gather(id);
          else latest.current.use(id);
        }
        const stride = strideOf(me.current), cell = cellOf(me.current.at);
        if (stride && stride !== strode) sound.cue([isSteel(cell.x, cell.y) ? 'stepSteel' : 'stepDirt']);
        strode = stride;
        el.dataset.at = `${cell.x},${cell.y}`;
        const near = Math.max(0, 1 - Math.hypot(me.current.at.x - 29.5, me.current.at.y - 14) / 11);
        sound.sustain(near > 0.05 ? [{ key: 'furnace', voice: FURNACE, gain: near * near }] : []);
      }
      const v = guest.current;
      if (v?.path.length) {
        const next = follow(v.at, v.path, ms);
        guest.current = next.path.length || !v.leaving ? { ...v, at: next.at, face: next.path.length ? (next.face ?? v.face) : 'up', path: next.path, going: next.path.length ? v.going + ms : 0 } : null;
        moving = true;
        if (!next.path.length && !v.leaving && onWay) {
          setComing(false);
          sound.cue([v.who]);
          // Quem está ali quando ele chega já o atende.
          const near = [...STATIONS.counter.front, ...STATIONS.bell.front].some((c) => Math.hypot(c.x + 0.5 - me.current.at.x, c.y + 0.5 - me.current.at.y) < 1.2);
          if (near && !me.current.path.length) latest.current.use('counter');
        }
      }
      const unit = unitOf(), top = active ? (hud.current?.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0) / unit : 0, eye = active ? me.current.at : { x: 23 + 6 * Math.sin(now / 24_000), y: 10 }, target = aim(eye, { w: scale.w, h: scale.h, top });
      camera = !cameraSet.current || calm.matches ? target : glide(camera, target, ms);
      cameraSet.current = true;
      if (camera.x !== target.x || camera.y !== target.y) moving = true;
      const people: Walker[] = [];
      if (active && g) people.push({ who: 'player', ...me.current.at, face: me.current.face, stride: strideOf(me.current) });
      if (guest.current) people.push({ who: guest.current.who, ...guest.current.at, face: guest.current.face, stride: strideOf(guest.current) });
      if (g?.visits[0]) people.push({ who: g.visits[0].client, ...middle(DOCK), face: 'down', stride: 0 });
      drawYard(ctx, scale, { camera, time: calm.matches ? 0 : now, people, scrap: g?.scrap ?? [], repairs: g?.repairs ?? 0, arrow: active ? to : null, news: active ? fresh : [] });
      if (active) meter.frame(now, performance.now() - now, flowing);
      flowing = moving;
      if (moving) request();
      else if (!calm.matches) idle = setTimeout(request, IDLE_MS);
    };
    const request = () => void (frame ||= requestAnimationFrame(draw));
    redraw.current = request;
    const unwatch = watchCanvas(el, (s) => { scale = s; cameraSet.current = false; draw(); });
    const off = () => (unwatch(), stop.abort(), cancelAnimationFrame(frame), clearTimeout(idle), (redraw.current = () => {}), (me.current = { ...me.current, path: [], going: 0 }), (goal.current = null), sound.sustain([]), undefined);
    if (!active) return off;
    const point = (e: PointerEvent) => { const r = el.getBoundingClientRect(), unit = unitOf(); return targetAt((e.clientX - r.left) / unit + Math.round(camera.x), (e.clientY - r.top) / unit + Math.round(camera.y), unit, (latest.current.props.game?.scrap ?? []).map(({ spot }) => ({ ...SCRAP_SPOTS[spot], spot }))); };
    const walkTo = (x: number, y: number) => { goal.current = null; const path = pathTo(cellOf(me.current.at), [nearestFree(x, y)]); if (path) me.current = { ...me.current, path }; request(); };
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !scale) return;
      el.setPointerCapture(e.pointerId);
      const to = point(e);
      if ('station' in to) return latest.current.go(to.station);
      if ('spot' in to) return latest.current.go(to.spot);
      setMessage('');
      pressed = true;
      walkTo(to.x, to.y);
    }, { signal });
    // Com o botão ou o dedo apertado, ele segue a ponta.
    el.addEventListener('pointermove', (e) => { if (!pressed) return; const to = point(e); if ('x' in to) walkTo(to.x, to.y); }, { signal });
    for (const type of ['pointerup', 'pointercancel'] as const) el.addEventListener(type, () => { pressed = false; }, { signal });
    window.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      const typing = e.target instanceof HTMLElement && e.target.matches(e.key === ' ' || e.key === 'Enter' ? 'input, textarea, select, button' : 'input, textarea, select'), did = keys.down({ key: e.key, repeat: e.repeat, typing, command: e.ctrlKey || e.metaKey || e.altKey });
      if (!did) return;
      e.preventDefault();
      if (did === 'menu') return latest.current.props.onMenu();
      if (did === 'move') return request();
      const { at, face } = me.current, c = cellOf(at), [dx, dy] = LOOK[face];
      // A sucata ao alcance da mão ganha do casco: a mais perto, até na diagonal.
      const far = (spot: number) => Math.hypot(SCRAP_SPOTS[spot].x + 0.5 - at.x, SCRAP_SPOTS[spot].y + 0.5 - at.y), [thing] = [...(latest.current.props.game?.scrap ?? [])].filter((q) => far(q.spot) < 1.5).sort((a, b) => far(a.spot) - far(b.spot));
      if (thing) return latest.current.gather(thing.spot);
      const ahead = stationAt(c.x + dx, c.y + dy) ?? Object.values(LOOK).map(([x, y]) => stationAt(c.x + x, c.y + y)).find(Boolean);
      if (ahead) latest.current.use(ahead);
    }, { signal });
    window.addEventListener('keyup', (e) => keys.up(e.key), { signal });
    window.addEventListener('blur', () => keys.clear(), { signal });
    return off;
  }, [shown, active, game?.id]);
  useEffect(() => redraw.current());

  const coarse = matchMedia('(pointer: coarse)').matches, waiting = game && !game.client && !step ? game.visits.length : 0;
  return (
    <>
      <canvas ref={canvas} className="world" hidden={!shown} aria-hidden="true" />
      {active && game && (
        <div className="hud yard-hud" ref={hud}>
          <Bar game={game} onMenu={props.onMenu}>
            <span className="alerts">
              {waiting ? <span>{t.yard.waiting(waiting)}</span> : null}
              {!step && game.offers.length ? <span>{t.yard.offers}</span> : null}
              {!step && canRepair(game) && <span>{t.yard.repair}</span>}
            </span>
          </Bar>
          <nav className="goto" aria-label={t.yard.places}>{LIST.map((id) => <button key={id} onClick={() => go(id)}>{id === 'bell' ? t.counter.bell : t.yard.go[id as Side]}</button>)}{game.scrap.length > 0 && <button onClick={goNearest}>{t.yard.gather}</button>}</nav>
          <p className={message ? 'status said' : 'status'} role="status">{message || (coarse ? t.yard.tap : t.yard.keys)}</p>
          {step && <StepCard step={step} manner={{ touch: coarse, hold: isSteady(), near: false, tool: 'hand' }} undone={false} onSkip={props.onGuideEnd} />}
          {lesson && <LessonCard lesson={lesson} undone={false} onGot={() => setGot(true)} onSkip={() => props.onLearn(LESSONS)} />}
        </div>
      )}
    </>
  );
}
