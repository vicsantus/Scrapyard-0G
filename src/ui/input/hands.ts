// O que a mão, o maçarico e o remendo fazem com cada gesto. Não toca no DOM: recebe ações e devolve a cena para desenhar.
import { advance, type Bead, benchSockets, type BenchSocket, finishOf, type Seam, seamOf, seams, startBead, WELD } from '../../engine/sim/weld.ts';
import { assembly, box, drop, join, shelve, snap, spin, take, untie } from '../../engine/sim/worldState.ts';
import { BENCH, type GameState, type Placed } from '../../engine/types/schema.ts';
import { lang, t } from '../../i18n/index.ts';
import { writeName } from '../../i18n/names.ts';
import { BENCH_W, BLOCK, partAt, type Point, raise, type Scene, slotAt, type View } from '../canvas/workbenchRenderer.ts';
import type { Action, Tool } from './pointerController.ts';

/** `LIFT` em px CSS e `RISE` em ms: docs/regras/tecnico/mobile.md. `SLIP`, em px CSS: até onde vai o salto do começo do arraste, que só vale depois da folga do toque.
 * O resto, em pixels lógicos: até onde a ponta gruda e o toque acerta. */
const LIFT = 52, SLIP = 16, RISE = 110, CATCH = { mouse: 8, touch: 14 }, TAP = { mouse: 10, touch: 18 }, AIM = 4;

export interface Host {
  game(): GameState | null;
  view(): View;
  tool(): Tool;
  /** Primeira linha da prateleira à vista. */
  top(): number;
  selected(): string | null;
  change(f: (g: GameState) => GameState): void;
  select(id: string | null): void;
  setTool(tool: Tool): void;
  scroll(down: boolean): void;
  pan(by: number): void;
  menu(): void;
  /** Diz na linha de leitura o que aconteceu. */
  say(text: string): void;
  /** Tem peça na mão? */
  holding(on: boolean): void;
}

/** `since`: quando pegou; no maçarico, a hora do último aviso do ponteiro. */
type Grip = { p: Point; touch: boolean; since: number } & (
  | { kind: 'part'; hand: Placed[]; grip: Point }
  | { kind: 'pan' }
  /** `aim`: a ponta encostou no começo de uma linha e falta ver para que lado vai. */
  | { kind: 'torch'; aim: { tip: Point; time: number } | null; seam: Seam | null; bead: Bead | null; over: boolean }
  | { kind: 'wire'; from: BenchSocket | null }
);

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const flip = (s: Seam): Seam => ({ ...s, a: s.b, b: s.a, from: s.to, to: s.from });
/** Quanto `p` avançou na linha, em blocos, e a que distância está dela. */
function along(s: Seam, p: Point) {
  const dx = (s.to.x - s.from.x) / s.length, dy = (s.to.y - s.from.y) / s.length, d = (p.x - s.from.x) * dx + (p.y - s.from.y) * dy, on = Math.max(0, Math.min(s.length, d));
  return { d, off: distance(p, { x: s.from.x + dx * on, y: s.from.y + dy * on }) };
}
export const nameOf = (s: GameState, id: string) => writeName(s.stock.find((o) => o.peca.id === id)!.peca.nome, lang);
export function describe(s: GameState, id: string): string {
  const b = s.bench.find((q) => q.id === id);
  return b ? t.game.at(nameOf(s, id), b.x + 1, b.y + 1, b.turns) : t.game.shelved(nameOf(s, id));
}

export function createHands(host: Host) {
  let grip: Grip | null = null;
  const g = () => host.game()!, set = (next: Grip | null) => ((grip = next), host.holding(next?.kind === 'part'));
  const tipOf = (h: Grip, now = Infinity): Point => {
    const v = host.view();
    return h.touch ? raise(h.p, v, (LIFT / v.unit) * (h.kind === 'part' ? Math.min(1, Math.max(0, now - h.since) / RISE) : 1)) : h.p;
  };
  const inBlocks = (p: Point): Point => { const { bench } = host.view(); return { x: (p.x - bench.x) / BLOCK, y: (p.y - bench.y) / BLOCK }; };
  /** Aplica e diz o que houve; `f` que devolve o próprio estado foi recusada. */
  const apply = (f: (s: GameState) => GameState, done: (s: GameState) => string, refused: string) =>
    host.change((s) => { const next = f(s); host.say(next === s ? refused : done(next)); return next; });

  /** A peça neste ponto, na bancada ou na prateleira. */
  function pieceAt(p: Point): string | undefined {
    const s = g(), slot = slotAt(host.view(), host.top(), p), owned = slot === null ? undefined : s.stock.find((o) => o.slot === slot)?.peca.id;
    return owned ? (s.bench.some((b) => b.id === owned) ? undefined : owned) : partAt(s, host.view(), p);
  }
  const pannable = (p: Point) => { const { w, bench } = host.view(); return w < BENCH_W && p.y >= bench.y && p.y < bench.y + BENCH.rows * BLOCK; };
  const nearest = (p: Point, reach: number, ok: (q: BenchSocket) => boolean) =>
    benchSockets(assembly(g())).filter((q) => !q.used && ok(q)).map((q) => ({ q, far: distance(q, p) })).filter(({ far }) => far <= reach / BLOCK).sort((a, b) => a.far - b.far)[0]?.q ?? null;
  const size = (h: Grip, of: { mouse: number; touch: number }) => of[h.touch ? 'touch' : 'mouse'];

  /** Onde o que está na mão vai cair. */
  function landing(h: Grip & { kind: 'part' }, now?: number) {
    const tip = tipOf(h, now), at = { x: tip.x - h.grip.x, y: tip.y - h.grip.y }, corner = inBlocks(at), slot = slotAt(host.view(), host.top(), tip);
    return { at, slot, spot: slot === null ? snap(g(), h.hand, corner.x, corner.y) : null };
  }

  function weldFrom(h: Grip & { kind: 'torch' }, time: number) {
    const tip = inBlocks(tipOf(h));
    if (h.over) return;
    if (!h.seam) {
      const reach = size(h, CATCH) / BLOCK, open = seams(assembly(g()), WELD.reach).flatMap((s) => [s, flip(s)]);
      const starts = (p: Point) => open.filter((s) => distance(s.from, p) <= reach);
      if (!h.aim) { if (starts(tip).length) h.aim = { tip, time }; return; }
      const from = h.aim.tip, moved = distance(tip, from);
      if (moved < AIM / BLOCK) return void (h.aim.time = time);
      const lean = (s: Seam) => ((s.to.x - s.from.x) * (tip.x - from.x) + (s.to.y - s.from.y) * (tip.y - from.y)) / (s.length * moved);
      const best = starts(from).sort((a, b) => lean(b) - lean(a))[0];
      if (!best || lean(best) < 0.5) return void (h.aim = starts(tip).length ? { tip, time } : null);
      h.seam = best;
      // Esperar antes de começar não é soldar devagar, e o salto da folga do toque não é soldar depressa.
      h.bead = startBead(best.length, time, Math.max(0, Math.min(along(best, tip).d, SLIP / host.view().unit / BLOCK)));
    }
    h.bead = advance(h.bead!, along(h.seam, tip).d, time);
    if (h.bead.done) settle(h);
  }
  /** Fecha a solda com o que já foi feito. */
  function settle(h: Grip & { kind: 'torch' }) {
    const { seam, bead } = h, finish = bead && finishOf(bead);
    [h.over, h.bead] = [true, null];
    if (finish) apply((s) => join(s, seam!.a, seam!.b, finish), () => t.game.joined(t.finishes[finish]), t.game.noRoom);
    else host.say(t.game.torchHint);
  }

  function patch(h: { p: Point; touch: boolean }) {
    const p = inBlocks(h.p), m = assembly(g()), sockets = benchSockets(m), end = (id: string, socket: string) => sockets.find((q) => q.id === id && q.socket === socket)!;
    const taped = m.conexoes.filter((c) => c.tipo_acabamento === 'GAMBIARRA').map((c) => ({ seam: seamOf(end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id), Infinity)!, joint: c }));
    const near = [...taped, ...seams(m, 0).map((seam) => ({ seam, joint: null }))].map((o) => ({ ...o, off: along(o.seam, p).off })).sort((a, b) => a.off - b.off)[0];
    if (!near || near.off > TAP[h.touch ? 'touch' : 'mouse'] / BLOCK) return host.say(t.game.patchHint);
    if (near.joint) apply((s) => untie(s, near.joint!), () => t.game.untied, t.game.patchHint);
    else apply((s) => join(s, near.seam.a, near.seam.b, 'GAMBIARRA'), () => t.game.joined(t.finishes.GAMBIARRA), t.game.noRoom);
  }
  const wireEnd = (h: Grip & { kind: 'wire' }) => h.from && nearest(inBlocks(tipOf(h)), size(h, CATCH), (q) => q.id !== h.from!.id && seamOf(h.from!, q, WELD.wire) !== null);

  function rotate() {
    if (grip?.kind === 'part') {
      const { h } = box(g(), grip.hand);
      return void ([grip.hand, grip.grip] = [spin(g(), grip.hand), { x: h * BLOCK - grip.grip.y, y: grip.grip.x }]);
    }
    const id = host.selected();
    if (grip || !id || !g().bench.some((b) => b.id === id)) return;
    apply((s) => {
      const hand = take(s, id)!, { x, y } = box(s, hand), turned = spin(s, hand);
      // Na beirada, a peça comprida precisa de um passo para o lado.
      return [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([dx, dy]) => drop(s, turned, x + dx, y + dy)).find((next) => next !== s) ?? s;
    }, (s) => describe(s, id), t.game.noRoom);
  }

  function release() {
    const h = grip;
    set(null);
    if (h?.kind === 'torch' && h.bead) settle(h);
    if (h?.kind === 'wire') {
      const to = wireEnd(h);
      if (to) apply((s) => join(s, h.from!, to, 'GAMBIARRA'), () => t.game.joined(t.finishes.GAMBIARRA), t.game.noRoom);
      else host.say(t.game.patchHint);
    }
    if (h?.kind !== 'part') return;
    const { slot, spot } = landing(h), [{ id }] = h.hand;
    if (slot !== null) {
      if (h.hand.length > 1) return host.say(t.game.noShelf);
      return apply((s) => shelve(s, id, slot), (s) => describe(s, id), describe(g(), id));
    }
    if (!spot) return host.say(t.game.noRoom);
    apply((s) => drop(s, spot, Math.min(...spot.map((b) => b.x)), Math.min(...spot.map((b) => b.y))), (s) => describe(s, id), describe(g(), id));
  }

  return {
    hits: (x: number, y: number) => host.tool() !== 'hand' || pieceAt({ x, y }) !== undefined || pannable({ x, y }),
    pieceAt,
    rotate,
    act(a: Action) {
      if (!host.game()) return;
      switch (a.type) {
        case 'grab': {
          const base = { p: { x: a.x, y: a.y }, touch: a.touch, since: a.time }, tool = host.tool();
          if (tool === 'torch') return weldFrom((grip = { ...base, kind: 'torch', aim: null, seam: null, bead: null, over: false }), a.time);
          if (tool === 'patch') { const h = { ...base, kind: 'wire' as const, from: null }; grip = { ...h, from: nearest(inBlocks(tipOf(h)), size(h, CATCH), () => true) }; return; }
          const id = pieceAt(a);
          if (!id) return void (grip = { ...base, kind: 'pan' });
          const hand = take(g(), id);
          if (!hand) return host.say(t.game.pinned(nameOf(g(), id)));
          const all = box(g(), hand), { bench } = host.view(), loose = !g().bench.some((b) => b.id === id);
          host.select(null);
          return set({ ...base, kind: 'part', hand, grip: loose ? { x: all.w * 16, y: all.h * 16 } : { x: a.x - bench.x - all.x * BLOCK, y: a.y - bench.y - all.y * BLOCK } });
        }
        case 'move':
          if (!grip) return;
          if (grip.kind === 'pan') host.pan(a.x - grip.p.x);
          grip.p = { x: a.x, y: a.y };
          if (grip.kind === 'torch') weldFrom(grip, (grip.since = a.time));
          if (grip.kind === 'wire') grip.from ??= nearest(inBlocks(tipOf(grip)), size(grip, CATCH), () => true);
          return;
        case 'drop':
          if (grip) grip.p = { x: a.x, y: a.y };
          return release();
        case 'cancel':
          return set(null);
        case 'escape':
          // Com solda no meio, Esc conta como soltar: senão bastaria apagar a que ia saindo torta.
          if (grip) return grip.kind === 'torch' ? release() : set(null);
          if (host.tool() !== 'hand') return host.setTool('hand');
          return host.selected() ? host.select(null) : host.menu();
        case 'tap':
          if (host.tool() === 'patch') return patch({ p: a, touch: a.touch });
          if (host.tool() === 'torch') return host.say(t.game.torchHint);
          return host.select(pieceAt(a) ?? null);
        case 'hold':
          return host.tool() === 'hand' ? host.select(pieceAt(a) ?? null) : undefined;
        case 'miss':
          return host.select(null);
        case 'tool':
          return grip ? undefined : host.setTool(host.tool() === a.tool ? 'hand' : a.tool);
        case 'rotate':
          return rotate();
        case 'wheel':
          return !grip && a.x >= host.view().shelf.x && slotAt(host.view(), 0, a) !== null ? host.scroll(a.down) : rotate();
        case 'nudge': {
          const id = host.selected();
          if (!grip && id && g().bench.some((b) => b.id === id)) apply((s) => { const hand = take(s, id)!, at = box(s, hand); return drop(s, hand, at.x + a.x, at.y + a.y); }, (s) => describe(s, id), t.game.noRoom);
        }
      }
    },
    /** Avança o que depende do relógio. Verdadeiro: precisa de outro quadro. */
    tick(now: number): boolean {
      if (grip?.kind === 'torch' && grip.bead) {
        // Só parado: o aviso do dedo chega depois do quadro, e medir sem ele faria um bom ritmo parecer lento.
        if (now - grip.since >= WELD.sample) weldFrom(grip, now);
        return true;
      }
      return grip?.kind === 'part' && grip.touch && now - grip.since < RISE;
    },
    scene(now: number): Omit<Scene, 'game' | 'top' | 'selected'> {
      const empty = { hand: null, seams: [] as Seam[], spots: [] as Point[], bead: null, flame: null, wire: null };
      if (!host.game()) return empty;
      if (grip?.kind === 'part') {
        const { at, spot } = landing(grip, now);
        return { ...empty, hand: { parts: grip.hand, at, ghost: spot } };
      }
      const tool = host.tool();
      if (tool === 'hand') return empty;
      const torch = grip?.kind === 'torch' ? grip : null, wire = grip?.kind === 'wire' ? grip : null, all = seams(assembly(g()), tool === 'torch' ? WELD.reach : WELD.wire);
      const { bench } = host.view(), aimed = torch?.aim && !torch.seam ? all.filter((s) => [s.from, s.to].some((p) => distance(p, torch.aim!.tip) <= size(torch, CATCH) / BLOCK)) : [];
      const from = wire?.from, to = wire && wireEnd(wire), tip = grip && tipOf(grip);
      const open = from ? all.filter((s) => [s.a, s.b].some((e) => e.id === from.id && e.socket === from.socket)) : all.filter((s) => !torch?.seam);
      const pixel = (p: Point) => ({ x: bench.x + p.x * BLOCK, y: bench.y + p.y * BLOCK });
      return {
        ...empty,
        seams: torch?.seam ? (torch.over ? [] : [torch.seam]) : [...(from ? [] : open.filter((s) => s.facing)), ...aimed.filter((s) => !s.facing)],
        spots: open.filter((s) => !s.facing).flatMap((s) => [s.from, s.to]),
        bead: torch?.bead && torch.seam ? { seam: torch.seam, at: torch.bead.at } : null,
        flame: torch && tip ? { at: tip, pace: torch.bead?.pace ?? 'good' } : null,
        wire: from && tip ? { from: pixel(from), to: to ? pixel(to) : tip, ok: to !== null } : null,
      };
    },
  };
}
