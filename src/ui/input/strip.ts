// O lado Desmontar: o que cada ferramenta faz com cada fixador. Não toca no DOM: recebe ações e devolve a cena. Os números estão em engine/sim/work.ts.
import { type Fixador, fixadoresOf, OBJECTS, partOf } from '../../engine/content/objects.ts';
import { extract, faultOf, free, locked, loosen, polish, spotOf, strip, treasureOf, trigger, valveCenter } from '../../engine/sim/salvage.ts';
import { cut, pull, rub, type Scrub, scrub, startWork, stroke, tune, turn, type Work, WORK } from '../../engine/sim/work.ts';
import type { FixadorId, GameState, PartId } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { BLOCK, type Dial, type Point, slotAt } from '../canvas/workbenchRenderer.ts';
import { alongPath, createSpin, distance, pointOn, reach, RISE, SLIP, tipPoint, toBlocks } from './aim.ts';
import { type createHands, type Host, toggle } from './hands.ts';
import type { Action, Tool } from './pointerController.ts';

/** Curso inteiro da válvula, em voltas; meio corte na cabeça do parafuso espanado, em blocos. */
const VALVE_TURNS = 2, HEAD_CUT = 0.25;
/** Até onde a ponta procura um fixador, em blocos. Vale o mais perto, e eles ficam a 1 bloco um do outro. */
const NEAR = { mouse: 0.6, touch: 0.9 };
/** A crosta em casas de 8 px, e o raio do pano. */
const CRUST = 4, CLOTH = 0.26;

/** A ferramenta de cada tipo. Parafuso espanado passa para o cortador. */
const TOOL: Record<Fixador['kind'], Tool> = { screw: 'wrench', valve: 'wrench', seam: 'cutter', wire: 'pliers', pin: 'pliers', core: 'pliers', living: 'hand', crust: 'polish' };
/** O que está sendo feito. A crosta do tesouro não é um fixador: prende só o olhar. */
type Target = Fixador | { kind: 'treasure'; id: PartId; at: Point };
type Grip = {
  target: Target; touch: boolean; p: Point; start: Point; since: number;
  spin?: ReturnType<typeof createSpin>;
  /** Onde a válvula estava, e em que casas da crosta o pano está. */
  at: number; inside: ReadonlySet<number>;
  /** Quando o pano passou por último em cada casa. */
  last: Map<number, number>;
  /** "Segurar": anda sozinho. */
  auto: boolean;
  /** Peça solta, a caminho da prateleira. */
  part?: PartId;
  /** Corte ampliado: a ponta espera em `from` e anda o mesmo que o dedo, que pode estar em qualquer lugar. `shift`, em blocos: da ponta ao dedo, medido só no primeiro movimento, para a folga do toque não virar corte. */
  near?: { from: Point; shift: Point | null };
};
export interface StripScene {
  active: (Dial & { id: string; tip: Point; valve?: { at: number; center: number; band: number }; lift?: number }) | null;
  /** A crosta, casa por casa, de quem está sendo polido. */
  masks: ReadonlyMap<string, readonly number[]>;
  /** Voltas já dadas em cada parafuso, para desenhar a cabeça girada. */
  turned: ReadonlyMap<string, number>;
  /** Fixadores que a ferramenta na mão alcança. */
  open: readonly FixadorId[];
  carried: { part: PartId; at: Point } | null;
}

export const partName = (part: PartId) => writeName({ tipo: 'chave', chave: part }, lang);

export function createStrip(host: Host, hands: ReturnType<typeof createHands>) {
  let grip: Grip | null = null;
  /** O dedo já pousou depois de a tela ampliar? O que abriu o zoom não corta. */
  let landed = false;
  /** O que já se avançou em cada fixador. Mora só aqui: fechar a aba no meio volta ao começo, sem erro. */
  let works = new Map<string, Work>(), masks = new Map<string, Scrub>(), owner: unknown = null;
  const g = () => host.game()!, set = (next: Grip | null) => ((grip = next), host.holding(!!next?.part));
  /** No Balcão e no Escritório não se desmonta nada. */
  const away = () => host.side() === 'counter' || host.side() === 'office';
  const inBlocks = (p: Point) => toBlocks(host.view(), p);
  /** Afagar e polir são com o dedo em cima; o resto, com a ponta acima dele. */
  const direct = (kind: Target['kind']) => kind === 'living' || kind === 'crust' || kind === 'treasure';
  const tipOf = (h: Pick<Grip, 'p' | 'touch' | 'target' | 'near'>) => {
    if (!h.near) return inBlocks(direct(h.target.kind) ? h.p : tipPoint(h.p, h.touch, host.view()));
    const { from, shift } = h.near, q = inBlocks(h.p);
    return shift ? { x: q.x + shift.x, y: q.y + shift.y } : from;
  };

  /** Objeto novo: o que estava pela metade era do outro. */
  function sync() {
    if (away()) return; // o que ficou pela metade no lado Desmontar espera
    const s = host.game(), key = s?.salvage ? `${s.id} ${s.salvage.seed}` : null;
    if (key !== owner) [owner, works, masks, grip] = [key, new Map(), new Map(), null];
    if (grip?.near && host.zoom() !== grip.target.id) grip = null; // fechou no meio do gesto
  }
  const left = (s: GameState) => (s.salvage ? OBJECTS[s.salvage.object].fixadores.filter((f) => host.open(f.id) && !s.salvage!.loose.includes(f.id) && !s.salvage!.out.includes(partOf(f.id))) : []);
  const isStripped = (s: GameState, f: Fixador) => s.salvage!.stripped.includes(f.id);
  const toolFor = (s: GameState, f: Fixador): Tool => (isStripped(s, f) ? 'cutter' : TOOL[f.kind]);
  /** A linha por onde o cortador passa. */
  const pathOf = (s: GameState, f: Fixador) => (f.kind === 'seam' ? f.path : isStripped(s, f) ? [{ x: f.at.x - HEAD_CUT, y: f.at.y }, { x: f.at.x + HEAD_CUT, y: f.at.y }] : null);
  function partHere(s: GameState, q: Point): PartId | undefined {
    if (!s.salvage) return;
    return (Object.keys(OBJECTS[s.salvage.object].spots) as PartId[]).find((id) => { const b = spotOf(s, id); return !s.salvage!.out.includes(id) && q.x >= b.x && q.y >= b.y && q.x < b.x + b.w && q.y < b.y + b.h; });
  }
  /** O fixador ampliado, enquanto ainda prende algo. */
  const zoomed = (s: GameState) => left(s).find((f) => f.id === host.zoom());
  /** Distância até o fixador: a linha inteira, a área da peça, ou o ponto. */
  function farFrom(s: GameState, f: Fixador, q: Point): number {
    const path = pathOf(s, f);
    if (path) return alongPath(path, q).off;
    if (f.kind !== 'living' && f.kind !== 'crust') return distance(f.at, q);
    const b = spotOf(s, partOf(f.id));
    return Math.max(b.x - q.x, q.x - b.x - b.w, b.y - q.y, q.y - b.y - b.h, 0);
  }
  const nearest = (s: GameState, q: Point, touch: boolean, ok: (f: Fixador) => boolean) =>
    left(s).filter(ok).map((f) => ({ f, far: farFrom(s, f, q) })).filter((x) => x.far <= reach(touch, NEAR)).sort((a, b) => a.far - b.far)[0]?.f;
  const treasureCrust = (s: GameState): PartId | null => { const o = s.salvage, tr = treasureOf(o); return tr?.crust && !o!.polished && !o!.out.includes(tr.part) ? tr.part : null; };

  /** O que a ferramenta na mão pega neste ponto. */
  function targetAt(s: GameState, q: Point, touch: boolean): Target | undefined {
    const tool = host.tool(), f = nearest(s, q, touch, (x) => toolFor(s, x) === tool && !(x.kind === 'living' && !partHere(s, q)));
    if (tool !== 'polish' || f) return f;
    const part = partHere(s, q);
    return part && part === treasureCrust(s) ? { kind: 'treasure', id: part, at: q } : undefined;
  }
  /** Nada para esta ferramenta aqui: diz qual serve, que é como se aprende. */
  function hint(s: GameState, q: Point, touch: boolean) {
    const f = nearest(s, q, touch, () => true);
    host.say(f && toolFor(s, f) !== host.tool() ? (isStripped(s, f) ? t.strip.stripped : t.strip.needs[f.kind]) : host.tool() === 'pliers' ? pliersRule(s) : t.strip.hints[host.tool() as keyof typeof t.strip.hints]);
  }

  /** O gesto acabou: solta o fixador, ou marca o erro, e explica. */
  function finish(target: Target, hurt: boolean) {
    set(null);
    works.delete(target.id);
    masks.delete(target.id);
    if (target.kind === 'treasure') return host.change((s) => (host.say(hurt ? t.strip.hurt.crust : t.strip.polished), polish(s, hurt)));
    const { id, kind } = target;
    host.change((s) => {
      if (hurt && kind === 'screw' && !isStripped(s, target)) return host.say(t.strip.hurt.screw), strip(s, id);
      const fault = faultOf(s, id), next = loosen(s, id, hurt);
      host.say(fault ? t.strip.why[fault.why] : hurt && !isStripped(s, target) ? t.strip.hurt[kind as keyof typeof t.strip.hurt] : free(next, partOf(id)) ? t.strip.free(partName(partOf(id))) : kind === 'wire' || kind === 'pin' ? `${t.strip.done[kind]} ${pliersRule(next)}` : t.strip.done[kind]);
      return next;
    });
  }
  const workOf = (target: Target, time: number) => {
    const old = works.get(target.id), base = target.kind === 'screw' ? (target.strain ?? 0) : 0;
    const w = old ? { ...old, strain: Math.max(base, old.strain - (WORK.ease * (time - old.t)) / 1000), t: time, moved: 0, speed: 0 } : startWork(time, base);
    works.set(target.id, w);
    return w;
  };

  function cellsUnder(part: PartId, q: Point): Set<number> {
    const b = spotOf(g(), part), cols = b.w * CRUST, out = new Set<number>();
    for (let i = 0; i < cols * b.h * CRUST; i++) if (distance({ x: b.x + ((i % cols) + 0.5) / CRUST, y: b.y + (Math.floor(i / cols) + 0.5) / CRUST }, q) <= CLOTH) out.add(i);
    return out;
  }
  function wipe(h: Grip, part: PartId, to: Point, time: number) {
    const b = spotOf(g(), part);
    let mask = masks.get(h.target.id) ?? scrub(b.w * b.h * CRUST * CRUST);
    const from = h.start, steps = Math.max(1, Math.ceil(distance(from, to) / 0.1));
    for (let i = 1; i <= steps; i++) {
      const now = cellsUnder(part, { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
      // Vai e vem rápido no mesmo ponto é uma esfregada só; insistir nele é que risca.
      for (const c of now) if (!h.inside.has(c) && time - (h.last.get(c) ?? -Infinity) >= WORK.crust.again) { mask = rub(mask, c); h.last.set(c, time); }
      h.inside = now;
    }
    h.start = to;
    masks.set(h.target.id, mask);
    if (mask.done || mask.hurt) finish(h.target, mask.hurt);
  }

  /** Um passo do gesto. `moved`: veio do ponteiro, e não do relógio. */
  function drive(h: Grip, time: number, moved: boolean) {
    const { target } = h, tip = tipOf(h), s = g();
    if (h.part) return;
    if (target.kind === 'treasure') return moved ? wipe(h, target.id, tip, time) : undefined;
    const w = works.get(target.id)!, put = (next: Work) => void works.set(target.id, next), path = pathOf(s, target);
    if (path) {
      const { d, off, length } = alongPath(path, tip), tolerance = target.kind === 'seam' && target.narrow ? WORK.seam.narrow : WORK.seam.off;
      put(cut(w, d, off, length, time, tolerance));
    } else if (target.kind === 'screw') put(turn(w, (h.spin?.(tip) ?? 0) * (target.tip === 'tri' ? 1 : -1), time, host.tip() === target.tip));
    else if (target.kind === 'valve') {
      h.at += (h.spin?.(tip) ?? 0) / VALVE_TURNS;
      put(tune(w, h.at, time, valveCenter(s, target.id), target.band));
    } else if (target.kind === 'core') put(pull(w, h.at + h.start.y - tip.y, tip.x - h.start.x, time));
    else if (target.kind === 'living') {
      const b = spotOf(s, partOf(target.id)), away = Math.max(b.x - tip.x, tip.x - b.x - b.w, b.y - tip.y, tip.y - b.y - b.h);
      if (away > 1) return finish(target, true); // puxou sem acalmar
      put(stroke(w, away <= 0.25 ? distance(tip, h.start) : 0, time));
      h.start = tip;
    } else if (target.kind === 'crust') return moved ? wipe(h, partOf(target.id), tip, time) : undefined;
    const now = works.get(target.id)!;
    if (now.hurt) finish(target, true);
    else if (now.done) finish(target, false);
  }

  /** "Segurar": o gesto anda no ritmo certo. Passar do fim força; soltar encerra. */
  function auto(h: Grip, time: number) {
    const { target } = h, seconds = (time - h.since) / 1000, { hold } = WORK, s = g();
    h.since = time;
    if (h.part || seconds <= 0) return;
    const w = works.get(target.id)!, path = target.kind === 'treasure' ? null : pathOf(s, target), over = (next: Work): Work => (w.done ? { ...w, strain: Math.min(100, w.strain + 120 * seconds), hurt: w.strain + 120 * seconds >= 100 } : next);
    let next: Work;
    if (path) { const { length } = alongPath(path, path[0]); next = over(cut(w, w.at + hold.seam * seconds, 0, length, time)); }
    else if (target.kind === 'screw') next = over(turn(w, hold.screw * seconds, time, host.tip() === target.tip));
    else if (target.kind === 'valve') next = { ...tune(w, (h.at += hold.valve * seconds), time, valveCenter(s, target.id), target.band), done: false };
    else if (target.kind === 'core') next = pull(w, w.at + hold.core * seconds, 0, time);
    else if (target.kind === 'living') next = stroke(w, hold.living * seconds, time);
    else next = over({ ...w, progress: Math.min(1, w.progress + 0.45 * seconds), done: w.progress + 0.45 * seconds >= 1, t: time });
    works.set(target.id, next);
    if (next.hurt) finish(target, true);
    else if (next.done && (target.kind === 'core' || target.kind === 'living')) finish(target, false);
  }
  function letGo(h: Grip) {
    const w = works.get(h.target.id), s = g();
    set(null);
    if (!w || h.part) return;
    if (h.target.kind === 'valve') {
      const { id, band } = h.target;
      works.delete(id);
      return h.auto && Math.abs(h.at - valveCenter(s, id)) <= band / 2 ? finish(h.target, false) : host.say(t.strip.valveMissed);
    }
    // O que ficou pela metade continua de onde parou, e a tensão cede com o tempo: soltar e pegar de novo não a zera.
    if (w.done) finish(h.target, false);
  }

  /** Começa o gesto, ou diz por que não. */
  function begin(target: Target, a: { x: number; y: number; touch: boolean; time: number }, hold: boolean) {
    const s = g();
    if (target.kind !== 'treasure' && locked(s, target.id)) return host.say(t.strip.why.SCREW_FIRST);
    const h: Grip = { target, touch: a.touch, p: { x: a.x, y: a.y }, start: { x: 0, y: 0 }, since: a.time, at: 0, inside: new Set(), last: new Map(), auto: hold }, tip = tipOf(h), path = target.kind === 'treasure' ? null : pathOf(s, target), old = works.get(target.id);
    h.start = tip;
    if (path && !hold) {
      const { d } = alongPath(path, tip), from = old?.at ?? 0, slip = SLIP / host.view().unit / BLOCK;
      if (Math.abs(d - from) > slip + 0.25) return host.say(t.strip.seamStart);
      works.set(target.id, { ...workOf(target, a.time), at: Math.max(from, Math.min(d, from + slip)) });
    } else workOf(target, a.time);
    if (target.kind === 'screw' && host.tip() !== target.tip) host.say(t.strip.wrongTip);
    if ((target.kind === 'screw' || target.kind === 'valve') && !hold) h.spin = createSpin(target.at, tip);
    if (target.kind === 'core') h.at = old?.at ?? 0;
    set(h);
  }

  /** No dedo, o Cortador primeiro amplia a linha: a que está embaixo do dedo ou, no arraste, a que está na ponta. */
  function magnify(s: GameState, a: Point & { type: string; touch: boolean }): boolean {
    if (!a.touch || !s.salvage || host.tool() !== 'cutter' || host.steady()) return false;
    const tip = tipPoint(a, true, host.view()), target = (inBench(a) && targetAt(s, inBlocks(a), true)) || (a.type === 'grab' && inBench(tip) && targetAt(s, inBlocks(tip), true));
    if (!target || target.kind === 'treasure') return false;
    if (locked(s, target.id)) return host.say(t.strip.why.SCREW_FIRST), true;
    landed = false;
    host.setZoom(target.id);
    host.say(t.strip.zoomed);
    return true;
  }
  /** Com a linha ampliada, a tela inteira é dela. */
  function cutNear(s: GameState, target: Fixador, a: Action) {
    const path = pathOf(s, target)!;
    if (a.type === 'press') landed = true;
    else if (a.type === 'escape') { if (grip) letGo(grip); host.setZoom(null); }
    else if (a.type === 'grab' && landed) {
      const w = workOf(target, a.time), from = pointOn(path, w.at);
      grip = { target, touch: a.touch, p: { x: a.x, y: a.y }, start: from, since: a.time, at: 0, inside: new Set(), last: new Map(), auto: false, near: { from, shift: null } };
    } else if (!grip) return;
    else if (a.type === 'move') {
      grip.p = { x: a.x, y: a.y };
      if (!grip.near!.shift) { const q = inBlocks(a), { from } = grip.near!; grip.near!.shift = { x: from.x - q.x, y: from.y - q.y }; }
      drive(grip, (grip.since = a.time), true);
    } else if (a.type === 'drop') letGo(grip);
    else if (a.type === 'cancel') { works.delete(target.id); grip = null; }
  }

  const inBench = (p: Point) => { const q = inBlocks(p); return q.x >= 0 && q.y >= 0 && q.x < 8 && q.y < 6; };
  /** O que está neste ponto do objeto: a peça, que a etiqueta e as ferramentas de inspeção leem. */
  const insideAt = (p: Point) => (host.game() ? partHere(g(), inBlocks(p)) : undefined);

  return {
    busy: () => grip !== null || hands.busy() || host.zoom() !== null,
    pieceAt: (p: Point): string | undefined => (inBench(p) ? insideAt(p) : hands.pieceAt(p)),
    hits: (x: number, y: number) => host.tool() !== 'hand' || (inBench({ x, y }) ? insideAt({ x, y }) !== undefined || hands.hits(x, y) : hands.hits(x, y) || (host.steady() && !!host.selected()?.startsWith('peca.') && slotAt(host.view(), host.top(), { x, y }) !== null)),
    act(a: Action) {
      sync();
      const s = host.game();
      if (!s) return;
      // No Balcão o objeto é do cliente: só se olha. O resto é da prateleira.
      if (away()) {
        if (hands.busy() || !('x' in a) || a.type === 'nudge' || !inBench(a)) return hands.act(a);
        return a.type === 'tap' ? toggle(host, insideAt(a)) : a.type === 'hold' || a.type === 'miss' ? host.select(insideAt(a) ?? null) : undefined;
      }
      const near = zoomed(s);
      if (near) return cutNear(s, near, a);
      if (grip) {
        if (a.type === 'move') { grip.p = { x: a.x, y: a.y }; if (!grip.auto) drive(grip, (grip.since = a.time), true); return; }
        // Em "Segurar", um toque curto na peça viva é para ver a etiqueta.
        if (a.type === 'tap' && host.tool() === 'hand' && s.salvage) return set(null), toggle(host, partHere(s, inBlocks(a)));
        if (a.type === 'drop' && grip.part) {
          const part = grip.part, slot = slotAt(host.view(), host.top(), tipPoint({ x: a.x, y: a.y }, grip.touch, host.view()));
          set(null);
          return slot === null ? host.say(t.strip.toShelf) : take(part, slot);
        }
        if (a.type === 'release' || (a.type === 'drop' && !grip.auto)) return a.type === 'release' && grip.part ? undefined : letGo(grip);
        if (a.type === 'cancel') { works.delete(grip.target.id); masks.delete(grip.target.id); return set(null); } // foi o aparelho: volta ao começo, sem erro
        if (a.type === 'escape') return letGo(grip);
        return;
      }
      if (a.type === 'press' && host.steady() && inBench(a) && s.salvage) {
        const target = targetAt(s, inBlocks(a), a.touch); // quem segura aponta com o próprio dedo
        if (target && target.kind !== 'wire' && target.kind !== 'pin') begin(target, a, true);
        return;
      }
      if ((a.type === 'grab' || a.type === 'tap' || a.type === 'hold') && magnify(s, a)) return;
      // Na última linha, a ponta está na bancada, e o dedo, embaixo dela.
      if (a.type === 'grab' && s.salvage && (inBench(a) || (host.tool() !== 'hand' && host.tool() !== 'polish' && inBench(tipPoint(a, a.touch, host.view()))))) {
        const tool = host.tool(), raw = inBlocks(a), tip = inBlocks(tipPoint(a, a.touch, host.view())), part = tool === 'hand' ? partHere(s, raw) : undefined;
        if (part && free(s, part) && !host.open(part)) return;
        if (part && free(s, part)) { host.select(null); host.play('pick'); return set({ target: { kind: 'treasure', id: part, at: raw }, part, touch: a.touch, p: { x: a.x, y: a.y }, start: raw, since: a.time, at: 0, inside: new Set(), last: new Map(), auto: false }); }
        const q = tool === 'hand' || tool === 'polish' ? raw : tip, target = targetAt(s, q, a.touch);
        if (target && target.kind !== 'wire' && target.kind !== 'pin') return host.steady() ? undefined : begin(target, a, false);
        if (part) return host.say(heldBy(s, part));
        return tool === 'hand' ? hands.act(a) : hint(s, q, a.touch);
      }
      if (a.type === 'tap' && inBench(a)) {
        const tool = host.tool(), q = inBlocks(a);
        if (tool === 'hand') return toggle(host, partHere(s, q));
        const target = s.salvage && targetAt(s, q, a.touch);
        if (target && (target.kind === 'wire' || target.kind === 'pin')) return finish(target, false);
        if (!target || !host.steady()) hint(s, q, a.touch);
        return;
      }
      if (a.type === 'hold' && inBench(a)) return host.tool() === 'hand' ? host.select(partHere(s, inBlocks(a)) ?? null) : undefined;
      const chosen = host.selected() as PartId | null, slot = 'x' in a && a.type === 'tap' ? slotAt(host.view(), host.top(), a) : null;
      if (slot !== null && host.steady() && chosen && s.salvage && free(s, chosen) && hands.pieceAt(a as Point) === undefined) return host.select(null), take(chosen, slot);
      hands.act(a);
    },
    tick(now: number): boolean {
      sync();
      if (grip && !grip.part) {
        if (grip.auto) auto(grip, now);
        else if (now - grip.since >= WORK.sample) drive(grip, now, false);
        return true;
      }
      return hands.tick(now);
    },
    /** Põe na prateleira a peça solta. */
    take,
    /** Por onde passa o corte ampliado; null sem ampliação. */
    near(): readonly Point[] | null { const s = host.game(), f = s && zoomed(s); return f ? pathOf(s, f) : null; },
    scene(now: number): StripScene {
      sync();
      const s = host.game(), empty: StripScene = { active: null, masks: new Map(), turned: new Map(), open: [], carried: null };
      if (!s?.salvage || away()) return empty;
      const tool = host.tool(), open = tool === 'hand' ? [] : left(s).filter((f) => toolFor(s, f) === tool).map((f) => f.id);
      const base = { ...empty, open, masks: new Map([...masks].map(([k, m]) => [k, m.passes])), turned: new Map([...works].map(([k, w]) => [k, w.progress])) };
      const near = zoomed(s);
      if (near) {
        // A ponta aparece onde parou, mesmo sem o dedo na tela, e o mostrador fica no meio da linha.
        const path = pathOf(s, near)!, w = works.get(near.id), xs = path.map((p) => p.x), at = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.min(...path.map((p) => p.y)) };
        return { ...base, active: { id: near.id, at, tip: grip ? tipOf(grip) : pointOn(path, w?.at ?? 0), progress: w?.progress ?? 0, strain: !w ? 0 : grip ? w.strain : Math.max(w.base, w.strain - (WORK.ease * (now - w.t)) / 1000) } };
      }
      if (!grip) return base;
      if (grip.part) return { ...base, carried: { part: grip.part, at: tipPoint(grip.p, grip.touch, host.view(), Math.min(1, Math.max(0, now - grip.since) / RISE)) } };
      const { target } = grip, w = works.get(target.id), mask = masks.get(target.id), show = grip.auto || !mask ? w : mask, path = target.kind === 'treasure' ? null : pathOf(s, target);
      const tip = path && w ? (grip.auto ? pointOn(path, w.at) : tipOf(grip)) : grip.auto ? target.at : tipOf(grip), at = target.kind === 'treasure' || target.kind === 'living' || target.kind === 'crust' ? middleOf(s, target.kind === 'treasure' ? target.id : partOf(target.id)) : target.at;
      return {
        ...base,
        active: {
          id: target.id, at, tip, progress: show?.progress ?? 0, strain: show?.strain ?? 0,
          ...(target.kind === 'valve' && { valve: { at: grip.at, center: valveCenter(s, target.id), band: target.band } }), ...(target.kind === 'core' && { lift: w?.at ?? 0 }),
        },
      };
    },
  };

  function take(part: PartId, slot?: number) {
    host.change((s) => { const next = extract(s, part, slot); host.say(next === s ? heldBy(s, part) : next.salvage ? t.game.shelved(partName(part)) : t.strip.finished(t.objects[s.salvage!.object])); return next; });
  }
}
const middleOf = (s: GameState, part: PartId): Point => { const b = spotOf(s, part); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
/** A ordem do que a Pinça ainda tem para soltar neste objeto. Fica à vista enquanto ela está na mão: a lição só aparece uma vez. */
export function pliersRule(s: GameState): string {
  const left = s.salvage ? fixadoresOf(s.salvage.object).filter((f) => !s.salvage!.loose.includes(f.id)) : [], has = (kind: Fixador['kind']) => left.some((f) => f.kind === kind), { order, hints } = t.strip;
  const wires = left.filter((f) => f.kind === 'wire'), last = wires.find((f) => f.role === 'last');
  if (wires.some((f) => f.role === 'pirate')) return left.some((f) => f.id === trigger(s)) ? order.pirate : order.pirateRest;
  if (last) return last.look === 'earth' ? order.human : last.look === 'amber' ? order.alien : last.after?.loose?.some((id) => left.some((f) => f.id === id)) ? order.nerve : order.nerveCalm;
  return wires.length ? order.drain : has('pin') ? order.pins : has('core') ? order.core : hints.pliers;
}
/** "Ainda presa por 2 parafusos e 1 fio". */
export function heldBy(s: GameState, part: PartId): string {
  const held = fixadoresOf(s.salvage!.object, part).filter((f) => !s.salvage!.loose.includes(f.id)), kinds = [...new Set(held.map((f) => f.kind))];
  return t.strip.held(partName(part), kinds.map((k) => t.strip.count[k](held.filter((f) => f.kind === k).length)).join(', '));
}
