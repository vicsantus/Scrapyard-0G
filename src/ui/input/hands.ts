// O lado Montar, e a prateleira nos dois lados: o que a mão, o maçarico, a chave e o remendo fazem com cada gesto. Não toca no DOM: recebe ações e devolve a cena.
import { advance, type Bead, benchSockets, type BenchSocket, finishOf, type Seam, seamOf, seams, startBead, WELD } from '../../engine/sim/weld.ts';
import { startWork, turn, type Work, WORK } from '../../engine/sim/work.ts';
import { assembly, box, drop, join, move, shelve, snap, spin, store, take, untie } from '../../engine/sim/worldState.ts';
import { BENCH, type FixadorId, type GameState, type Owned, type Placed, type Tip } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { BENCH_W, BLOCK, partAt, type Point, rackSlotAt, type Scene, slotAt, type View } from '../canvas/workbenchRenderer.ts';
import { along, CATCH, createSpin, distance, reach, RISE, SLIP, TAP, tipPoint, toBlocks } from './aim.ts';
import type { Action, Side, Tool } from './pointerController.ts';

/** Quanto a ponta anda até dizer para que lado vai, em pixels lógicos. */
const AIM = 4;

export interface Host {
  game(): GameState | null;
  view(): View;
  side(): Side;
  tool(): Tool;
  tip(): Tip;
  /** "Segurar em vez de arrastar" está ligado? */
  steady(): boolean;
  /** Primeira linha da prateleira à vista. */
  top(): number;
  /** A tela da estante à vista. */
  page(): number;
  selected(): string | null;
  change(f: (g: GameState) => GameState): void;
  select(id: string | null): void;
  setTool(tool: Tool): void;
  scroll(down: boolean): void;
  /** Passa para outra tela da estante. */
  leaf(next: boolean): void;
  /** Sai da estação, para o pátio. */
  leave(): void;
  /** Diz na linha de leitura o que aconteceu. */
  say(text: string): void;
  /** Tem peça na mão? */
  holding(on: boolean): void;
  /** A linha de corte ampliada na tela, no dedo. */
  zoom(): FixadorId | null;
  setZoom(id: FixadorId | null): void;
  /** O guia deixa mexer neste fixador ou nesta peça? */
  open(id: string): boolean;
  /** O que não muda a partida e mesmo assim faz som. */
  play(cue: 'pick' | 'turn'): void;
}

/** `since`: quando pegou; no maçarico, a hora do último aviso do ponteiro. */
type Grip = { p: Point; touch: boolean; since: number } & (
  | { kind: 'part'; hand: Placed[]; grip: Point }
  /** `aim`: a ponta encostou no começo de uma linha e falta ver para que lado vai. `auto`: anda sozinha enquanto se segura. */
  | { kind: 'torch'; aim: { tip: Point; time: number } | null; seam: Seam | null; bead: Bead | null; over: boolean; auto?: boolean }
  | { kind: 'bolt'; seam: Seam; work: Work; spin: ReturnType<typeof createSpin> | null }
  | { kind: 'wire'; from: BenchSocket | null }
);

/** Anda sozinha, sem depender do arraste. */
const alone = (h: Grip) => (h.kind === 'torch' && !!h.auto) || (h.kind === 'bolt' && !h.spin);
const flip = (s: Seam): Seam => ({ ...s, a: s.b, b: s.a, from: s.to, to: s.from });
export const nameOf = (s: GameState, id: string) => writeName(s.stock.find((o) => o.peca.id === id)!.peca.nome, lang);
export function describe(s: GameState, id: string): string {
  const b = s.bench.find((q) => q.id === id);
  return b ? t.game.at(nameOf(s, id), b.x + 1, b.y + 1, b.turns) : (s.stock.find((o) => o.peca.id === id)!.place === 'bag' ? t.game.bagged : t.game.shelved)(nameOf(s, id));
}

export function createHands(host: Host) {
  let grip: Grip | null = null;
  /** Em "Segurar", o socket tocado que espera o outro para o arame. */
  let waiting: BenchSocket | null = null;
  const g = () => host.game()!, set = (next: Grip | null) => ((grip = next), host.holding(next?.kind === 'part')), building = () => host.side() === 'build', racked = () => host.side() === 'shelf';
  const tipOf = (h: Grip, now = Infinity) => tipPoint(h.p, h.touch, host.view(), h.kind === 'part' ? Math.min(1, Math.max(0, now - h.since) / RISE) : 1);
  const inBlocks = (p: Point) => toBlocks(host.view(), p);
  /** Aplica e diz o que houve; `f` que devolve o próprio estado foi recusada. */
  const apply = (f: (s: GameState) => GameState, done: (s: GameState) => string, refused: string) =>
    host.change((s) => { const next = f(s); host.say(next === s ? refused : done(next)); return next; });

  /** A vaga neste ponto: a mochila está sempre à vista, e a estante, só na estação dela. */
  function spaceAt(p: Point): Pick<Owned, 'place' | 'slot'> | null {
    const bag = slotAt(host.view(), host.top(), p), rack = racked() ? rackSlotAt(host.view(), host.page(), p) : null;
    return bag !== null ? { place: 'bag', slot: bag } : rack !== null ? { place: 'shelf', slot: rack } : null;
  }
  /** A peça neste ponto, na bancada, na mochila ou na estante. */
  function pieceAt(p: Point): string | undefined {
    const s = g(), at = spaceAt(p), owned = at ? s.stock.find((o) => o.place === at.place && o.slot === at.slot)?.peca.id : undefined;
    return owned ? (s.bench.some((b) => b.id === owned) ? undefined : owned) : building() ? partAt(s, host.view(), p) : undefined;
  }
  const overBench = (p: Point) => { const { bench } = host.view(), q = inBlocks(p); return p.y >= bench.y && q.y < BENCH.rows && q.x >= 0 && q.x < BENCH.cols; };
  /** Em "Segurar", com peça escolhida, tocar num lugar vazio leva ela para lá. */
  const placeable = (p: Point) => host.steady() && !racked() && host.selected() !== null && g().stock.some((o) => o.peca.id === host.selected()) && (slotAt(host.view(), host.top(), p) !== null || (building() && overBench(p)));
  /** O socket que espera, se ainda está livre: a peça pode ter andado. */
  const pending = () => (waiting ? (benchSockets(assembly(g())).find((q) => q.id === waiting!.id && q.socket === waiting!.socket && !q.used) ?? null) : null);
  const nearest = (p: Point, far: number, ok: (q: BenchSocket) => boolean) =>
    benchSockets(assembly(g())).filter((q) => !q.used && ok(q)).map((q) => ({ q, far: distance(q, p) })).filter((x) => x.far <= far / BLOCK).sort((a, b) => a.far - b.far)[0]?.q ?? null;
  const nearestSeam = (p: Point, far: number, touch: boolean) =>
    seams(assembly(g()), far).map((s) => ({ s, off: along(s.from, s.to, p).off })).filter((x) => x.off <= reach(touch, TAP) / BLOCK).sort((a, b) => a.off - b.off)[0]?.s ?? null;

  /** Onde o que está na mão vai cair. */
  function landing(h: Grip & { kind: 'part' }, now?: number) {
    const tip = tipOf(h, now), at = { x: tip.x - h.grip.x, y: tip.y - h.grip.y }, corner = inBlocks(at), space = spaceAt(tip);
    return { at, space, spot: space === null && building() ? snap(g(), h.hand, corner.x, corner.y) : null };
  }

  function weldFrom(h: Grip & { kind: 'torch' }, time: number) {
    const tip = inBlocks(tipOf(h));
    if (h.over || h.auto) return;
    if (!h.seam) {
      const near = reach(h.touch, CATCH) / BLOCK, open = seams(assembly(g()), WELD.reach).flatMap((s) => [s, flip(s)]);
      const starts = (p: Point) => open.filter((s) => distance(s.from, p) <= near);
      if (!h.aim) { if (starts(tip).length) h.aim = { tip, time }; return; }
      const from = h.aim.tip, moved = distance(tip, from);
      if (moved < AIM / BLOCK) return void (h.aim.time = time);
      const lean = (s: Seam) => ((s.to.x - s.from.x) * (tip.x - from.x) + (s.to.y - s.from.y) * (tip.y - from.y)) / (s.length * moved);
      const best = starts(from).sort((a, b) => lean(b) - lean(a))[0];
      if (!best || lean(best) < 0.5) return void (h.aim = starts(tip).length ? { tip, time } : null);
      h.seam = best;
      // Esperar antes de começar não é soldar devagar, e o salto da folga do toque não é soldar depressa.
      h.bead = startBead(best.length, time, Math.max(0, Math.min(along(best.from, best.to, tip).d, SLIP / host.view().unit / BLOCK)));
    }
    h.bead = advance(h.bead!, along(h.seam.from, h.seam.to, tip).d, time);
    if (h.bead.done) settle(h);
  }
  /** Fecha a solda com o que já foi feito. */
  function settle(h: Grip & { kind: 'torch' }) {
    const { seam, bead } = h, finish = bead && finishOf(bead);
    [h.over, h.bead] = [true, null];
    if (finish) apply((s) => join(s, seam!.a, seam!.b, finish), () => t.game.joined(t.finishes[finish]), t.game.noRoom);
    else host.say(t.game.torchHint);
  }
  /** O parafuso da junta: aperta no sentido do relógio. */
  function bolt(h: Grip & { kind: 'bolt' }, turns: number, time: number) {
    h.work = turn(h.work, turns, time, true);
    if (!h.work.done && !h.work.hurt) return;
    const finish = h.work.hurt ? 'PARAFUSO_ESPANADO' : 'SOLDA_LIMPA', { seam } = h;
    set(null);
    apply((s) => join(s, seam.a, seam.b, finish), () => (finish === 'SOLDA_LIMPA' ? t.game.bolted : t.game.joined(t.finishes[finish])), t.game.noRoom);
  }

  function patch(h: { p: Point; touch: boolean }) {
    const p = inBlocks(h.p), m = assembly(g()), sockets = benchSockets(m), end = (id: string, socket: string) => sockets.find((q) => q.id === id && q.socket === socket)!;
    const taped = m.conexoes.filter((c) => c.tipo_acabamento === 'GAMBIARRA').map((c) => ({ seam: seamOf(end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id), Infinity)!, joint: c }));
    const near = [...taped, ...seams(m, 0).map((seam) => ({ seam, joint: null }))].map((o) => ({ ...o, off: along(o.seam.from, o.seam.to, p).off })).sort((a, b) => a.off - b.off)[0];
    if (!near || near.off > reach(h.touch, TAP) / BLOCK) {
      const at = host.steady() ? nearest(p, reach(h.touch, TAP), () => true) : null, from = pending();
      waiting = null;
      if (at && from && at.id !== from.id && seamOf(from, at, WELD.wire)) return apply((s) => join(s, from, at, 'GAMBIARRA'), () => t.game.joined(t.finishes.GAMBIARRA), t.game.noRoom);
      if (at) waiting = at;
      return host.say(at ? t.game.wireNext : t.game.patchHint);
    }
    if (near.joint) apply((s) => untie(s, near.joint!), () => t.game.untied, t.game.patchHint);
    else apply((s) => join(s, near.seam.a, near.seam.b, 'GAMBIARRA'), () => t.game.joined(t.finishes.GAMBIARRA), t.game.noRoom);
  }
  const wireEnd = (h: Grip & { kind: 'wire' }) => h.from && nearest(inBlocks(tipOf(h)), reach(h.touch, CATCH), (q) => q.id !== h.from!.id && seamOf(h.from!, q, WELD.wire) !== null);

  function rotate() {
    if (grip?.kind === 'part') {
      const { h } = box(g(), grip.hand);
      host.play('turn');
      return void ([grip.hand, grip.grip] = [spin(g(), grip.hand), { x: h * BLOCK - grip.grip.y, y: grip.grip.x }]);
    }
    const id = host.selected();
    if (grip || !id || !building() || !g().bench.some((b) => b.id === id)) return;
    apply((s) => {
      const hand = take(s, id)!, { x, y } = box(s, hand), turned = spin(s, hand);
      // Na beirada, a peça comprida precisa de um passo para o lado.
      return [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([dx, dy]) => drop(s, turned, x + dx, y + dy)).find((next) => next !== s) ?? s;
    }, (s) => describe(s, id), t.game.noRoom);
  }

  /** Por que a peça não mudou de lugar. */
  const refusal = (id: string, to: Owned['place']) => (to === 'bag' && g().stock.find((o) => o.peca.id === id)!.place === 'shelf' ? t.game.full : describe(g(), id));
  const corner = (hand: readonly Placed[]) => [Math.min(...hand.map((b) => b.x)), Math.min(...hand.map((b) => b.y))] as const;
  function release() {
    const h = grip;
    set(null);
    if (h?.kind === 'torch' && h.bead) settle(h);
    if (h?.kind === 'bolt') host.say(t.game.boltHint);
    if (h?.kind === 'wire') {
      const to = wireEnd(h);
      if (to) apply((s) => join(s, h.from!, to, 'GAMBIARRA'), () => t.game.joined(t.finishes.GAMBIARRA), t.game.noRoom);
      else host.say(t.game.patchHint);
    }
    if (h?.kind !== 'part') return;
    const { space, spot } = landing(h), [{ id }] = h.hand;
    if (space) {
      if (h.hand.length > 1) return host.say(t.game.noShelf);
      return apply((s) => store(s, id, space.place, space.slot), (s) => describe(s, id), refusal(id, space.place));
    }
    if (racked()) return host.say(describe(g(), id)); // soltou fora: fica onde estava
    if (!spot) return host.say(t.game.noRoom);
    apply((s) => drop(s, spot, ...corner(spot)), (s) => describe(s, id), describe(g(), id));
  }
  /** Leva a peça escolhida para o lugar tocado. */
  function send(p: Point) {
    const id = host.selected()!, slot = slotAt(host.view(), host.top(), p), hand = take(g(), id);
    host.select(null);
    if (!hand) return host.say(t.game.pinned(nameOf(g(), id)));
    if (slot !== null) return hand.length > 1 ? host.say(t.game.noShelf) : apply((s) => shelve(s, id, slot), (s) => describe(s, id), describe(g(), id));
    const { w, h } = box(g(), hand), q = inBlocks(p), spot = snap(g(), hand, q.x - w / 2, q.y - h / 2);
    if (!spot) return host.say(t.game.noRoom);
    apply((s) => drop(s, spot, ...corner(spot)), (s) => describe(s, id), describe(g(), id));
  }

  return {
    /** Tem gesto no meio? */
    busy: () => grip !== null,
    hits: (x: number, y: number) => (building() && host.tool() !== 'hand') || pieceAt({ x, y }) !== undefined || placeable({ x, y }),
    pieceAt,
    act(a: Action) {
      if (!host.game()) return;
      const tool = building() ? host.tool() : 'hand';
      switch (a.type) {
        case 'press': {
          if (!host.steady() || (tool !== 'torch' && tool !== 'wrench')) return;
          const seam = nearestSeam(inBlocks(a), tool === 'torch' ? WELD.reach : 0, a.touch), base = { p: { x: a.x, y: a.y }, touch: a.touch, since: a.time };
          if (!seam) return host.say(tool === 'torch' ? t.game.torchHint : t.game.boltHint);
          return void (grip = tool === 'torch' ? { ...base, kind: 'torch', aim: null, seam, bead: startBead(seam.length, a.time), over: false, auto: true } : { ...base, kind: 'bolt', seam, work: startWork(a.time), spin: null });
        }
        case 'release':
          return grip && alone(grip) ? release() : undefined;
        case 'grab': {
          if (grip && alone(grip)) return; // "Segurar" já está andando
          const base = { p: { x: a.x, y: a.y }, touch: a.touch, since: a.time };
          if (tool === 'torch') return weldFrom((grip = { ...base, kind: 'torch', aim: null, seam: null, bead: null, over: false }), a.time);
          if (tool === 'patch') { const h = { ...base, kind: 'wire' as const, from: null }; grip = { ...h, from: nearest(inBlocks(tipOf(h)), reach(h.touch, CATCH), () => true) }; return; }
          if (tool === 'wrench') {
            const tip = inBlocks(tipPoint(base.p, a.touch, host.view())), seam = seams(assembly(g()), 0).map((s) => ({ s, far: distance(tip, middle(s)) })).filter((x) => x.far <= 0.9).sort((x, y) => x.far - y.far)[0]?.s;
            return seam ? void (grip = { ...base, kind: 'bolt', seam, work: startWork(a.time), spin: createSpin(middle(seam), tip) }) : host.say(t.game.boltHint);
          }
          if (tool !== 'hand') return;
          const id = pieceAt(a);
          if (!id) return;
          if (!host.open(id)) return;
          const hand = racked() ? [{ id, x: 0, y: 0, turns: 0 as const }] : take(g(), id);
          if (!hand) return host.say(t.game.pinned(nameOf(g(), id)));
          const all = box(g(), hand), { bench } = host.view(), loose = !g().bench.some((b) => b.id === id);
          host.select(null);
          host.play('pick');
          return set({ ...base, kind: 'part', hand, grip: loose ? { x: all.w * 16, y: all.h * 16 } : { x: a.x - bench.x - all.x * BLOCK, y: a.y - bench.y - all.y * BLOCK } });
        }
        case 'move':
          if (!grip) return;
          grip.p = { x: a.x, y: a.y };
          if (grip.kind === 'torch') weldFrom(grip, (grip.since = a.time));
          else if (grip.kind === 'bolt') { if (grip.spin) bolt(grip, grip.spin(inBlocks(tipOf(grip))), (grip.since = a.time)); }
          else if (grip.kind === 'wire') grip.from ??= nearest(inBlocks(tipOf(grip)), reach(grip.touch, CATCH), () => true);
          return;
        case 'drop':
          if (grip) grip.p = { x: a.x, y: a.y };
          return grip && alone(grip) ? undefined : release();
        case 'cancel':
          return set(null);
        case 'escape':
          // Com solda no meio, Esc conta como soltar: senão bastaria apagar a que ia saindo torta.
          if (grip) return grip.kind === 'torch' ? release() : set(null);
          if (host.tool() !== 'hand') return host.setTool('hand');
          return host.selected() ? host.select(null) : host.leave();
        case 'tap':
          if (tool === 'patch') return patch({ p: a, touch: a.touch });
          if (tool === 'torch') return host.steady() ? undefined : host.say(t.game.torchHint);
          if (tool === 'wrench') return host.steady() ? undefined : host.say(t.game.boltHint);
          if (tool !== 'hand') return;
          if (racked()) {
            const id = pieceAt(a);
            host.select(null);
            if (!id) return;
            const to = g().stock.find((o) => o.peca.id === id)!.place === 'bag' ? 'shelf' : 'bag';
            return apply((s) => move(s, id, to), (s) => describe(s, id), refusal(id, to));
          }
          if (pieceAt(a) === undefined && placeable(a)) return send(a);
          return toggle(host, pieceAt(a));
        case 'hold':
          return tool === 'hand' ? host.select(pieceAt(a) ?? null) : undefined;
        case 'miss':
          return host.select(null);
        case 'rotate':
          return rotate();
        case 'wheel':
          if (!grip && racked() && rackSlotAt(host.view(), 0, a) !== null) return host.leaf(a.down);
          return !grip && a.x >= host.view().shelf.x && slotAt(host.view(), 0, a) !== null ? host.scroll(a.down) : rotate();
        case 'nudge': {
          const id = host.selected();
          if (!grip && building() && id && g().bench.some((b) => b.id === id)) apply((s) => { const hand = take(s, id)!, at = box(s, hand); return drop(s, hand, at.x + a.x, at.y + a.y); }, (s) => describe(s, id), t.game.noRoom);
        }
      }
    },
    /** Avança o que depende do relógio. Verdadeiro: precisa de outro quadro. */
    tick(now: number): boolean {
      if (grip?.kind === 'torch' && grip.bead) {
        if (grip.auto) {
          grip.bead = advance(grip.bead, ((now - grip.since) / 1000) * WORK.hold.seam, now);
          if (grip.bead.done) settle(grip);
          return true;
        }
        // Só parado: o aviso do dedo chega depois do quadro, e medir sem ele faria um bom ritmo parecer lento.
        if (now - grip.since >= WELD.sample) weldFrom(grip, now);
        return true;
      }
      if (grip?.kind === 'bolt') {
        const seconds = (now - grip.since) / 1000;
        if (!grip.spin) bolt(grip, seconds * WORK.hold.screw, (grip.since = now));
        else if (now - grip.since >= WORK.sample) bolt(grip, 0, now);
        return true;
      }
      return grip?.kind === 'part' && grip.touch && now - grip.since < RISE;
    },
    scene(now: number): Pick<Scene, 'hand' | 'seams' | 'spots' | 'bead' | 'flame' | 'wire' | 'dial'> {
      const empty = { hand: null, seams: [] as Seam[], spots: [] as Point[], bead: null, flame: null, wire: null, dial: null };
      if (!host.game()) return empty;
      if (grip?.kind === 'part') {
        const { at, spot } = landing(grip, now);
        return { ...empty, hand: { parts: grip.hand, at, ghost: spot } };
      }
      const tool = building() ? host.tool() : 'hand';
      if (tool === 'wrench') {
        const h = grip?.kind === 'bolt' ? grip : null;
        return { ...empty, seams: h ? [h.seam] : seams(assembly(g()), 0), dial: h && { at: middle(h.seam), progress: h.work.progress, strain: h.work.strain } };
      }
      if (tool !== 'torch' && tool !== 'patch') return empty;
      const torch = grip?.kind === 'torch' ? grip : null, wire = grip?.kind === 'wire' ? grip : null, all = seams(assembly(g()), tool === 'torch' ? WELD.reach : WELD.wire);
      const { bench } = host.view(), aimed = torch?.aim && !torch.seam ? all.filter((s) => [s.from, s.to].some((p) => distance(p, torch.aim!.tip) <= reach(torch.touch, CATCH) / BLOCK)) : [];
      const from = wire?.from ?? (tool === 'patch' ? pending() : null), to = wire && wireEnd(wire);
      const open = from ? all.filter((s) => [s.a, s.b].some((e) => e.id === from.id && e.socket === from.socket)) : all.filter(() => !torch?.seam);
      const pixel = (p: Point) => ({ x: bench.x + p.x * BLOCK, y: bench.y + p.y * BLOCK });
      const tip = torch?.auto && torch.seam && torch.bead ? pixel({ x: torch.seam.from.x + ((torch.seam.to.x - torch.seam.from.x) * torch.bead.at) / torch.bead.length, y: torch.seam.from.y + ((torch.seam.to.y - torch.seam.from.y) * torch.bead.at) / torch.bead.length }) : grip && tipOf(grip);
      return {
        ...empty,
        seams: torch?.seam ? (torch.over ? [] : [torch.seam]) : [...(from ? [] : open.filter((s) => s.facing)), ...aimed.filter((s) => !s.facing)],
        spots: open.filter((s) => !s.facing).flatMap((s) => [s.from, s.to]),
        bead: torch?.bead && torch.seam ? { seam: torch.seam, at: torch.bead.at } : null,
        flame: torch && tip ? { at: tip, pace: torch.bead?.pace ?? 'good' } : null,
        wire: wire?.from && tip ? { from: pixel(wire.from), to: to ? pixel(to) : tip, ok: to !== null } : null,
      };
    },
  };
}
/** O toque marca a peça e, na que já está marcada, desmarca. Segurar só marca: é o gesto de ver a etiqueta. */
export const toggle = (host: Host, id: string | undefined) => host.select(!id || id === host.selected() ? null : id);
const middle = (s: Seam): Point => ({ x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 });
