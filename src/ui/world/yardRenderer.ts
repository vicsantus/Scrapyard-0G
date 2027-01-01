// O pátio na tela: o chão, pintado uma vez, e por cima os móveis, a sucata e as pessoas, de trás para a frente. Tudo em pixel inteiro e só com cores da paleta.
import { letterAt, MAP, ROOM, SCRAP_SPOTS, type StationId, YARD } from '../../engine/content/yard.ts';
import { Sfc32Stream } from '../../engine/rng/prng.ts';
import type { Facing } from '../../engine/content/yard.ts';
import type { ClientId, Scrap } from '../../engine/types/schema.ts';
import { ART, iconOf, keyOf, kept } from '../canvas/looks.ts';
import type { MasterColor } from '../canvas/palette.ts';
import { toCanvas } from '../canvas/sprites.ts';
import type { Scale } from '../canvas/viewportScaler.ts';
import type { Point } from './camera.ts';
import { paintGround, scatter } from './ground.ts';
import { B, FLAT, PATHS, THINGS } from './scenery.ts';
import { centerOf } from './yardInput.ts';

const W = YARD.cols * B, H = YARD.rows * B;
type Pen = CanvasRenderingContext2D;
const store = new Map<string, HTMLCanvasElement>(), BLANK = { w: 1, h: 1, px: new Uint8Array(1) };
/** Um desenho de art/world. Sem ele, um ponto vazio: o jogo segue. */
const pic = (name: string) => kept(store, name, () => toCanvas(ART.get(`world/${name}`) ?? BLANK));
const sheet = (w: number, h: number): Pen => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d')!;
const each = (draw: (letter: string, x: number, y: number) => void) => MAP.forEach((l, y) => [...l].forEach((c, x) => draw(c, x, y)));
/** Letras de quem fica sobre o piso de aço da oficina. */
const INSIDE = ',EPQDBCS';

/** Claridade da terra, de 0 a 4: escura perto do amontoado, clara por onde se anda. */
function lightOf() {
  const { cols } = YARD, piles: Point[] = [], edge: number[] = [];
  each((c, x, y) => c === '~' && piles.push({ x, y }));
  each((_, x, y) => edge.push(Math.min(...piles.map((q) => Math.hypot(q.x - x, q.y - y)))));
  const far = (i: number, j: number) => edge[Math.min(YARD.rows - 1, j) * cols + Math.min(cols - 1, i)];
  const path = (x: number, y: number) => Math.min(...PATHS.map(([a, b, c, d]) => { const k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * k, (y - b - (d - b) * k) * 1.3); }));
  return (px: number, py: number) => {
    const x = px / B, y = py / B, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    return Math.min(3, ((far(i, j) * (1 - u) + far(i + 1, j) * u) * (1 - v) + (far(i, j + 1) * (1 - u) + far(i + 1, j + 1) * u) * v) * 0.72) + Math.max(0, 1.1 - path(x, y) * 0.5);
  };
}
/** Um byte por pixel: 1 na sombra dura da oficina e das coisas em pé. */
function shadows(): Uint8Array {
  const out = new Uint8Array(W * H), fill = (x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) if (inside(x, y)) out[y * W + x] = 1; };
  const right = (ROOM.x + ROOM.w) * B, low = (ROOM.y + ROOM.h) * B;
  fill(ROOM.x * B, low, right + 16, low + 13, () => true);
  fill(right, ROOM.y * B, right + 16, low + 13, () => true);
  const under = (x: number, y: number, rx: number, ry: number) => fill(x - rx, y - ry, x + rx, y + ry, (i, j) => ((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 < 1);
  for (const [name, x, row] of THINGS) { const w = name === 'furnace' ? 112 : pic(name).width; under(x * B + w * 0.58, (row + 1) * B - (name === 'tug' ? 16 : 3), w * 0.5, Math.min(13, w * 0.16)); }
  under(32.8 * B, 18.9 * B, 138, 15);
  return out;
}

/** O chão inteiro. Leva uma fração de segundo, e é feito uma vez só. */
function paintFloor(): HTMLCanvasElement {
  const pen = sheet(W, H), dark = shadows(), rng = Sfc32Stream.fromDomain('v1|yard|floor'), shaded = (x: number, y: number) => dark[y * W + x] === 1;
  pen.drawImage(toCanvas(paintGround(W, H, 'yard', lightOf(), shaded)), 0, 0);
  const dirt = (x: number, y: number) => letterAt(Math.floor(x / B), Math.floor(y / B)) === '.' && !shaded(x, y);
  for (const b of scatter(W, H, 'yard', (x, y, w, h) => dirt(x, y) && dirt(x + w, y) && dirt(x, y + h) && dirt(x + w, y + h))) pen.drawImage(pic(b.kind), b.x, b.y);
  const SAND: MasterColor[] = ['#6e4b48', '#905e49', '#a77b62'];
  /** Terra que o vento leva por cima do aço. Em blocos. */
  const dust = (x: number, y: number, w: number, h: number, n: number) => { for (; n > 0; n--) { const long = 2 + rng.nextInt(5); pen.fillStyle = SAND[rng.nextInt(3)]; pen.fillRect(Math.round(x * B) + rng.nextInt(Math.round(w * B) - long), Math.round(y * B) + rng.nextInt(Math.max(1, Math.round(h * B))), long, 1 + rng.nextInt(2)); } };
  each((c, x, y) => {
    if (INSIDE.includes(c)) { const n = rng.nextInt(12); pen.drawImage(pic(n < 2 ? 'floor1' : n < 4 ? 'floor2' : 'floor0'), x * B, y * B); }
    if (c === '=') pen.drawImage(pic('door'), x * B, y * B);
  });
  for (const [name, x, y] of FLAT) pen.drawImage(pic(name), Math.round(x * B), Math.round(y * B));
  // Calçada na frente das portas, meio enterrada, e as marcas amarelas do lugar de trabalho.
  for (const [x, y] of [[9, 9], [10, 9], [17, 5]]) pen.drawImage(pic('floor1'), x * B, y * B);
  pen.fillStyle = '#b3802b' satisfies MasterColor;
  for (const [x, y, w] of [[4, 4, 2], [8, 4, 3], [13, 6, 2]]) for (let i = 0; i < w * B - 8; i += 10) pen.fillRect(x * B + 6 + i, y * B + 4, 6, 2);
  for (const [x, y, w, h, n] of [[9, 9.55, 2, 0.45, 60], [9, 9, 0.3, 1, 16], [10.7, 9, 0.3, 1, 16], [17.55, 5, 0.45, 1, 50], [9, 7.3, 2, 0.7, 34], [15, 5, 1, 1, 24], [3, 17, 5, 0.3, 30], [3, 18.5, 5, 0.3, 40], [4, 3, 12, 5, 46]]) dust(x, y, w, h, n);
  each((c, x, y) => { if (c === '#' && y > ROOM.y && y < ROOM.y + ROOM.h - 1) pen.drawImage(pic('wall-side'), x * B, y * B); });
  // O céu, só na beirada de cima, atrás do amontoado.
  const SKY: MasterColor = '#0d1117';
  for (let x = 0; x < W; x += 4) for (let y = 0; y < 30; y += 2) {
    const band = Math.abs(y - 10 - Math.sin(x / 90) * 9 - Math.sin(x / 31) * 4) + rng.nextInt(9);
    pen.fillStyle = band < 6 ? (rng.nextInt(5) ? '#7c52c8' : '#cfa6ff') : band < 11 ? '#3a2a5e' : SKY;
    pen.fillRect(x, y, 4, 2);
    if (band >= 11 && !rng.nextInt(90)) { pen.fillStyle = rng.nextInt(2) ? '#eef5fa' : '#4cc3f0'; pen.fillRect(x + 1, y, 1, 1); }
  }
  return pen.canvas;
}

/** `base`: a linha em que se apoia, que decide quem cobre quem. `x0` e `x1`: entre que colunas aparece. */
interface Item { base: number; x0: number; x1: number; draw(pen: Pen, time: number): void }
function standing(): Item[] {
  const out: Item[] = THINGS.map(([name, x, row]) => {
    const left = Math.round(x * B), base = Math.round((row + 1) * B), img = pic(name), top = base - img.height + 2;
    if (name !== 'furnace') return { base, x0: left, x1: left + img.width, draw: (pen) => pen.drawImage(img, left, top) };
    return { base, x0: left - 16, x1: left + 112, draw: (pen, time) => {
      pen.drawImage(pic('embers'), (Math.floor(time / 300) % 2) * 128, 0, 128, 64, left - 16, base - 6, 128, 64);
      pen.drawImage(img, (Math.floor(time / 100) % 10) * 96, 0, 96, 128, left, top, 96, 128);
    } };
  });
  each((c, x, y) => { if (c === '#' && (y === ROOM.y || y === ROOM.y + ROOM.h - 1)) out.push({ base: y * B + 30, x0: x * B, x1: x * B + B, draw: (pen) => pen.drawImage(pic(`wall${(x * 5 + y) % 7 === 0 ? 2 : (x * 3 + y) % 4 === 1 ? 1 : 0}`), x * B, y * B - 16) }); });
  // O pé da parede de fora, meio coberto de terra.
  const rng = Sfc32Stream.fromDomain('v1|yard|heaps'), low = (ROOM.y + ROOM.h) * B, sand = sheet(ROOM.w * B, 12), TONES: MasterColor[] = ['#442d3d', '#6e4b48', '#905e49'];
  for (let n = 0; n < 190; n++) { const x = rng.nextInt(ROOM.w * B - 8), y = 12 - Math.min(rng.nextInt(12), rng.nextInt(12)); if (x > 6 * B - 6 && x < 8 * B) continue; sand.fillStyle = TONES[rng.nextInt(3)]; sand.fillRect(x, y, 3 + rng.nextInt(6), 2); }
  out.push({ base: low, x0: ROOM.x * B, x1: (ROOM.x + ROOM.w) * B, draw: (pen) => pen.drawImage(sand.canvas, ROOM.x * B, low - 11) });
  // O amontoado: montes que cobrem a emenda um do outro, metade deles espelhada. Em cima, só a crista, longe, contra o céu.
  const pile = (px: number, py: number, base: number, tall = 96) => {
    const img = pic(`heap${rng.nextInt(3)}`), flip = rng.nextInt(2) > 0, x = Math.round(px) + rng.nextInt(28) - 14, dy = rng.nextInt(10), y = Math.round(py) + dy;
    out.push({ base: base + dy, x0: x, x1: x + 160, draw: (pen) => { pen.save(); pen.translate(flip ? x + 160 : x, y); if (flip) pen.scale(-1, 1); pen.drawImage(img, 0, 0, 160, tall, 0, 0, 160, tall); pen.restore(); } });
  };
  for (let x = -70; x < W; x += 74) { pile(x, 6, 20, 44); pile(x, H - 62, H + 30); }
  for (let y = 0; y < H; y += 54) { pile(-104, y, y + 90); pile(W - 56, y, y + 90); }
  for (const [x, y] of [[18.2, 0.1], [16.2, 0], [35.6, 0.2], [37.6, 0.6], [-1.2, 18.4], [37.2, 18.2]]) pile(x * B, y * B - 44, y * B + 50);
  return out;
}
let world: { floor: HTMLCanvasElement; items: Item[] } | null = null;
const built = () => (world ??= { floor: paintFloor(), items: standing() });

/** Quem anda. `x` e `y`: os pés, em blocos. `stride`: 0 parado, 1 e 2 os dois lados do passo. */
export interface Walker { who: 'player' | ClientId; x: number; y: number; face: Facing; stride: number }
export interface YardScene {
  /** O canto de cima do que se vê, em px de arte. */
  camera: Point;
  time: number;
  people: readonly Walker[];
  /** O que há solto no chão. */
  scrap: readonly Scrap[];
  repairs: number;
  /** A estação que o guia aponta, e as que têm novidade. */
  arrow: StationId | null;
  news: readonly StationId[];
}
const VIEW: Record<Facing, number> = { down: 0, up: 3, right: 6, left: 6 };
const SHADE: readonly [dy: number, from: number, to: number][] = [[41, 9, 27], [42, 7, 30], [43, 6, 32], [44, 6, 33], [45, 7, 32], [46, 9, 29], [47, 13, 25]];
function person(pen: Pen, { who, x, y, face, stride }: Walker) {
  const left = Math.round(x * B) - 16, top = Math.round(y * B) - 42, inside = letterAt(Math.floor(x), Math.floor(y)) !== '.', col = VIEW[face] + stride;
  pen.fillStyle = (inside ? '#1b2430' : '#442d3d') satisfies MasterColor;
  for (const [dy, a, b] of SHADE) pen.fillRect(left + a, top + dy, b - a, 1);
  pen.save();
  pen.translate(face === 'left' ? left + 32 : left, top);
  if (face === 'left') pen.scale(-1, 1);
  pen.drawImage(pic(`walk-${who}`), col * 32, 0, 32, 48, 0, 0, 32, 48);
  pen.restore();
}
/** Sucata solta: a sombra, a peça como na mochila, e um brilho que passa de tempos em tempos. */
function loose(pen: Pen, thing: Scrap, x: number, y: number, time: number) {
  pen.fillStyle = '#442d3d' satisfies MasterColor;
  for (const [dy, a, b] of [[24, 6, 30], [25, 4, 33], [26, 4, 34], [27, 5, 33], [28, 8, 30]]) pen.fillRect(x + a, y + dy, b - a, 1);
  if ('object' in thing) pen.drawImage(pic('wreck'), x - 4, y - 14);
  else { const icon = iconOf(thing.peca); pen.drawImage(kept(store, `scrap ${keyOf(thing.peca)}`, () => toCanvas(icon)), x + ((B - icon.w) >> 1), y + 27 - icon.h); }
  const step = Math.floor(time / 110 + thing.spot * 7) % 24;
  if (step > 4) return;
  const arm = [1, 2, 3, 2, 1][step], [cx, cy] = [x + 22, y + 8];
  pen.fillStyle = '#eef5fa' satisfies MasterColor;
  pen.fillRect(cx - arm, cy, arm * 2 + 1, 1);
  pen.fillRect(cx, cy - arm, 1, arm * 2 + 1);
}
/** Cada letra é uma cor; ponto não pinta. */
const MARKS: Record<'arrow' | 'news', string[]> = {
  arrow: ['....AAAAAAAAAA....', '....AWWWWWWWWA....', '....AWRRRRRRWA....', '....AWRRRRRRWA....', '....AWRRRRRRWA....', '....AWRRRRRRWA....', 'AAAAAWRRRRRRWAAAAA', 'AWWWWWRRRRRRWWWWWA', '.AWRRRRRRRRRRRRWA.', '..AWRRRRRRRRRRWA..', '...AWRRRRRRRRWA...', '....AWRRRRRRWA....', '.....AWRRRRWA.....', '......AWRRWA......', '.......AWWA.......', '........AA........'],
  news: ['.AAAAAAA.', 'AWWWWWWWA', 'AWWRRWWWA', 'AWWRRWWWA', 'AWWRRWWWA', 'AWWWWWWWA', 'AWWRRWWWA', 'AWWWWWWWA', '.AAWWAAA.', '...AWA...', '....A....'],
};
const INKS: Record<string, MasterColor> = { A: '#0d1117', W: '#eef5fa', R: '#c6322f' };
const mark = (kind: keyof typeof MARKS) => kept(store, `mark ${kind}`, () => { const rows = MARKS[kind], pen = sheet(rows[0].length, rows.length); rows.forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') { pen.fillStyle = INKS[c]; pen.fillRect(x, y, 1, 1); } })); return pen.canvas; });

export function drawYard(pen: Pen, { k, w, h }: Scale, { camera, time, people, scrap, repairs, arrow, news }: YardScene) {
  const { floor, items } = built(), x = Math.round(camera.x), y = Math.round(camera.y);
  pen.setTransform(k, 0, 0, k, 0, 0);
  pen.imageSmoothingEnabled = false;
  pen.fillStyle = '#0d1117';
  pen.fillRect(0, 0, w + 1, h + 1);
  pen.setTransform(k, 0, 0, k, -x * k, -y * k);
  pen.drawImage(floor, 0, 0);
  const seen: Item[] = items.filter((i) => i.x1 > x && i.x0 < x + w + 1);
  seen.push({ base: 19 * B, x0: 0, x1: 0, draw: (p) => p.drawImage(pic(`yard-ship${repairs}`), 28 * B, 19 * B - 110) });
  for (const q of scrap) { const c = SCRAP_SPOTS[q.spot]; seen.push({ base: c.y * B + 28, x0: 0, x1: 0, draw: (p) => loose(p, q, c.x * B, c.y * B, time) }); }
  for (const q of people) seen.push({ base: Math.round(q.y * B) + 6, x0: 0, x1: 0, draw: (p) => person(p, q) });
  for (const item of seen.sort((a, b) => a.base - b.base)) item.draw(pen, time);
  // Os avisos ficam por cima de tudo; fora da tela, encostam na borda do lado deles.
  const float = (id: StationId, kind: keyof typeof MARKS) => { const c = centerOf(id), img = mark(kind), bob = (Math.floor(time / 260) % 2) * 3; pen.drawImage(img, Math.round(Math.max(x + 6, Math.min(x + w - img.width - 6, c.x - img.width / 2))), Math.round(Math.max(y + 34, Math.min(y + h - img.height - 30, c.y - img.height - 3))) - bob); };
  for (const id of news) if (id !== arrow) float(id, 'news');
  if (arrow) float(arrow, 'arrow');
}
