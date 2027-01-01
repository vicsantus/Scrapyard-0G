// A bancada, o lado Montar e a prateleira. As peças vêm prontas de looks.ts; o resto é fillRect.
// Tudo em pixel inteiro: stroke() e fillText() borram a borda mesmo com a suavização desligada.
import { facingJoints, lay } from '../../engine/sim/grid.ts';
import { inside, spotOf } from '../../engine/sim/salvage.ts';
import { benchSockets, type Seam, seamOf } from '../../engine/sim/weld.ts';
import { assembly, position, stored } from '../../engine/sim/worldState.ts';
import { WORK } from '../../engine/sim/work.ts';
import { AT, BENCH, type GameState, type Owned, type PartId, type Peca, type Placed, type TipoAcabamento, type Turns } from '../../engine/types/schema.ts';
import type { StripScene } from '../input/strip.ts';
import type { Side } from '../input/pointerController.ts';
import { type Body, shake, specks } from './effects.ts';
import { chewedOf } from './fixings.ts';
import { ART, iconOf, keyOf, kept, lookOf, swapAt } from './looks.ts';
import { type Color, ink, type MasterColor, PALETTE } from './palette.ts';
import { outlined, toCanvas } from './sprites.ts';
import { drawStrip } from './stripRenderer.ts';
import type { Scale } from './viewportScaler.ts';

export const BLOCK = 32, BENCH_W = BENCH.cols * BLOCK;
/** Colunas da mochila. */
export const SHELF_COLS = 6;
/** A estante, que na estação Prateleira ocupa o lugar da bancada. Infinita: o que passa de uma tela vai para a seguinte. */
export const RACK = { cols: 6, rows: 5, slot: 38 } as const;
export const RACK_SIZE = RACK.cols * RACK.rows;
const rackAt = ({ bench }: View): Point => ({ x: bench.x + ((BENCH_W - RACK.cols * RACK.slot) >> 1), y: bench.y + 1 });
const FLAME = { good: PALETTE.gold, fast: PALETTE.white, slow: PALETTE.smoke };

export interface Point { x: number; y: number }
/** Onde cada coisa ficou, em pixels lógicos. O CSS decide; Bench.tsx mede. */
export interface View {
  w: number; h: number;
  /** Pixels CSS por pixel lógico. */
  unit: number;
  bench: Point;
  shelf: { x: number; y: number; slot: number; rows: number };
}

export const cellAt = (origin: Point, x: number, y: number): Point => ({ x: Math.floor((x - origin.x) / BLOCK), y: Math.floor((y - origin.y) / BLOCK) });

/** O que o dedo segura sobe `lift` pixels, para não ficar tapado. Perto da borda de baixo sobe menos, senão a última linha ficaria fora de alcance; perto do topo vai para o lado. */
export function raise(p: Point, area: { w: number; h: number }, lift: number): Point {
  const y = p.y - Math.min(lift, Math.max(0, area.h - p.y));
  return y >= 0 ? { x: p.x, y } : { x: p.x + (p.x < area.w / 2 ? -y : y), y: 0 };
}

/** A vaga da mochila neste ponto. `top` é a primeira linha à vista. */
export function slotAt({ shelf }: View, top: number, p: Point): number | null {
  const col = Math.floor((p.x - shelf.x) / shelf.slot), row = Math.floor((p.y - shelf.y) / shelf.slot);
  return col >= 0 && row >= 0 && col < SHELF_COLS && row < shelf.rows ? (row + top) * SHELF_COLS + col : null;
}
export const slotCorner = ({ shelf }: View, top: number, slot: number): Point =>
  ({ x: shelf.x + (slot % SHELF_COLS) * shelf.slot, y: shelf.y + (Math.floor(slot / SHELF_COLS) - top) * shelf.slot });

/** A vaga da estante neste ponto, e o canto de uma vaga dela na tela. */
export function rackSlotAt(view: View, page: number, p: Point): number | null {
  const at = rackAt(view), col = Math.floor((p.x - at.x) / RACK.slot), row = Math.floor((p.y - at.y) / RACK.slot);
  return col >= 0 && row >= 0 && col < RACK.cols && row < RACK.rows ? page * RACK_SIZE + row * RACK.cols + col : null;
}
export function rackCorner(view: View, slot: number): Point {
  const at = rackAt(view), i = slot % RACK_SIZE;
  return { x: at.x + (i % RACK.cols) * RACK.slot, y: at.y + Math.floor(i / RACK.cols) * RACK.slot };
}

/** A peça da bancada neste ponto. */
export function partAt(s: GameState, { bench }: View, p: Point): string | undefined {
  const c = cellAt(bench, p.x, p.y);
  return s.bench.find((b) => lay(position(s, b)).cells.some((q) => q.x === c.x && q.y === c.y))?.id;
}

/** Os pontos de uma reta, sem falha e sem fração. */
export function bresenham(a: Point, b: Point): Point[] {
  let [x, y] = [Math.round(a.x), Math.round(a.y)];
  const [ex, ey] = [Math.round(b.x), Math.round(b.y)], dx = Math.abs(ex - x), dy = -Math.abs(ey - y), sx = Math.sign(ex - x), sy = Math.sign(ey - y), out = [{ x, y }];
  for (let e = dx + dy; x !== ex || y !== ey; ) {
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x += sx; }
    if (e2 <= dx) { e += dx; y += sy; }
    out.push({ x, y });
  }
  return out;
}
/** Um fio que cai no meio. Curva fixa: não balança. */
export function hanging(a: Point, b: Point): Point[] {
  const at = (i: number) => ({ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 + (i * (8 - i)) / 2 });
  return Array.from({ length: 8 }, (_, i) => bresenham(at(i), at(i + 1)).slice(i ? 1 : 0)).flat();
}

/** Chama em cima da ponta do maçarico, na cor do ritmo. */
export interface Flame { at: Point; pace: 'good' | 'fast' | 'slow' }
/** O que está na mão. `at` é o canto da caixa; `ghost` é onde vai cair, ou null se não cabe. */
export interface Hand { parts: Placed[]; at: Point; ghost: Placed[] | null }
/** O gesto em curso: quanto avançou, de 0 a 1, e a tensão, de 0 a 100. `at` em blocos. */
export interface Dial { at: Point; progress: number; strain: number }
export interface Scene {
  game: GameState | null;
  side: Side;
  /** O objeto e o que se faz nele, no lado Desmontar. */
  strip: StripScene;
  dial: Dial | null;
  /** Hora de performance.now(), para o que pisca e pulsa. */
  time: number;
  /** As peças que mostram sinais, e a fumaça delas já desenhada, do tamanho da bancada. */
  bodies: readonly Body[];
  air: CanvasImageSource | null;
  /** A pessoa pediu menos movimento: nada treme nem corre. */
  still: boolean;
  /** O que o guia pede agora: peças para mover, e casas onde pôr. */
  hint: { ids: readonly string[]; cells: readonly Point[] } | null;
  /** Fios em preto e branco. */
  contrast: boolean;
  top: number;
  /** A tela da estante que está à vista. */
  page: number;
  selected: string | null;
  hand: Hand | null;
  /** Linhas onde dá para soldar ou passar fita, e sockets de onde sai cordão ou arame. */
  seams: Seam[];
  spots: Point[];
  /** O trecho já soldado, e a chama. */
  bead: { seam: Seam; at: number } | null;
  flame: Flame | null;
  wire: { from: Point; to: Point; ok: boolean } | null;
  /** Peças das reações acesas, e as que faltam prender. */
  lit: readonly string[];
  loose: readonly string[];
  /** Instabilidade de 0 a 100, com a alavanca puxada. */
  gauge: number | null;
}

/** O que os dois lados usam para desenhar. Coordenadas em pixels de arte. */
export type Pen = ReturnType<typeof createPen>;
const images = new Map<string, HTMLCanvasElement>();
/** `time`: a hora do que pulsa; 0 com menos movimento. */
function createPen(ctx: CanvasRenderingContext2D, { bench }: View, time: number) {
  const fill = (color: Color | MasterColor, x: number, y: number, w: number, h: number) => ((ctx.fillStyle = color), ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)));
  const px = (p: Point): Point => ({ x: bench.x + p.x * BLOCK, y: bench.y + p.y * BLOCK });
  const dots = (points: readonly Point[], color: Color, size: number, keep = (_: number) => true) => points.forEach((p, i) => keep(i) && fill(color, p.x - (size >> 1), p.y - (size >> 1), size, size));
  const frame = (color: Color, x: number, y: number, w: number, h: number, t = 1) => (fill(color, x, y, w, t), fill(color, x, y + h - t, w, t), fill(color, x, y, t, h), fill(color, x + w - t, y, t, h));

  /** Uma imagem pronta com o canto em `x`, `y`; montada só na primeira vez. */
  const image = (key: string, x: number, y: number, make: () => HTMLCanvasElement) => ctx.drawImage(kept(images, key, make), Math.round(x), Math.round(y));
  /** O PNG de art/ com esse nome. */
  const picture = (name: string, x: number, y: number) => { const s = ART.get(name); if (s) image(name, x, y, () => toCanvas(s)); };
  /** Uma peça. `plugs`: com as tomadas, como fora do chassi. `halo`: contorno de 2 px na silhueta, na margem do desenho. */
  function part(peca: Peca, turns: Turns, x: number, y: number, { plugs = true, halo }: { plugs?: boolean; halo?: MasterColor | null } = {}) {
    const key = `${keyOf(peca)}|${turns}|${plugs}`, look = lookOf(peca, turns, plugs), swap = swapAt(peca.atributos_base, time);
    if (halo) image(`${key}|${halo}`, x, y, () => toCanvas(outlined(outlined(look, ink(halo)), ink(halo))));
    image(`${key}|${swap}`, x, y, () => toCanvas(look, swap));
  }
  const icon = (peca: Peca, x: number, y: number, slot: number) => { const s = iconOf(peca); image(`${keyOf(peca)}|icon`, x + ((slot - s.w) >> 1), y + ((slot - s.h) >> 1), () => toCanvas(s)); };

  /** Cordão de solda, em gomos. */
  function bead(line: readonly Point[]) {
    dots(line, PALETTE.ink, 5);
    line.forEach((p, i) => fill((['#7890a8', '#aebfce', '#eef5fa', '#aebfce'] as const)[(i >> 1) % 4], p.x - 1, p.y - 1, 3, 3));
  }

  /** Mostrador ao lado do gesto: a barra de cima é o avanço; a de baixo, a tensão, vermelha perto de estourar. */
  function dial({ at, progress, strain }: Dial) {
    const c = px(at), x = Math.round(c.x) - 14, y = Math.max(bench.y + 1, Math.round(c.y) - 24);
    fill(PALETTE.ink, x - 1, y - 1, 30, 10);
    fill(PALETTE.edge, x, y, 28, 3);
    fill(PALETTE.target, x, y, 28 * progress, 3);
    fill(PALETTE.edge, x, y + 5, 28, 3);
    fill(strain >= WORK.alert ? PALETTE.pin : PALETTE.gold, x, y + 5, (28 * strain) / 100, 3);
  }
  /** O que cada atributo faz aparecer: partículas em volta da peça, e a fumaça por cima de tudo. */
  function signs({ bodies, air, still, time }: Scene) {
    for (const b of bodies) {
      for (const s of specks(b, still ? 0 : time)) fill(s.color, bench.x + s.x, bench.y + s.y, s.w, s.h);
      // Sem tremor, um raio na quina diz a mesma coisa.
      if (still && b.attrs[AT.vibracao] >= 15) dots([[0, 0], [2, 2], [4, 0], [6, 2], [8, 0]].map(([x, y]) => ({ x: bench.x + b.x * BLOCK + 5 + x, y: bench.y + b.y * BLOCK + 5 + y })), PALETTE.white, 2);
    }
    if (air) ctx.drawImage(air, bench.x, bench.y);
  }
  return { fill, px, dots, frame, image, picture, part, icon, bead, dial, signs };
}

export function drawScene(ctx: CanvasRenderingContext2D, s: Scale, view: View, scene: Scene) {
  const { game, hand, top } = scene, { bench, shelf } = view, pen = createPen(ctx, view, scene.still ? 0 : scene.time), { fill, px, dots, frame, image, picture, part, icon, bead, dial, signs } = pen;

  function joint(seam: Seam, finish: TipoAcabamento, until = 1) {
    const a = px(seam.from), b = px(seam.to), end = { x: a.x + (b.x - a.x) * until, y: a.y + (b.y - a.y) * until };
    if (finish === 'GAMBIARRA') {
      if (!seam.facing) return dots(hanging(a, b), PALETTE.wire, 2);
      const upright = seam.from.x === seam.to.x;
      return upright ? fill(PALETTE.tape, a.x - 7, a.y + 11, 14, 10) : fill(PALETTE.tape, a.x + 11, a.y - 7, 10, 14);
    }
    if (finish === 'PARAFUSO_ESPANADO') {
      // Uma cabeça mastigada no meio da junta: não se confunde com solda.
      const c = { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) };
      return image('chewed', c.x - 8, c.y - 8, () => toCanvas(chewedOf()));
    }
    const line = bresenham(a, end);
    if (finish === 'SOLDA_LIMPA') return bead(line);
    dots(line.map((p, i) => ({ x: p.x + ((i >> 2) % 2 ? 1 : -1), y: p.y + ((i >> 3) % 2 ? 1 : -1) })), PALETTE.crooked, 5);
    dots(line, PALETTE.burn, 3, (i) => i % 7 < 3);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fill(PALETTE.space, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(s.k, 0, 0, s.k, 0, 0);
  ctx.imageSmoothingEnabled = false; // cada redimensionamento religa
  const racked = scene.side === 'shelf';
  if (racked) { fill(PALETTE.space, bench.x, bench.y, BENCH_W, BENCH.rows * BLOCK); frame(PALETTE.edge, bench.x, bench.y, BENCH_W, BENCH.rows * BLOCK, 2); } else picture('bench', bench.x, bench.y);
  if (!game) return;
  if (scene.side !== 'build' && !racked) drawStrip(pen, game, scene);

  const building = scene.side === 'build', away = new Set(hand?.parts.map((b) => b.id)), find = (id: string) => game.stock.find((o) => o.peca.id === id)!.peca;
  if (building && hand?.ghost) for (const c of hand.ghost.flatMap((b) => lay(position(game, b)).cells).map(px)) frame(PALETTE.target, c.x, c.y, BLOCK, BLOCK, 2);
  if (building && hand?.ghost) {
    // Os encaixes que vão se formar.
    const ids = new Set(hand.ghost.map((b) => b.id)), laid = [...game.bench.filter((b) => !ids.has(b.id)), ...hand.ghost].map((b) => position(game, b)), sockets = benchSockets({ pecas_posicionadas: laid, conexoes: [] });
    for (const c of facingJoints(laid)) if (ids.has(c.peca_a_id) !== ids.has(c.peca_b_id)) {
      const at = px(sockets.find((q) => q.id === c.peca_a_id && q.socket === c.socket_a_id)!);
      fill(PALETTE.target, at.x - 4, at.y - 4, 8, 8);
    }
  }
  const placed = building ? game.bench.filter((b) => !away.has(b.id)) : [];
  for (const b of placed) {
    // Presa a outra, a peça não treme: a junta se desmancharia na tela.
    const c = px(b), peca = find(b.id), { dx, dy } = scene.still || game.joints.some((j) => j.peca_a_id === b.id || j.peca_b_id === b.id) ? { dx: 0, dy: 0 } : shake(peca.atributos_base, scene.time);
    part(peca, b.turns, c.x + dx, c.y + dy, { halo: b.id === scene.selected ? '#fff0b0' : scene.loose.includes(b.id) ? '#ff6a3a' : scene.lit.includes(b.id) ? '#ffc93d' : null });
  }
  if (building) signs(scene);
  const sockets = benchSockets(assembly(game)), end = (id: string, socket: string) => sockets.find((q) => q.id === id && q.socket === socket)!;
  if (building) for (const c of game.joints) if (!away.has(c.peca_a_id)) {
    const seam = seamOf(end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id), Infinity);
    if (seam) joint(seam, c.tipo_acabamento);
  }
  if (scene.gauge !== null) {
    const width = BENCH_W - 4, y = bench.y + BENCH.rows * BLOCK - 6;
    fill(PALETTE.ink, bench.x + 1, y - 1, width + 2, 6);
    fill(scene.gauge >= 75 ? PALETTE.pin : scene.gauge >= 40 ? PALETTE.gold : PALETTE.target, bench.x + 2, y, (width * Math.min(100, scene.gauge)) / 100, 4);
  }
  for (const seam of scene.seams) dots(bresenham(px(seam.from), px(seam.to)), PALETTE.target, 3, (i) => i % 6 < 3);
  for (const p of scene.spots.map(px)) frame(PALETTE.target, p.x - 5, p.y - 5, 10, 10, 2);
  if (scene.bead) joint(scene.bead.seam, 'SOLDA_LIMPA', scene.bead.at / scene.bead.seam.length);
  if (scene.dial) dial(scene.dial);
  if (scene.wire) dots(hanging(scene.wire.from, scene.wire.to), scene.wire.ok ? PALETTE.wire : PALETTE.smoke, 2);

  const cell = (x: number, y: number, size: number) => { fill(PALETTE.line, x, y, size, size); fill(PALETTE.space, x + 1, y + 1, size - 2, size - 2); };
  const stow = (o: Owned, { x, y }: Point, size: number) => {
    if (away.has(o.peca.id) || game.bench.some((b) => b.id === o.peca.id)) return fill(PALETTE.line, x + (size >> 1) - 2, y + (size >> 1) - 2, 4, 4); // o gancho dela, à espera
    icon(o.peca, x, y, size);
    if (o.pinned) fill(PALETTE.pin, x + size - 8, y + 3, 5, 5);
    if (o.peca.id === scene.selected) frame(PALETTE.select, x, y, size, size, 2);
  };
  for (let row = 0; row < shelf.rows; row++) for (let col = 0; col < SHELF_COLS; col++) cell(shelf.x + col * shelf.slot, shelf.y + row * shelf.slot, shelf.slot);
  for (const o of stored(game, 'bag')) { const row = Math.floor(o.slot / SHELF_COLS) - top; if (row >= 0 && row < shelf.rows) stow(o, slotCorner(view, top, o.slot), shelf.slot); }
  if (racked) {
    for (let i = 0; i < RACK_SIZE; i++) { const c = rackCorner(view, i); cell(c.x, c.y, RACK.slot); fill('#7a3b24', c.x, c.y + RACK.slot - 3, RACK.slot, 3); }
    for (const o of stored(game, 'shelf')) if (Math.floor(o.slot / RACK_SIZE) === scene.page) stow(o, rackCorner(view, o.slot), RACK.slot);
  }

  // O que o guia aponta pisca; com menos movimento, fica aceso.
  if (scene.hint && (scene.still || Math.floor(scene.time / 400) % 2 === 0)) {
    for (const c of scene.hint.cells.map(px)) frame(PALETTE.gold, c.x, c.y, BLOCK, BLOCK, 2);
    for (const id of scene.hint.ids) {
      const o = game.stock.find((x) => x.peca.id === id), row = o ? Math.floor(o.slot / SHELF_COLS) - top : 0;
      if (o && row >= 0 && row < shelf.rows) { const c = slotCorner(view, top, o.slot); frame(PALETTE.gold, c.x, c.y, shelf.slot, shelf.slot, 2); }
      if (!o && !scene.strip.carried) { const b = spotOf(game, id as PartId), c = px(b); frame(PALETTE.gold, c.x, c.y, b.w * BLOCK, b.h * BLOCK, 2); }
    }
  }
  // O que está na mão passa por cima de tudo, prateleira inclusive.
  const { carried } = scene.strip;
  if (carried) { const b = spotOf(game, carried.part); part(inside(game, carried.part), 0, Math.round(carried.at.x - b.w * 16), Math.round(carried.at.y - b.h * 16)); }
  if (hand) {
    const x = Math.min(...hand.parts.map((b) => b.x)), y = Math.min(...hand.parts.map((b) => b.y));
    for (const b of hand.parts) part(find(b.id), b.turns, Math.round(hand.at.x) + (b.x - x) * BLOCK, Math.round(hand.at.y) + (b.y - y) * BLOCK);
  }
  if (scene.flame) {
    const { at: { x, y }, pace } = scene.flame;
    fill(PALETTE.edge, x - 1, y - 14, 3, 8);
    fill(FLAME[pace], x - 3, y - 6, 7, 7);
    fill(pace === 'slow' ? PALETTE.edge : PALETTE.white, x - 1, y - 3, 3, 4);
  }
}
