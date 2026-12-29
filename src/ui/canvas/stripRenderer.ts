// O lado Desmontar: chassi, peças, fixadores e pistas. Só fillRect em pixel inteiro, como em workbenchRenderer.ts.
import { type Fixador, OBJECTS, partOf, type Spot, type WireLook } from '../../engine/content/objects.ts';
import { inside, pirateLook, spotOf, trigger } from '../../engine/sim/salvage.ts';
import { heat, WORK } from '../../engine/sim/work.ts';
import { BENCH, type GameState, type PartId, partsOf } from '../../engine/types/schema.ts';
import { grain, lookOf } from './looks.ts';
import { type Color, PALETTE } from './palette.ts';
import { type Sprite, toCanvas } from './sprites.ts';
import { shake } from './effects.ts';
import { chewedOf, headOf, pinOf, STEPS, wheelOf } from './fixings.ts';
import { BLOCK, bresenham, type Pen, type Point, type Scene } from './workbenchRenderer.ts';

/** Cor e listra de cada fio: a listra diz o mesmo que a cor. `beat`: a cada quantos pixels ela se repete. */
const WIRES: Record<WireLook, { color: Color; stripe: Color; beat: number; on: number }> = {
  red: { color: PALETTE.pin, stripe: PALETTE.pin, beat: 1, on: 0 }, blue: { color: PALETTE.tape, stripe: PALETTE.white, beat: 6, on: 2 }, earth: { color: PALETTE.ink, stripe: PALETTE.energy, beat: 8, on: 4 },
  cyan: { color: PALETTE.fluid, stripe: PALETTE.fluid, beat: 1, on: 0 }, violet: { color: PALETTE.fused, stripe: PALETTE.white, beat: 5, on: 1 }, amber: { color: PALETTE.gold, stripe: PALETTE.crooked, beat: 8, on: 4 },
  vein: { color: PALETTE.pirata, stripe: PALETTE.pirata, beat: 1, on: 0 }, fiber: { color: PALETTE.organica, stripe: PALETTE.baked, beat: 6, on: 2 }, nerve: { color: PALETTE.target, stripe: PALETTE.white, beat: 4, on: 2 },
};
/** Código que a IA presa pisca: curto, curto, longo. Não é ao acaso, e é essa a pista. */
const CODE = [1, 0, 1, 0, 1, 1, 1, 0, 0, 0];
const CRUST = 4;

export function drawStrip(pen: Pen, game: GameState, scene: Scene) {
  const { strip, selected, still } = scene, time = still ? 0 : scene.time, { fill, px, dots, frame, image, picture, part, bead, dial, signs } = pen, o = game.salvage;
  if (!o) return;
  const origin = px({ x: 0, y: 0 });
  picture(`objects/${o.object}`, origin.x, origin.y);
  const { fixadores, treasure } = OBJECTS[o.object], left = (id: Fixador['id']) => !o.loose.includes(id);
  const blink = (ms: number) => Math.floor(time / ms) % 2 === 0;

  for (const id of partsOf(o.object)) {
    const at = px(spotOf(game, id));
    if (o.out.includes(id) || strip.carried?.part === id) continue; // o vão já está no chassi
    const lift = strip.active?.lift && fixadores.some((f) => f.id === strip.active!.id && partOf(f.id) === id) ? Math.round(strip.active.lift * BLOCK) : 0;
    const living = fixadores.find((f) => f.kind === 'living' && partOf(f.id) === id && left(f.id)), beat = living && Math.floor(time / 300) % 4 === 0 ? 1 : 0;
    const peca = inside(game, id), { dx, dy } = still || strip.active ? { dx: 0, dy: 0 } : shake(peca.atributos_base, time);
    const prize = id === treasure.part, twitch = prize && treasure.id === 'SIMBIONTE' && Math.floor(time / 90) % 11 < 2 ? 1 : 0; // pista: treme fora do compasso da vida
    part(peca, 0, at.x + dx + twitch, at.y - lift - beat + dy, { plugs: false, halo: id === selected ? '#fff0b0' : prize && o.found && blink(500) ? '#ffc93d' : living ? '#c9577f' : null });
    const crust = fixadores.find((f) => f.kind === 'crust' && partOf(f.id) === id && left(f.id));
    if (crust) scab(crust.id, at, lookOf(peca, 0, false));
    if (id === treasure.part && treasure.crust && !o.polished) scab(id, at, lookOf(peca, 0, false));
    if (prize) clues(at);
  }

  // Antes dos fixadores: fumaça e faísca não podem esconder o que se aperta.
  signs(scene);

  /** Crosta por limpar, em grãos de 2 px: rala onde já passou uma vez, sumida onde ficou limpo, com estrias onde passou da conta. */
  function scab(id: string, at: Point, look: Sprite) {
    const passes = strip.masks.get(id), cols = (look.w / BLOCK) * CRUST;
    for (let y = 0; y < look.h; y += 2) for (let x = 0; x < look.w; x += 2) {
      const n = passes?.[(x >> 3) + cols * (y >> 3)] ?? 0;
      if (!look.px[y * look.w + x] || !look.px[(y + 1) * look.w + x + 1]) continue;
      if (n >= WORK.crust.scratch) { if (y % 8 === 2) fill(PALETTE.white, at.x + x, at.y + y, 2, 1); }
      else if (n < WORK.crust.clean && grain(x, y) < (n ? 0.3 : 0.62)) fill(grain(y, x) < 0.5 ? '#3a1f1a' : '#1b2430', at.x + x, at.y + y, 2, 2);
    }
  }
  /** As duas pistas do tesouro, sempre à vista de quem procura, até na crosta. Posições no desenho de cada peça, em pixels. */
  function clues({ x, y }: Point) {
    const spark = (dx: number, dy: number, on: boolean) => on && (fill(PALETTE.white, x + dx - 2, y + dy, 5, 1), fill(PALETTE.white, x + dx, y + dy - 2, 1, 5));
    if (treasure.id === 'LIGA_RARA') { fill('#fff0b0', x + 52, y + 5, 2, 2); fill('#ffc93d', x + 54, y + 6, 1, 2); if (!o!.polished) fill(PALETTE.edge, x + 22, y + 21, 18, 4); }
    if (treasure.id === 'IA_PRESA') { fill(CODE[Math.floor(time / 220) % CODE.length] ? '#4cc3f0' : '#173a5c', x + 20, y + 6, 3, 3); fill(blink(700) ? '#ff6a3a' : '#c6322f', x + 12, y + 25, 8, 1); }
    if (treasure.id === 'REPLICA') { spark(17, 12, Math.floor(time / 300) % 5 === 0); spark(45, 48, Math.floor(time / 300) % 5 === 2); for (let i = 0; i < 4; i++) fill('#bdf3ff', x + 24 + i * 5, y + 5 - ((Math.floor(time / 250) + i) % 4), 2, 1); }
    if (treasure.id === 'CONTRABANDO') { fill(PALETTE.ink, x + 7, y + 49, 5, 5); fill('#ffc93d', x + 8, y + 50, 3, 3); fill(PALETTE.ink, x + 9, y + 51, 1, 1); fill('#7a3b24', x + 14, y + 57, 5, 2); fill('#c0623a', x + 19, y + 59, 6, 2); }
    if (treasure.id === 'SIMBIONTE') fill('#4cc3f0', x + 14, y + 27 + (Math.floor(time / 400) % 3), 2, 2);
    if (treasure.id === 'BRASAO') { for (const [dx, dy, w, h] of [[27, 19, 10, 1], [26, 20, 1, 7], [37, 20, 1, 7], [27, 27, 2, 1], [35, 27, 2, 1], [29, 28, 2, 1], [33, 28, 2, 1], [31, 29, 2, 1]]) fill(o!.polished ? '#ffc93d' : '#6e4a1a', x + dx, y + dy, w, h); fill('#4fc3a4', x + 45, y + 6, 3, 3); }
  }

  /** Um fio: sai da peça, faz uma curva e termina no ponto onde se corta. */
  function wire(f: Fixador & { kind: 'wire' }) {
    const look = WIRES[f.role === 'pirate' ? pirateLook(game, f.id) : f.look], b = spotOf(game, partOf(f.id)), end = px(f.at), from = px({ x: Math.max(b.x + 0.2, Math.min(b.x + b.w - 0.2, f.at.x)), y: Math.max(b.y + 0.2, Math.min(b.y + b.h - 0.2, f.at.y)) });
    const bend = { x: end.x, y: from.y }, path = [...bresenham(from, bend), ...bresenham(bend, end).slice(1)];
    // O gatilho pirata passa por baixo da válvula: é o trajeto que o entrega, não a cor.
    if (f.role === 'pirate' && f.id === trigger(game)) { const hidden = bresenham(end, px({ x: 6.6, y: 4 })); dots(hidden, PALETTE.ink, 4); dots(hidden, PALETTE.plain, 2, (i) => i % 6 < 4); }
    dots(path, PALETTE.ink, 5);
    dots(path, look.color, 3);
    dots(path, look.stripe, 3, (i) => i % look.beat < look.on);
    if (f.look === 'nerve' && blink(160)) dots(path, PALETTE.white, 1, (i) => (i + Math.floor(time / 60)) % 9 < 2);
    fill(PALETTE.ink, end.x - 5, end.y - 5, 10, 10);
    fill(PALETTE.plain, end.x - 4, end.y - 4, 8, 8);
    fill(look.color, end.x - 2, end.y - 2, 4, 4);
  }
  /** Um desenho redondo com o meio em `c`. */
  const centered = (key: string, c: Point, make: () => Sprite, r: number) => image(key, Math.round(c.x) - r - 1, Math.round(c.y) - r - 1, () => toCanvas(make()));
  function head(f: Fixador & { kind: 'screw' }) {
    if (o!.stripped.includes(f.id)) return centered('chewed', px(f.at), chewedOf, 7);
    const step = Math.floor((strip.turned.get(f.id) ?? 0) * WORK.screw.turns * STEPS) * (f.tip === 'tri' ? 1 : -1), c = px(f.at);
    centered(`${f.tip} ${step}`, c, () => headOf(f.tip, step), 7);
    if (f.strain) fill(PALETTE.crooked, c.x - 5, c.y + 2, 4, 2); // meio espanado: já vem mastigado
  }

  for (const f of fixadores) {
    if (!left(f.id) || o.out.includes(partOf(f.id))) continue; // o furo já está no chassi
    const c = px(f.at);
    if (f.kind === 'wire') wire(f);
    if (f.kind === 'screw') head(f);
    if (f.kind === 'pin') centered('pin', c, pinOf, 5);
    if (f.kind === 'seam') {
      const path = trace(f.path);
      bead(path);
      if (f.narrow) dots(path.map((p) => ({ x: p.x, y: p.y + 5 })), PALETTE.fluid, 1, (i) => i % 3 < 2); // o cano que corre atrás
    }
    if (f.kind === 'valve') { const step = Math.round((strip.active?.id === f.id ? strip.active.valve!.at : 0) * 2 * STEPS) % (STEPS / 4); centered(`wheel ${step}`, c, () => wheelOf(step), 9); }
    if (f.kind === 'core') {
      // O trilho por onde ele sobe, e a cor do ciclo: azul frio, dourado de aviso, vermelho quente. O enchimento diz o mesmo sem a cor.
      const state = heat(scene.time), color = state === 'cold' ? PALETTE.fluid : state === 'warn' ? PALETTE.gold : PALETTE.pin, up = Math.min(WORK.core.lift, f.at.y);
      if (!f.after || f.after.defect || f.after.loose?.every((id) => !left(id))) {
        const top = px({ x: f.at.x, y: f.at.y - up });
        for (const dx of [-14, 13]) dots(bresenham({ x: top.x + dx, y: top.y }, { x: top.x + dx, y: c.y }), PALETTE.plain, 1, (i) => i % 4 < 2);
        const full = state === 'cold' ? 1 : state === 'warn' ? 2 : 3;
        for (let i = 0; i < 3; i++) frame(i < full ? color : PALETTE.edge, c.x - 8 + i * 6, c.y + 7, 4, 4, i < full ? 2 : 1);
        for (const [dx, dy] of [[-13, -13], [8, -13], [-13, 12], [8, 12]]) fill(color, c.x + dx, c.y + dy, 5, 1);
        for (const [dx, dy] of [[-13, -13], [12, -13], [-13, 8], [12, 8]]) fill(color, c.x + dx, c.y + dy, 1, 5);
      }
    }
  }
  for (const id of strip.open) {
    const f = fixadores.find((x) => x.id === id)!, c = px(f.at);
    if (f.kind !== 'crust' && blink(400)) for (const [dx, dy] of [[-10, -10], [8, -10], [-10, 8], [8, 8]]) fill(PALETTE.target, c.x + dx, c.y + dy, 2, 2);
  }

  const { active, carried } = strip;
  if (active) {
    const cut = fixadores.find((f) => f.id === active.id);
    if (cut?.kind === 'seam') { const path = trace(cut.path); dots(path.slice(0, Math.round(path.length * active.progress)), PALETTE.ink, 5); }
    const tip = px(active.tip);
    if (cut?.kind === 'seam' || (cut && o.stripped.includes(cut.id))) { fill(PALETTE.edge, tip.x - 1, tip.y - 12, 3, 8); fill(active.strain >= WORK.alert ? PALETTE.pin : PALETTE.white, tip.x - 2, tip.y - 4, 5, 5); }
    dial(active);
    if (active.valve) {
      const c = px(active.at), x = Math.round(c.x) - 32, y = Math.round(c.y) + 14, { at, center, band } = active.valve;
      fill(PALETTE.ink, x - 2, y - 2, 68, 11);
      fill(PALETTE.edge, x, y, 64, 7);
      fill(PALETTE.target, x + (center - band / 2) * 64, y, Math.max(3, band * 64), 7);
      fill(PALETTE.white, x + Math.max(0, Math.min(1, at)) * 62, y - 1, 2, 9);
    }
  }
  if (carried) { const b = spotOf(game, carried.part); part(inside(game, carried.part), 0, Math.round(carried.at.x - b.w * 16), Math.round(carried.at.y - b.h * 16)); }

  function trace(path: readonly Spot[]): Point[] {
    return path.slice(1).flatMap((p, i) => bresenham(px(path[i]), px(p)).slice(i ? 1 : 0));
  }
}
