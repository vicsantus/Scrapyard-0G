// Desenho provisório: formas simples, uma cor por escola. A arte é da etapa 6.
// Só fillRect em pixel inteiro: stroke() e fillText() borram a borda mesmo com a suavização desligada.
import { facingJoints, lay } from '../../engine/sim/grid.ts';
import { benchSockets, type Seam, seamOf } from '../../engine/sim/weld.ts';
import { assembly, position } from '../../engine/sim/worldState.ts';
import { BENCH, type EscolaId, type GameState, type Peca, type Placed, type TipoAcabamento, type Turns } from '../../engine/types/schema.ts';
import type { Scale } from './viewportScaler.ts';

export const BLOCK = 32, BENCH_W = BENCH.cols * BLOCK;
export const SHELF_COLS = 6;
/** Cores provisórias, todas opacas: o teste de nitidez reprova qualquer cor fora daqui. */
export const PALETTE = {
  space: '#0d1117', even: '#1b2430', odd: '#212c3a', line: '#3a4a5e', target: '#4fb37a', select: '#ffc46b', ink: '#10151d', pin: '#ff5a4d',
  industrial: '#7f95ad', organica: '#6aa355', alienigena: '#cfdde8', ancestral: '#b8893f', pirata: '#c0623a',
  edge: '#3b4654', fused: '#b05cff', baked: '#ffe2a8',
  plain: '#9aa7b8', energy: '#ffd83d', fluid: '#4aa8ff',
  clean: '#f2e3b3', crooked: '#6b4326', burn: '#1f1209', tape: '#3d7bd9', wire: '#e07b39',
  gold: '#ffb52e', white: '#ffffff', smoke: '#8b8f98',
} as const;
type Color = (typeof PALETTE)[keyof typeof PALETTE];
const SCHOOL: Record<EscolaId, Color> = { INDUSTRIAL: PALETTE.industrial, ORGANICA: PALETTE.organica, ALIENIGENA: PALETTE.alienigena, ANCESTRAL: PALETTE.ancestral, PIRATA: PALETTE.pirata };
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

/** A vaga da prateleira neste ponto. `top` é a primeira linha à vista. */
export function slotAt({ shelf }: View, top: number, p: Point): number | null {
  const col = Math.floor((p.x - shelf.x) / shelf.slot), row = Math.floor((p.y - shelf.y) / shelf.slot);
  return col >= 0 && row >= 0 && col < SHELF_COLS && row < shelf.rows ? (row + top) * SHELF_COLS + col : null;
}
export const slotCorner = ({ shelf }: View, top: number, slot: number): Point =>
  ({ x: shelf.x + (slot % SHELF_COLS) * shelf.slot, y: shelf.y + (Math.floor(slot / SHELF_COLS) - top) * shelf.slot });

/** A peça da bancada neste ponto. */
export function partAt(s: GameState, { bench }: View, p: Point): string | undefined {
  const c = cellAt(bench, p.x, p.y);
  return s.bench.find((b) => lay(position(s, b)).cells.some((q) => q.x === c.x && q.y === c.y))?.id;
}

/** Gira um retângulo dentro do bloco de 32×32, em passos de 90°, sem ctx.rotate(). */
export function turned(r: [x: number, y: number, w: number, h: number], turns: Turns): typeof r {
  let [x, y, w, h] = r;
  for (let i = 0; i < turns; i++) [x, y, w, h] = [BLOCK - y - h, x, h, w];
  return [x, y, w, h];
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
/** Um fio que cai no meio. Curva fixa: o balanço é da etapa 6. */
export function hanging(a: Point, b: Point): Point[] {
  const at = (i: number) => ({ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 + (i * (8 - i)) / 2 });
  return Array.from({ length: 8 }, (_, i) => bresenham(at(i), at(i + 1)).slice(i ? 1 : 0)).flat();
}

/** Números e letras de 3×5, uma linha por dígito octal. */
const GLYPHS: Record<string, string> = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', C: '74447', F: '74644' };
/** O número do catálogo, o mesmo do `npm run ligar`. Criação é C, e fundida é F. */
const mark = (p: Peca) => (p.blueprint_id === 'BAKED' ? 'C' : p.eh_fundida ? 'F' : String(Number(p.blueprint_id.slice(5))));

/** Chama em cima da ponta do maçarico, na cor do ritmo. */
export interface Flame { at: Point; pace: 'good' | 'fast' | 'slow' }
/** O que está na mão. `at` é o canto da caixa; `ghost` é onde vai cair, ou null se não cabe. */
export interface Hand { parts: Placed[]; at: Point; ghost: Placed[] | null }
export interface Scene {
  game: GameState | null;
  top: number;
  selected: string | null;
  hand: Hand | null;
  /** Linhas onde dá para soldar ou passar fita, e sockets de onde sai cordão ou arame. */
  seams: Seam[];
  spots: Point[];
  /** O trecho já soldado, e a chama. */
  bead: { seam: Seam; at: number } | null;
  flame: Flame | null;
  wire: { from: Point; to: Point; ok: boolean } | null;
}

export function drawScene(ctx: CanvasRenderingContext2D, s: Scale, view: View, scene: Scene) {
  const { game, hand, top } = scene, { bench, shelf } = view;
  const fill = (color: Color, x: number, y: number, w: number, h: number) => ((ctx.fillStyle = color), ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)));
  const px = (p: Point): Point => ({ x: bench.x + p.x * BLOCK, y: bench.y + p.y * BLOCK });
  const dots = (points: readonly Point[], color: Color, size: number, keep = (_: number) => true) => points.forEach((p, i) => keep(i) && fill(color, p.x - (size >> 1), p.y - (size >> 1), size, size));
  const frame = (color: Color, x: number, y: number, w: number, h: number, t = 1) => (fill(color, x, y, w, t), fill(color, x, y + h - t, w, t), fill(color, x, y, t, h), fill(color, x + w - t, y, t, h));

  /** Uma peça com `u` pixels por célula e o canto da caixa em `x`, `y`. */
  function part(peca: Peca, turns: Turns, x: number, y: number, u: number) {
    const { cells, sockets } = lay({ peca, grid_x: 0, grid_y: 0, rotacao_graus: (turns * 90) as 0 | 90 | 180 | 270 }), last = cells.at(-1)!, w = (last.x + 1) * u, h = (last.y + 1) * u;
    const big = u === BLOCK, inset = big ? 2 : 1, rim = big ? 2 : 1;
    fill(peca.eh_fundida ? PALETTE.fused : peca.blueprint_id === 'BAKED' ? PALETTE.baked : PALETTE.edge, x + inset, y + inset, w - 2 * inset, h - 2 * inset);
    fill(SCHOOL[peca.escola], x + inset + rim, y + inset + rim, w - 2 * (inset + rim), h - 2 * (inset + rim));
    for (const q of sockets) {
      const channel = q.canais_suportados.includes('ENERGIA') ? 'energy' : q.canais_suportados.includes('FLUIDO') ? 'fluid' : 'plain', upright = q.direcao === 'L' || q.direcao === 'O';
      // Ao longo da borda e para dentro. Energia são dois pinos; fluido, uma boca larga; comum, um botão pequeno.
      const shapes = (channel === 'energy' ? [[-5, 4], [1, 4]] : channel === 'fluid' ? [[-6, 12]] : [[-3, 6]]).map(([a, l]) => (big ? [a, l] : [Math.round(a / 2), Math.max(1, Math.round(l / 2))]));
      const deep = big ? (channel === 'plain' ? 4 : 6) : channel === 'plain' ? 2 : 3, cx = x + q.x * u, cy = y + q.y * u, middle = u / 2;
      for (const [a, l] of shapes)
        if (upright) fill(PALETTE[channel], q.direcao === 'L' ? cx + u - deep : cx, cy + middle + a, deep, l);
        else fill(PALETTE[channel], cx + middle + a, q.direcao === 'S' ? cy + u - deep : cy, l, deep);
    }
    const text = mark(peca), z = big ? 2 : 1, width = (text.length * 4 - 1) * z, left = Math.floor(x + (w - width) / 2), up = Math.floor(y + (h - 5 * z) / 2);
    [...text].forEach((g, i) => [...GLYPHS[g]].forEach((bits, row) => { for (let b = 0; b < 3; b++) if (Number(bits) & (4 >> b)) fill(PALETTE.ink, left + (i * 4 + b) * z, up + row * z, z, z); }));
    // Cada defeito é uma queimadura no pé da peça: solda torta aparece, e continua aparecendo.
    peca.defeitos.slice(0, Math.floor((w - 2 * (inset + rim)) / (3 * z))).forEach((d, i) => {
      const bx = x + inset + rim + z + i * 3 * z, by = y + h - inset - rim - 3 * z;
      fill(d === 'GAMBIARRA' ? PALETTE.tape : PALETTE.crooked, bx, by, 2 * z, 2 * z);
      if (d !== 'GAMBIARRA') fill(PALETTE.burn, bx + z, by, z, z);
    });
  }

  function joint(seam: Seam, finish: TipoAcabamento, until = 1) {
    const a = px(seam.from), b = px(seam.to), end = { x: a.x + (b.x - a.x) * until, y: a.y + (b.y - a.y) * until };
    if (finish === 'GAMBIARRA') {
      if (!seam.facing) return dots(hanging(a, b), PALETTE.wire, 2);
      const upright = seam.from.x === seam.to.x;
      return upright ? fill(PALETTE.tape, a.x - 7, a.y + 11, 14, 10) : fill(PALETTE.tape, a.x + 11, a.y - 7, 10, 14);
    }
    const line = bresenham(a, end);
    if (finish === 'SOLDA_LIMPA') return dots(line, PALETTE.edge, 5), dots(line, PALETTE.clean, 3);
    dots(line.map((p, i) => ({ x: p.x + ((i >> 2) % 2 ? 1 : -1), y: p.y + ((i >> 3) % 2 ? 1 : -1) })), PALETTE.crooked, 5);
    dots(line, PALETTE.burn, 3, (i) => i % 7 < 3);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fill(PALETTE.space, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(s.k, 0, 0, s.k, 0, 0);
  ctx.imageSmoothingEnabled = false; // cada redimensionamento religa
  for (let y = 0; y < BENCH.rows; y++)
    for (let x = 0; x < BENCH.cols; x++) {
      const c = px({ x, y });
      fill(PALETTE.line, c.x, c.y, BLOCK, BLOCK);
      fill((x + y) % 2 ? PALETTE.odd : PALETTE.even, c.x + 1, c.y + 1, BLOCK - 2, BLOCK - 2);
    }
  if (!game) return;

  const away = new Set(hand?.parts.map((b) => b.id)), find = (id: string) => game.stock.find((o) => o.peca.id === id)!.peca;
  if (hand?.ghost) for (const c of hand.ghost.flatMap((b) => lay(position(game, b)).cells).map(px)) frame(PALETTE.target, c.x, c.y, BLOCK, BLOCK, 2);
  if (hand?.ghost) {
    // Os encaixes que vão se formar.
    const ids = new Set(hand.ghost.map((b) => b.id)), laid = [...game.bench.filter((b) => !ids.has(b.id)), ...hand.ghost].map((b) => position(game, b)), sockets = benchSockets({ pecas_posicionadas: laid, conexoes: [] });
    for (const c of facingJoints(laid)) if (ids.has(c.peca_a_id) !== ids.has(c.peca_b_id)) {
      const at = px(sockets.find((q) => q.id === c.peca_a_id && q.socket === c.socket_a_id)!);
      fill(PALETTE.target, at.x - 4, at.y - 4, 8, 8);
    }
  }
  const placed = game.bench.filter((b) => !away.has(b.id));
  for (const b of placed) {
    const c = px(b);
    part(find(b.id), b.turns, c.x, c.y, BLOCK);
  }
  const chosen = placed.find((b) => b.id === scene.selected);
  if (chosen) {
    const { cells } = lay(position(game, chosen)), a = px(cells[0]), z = cells.at(-1)!;
    frame(PALETTE.select, a.x, a.y, (z.x - cells[0].x + 1) * BLOCK, (z.y - cells[0].y + 1) * BLOCK, 2);
  }
  const sockets = benchSockets(assembly(game)), end = (id: string, socket: string) => sockets.find((q) => q.id === id && q.socket === socket)!;
  for (const c of game.joints) if (!away.has(c.peca_a_id)) {
    const seam = seamOf(end(c.peca_a_id, c.socket_a_id), end(c.peca_b_id, c.socket_b_id), Infinity);
    if (seam) joint(seam, c.tipo_acabamento);
  }
  for (const seam of scene.seams) dots(bresenham(px(seam.from), px(seam.to)), PALETTE.target, 3, (i) => i % 6 < 3);
  for (const p of scene.spots.map(px)) frame(PALETTE.target, p.x - 5, p.y - 5, 10, 10, 2);
  if (scene.bead) joint(scene.bead.seam, 'SOLDA_LIMPA', scene.bead.at / scene.bead.seam.length);
  if (scene.wire) dots(hanging(scene.wire.from, scene.wire.to), scene.wire.ok ? PALETTE.wire : PALETTE.smoke, 2);

  for (let row = 0; row < shelf.rows; row++) for (let col = 0; col < SHELF_COLS; col++) {
    const x = shelf.x + col * shelf.slot, y = shelf.y + row * shelf.slot;
    fill(PALETTE.line, x, y, shelf.slot, shelf.slot);
    fill(PALETTE.space, x + 1, y + 1, shelf.slot - 2, shelf.slot - 2);
  }
  for (const o of game.stock) {
    const row = Math.floor(o.slot / SHELF_COLS) - top, { x, y } = slotCorner(view, top, o.slot);
    if (row < 0 || row >= shelf.rows) continue;
    if (away.has(o.peca.id) || game.bench.some((b) => b.id === o.peca.id)) {
      fill(PALETTE.line, x + (shelf.slot >> 1) - 2, y + (shelf.slot >> 1) - 2, 4, 4); // o gancho dela, à espera
      continue;
    }
    const w = Math.max(...o.peca.forma_celulas.map((c) => c.dx)) + 1, h = Math.max(...o.peca.forma_celulas.map((c) => c.dy)) + 1, u = Math.max(w, h) > 2 ? 10 : 16;
    part(o.peca, 0, x + ((shelf.slot - w * u) >> 1), y + ((shelf.slot - h * u) >> 1), u);
    if (o.pinned) fill(PALETTE.pin, x + shelf.slot - 8, y + 3, 5, 5);
    if (o.peca.id === scene.selected) frame(PALETTE.select, x, y, shelf.slot, shelf.slot, 2);
  }

  if (hand) {
    const x = Math.min(...hand.parts.map((b) => b.x)), y = Math.min(...hand.parts.map((b) => b.y));
    for (const b of hand.parts) part(find(b.id), b.turns, Math.round(hand.at.x) + (b.x - x) * BLOCK, Math.round(hand.at.y) + (b.y - y) * BLOCK, BLOCK);
  }
  if (scene.flame) {
    const { at: { x, y }, pace } = scene.flame;
    fill(PALETTE.edge, x - 1, y - 14, 3, 8);
    fill(FLAME[pace], x - 3, y - 6, 7, 7);
    fill(pace === 'slow' ? PALETTE.edge : PALETTE.white, x - 1, y - 3, 3, 4);
  }
}
